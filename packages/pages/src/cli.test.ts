/**
 * The command itself: how npm finds it, and what a removed command says.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { fileURLToPath } from "node:url";

const cli = fileURLToPath(new URL("./cli.ts", import.meta.url));

const run = (...args: string[]) => {
  const ran = Bun.spawnSync([process.execPath, cli, ...args]);

  return { code: ran.exitCode, stderr: ran.stderr.toString() };
};

test("package bin points at a plain path npm keeps, with a shebang", async () => {
  const pkg: { bin: Record<string, string> } = await Bun.file(
    new URL("../package.json", import.meta.url),
  ).json();

  const target = pkg.bin["groundwork-pages"];

  expect(target).toBe("src/cli.ts");

  const source = await Bun.file(
    new URL(`../${target}`, import.meta.url),
  ).text();

  expect(source.startsWith("#!/usr/bin/env bun")).toBe(true);
});

test(
  "a removed video command says what replaced it, whatever it's given",
  () => {
    for (const args of [
      ["video", "new", "folder", "--kind", "release"],
      ["video", "check", "page.html", "--size", "1080x1350"],
      ["video", "render", "page.html", "-o", "out.mp4", "--fps", "60"],
      ["video", "cut", "take", "--threshold", "0.02"],
      ["video", "perform", "shots.yaml", "--theme", "glazing"],
    ]) {
      const ran = run(...args);

      expect(ran.code).toBe(1);
      expect(ran.stderr).toContain("groundwork-pages demo");
      expect(ran.stderr).toContain("0.133.0");
    }
  },
  // Starts the command five times, each slow while CI runs every check at once
  { timeout: 60_000 },
);
