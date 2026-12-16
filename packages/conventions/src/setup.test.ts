/**
 * Tests for `checkSetup`: in a fixture checkout, it reports exactly the Setup
 * items that are missing, honors a repository's skips, and stops at the kind
 * file when the repository isn't in the manifest.
 *
 * @module
 */
import { afterEach, beforeEach, describe, expect, test } from "bun:test";
import { dirname, join } from "node:path";
import { NodeServices } from "@effect/platform-node";
import { Effect, FileSystem } from "effect";
import type { Manifest } from "./resolve.ts";
import type { Repo, SetupCheck } from "./schema.ts";
import { checkSetup } from "./setup.ts";

/** Every file the checks look for, so removing one leaves one finding. */
const complete = {
  ".git/config": '[remote "origin"]\n\turl = git@github.com:owner/app.git\n',
  "mise.lock": "",
  ".prettierrc": "{}",
  "hk.pkl": "",
  "AGENTS.md": "",
  "opencode.json": "{}",
  ".claude/settings.json": "{}",
  ".github/workflows/ci.yml":
    "uses: timmo001/workflows/.github/workflows/ci.yml",
  "renovate.json": "{}",
  "mise.toml":
    '[tasks.test]\nrun = "bun test"\n[tasks."test:unit"]\nrun = "x"\n',
  "docs/package.json": '{ "dependencies": { "@timmo001/docs-kit": "1" } }',
  "docs/theme.css": '@import "blume/themes/base.css";',
  "skills/app/SKILL.md": "",
} satisfies Readonly<Record<string, string>>;

/** The check each file's removal should report. */
const owners = {
  "mise.lock": "mise-lock",
  ".prettierrc": "prettier",
  "hk.pkl": "hk",
  "AGENTS.md": "agents-md",
  "opencode.json": "opencode-permissions",
  ".claude/settings.json": "claude-permissions",
  ".github/workflows/ci.yml": "ci",
  "renovate.json": "renovate",
  "docs/package.json": "docs-site",
  "skills/app/SKILL.md": "agent-surface",
} satisfies Readonly<Record<string, SetupCheck>>;

const repo = (extra: Partial<Repo> = {}): Repo => ({
  repo: "owner/app",
  kind: "personal",
  theme: "bridge",
  ...extra,
});

const manifestWith = (entry?: Repo): Manifest => ({
  kinds: [],
  sets: [],
  repos: entry === undefined ? [] : [entry],
});

let directory = "";

const withFs = <A>(
  body: (fs: FileSystem.FileSystem) => Effect.Effect<A, unknown>,
) =>
  Effect.runPromise(
    Effect.flatMap(FileSystem.FileSystem, body).pipe(
      Effect.provide(NodeServices.layer),
    ),
  );

const clear = () =>
  withFs((fs) => fs.remove(directory, { recursive: true, force: true }));

beforeEach(async () => {
  directory = await withFs((fs) =>
    fs.makeTempDirectory({ prefix: "gw-setup-" }),
  );
});

afterEach(clear);

const writeFixture = (files: Readonly<Record<string, string>>) =>
  withFs((fs) =>
    Effect.forEach(Object.entries(files), ([file, text]) =>
      Effect.andThen(
        fs.makeDirectory(dirname(join(directory, file)), { recursive: true }),
        fs.writeFileString(join(directory, file), text),
      ),
    ),
  );

const run = (manifest: Manifest) =>
  Effect.runPromise(
    checkSetup(manifest, directory).pipe(Effect.provide(NodeServices.layer)),
  );

const checks = (report: { findings: readonly { check: SetupCheck }[] }) =>
  report.findings.map((item) => item.check).toSorted();

describe("checkSetup", () => {
  test("a complete checkout has no findings", async () => {
    await writeFixture(complete);

    const report = await run(manifestWith(repo()));

    expect(report.repo).toBe("owner/app");
    expect(checks(report)).toEqual([]);
  });

  test("each missing file is reported alone", async () => {
    for (const [file, check] of Object.entries(owners)) {
      await clear();
      await withFs((fs) => fs.makeDirectory(directory));
      await writeFixture(
        Object.fromEntries(
          Object.entries(complete).filter(([name]) => name !== file),
        ),
      );

      expect(checks(await run(manifestWith(repo()))), file).toEqual([check]);
    }
  });

  test("one test task with no split tasks is reported", async () => {
    await writeFixture({
      ...complete,
      "mise.toml": '[tasks.test]\nrun = "bun test"\n',
    });

    expect(checks(await run(manifestWith(repo())))).toEqual(["tests-split"]);
  });

  test("a docs site on Base with no theme picked is reported", async () => {
    await writeFixture(complete);

    const { theme: _, ...unthemed } = repo();

    expect(checks(await run(manifestWith(unthemed)))).toEqual(["theme"]);
  });

  test("a library skips the agent surface and theme checks", async () => {
    await writeFixture(
      Object.fromEntries(
        Object.entries(complete).filter(
          ([name]) => name !== "skills/app/SKILL.md",
        ),
      ),
    );

    const { theme: _, ...library } = repo({ kind: "library" });

    expect(checks(await run(manifestWith(library)))).toEqual([]);
  });

  test("a skipped check moves from findings to skipped", async () => {
    const { "hk.pkl": _, ...files } = complete;
    await writeFixture(files);

    const report = await run(
      manifestWith(repo({ skip: { hk: "Uses lefthook" } })),
    );

    expect(checks(report)).toEqual([]);
    expect(report.skipped).toEqual([{ check: "hk", reason: "Uses lefthook" }]);
  });

  test("a repository not in the manifest only reports the kind file", async () => {
    await writeFixture({});

    const report = await run(manifestWith());

    expect(checks(report)).toEqual(["kind"]);
  });
});
