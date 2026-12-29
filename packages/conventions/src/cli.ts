#!/usr/bin/env bun
/**
 * The conventions CLI: generates and checks the label manifest and each
 * repository's labels from the data in `conventions/`, and lists what
 * repository checkouts are missing from the Setup page.
 *
 * @module
 */
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import {
  Config,
  Console,
  Effect,
  FileSystem,
  Option,
  Path,
  Schema,
} from "effect";
import { Argument, Command, Flag } from "effect/cli";
import { check, labelsFor, setsFor, type Manifest } from "./resolve.ts";
import {
  KindsDocument,
  LabelsDocument,
  Repo,
  SetupCheck,
  SetupDocument,
} from "./schema.ts";
import { checkSetup } from "./setup.ts";

class ConventionsError extends Schema.TaggedError<ConventionsError>()(
  "ConventionsError",
  { message: Schema.String },
) {}

const root = Effect.gen(function* () {
  const path = yield* Path.Path;

  return path.resolve(import.meta.dirname, "../../..");
});

/** Parse a YAML file and check it against a Schema. */
const readYaml = <S extends Schema.Top>(file: string, schema: S) =>
  Effect.gen(function* () {
    const fs = yield* FileSystem.FileSystem;
    const text = yield* fs.readFileString(file);

    const parsed = yield* Effect.try({
      try: () => Bun.YAML.parse(text),
      catch: (cause) =>
        new ConventionsError({ message: `${file}: ${String(cause)}` }),
    });

    return yield* Schema.decodeUnknownEffect(schema)(parsed, {
      onExcessProperty: "error",
    }).pipe(
      Effect.mapError(
        (error) =>
          new ConventionsError({ message: `${file}: ${String(error)}` }),
      ),
    );
  });

const reposFlag = Flag.String("repos").pipe(
  Flag.withDescription(
    "Another directory of repository files, such as a private overlay; repeatable",
  ),
  Flag.atLeast(0),
);

const conventionsFlag = Flag.String("conventions").pipe(
  Flag.withDescription(
    "A directory with its own kinds.yml and labels.yml, for an organization's conventions; defaults to Groundwork's",
  ),
  Flag.optional,
);

/**
 * The person's own conventions, kept outside this public repository, in
 * `$XDG_CONFIG_HOME/groundwork/conventions`: `repos/` for files such as
 * those of private repositories, and `setup.yml` for what they switch on.
 */
const localConventions = Effect.gen(function* () {
  const path = yield* Path.Path;

  const configHome = yield* Config.String("XDG_CONFIG_HOME").pipe(
    Config.orElse(() =>
      Config.String("HOME").pipe(Config.map((home) => `${home}/.config`)),
    ),
    Config.option,
  );

  return Option.map(configHome, (home) =>
    path.join(home, "groundwork/conventions"),
  );
});

const localRepos = Effect.gen(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const local = yield* localConventions;

  if (Option.isNone(local)) return [];

  const directory = path.join(local.value, "repos");

  return (yield* fs.exists(directory)) ? [directory] : [];
});

/**
 * The `setup.yml` of a `--conventions` directory, with the person's own over
 * it.
 */
const loadSetup = Effect.fn("loadSetup")(function* (
  conventions: Option.Option<string>,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const directories = [
    ...Option.toArray(conventions),
    ...Option.toArray(yield* localConventions),
  ];

  let setup: SetupDocument = {};

  for (const directory of directories) {
    const file = path.join(directory, "setup.yml");

    if (yield* fs.exists(file)) {
      // A file with only comments parses as null
      const found = yield* readYaml(file, Schema.NullOr(SetupDocument));

      if (found?.asking !== undefined) setup = { asking: found.asking };
    }
  }

  return setup;
});

const loadManifest = Effect.fn("loadManifest")(function* (
  extra: readonly string[],
  options: {
    readonly local: boolean;
    readonly conventions?: Option.Option<string>;
  } = { local: true },
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const ownConventions = path.join(yield* root, "conventions");

  const conventions = Option.getOrElse(
    options.conventions ?? Option.none(),
    () => ownConventions,
  );

  const { kinds } = yield* readYaml(
    path.join(conventions, "kinds.yml"),
    KindsDocument,
  );

  const { sets } = yield* readYaml(
    path.join(conventions, "labels.yml"),
    LabelsDocument,
  );

  const directories = [
    path.join(conventions, "repos"),
    ...(options.local ? yield* localRepos : []),
    ...extra,
  ];

  const repos = yield* Effect.forEach(directories, (directory) =>
    fs
      .readDirectory(directory)
      .pipe(
        Effect.flatMap((files) =>
          Effect.forEach(
            files.filter((file) => file.endsWith(".yml")).toSorted(),
            (file) => readYaml(path.join(directory, file), Repo),
          ),
        ),
      ),
  );

  const manifest: Manifest = { kinds, sets, repos: repos.flat() };

  return manifest;
});

const checkCommand = Command.make(
  "check",
  { repos: reposFlag, conventions: conventionsFlag },
  Effect.fn("check")(function* ({ repos, conventions }) {
    const manifest = yield* loadManifest(repos, { local: true, conventions });
    const problems = check(manifest);

    for (const item of problems) {
      yield* Console.log(`✗ ${item.where}: ${item.message}`);
    }

    if (problems.length > 0) {
      return yield* new ConventionsError({
        message: `${problems.length} problems in the conventions`,
      });
    }

    yield* Console.log(
      `${manifest.repos.length} repositories, ${manifest.sets.length} label sets: no problems`,
    );
  }),
).pipe(
  Command.withDescription(
    "Check the label sets, kinds and repository files are sound",
  ),
);

/** The data the docs site renders: kinds, sets and each repository's labels. */
const docsData = (manifest: Manifest) => ({
  kinds: manifest.kinds,
  sets: manifest.sets,
  repos: manifest.repos.map((repo) => ({
    repo: repo.repo,
    kind: repo.kind,
    discussions: repo.discussions ?? false,
    sets: setsFor(manifest, repo).map((set) => set.id),
    areas: repo.areas ?? [],
    labels: labelsFor(manifest, repo).length,
  })),
});

const genCommand = Command.make(
  "gen",
  {
    check: Flag.Boolean("check").pipe(
      Flag.withDescription("Fail when the generated file is out of date"),
      Flag.withDefault(false),
    ),
  },
  Effect.fn("gen")(function* ({ check: checkOnly }) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    // Public repositories only: the docs site is public.
    const manifest = yield* loadManifest([], { local: false });

    const file = path.join(
      yield* root,
      "packages/conventions/generated/conventions.json",
    );

    const contents = `${JSON.stringify(docsData(manifest), null, 2)}\n`;

    const current = (yield* fs.exists(file))
      ? yield* fs.readFileString(file)
      : "";

    if (current === contents) {
      yield* Console.log("Generated conventions are up to date");

      return;
    }

    if (checkOnly) {
      return yield* new ConventionsError({
        message: "Out of date, run mise run gen: generated/conventions.json",
      });
    }

    yield* fs.makeDirectory(path.dirname(file), { recursive: true });
    yield* fs.writeFileString(file, contents);
    yield* Console.log("Wrote generated/conventions.json");
  }),
).pipe(
  Command.withDescription("Write the conventions data the docs site reads"),
);

/** What the label job needs for one repository. */
const labelsEntry = (manifest: Manifest, entry: Manifest["repos"][number]) => ({
  repo: entry.repo,
  kind: entry.kind,
  labels: labelsFor(manifest, entry),
  keep: entry.keep ?? [],
});

const labelsCommand = Command.make(
  "labels",
  {
    repo: Argument.String("repo").pipe(
      Argument.withDescription("The repository, as owner/name"),
      Argument.optional,
    ),
    all: Flag.Boolean("all").pipe(
      Flag.withDescription("Print every repository's labels, as a JSON array"),
      Flag.withDefault(false),
    ),
    repos: reposFlag,
    conventions: conventionsFlag,
  },
  Effect.fn("labels")(function* ({ repo, all, repos, conventions }) {
    const manifest = yield* loadManifest(repos, { local: true, conventions });

    if (all) {
      yield* Console.log(
        JSON.stringify(
          manifest.repos.map((entry) => labelsEntry(manifest, entry)),
          null,
          2,
        ),
      );

      return;
    }

    if (Option.isNone(repo)) {
      return yield* new ConventionsError({
        message: "Give a repository, or --all for every one",
      });
    }

    const entry = manifest.repos.find((item) => item.repo === repo.value);

    if (entry === undefined) {
      return yield* new ConventionsError({
        message: `${repo.value} has no repository file`,
      });
    }

    yield* Console.log(JSON.stringify(labelsEntry(manifest, entry), null, 2));
  }),
).pipe(
  Command.withDescription(
    "Print the labels a repository, or every one, should have, as JSON, for the label job",
  ),
);

const setupCommand = Command.make(
  "setup",
  {
    directories: Argument.String("directory").pipe(
      Argument.withDescription(
        "A repository checkout to check; defaults to the current directory",
      ),
      Argument.atLeast(0),
    ),
    json: Flag.Boolean("json").pipe(
      Flag.withDescription("Print the findings as a JSON array"),
      Flag.withDefault(false),
    ),
    only: Flag.Literals("only", SetupCheck.literals).pipe(
      Flag.withDescription("Run and report just this check; repeatable"),
      Flag.atLeast(0),
    ),
    repos: reposFlag,
    conventions: conventionsFlag,
  },
  Effect.fn("setup")(function* ({
    directories,
    json,
    only,
    repos,
    conventions,
  }) {
    const path = yield* Path.Path;
    const manifest = yield* loadManifest(repos, { local: true, conventions });
    const { asking } = yield* loadSetup(conventions);

    const targets = (directories.length > 0 ? directories : ["."]).map(
      (directory) => path.resolve(directory),
    );

    const reports = yield* Effect.forEach(targets, (directory) =>
      checkSetup(manifest, directory, { asking, only }),
    );

    if (json) {
      yield* Console.log(JSON.stringify(reports, null, 2));
    } else {
      for (const report of reports) {
        yield* Console.log(
          report.findings.length === 0
            ? `✓ ${report.repo}: nothing missing`
            : `${report.repo} (${report.directory})`,
        );

        for (const item of report.findings) {
          yield* Console.log(`  ✗ ${item.missing}: ${item.step}`);
        }

        for (const item of report.skipped) {
          yield* Console.log(`  - Skips ${item.check}: ${item.reason}`);
        }
      }
    }

    const missing = reports.reduce(
      (total, report) => total + report.findings.length,
      0,
    );

    if (missing > 0) {
      yield* Console.error(`✗ ${missing} Setup steps missing`);

      yield* Effect.sync(() => {
        process.exitCode = 1;
      });
    }
  }),
).pipe(
  Command.withDescription(
    "List what repository checkouts are missing from the Setup page",
  ),
);

Command.make("conventions").pipe(
  Command.withSubcommands([
    checkCommand,
    genCommand,
    labelsCommand,
    setupCommand,
  ]),
  Command.run({ version: "0.0.0" }),
  Effect.provide(NodeServices.layer),
  NodeRuntime.runMain,
);
