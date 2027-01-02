/** What reaches the shell a terminal demo records, which ends up on film. */
import { describe, expect, test } from "bun:test";
import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

import { shellCommand } from "./demo-terminal.ts";

describe("the recorded shell", () => {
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
