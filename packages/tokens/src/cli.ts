#!/usr/bin/env bun
/**
 * The tokens CLI for this repository: `gen` writes every generated target
 * and theme page (`--check` fails when one is stale), and `contrast` fails
 * when a core theme misses a contrast target. Apps use `bin.ts` instead.
 *
 * @module
 */
import { NodeRuntime, NodeServices } from "@effect/platform-node";
import { Console, Effect, FileSystem, Path, Schema } from "effect";
import { Command, Flag } from "effect/cli";
import { build, type Build } from "./build.ts";
import {
  blumeTheme,
  blumeThemes,
  contrastPage,
  header,
  homeAssistantHostCss,
  homeAssistantHostModule,
  optionalPage,
  themePage,
} from "./generate.ts";
import { Theme } from "./schema.ts";
import { check } from "./solve.ts";

class TokensError extends Schema.TaggedError<TokensError>()("TokensError", {
  message: Schema.String,
}) {}

/** A generated file's path and contents. */
type Output = readonly [file: string, contents: string];

/** Core themes in the order the docs present them; optional ones follow. */
const order = ["base", "glazing", "survey", "slate", "bridge", "snag"];

const decodeTheme = Schema.decodeUnknownEffect(Schema.fromJsonString(Theme));

const packageRoot = Effect.gen(function* () {
  const path = yield* Path.Path;

  return path.resolve(import.meta.dirname, "..");
});

const loadThemes = Effect.fn("loadThemes")(function* () {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const directory = path.join(yield* packageRoot, "themes");

  const files = (yield* fs.readDirectory(directory)).filter((file) =>
    file.endsWith(".json"),
  );

  const themes = yield* Effect.forEach(files, (file) =>
    fs.readFileString(path.join(directory, file)).pipe(
      Effect.flatMap(decodeTheme),
      Effect.mapError(
        (error) => new TokensError({ message: `${file}: ${String(error)}` }),
      ),
    ),
  );

  const base = themes.find((theme) => theme.id === "base");

  if (base === undefined || base.kind !== "solved") {
    return yield* new TokensError({ message: "themes/base.json is missing" });
  }

  const rank = (id: string) => {
    const index = order.indexOf(id);

    return index === -1 ? order.length : index;
  };

  // The same build an app runs on its own themes, with this repo's note
  return build(
    themes.toSorted(
      (a, b) => rank(a.id) - rank(b.id) || a.id.localeCompare(b.id),
    ),
    {
      baseStyle: base.style,
      note: header,
      targets: [
        "css",
        "json",
        "typescript",
        "qml",
        "opentui",
        "ansi",
        "design-tokens",
      ],
    },
  );
});

const outputs = Effect.fn("outputs")(function* ({ themes, files }: Build) {
  const path = yield* Path.Path;
  const root = yield* packageRoot;
  const generated = (file: string) => path.join(root, "generated", file);

  const docs = (file: string) =>
    path.join(root, "../../docs/src/content/docs/design/themes", file);

  const docsKit = (file: string) =>
    path.join(root, "../docs-kit/src/blume/themes", file);

  const output = (file: string, contents: string): Output => [file, contents];

  // A dashboard card's tokens, following Home Assistant's theme with this
  // theme's light roles where the dashboard sets none
  const homeAssistant = themes.find((theme) => theme.id === "home-assistant");

  if (homeAssistant?.modes.light === undefined) {
    return yield* new TokensError({
      message: "themes/home-assistant.json is missing, or has no light mode",
    });
  }

  const hostCss = homeAssistantHostCss(
    homeAssistant.style,
    homeAssistant.modes.light,
  );

  return [
    ...themes.flatMap((theme) =>
      theme.optional
        ? []
        : [
            output(docs(`${theme.id}.mdx`), themePage(theme)),
            output(docsKit(`${theme.id}.css`), blumeTheme(theme)),
          ],
    ),
    output(docsKit("all.css"), blumeThemes(themes)),
    output(docs("optional.mdx"), optionalPage(themes)),
    ...Object.entries(files).map(([file, contents]) =>
      output(generated(file), contents),
    ),
    output(generated("home-assistant.css"), hostCss),
    output(generated("home-assistant.ts"), homeAssistantHostModule(hostCss)),
    output(docs("contrast.md"), contrastPage(themes)),
  ];
});

const gen = Command.make(
  "gen",
  {
    check: Flag.Boolean("check").pipe(
      Flag.withDescription("Fail when a generated file is out of date"),
      Flag.withDefault(false),
    ),
  },
  Effect.fn("gen")(function* ({ check: checkOnly }) {
    const fs = yield* FileSystem.FileSystem;
    const path = yield* Path.Path;
    const root = yield* packageRoot;
    const files = yield* outputs(yield* loadThemes());
    const stale: string[] = [];

    for (const [file, contents] of files) {
      const current = (yield* fs.exists(file))
        ? yield* fs.readFileString(file)
        : "";

      if (current === contents) continue;

      stale.push(path.relative(root, file));

      if (!checkOnly) {
        yield* fs.makeDirectory(path.dirname(file), { recursive: true });
        yield* fs.writeFileString(file, contents);
      }
    }

    if (checkOnly && stale.length > 0) {
      return yield* new TokensError({
        message: `Out of date, run mise run gen: ${stale.join(", ")}`,
      });
    }

    yield* Console.log(
      stale.length === 0
        ? "Generated files are up to date"
        : `${checkOnly ? "Stale" : "Wrote"} ${stale.join(", ")}`,
    );
  }),
).pipe(
  Command.withDescription("Generate every target from the theme documents"),
);

const contrast = Command.make(
  "contrast",
  {},
  Effect.fn("contrast")(function* () {
    const { themes } = yield* loadThemes();

    const results = themes.flatMap((theme) =>
      check(theme).map((result) => ({ ...result, optional: theme.optional })),
    );

    const misses = results.filter((result) => !result.passes);
    const failing = misses.filter((result) => !result.optional);

    for (const miss of failing) {
      yield* Console.log(
        `✗ ${miss.theme} ${miss.mode} ${miss.role}: ${miss.ratio.toFixed(2)} < ${miss.target}`,
      );
    }

    yield* Console.log(
      `Core themes: ${failing.length === 0 ? "every role meets its target" : `${failing.length} misses`}. Optional themes: ${misses.length - failing.length} below target, reported in the docs.`,
    );

    if (failing.length > 0) {
      return yield* new TokensError({
        message: `${failing.length} core theme roles miss their contrast target`,
      });
    }
  }),
).pipe(
  Command.withDescription("Check every core theme meets its contrast targets"),
);

Command.make("tokens").pipe(
  Command.withSubcommands([gen, contrast]),
  Command.run({ version: "0.0.0" }),
  Effect.provide(NodeServices.layer),
  NodeRuntime.runMain,
);
