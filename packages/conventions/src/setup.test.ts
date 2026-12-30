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
import { Effect, FileSystem, Stream } from "effect";
import { ChildProcess, ChildProcessSpawner } from "effect/process";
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

const run = (manifest: Manifest, options?: Parameters<typeof checkSetup>[2]) =>
  Effect.runPromise(
    checkSetup(manifest, directory, options).pipe(
      Effect.provide(NodeServices.layer),
    ),
  );

const asking = "the team handbook";

/** `file:line` of each `asking` finding. */
const askingAt = (report: { findings: readonly { missing: string }[] }) =>
  report.findings.map((item) => item.missing.split(" ")[0]);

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

/** Made-up rules, one kind each, and the line each starts on. */
const rules = `# App

Changes land on main, with no go-ahead needed.
Release each change without asking.

- Push only when the maintainer has asked.
- Releases wait for the user to ask.
- Each commit needs approval.
- Drafting release notes does not authorize publication.
- Ask before you push.
- Don't ask whether to release.
- Changes are reviewed before they're pushed.
- Small changes skip the review.
- There are no release branches or reviews.
- On approval, commit and finish.
- Commit, push and open pull requests only when asked.

Once the change is built and the
docs are updated, send it for a guided review before the
push.
`;

const ruleLines = [3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 18];

/** Made-up text that looks close to a rule and isn't one. */
const harmless = `# App

- After a push, deploy it, watch CI and report what landed.
- Once the checks pass, commit and push.
- A breaking release asks first.
- Flash the board only when asked.
- The CLI starts without asking for a password.
- Ask before changing the design.
- Never push to someone else's repository without asking.
- Never reply to a comment without asking.
- A new \`allowBuilds\` entry needs approval before a release.
- Users approve each post before the app publishes it.
- Read tools need no approval.
- Review the diff before committing.
- Releases use a patch version unless the user asks otherwise.
- Never push to a contributor's pull request without asking.
- When a release fails, open an issue without asking.
- Never approve or merge a pull request on a release branch without asking.

\`\`\`sh
# Push only when asked
\`\`\`
`;

describe("the asking check", () => {
  test("is off until it's switched on", async () => {
    await writeFixture({ ...complete, "AGENTS.md": rules });

    expect(checks(await run(manifestWith(repo())))).toEqual([]);
  });

  test("reports each rule with the line it starts on", async () => {
    await writeFixture({ ...complete, "AGENTS.md": rules });

    const report = await run(manifestWith(repo()), { asking });

    expect(askingAt(report)).toEqual(
      ruleLines.map((line) => `AGENTS.md:${line}`),
    );
    expect(report.findings[0]?.missing).toBe(
      'AGENTS.md:3 has its own rule about asking ("Changes land on main, with no go-ahead needed."), which the team handbook settles',
    );
  });

  test("leaves alone what only looks like a rule", async () => {
    await writeFixture({ ...complete, "AGENTS.md": harmless });

    expect(askingAt(await run(manifestWith(repo()), { asking }))).toEqual([]);
  });

  test("a fence closes only on a bare run of its own marker", async () => {
    await writeFixture({
      ...complete,
      "AGENTS.md": `\`\`\`\`md
\`\`\`sh
Push only when asked.
\`\`\`
Push only when asked.
\`\`\`\`

\`\`\`md
\`\`\`sh
Push only when asked.
\`\`\`

Push only when asked.
`,
    });

    expect(askingAt(await run(manifestWith(repo()), { asking }))).toEqual([
      "AGENTS.md:13",
    ]);
  });

  // Unbounded patterns take many seconds on a line like this
  test("a long line doesn't stall it", async () => {
    await writeFixture({
      ...complete,
      "AGENTS.md": `${"only ".repeat(20_000)}${"a/".repeat(50_000)} push\n`,
    });

    expect(askingAt(await run(manifestWith(repo()), { asking }))).toEqual([]);
  }, 10_000);

  test("reads release skills, and a linked file once", async () => {
    const rule = "Release only when asked.\n";

    await writeFixture({
      ...complete,
      "AGENTS.md": "Publish as `docs/shipping/release/SKILL.md` says.\n",
      ".agents/skills/app-release/SKILL.md": rule,
      ".agents/skills/app-review/SKILL.md": rule,
      "skills/release-app/SKILL.md": rule,
      "docs/shipping/release/SKILL.md": rule,
    });
    await withFs((fs) =>
      Effect.andThen(
        fs.symlink("AGENTS.md", join(directory, "CLAUDE.md")),
        fs.symlink("../.agents/skills", join(directory, ".claude/skills")),
      ),
    );

    expect(askingAt(await run(manifestWith(repo()), { asking }))).toEqual([
      ".agents/skills/app-release/SKILL.md:1",
      "skills/release-app/SKILL.md:1",
      "docs/shipping/release/SKILL.md:1",
    ]);
  });

  test("a skip lists the check once", async () => {
    await writeFixture({ ...complete, "AGENTS.md": rules });

    const report = await run(
      manifestWith(repo({ skip: { asking: "A fork" } })),
      { asking },
    );

    expect(report.findings).toEqual([]);
    expect(report.skipped).toEqual([{ check: "asking", reason: "A fork" }]);
  });

  test("asked for alone, it says when there's no kind file", async () => {
    await writeFixture({ "AGENTS.md": rules });

    const report = await run(manifestWith(), { asking, only: ["asking"] });

    expect(report.findings).toEqual([]);
    expect(report.skipped.map((item) => item.check)).toEqual(["asking"]);
  });
});

const marketReadme = `# App

The Marketplace installs it, from \`hacs.json\` and /hacsfiles/app.

<!-- ha-marketplace:exclude-start -->
## Installation

[![Open the repository.](https://my.home-assistant.io/badges/marketplace_repository.svg)](https://my.home-assistant.io/redirect/marketplace_repository/?category=plugin&repository=App&owner=Owner)
<!-- ha-marketplace:exclude-end -->
`;

const marketLink = (repository: string, category = "plugin") =>
  `<a href="https://my.home-assistant.io/redirect/marketplace_repository/?owner=owner&amp;repository=${repository}&amp;category=${category}">Add</a>`;

const marketplace = {
  ...complete,
  "hacs.json": "{}",
  "README.md": marketReadme,
};

/** Each `marketplace` finding, without the comments' own text. */
const readmeFindings = async (readme: string) => {
  await writeFixture({ ...marketplace, "README.md": readme });

  return (await run(manifestWith(repo()))).findings.map((item) =>
    item.missing.replaceAll(/<!--[^>]*-->/g, "<!>"),
  );
};

describe("the marketplace check", () => {
  test("passes a right README", async () => {
    await writeFixture(marketplace);

    expect(checks(await run(manifestWith(repo())))).toEqual([]);
  });

  test("applies only with a hacs.json", async () => {
    await writeFixture({ ...complete, "README.md": "HACS\n" });

    expect(checks(await run(manifestWith(repo())))).toEqual([]);
  });

  test("finds the old name in prose, and only there", async () => {
    expect(
      await readmeFindings(`${marketReadme}
\`HACS\`, https://example.com/HACS, [docs](docs/HACS.md), hacs and
HACS_TOKEN are fine. <!-- HACS
HACS -->

> \`\`\`sh
> HACS
> \`\`\`

Install it with HACS, or [HACS](https://hacs.xyz).
`),
    ).toEqual(["README.md:19 says HACS, which is now Marketplace"]);
  });

  test("finds a link copied from a sibling", async () => {
    expect(
      await readmeFindings(
        `<!--ha-marketplace:exclude-start-->
${marketLink("sibling", "integration")}
<!-- ha-marketplace:exclude-end -->
`,
      ),
    ).toEqual([
      'README.md:2 links to the Marketplace with repository "sibling", not "app"',
      'README.md:2 links to the Marketplace with category "integration", not plugin or theme or template or appdaemon or python_script',
    ]);
  });

  test("finds a link outside the comments, and leaves a sibling's", async () => {
    expect(
      await readmeFindings(`${marketReadme}
${marketLink("sibling")}
${marketLink("app")}

\`<!-- ha-marketplace:exclude-start -->\`
`),
    ).toEqual(["README.md:12 links to the Marketplace outside <!> and <!>"]);
  });

  test("finds a start with no end, and a missing link", async () => {
    expect(
      await readmeFindings("<!-- ha-marketplace:exclude-start -->\n"),
    ).toEqual([
      "README.md:1 has <!> with no end",
      "README.md has no My Home Assistant link to marketplace_repository",
    ]);
  });

  test("wants integration with custom_components", async () => {
    await writeFixture({
      ...marketplace,
      "custom_components/app/manifest.json": "{}",
    });

    expect(checks(await run(manifestWith(repo())))).toEqual(["marketplace"]);
  });

  test("runs without a kind file when asked for alone", async () => {
    await writeFixture({ "hacs.json": "{}" });

    expect(checks(await run(manifestWith()))).toEqual(["kind"]);

    const report = await run(manifestWith(), {
      only: ["marketplace", "ci"],
    });

    expect(checks(report)).toEqual(["marketplace"]);
    expect(report.skipped.map((item) => item.check)).toEqual(["ci"]);
  });

  // Unbounded patterns take many seconds on lines like these
  test("a long line doesn't stall it", async () => {
    await writeFixture({
      ...marketplace,
      "README.md": `${marketReadme}${"<!-- ".repeat(20_000)}
${"` `` ](".repeat(20_000)}${"http://".repeat(20_000)}
`,
    });

    expect(checks(await run(manifestWith(repo())))).toEqual([]);
  }, 10_000);
});

describe("conventions setup", () => {
  const cli = (...args: string[]) =>
    Effect.runPromise(
      Effect.gen(function* () {
        const spawner = yield* ChildProcessSpawner.ChildProcessSpawner;

        const handle = yield* spawner.spawn(
          ChildProcess.make(
            "bun",
            [join(import.meta.dirname, "cli.ts"), "setup", ...args],
            {
              cwd: directory,
              env: { XDG_CONFIG_HOME: join(directory, "config") },
              extendEnv: true,
              stderr: "ignore",
            },
          ),
        );

        return yield* Effect.all(
          {
            output: Stream.mkString(Stream.decodeText(handle.stdout)),
            code: handle.exitCode,
          },
          { concurrency: "unbounded" },
        );
      }).pipe(Effect.scoped, Effect.provide(NodeServices.layer)),
    );

  const local = "config/groundwork/conventions";

  // The CLI starts several times, slowly while other checks run
  const timeout = 60_000;

  test(
    "setup.yml switches asking on, and --only reports it alone",
    async () => {
      // No mise.lock or the like either, so there are other gaps to leave out
      await writeFixture({
        ".git/config": complete[".git/config"],
        "AGENTS.md": "Push only when asked.\n",
        [`${local}/repos/app.yml`]: "repo: owner/app\nkind: personal\n",
      });

      expect((await cli("--only", "asking")).output).toContain(
        "nothing missing",
      );

      await writeFixture({ [`${local}/setup.yml`]: `asking: ${asking}\n` });

      const { code, output } = await cli("--only", "asking", "--json");

      expect(Number(code)).toBe(1);
      expect(checks(JSON.parse(output)[0])).toEqual(["asking"]);
    },
    timeout,
  );

  test(
    "an unknown --only name fails",
    async () => {
      expect(Number((await cli("--only", "askin")).code)).not.toBe(0);
    },
    timeout,
  );
});
