/**
 * Looks a demo up by name in the docs folder's `demos/manifest.json`, which
 * `groundwork-pages demo` writes.
 *
 * @module
 */
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";

/** What `<DemoVideo>` takes from a demo's entry. Nothing else in it is read. */
export interface Demo {
  readonly src: string;
  readonly poster: string;
  readonly captions: string;
  readonly width: number;
  readonly height: number;
  readonly title: string;
  readonly crossorigin?: "anonymous" | "use-credentials";
  /** The captions as a Markdown list. */
  readonly transcript: string;
}

const texts = ["src", "poster", "captions", "title", "transcript"] as const;
const sizes = ["width", "height"] as const;

interface Manifest {
  readonly demos?: Readonly<Record<string, Partial<Demo>>>;
}

const missingFields = (entry: Partial<Demo>) => [
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the file is whatever was written to it
  ...texts.filter((field) => typeof entry[field] !== "string"),
  // oxlint-disable-next-line anti-slop/no-runtime-typeof -- as above
  ...sizes.filter((field) => typeof entry[field] !== "number"),
];

const complete = (entry: Partial<Demo>): entry is Demo =>
  missingFields(entry).length === 0;

const read = (file: string, name: string): Manifest => {
  if (!existsSync(file))
    throw new Error(
      `<DemoVideo demo="${name}">: there's no demo called "${name}", because there's no ${file}. \`groundwork-pages demo\` writes it.`,
    );

  try {
    const manifest: Manifest | null = JSON.parse(readFileSync(file, "utf8"));

    return manifest ?? {};
  } catch (error) {
    throw new Error(
      `<DemoVideo demo="${name}">: can't read ${file}. ${String(error)}`,
      { cause: error },
    );
  }
};

/**
 * Read the demo called `name`. Blume runs from the docs folder, so that's
 * where the manifest is looked for, and it's read each time so `blume dev`
 * sees a change. Throws when the file, the name or a field is missing.
 */
export const readDemo = (name: string): Demo => {
  const file = join(process.cwd(), "demos", "manifest.json");
  const demos = read(file, name).demos ?? {};

  if (!Object.hasOwn(demos, name)) {
    const names = Object.keys(demos).join(", ");

    throw new Error(
      `<DemoVideo demo="${name}">: there's no demo called "${name}" in ${file}. It has ${names || "no demos"}.`,
    );
  }

  const entry = demos[name] ?? {};

  if (!complete(entry)) {
    throw new Error(
      `<DemoVideo demo="${name}">: the demo "${name}" in ${file} is missing ${missingFields(entry).join(", ")}.`,
    );
  }

  const {
    src,
    poster,
    captions,
    width,
    height,
    title,
    transcript,
    crossorigin,
  } = entry;

  return {
    src,
    poster,
    captions,
    width,
    height,
    title,
    transcript,
    ...(crossorigin !== undefined && { crossorigin }),
  };
};

/**
 * A transcript's Markdown list as the text of each item. Captions are plain
 * text, so only the backslash escapes are undone.
 */
export const transcriptItems = (transcript: string): string[] =>
  transcript
    .split(/^- /m)
    .map((item) => item.trim().replace(/\\([!-/:-@[-`{-~])/g, "$1"))
    .filter(Boolean);
