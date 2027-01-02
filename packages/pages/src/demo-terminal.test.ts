/** What reaches the shell a terminal demo records, which ends up on film. */
import { describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { asDemo, makeHome, shellCommand, shellEnv } from "./demo-terminal.ts";

// Asked of the machine itself, so a broken asDemo fails rather than skips.
const canHide =
  Bun.which("hostname") !== null &&
  Bun.which("unshare") !== null &&
  Bun.spawnSync([
    "unshare",
    "--user",
    "--map-root-user",
    "--uts",
    "--mount",
    "true",
  ]).exitCode === 0;

describe("the recorded shell", () => {
  test.skipIf(!canHide)("is demo's, on a machine called demo", async () => {
    const dir = await mkdtemp(join(tmpdir(), "gw-demo-test-"));

    try {
      const wrap = await asDemo(dir);

      const command = [
        "sh",
        "-c",
        'whoami; uname -n; id -gn; stat -c "%U %G" "$0"; cat /etc/hostname 2>/dev/null || echo demo; awk \'$1 == "127.0.1.1" { print $2 }\' /etc/hosts 2>/dev/null || echo demo; getent ahostsv4 localhost | awk \'NR == 1 { print $1 }\'; exit 3',
        dir,
      ];

      const ran = Bun.spawnSync(wrap?.(command) ?? command);

      expect(ran.stdout.toString()).toBe(
        "demo\ndemo\ndemo\ndemo demo\ndemo\ndemo\n127.0.0.1\n",
      );
      expect(ran.exitCode).toBe(3);

      // As a setup script would: a .gitconfig with no author, then one of its
      // own in the repository.
      await makeHome(dir);

      const log = Bun.spawnSync(
        [
          "sh",
          "-c",
          'printf "[core]\\n" > "$HOME/.gitconfig" && git init -q && git commit --allow-empty -qm one && git config user.name Baker && git commit --allow-empty -qm two && git log --format="%an <%ae>"',
        ],
        { cwd: dir, env: shellEnv(dir) },
      );

      expect(log.stdout.toString()).toBe(
        "Baker <demo@example.com>\nDemo <demo@example.com>\n",
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  test("gets nothing from the environment it was started in", async () => {
    const dir = await mkdtemp(join(tmpdir(), "gw-demo-test-"));

    try {
      const ran = Bun.spawnSync(
        [...shellCommand(dir, join(dir, "done")), "-i"],
        {
          env: {
            PATH: process.env["PATH"],
            HOME: "/home/somebody",
            USER: "somebody",
            HOSTNAME: "their-machine",
            SECRET_TOKEN: "hunter2",
          },
          stdin: Buffer.from("env\n"),
        },
      );

      const env = new Map(
        ran.stdout
          .toString()
          .trim()
          .split("\n")
          .map((line) => {
            const [name = "", ...value] = line.split("=");

            return [name, value.join("=")] as const;
          }),
      );

      expect(
        [...env.keys()]
          // Bash sets these itself.
          .filter((name) => !["PWD", "SHLVL", "OLDPWD", "_"].includes(name))
          .toSorted(),
      ).toEqual([
        "COLORTERM",
        "HISTFILE",
        "HOME",
        "LANG",
        "LOGNAME",
        "PATH",
        "PROMPT_COMMAND",
        "PS1",
        "SHELL",
        "TERM",
        "USER",
      ]);
      expect(env.get("HOME")).toBe(join(dir, "home"));
      expect(env.get("USER")).toBe("demo");
      expect(ran.stdout.toString()).not.toMatch(
        /somebody|their-machine|hunter2/,
      );
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
