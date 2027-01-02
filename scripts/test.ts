/**
 * Runs one area of Groundwork's tests, discovering what to run by file name so
 * adding a test file registers it with no list to edit. The `test:*` mise
 * tasks call it: `bun scripts/test.ts <area> [name...] [flags]`. See the
 * Testing page in the docs (`/workflow/testing`) for the areas and names.
 *
 * Areas, and what a name selects:
 * - `unit`: a package with `*.test.ts` files beside its code, run with `bun test`.
 * - `tear`: a model test, `packages/<pkg>/src/**\/*.tear.ts`, named by its file.
 * - `browser`: a tear browser suite, `packages/<pkg>/tear/*.tear.tsx`, named by its file.
 * - `docs`: a Playwright spec, `docs/tests/<name>.spec.ts`, after building the site.
 *
 * Flags the runner doesn't own go to the tool: `--runs 20` and `--replay
 * tpbt1_...` reach `tear test`, `-t <pattern>` reaches `bun test`, `--grep`
 * reaches Playwright. `--list` prints the names and exits.
 *
 * @module
 */
import { availableParallelism } from "node:os";

type Area = "unit" | "tear" | "browser" | "docs";

interface Suite {
  readonly name: string;
  readonly command: readonly string[];
}

const root = new URL("..", import.meta.url).pathname;

/** How many runs a model test or browser suite gets unless a flag says otherwise. */
const defaultRuns = 100;
const runs: Readonly<Record<string, number>> = {
  "changelog-seen": 200,
  // Each run opens and closes many overlays in a browser
  "overlay-stack": 50,
  // Set scenarios, so runs only change their order
  "split-layout-focus": 5,
  storage: 200,
};

/** Suites running at once, or GW_TEST_JOBS. Browser suites each start Chromium, so fewer. */
const override = Number(process.env.GW_TEST_JOBS);
const jobs: Readonly<Record<Area, number>> = {
  unit: override || availableParallelism(),
  tear: override || availableParallelism(),
  browser: override || 4,
  docs: 1,
};

const files = async (pattern: string): Promise<string[]> =>
  (await Array.fromAsync(new Bun.Glob(pattern).scan({ cwd: root })))
    .filter((file) => !file.includes("node_modules"))
    .toSorted();

const unique = (
  found: readonly [string, string][],
  area: Area,
): Map<string, string> => {
  const byName = new Map<string, string>();

  for (const [name, file] of found) {
    const other = byName.get(name);

    if (other !== undefined) {
      throw new Error(
        `${area}: "${name}" names both ${other} and ${file}; rename one`,
      );
    }

    byName.set(name, file);
  }

  return byName;
};

const select = (
  available: Map<string, string>,
  wanted: readonly string[],
  area: Area,
) => {
  const unknown = wanted.filter((name) => !available.has(name));

  if (unknown.length > 0) {
    throw new Error(
      `${area}: no ${unknown.join(", ")}. Available: ${[...available.keys()].join(", ")}`,
    );
  }

  return wanted.length === 0
    ? [...available]
    : wanted.map((name) => [name, available.get(name)!]);
};

const hasFlag = (flags: readonly string[], ...names: string[]) =>
  flags.some((flag) => names.includes(flag.split("=")[0]!));

const discover = async (
  area: Area,
  wanted: readonly string[],
  flags: readonly string[],
): Promise<Suite[]> => {
  if (area === "unit") {
    const found = (await files("packages/*/src/**/*.test.ts")).map(
      (file): [string, string] => [
        file.split("/")[1]!,
        `packages/${file.split("/")[1]}`,
      ],
    );
    const byName = new Map(found);

    return select(byName, wanted, area).map(([name, directory]) => ({
      name,
      command: ["bun", "test", `./${directory}/`, ...flags],
    }));
  }

  if (area === "docs") {
    const found = (await files("docs/tests/*.spec.ts")).map(
      (file): [string, string] => [
        file.split("/").pop()!.replace(".spec.ts", ""),
        file,
      ],
    );
    const specs = select(unique(found, area), wanted, area).map(([, file]) =>
      file.replace("docs/", ""),
    );

    return [
      {
        name: wanted.length === 0 ? "docs" : wanted.join("+"),
        command: ["bun", "x", "playwright", "test", ...specs, ...flags],
      },
    ];
  }

  const pattern =
    area === "tear"
      ? "packages/*/src/**/*.tear.ts"
      : "packages/*/tear/*.tear.tsx";
  const found = (await files(pattern)).map((file): [string, string] => [
    file
      .split("/")
      .pop()!
      .replace(/\.tear\.tsx?$/, ""),
    file,
  ]);

  return select(unique(found, area), wanted, area).map(([name, file]) => ({
    name,
    command: [
      "bun",
      "x",
      "tear",
      "test",
      file,
      ...(hasFlag(flags, "--runs", "--replay", "--time")
        ? []
        : ["--runs", String(runs[name] ?? defaultRuns)]),
      ...flags,
    ],
  }));
};

const run = async (suite: Suite, alone: boolean): Promise<boolean> => {
  const process = Bun.spawn([...suite.command], {
    cwd: suite.command.includes("playwright") ? `${root}docs` : root,
    stdout: alone ? "inherit" : "pipe",
    stderr: alone ? "inherit" : "pipe",
  });

  if (alone) return (await process.exited) === 0;

  const [out, err, code] = await Promise.all([
    new Response(process.stdout).text(),
    new Response(process.stderr).text(),
    process.exited,
  ]);

  console.log(
    `\n${code === 0 ? "PASS" : "FAIL"} ${suite.name}\n${out}${err}`.trimEnd(),
  );

  return code === 0;
};

const [area, ...rest] = process.argv.slice(2) as [
  Area | undefined,
  ...string[],
];

if (area === undefined || !(area in jobs)) {
  console.error(
    "Usage: bun scripts/test.ts <unit|tear|browser|docs> [name...] [flags] [--list]",
  );
  process.exit(3);
}

const firstFlag = rest.findIndex((word) => word.startsWith("-"));
const names = firstFlag === -1 ? rest : rest.slice(0, firstFlag);
const flags = (firstFlag === -1 ? [] : rest.slice(firstFlag)).filter(
  (word) => word !== "--list",
);
const suites = await discover(area, names, flags);

if (rest.includes("--list")) {
  console.log(
    (area === "docs"
      ? suites[0]!.command
          .filter((word) => word.endsWith(".spec.ts"))
          .map((file) => file.replace(/^tests\/|\.spec\.ts$/g, ""))
      : suites.map((suite) => suite.name)
    ).join("\n"),
  );
  process.exit(0);
}

const pending = [...suites];
const failed: string[] = [];

await Promise.all(
  Array.from({ length: Math.min(jobs[area], pending.length) }, async () => {
    for (
      let suite = pending.shift();
      suite !== undefined;
      suite = pending.shift()
    ) {
      if (!(await run(suite, suites.length === 1))) failed.push(suite.name);
    }
  }),
);

if (failed.length > 0) {
  console.error(`\nFailed: ${failed.join(", ")}`);
  process.exit(1);
}
