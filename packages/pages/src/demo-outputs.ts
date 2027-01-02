/**
 * What a demo leaves behind besides its clip: the captions and transcript,
 * the manifest, and the hashes that say when a clip is out of date.
 *
 * @module
 */
import { existsSync, statSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

import { parseDemo, type Demo } from "./demo-file.ts";
import {
  decodeDemoManifest,
  type DemoEntry,
  type DemoManifest,
} from "./demo-manifest.ts";

const suffix = ".demo.yml";

/** One caption, from and to in the clip's seconds. */
export interface Cue {
  readonly from: number;
  readonly to: number;
  readonly text: string;
}

const time = (seconds: number) => {
  const millis = Math.round(seconds * 1000);

  const pad = (value: number, length = 2) =>
    String(value).padStart(length, "0");

  return `${pad(Math.floor(millis / 3_600_000))}:${pad(Math.floor(millis / 60_000) % 60)}:${pad(Math.floor(millis / 1000) % 60)}.${pad(millis % 1000, 3)}`;
};

export const vtt = (cues: readonly Cue[]) =>
  `${[
    "WEBVTT",
    ...cues.map(
      (cue) =>
        `${time(cue.from)} --> ${time(cue.to)}\n${cue.text
          .replaceAll("&", "&amp;")
          .replaceAll("<", "&lt;")
          .replaceAll(">", "&gt;")
          .replace(/\s+/g, " ")}`,
    ),
  ].join("\n\n")}\n`;

/** One caption as plain Markdown text, on one line and never a list itself. */
const listText = (text: string) =>
  text
    .replace(/\s+/g, " ")
    .trim()
    .replace(/[\\`*_[\]<>]/g, "\\$&")
    .replace(/^[-+#]/, "\\$&")
    .replace(/^(\d+)([.)])/, "$1\\$2");

/** The captions as a Markdown list, a caption held across views said once. */
export const transcript = (cues: readonly Cue[]) =>
  cues
    .flatMap((cue, index) =>
      cue.text === cues[index - 1]?.text ? [] : [`- ${listText(cue.text)}`],
    )
    .join("\n");

/** A name that's safe in an address as it is. */
export const slugOf = (file: string) => {
  const name = basename(file);

  const slug = name.endsWith(suffix) ? name.slice(0, -suffix.length) : "";

  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug)) {
    throw new Error(
      `A demo file is <slug>${suffix}, its slug in lowercase letters, digits and hyphens; not ${name}`,
    );
  }

  return slug;
};

/** The nearest folder with `.git`, this one or above it. */
const repositoryOf = (path: string) => {
  let folder = resolve(path);

  while (!existsSync(join(folder, ".git"))) {
    if (dirname(folder) === folder) {
      throw new Error(`${path} isn't in a Git repository`);
    }

    folder = dirname(folder);
  }

  return folder;
};

/** The folder with `.git` above the demo file, which its paths start from. */
export const repositoryRoot = (file: string) => repositoryOf(dirname(file));

/** Where a repository's demo files are, asked from anywhere inside it. */
export const demosFolder = (from: string) =>
  join(repositoryOf(from), "docs", "demos");

export const sha = (data: string | Uint8Array) =>
  new Bun.CryptoHasher("sha256").update(data).digest("hex").slice(0, 12);

/** Git's own files, what recording writes and what's installed. */
const unwatched = new Set([".git", ".out", "node_modules"]);

const watched = async (
  root: string,
  patterns: readonly string[],
  manifest: string,
) => {
  const files = new Set<string>();

  for (const pattern of patterns) {
    const path = join(root, pattern);

    const glob = new Bun.Glob(
      existsSync(path) && statSync(path).isDirectory()
        ? `${pattern.replace(/\/+$/, "")}/**/*`
        : pattern,
    );

    let found = 0;

    for await (const file of glob.scan({
      cwd: root,
      dot: true,
      onlyFiles: true,
    })) {
      if (file.split("/").some((part) => unwatched.has(part))) continue;

      found++;

      // Recording writes the manifest, so it would never be up to date.
      if (join(root, file) !== manifest) files.add(file);
    }

    if (found === 0) throw new Error(`watch: nothing matches ${pattern}`);
  }

  const lines = await Promise.all(
    [...files]
      .toSorted()
      .map(
        async (file) =>
          `${file} ${sha(await Bun.file(join(root, file)).bytes())}`,
      ),
  );

  return sha(lines.join("\n"));
};

/** The hash of a file the demo names in `field`. */
const named = async (root: string, field: string, path: string) => {
  const file = Bun.file(resolve(root, path));

  if (!(await file.exists())) {
    throw new Error(`${field}: there's no file at ${path}`);
  }

  return sha(await file.bytes());
};

/**
 * The files a take folder is read from: `marks.json` and the clip beside it,
 * or what `video perform` leaves.
 */
export const takeFiles = async (folder: string, field: string) => {
  const has = (name: string) => Bun.file(join(folder, name)).exists();

  if (await has("marks.json")) {
    const [clip, second] = (
      await Array.fromAsync(new Bun.Glob("clip.*").scan({ cwd: folder }))
    ).toSorted();

    if (clip === undefined || second !== undefined) {
      throw new Error(
        `${field}: ${folder} needs one clip beside marks.json, named clip with any extension, such as clip.mp4; it has ${clip === undefined ? "none" : "more than one"}`,
      );
    }

    return { perform: false, clip, files: ["marks.json", clip] };
  }

  const perform = ["events.jsonl", "take.json", "raw.mp4"];

  if ((await Promise.all(perform.map(has))).every(Boolean)) {
    return { perform: true, clip: "raw.mp4", files: perform };
  }

  throw new Error(
    `${field}: there's no marks.json in ${folder}, and it isn't a video perform take (${perform.join(", ")})`,
  );
};

/** The hashes of the demo file and what it's made from. */
export const inputHashes = async (
  root: string,
  file: string,
  text: string,
  demo: Demo,
): Promise<DemoEntry["hash"]> => {
  let hash: DemoEntry["hash"] = { demo: sha(text) };

  if (demo.sound !== undefined) {
    hash = { ...hash, sound: await named(root, "sound", demo.sound) };
  }

  if (demo.source === "terminal" && demo.terminal.setup !== undefined) {
    const { setup } = demo.terminal;

    hash = { ...hash, setup: await named(root, "terminal: setup", setup) };
  }

  if (demo.source === "recording" && "make" in demo.recording) {
    const { make } = demo.recording;

    hash = { ...hash, make: await named(root, "recording: make", make) };
  }

  if (demo.source === "recording" && "take" in demo.recording) {
    const field = "recording: take";
    const folder = resolve(root, demo.recording.take);

    if (!existsSync(folder)) {
      throw new Error(`${field}: there's no folder at ${demo.recording.take}`);
    }

    const lines = await Promise.all(
      (await takeFiles(folder, field)).files.map(
        async (name) => `${name} ${await named(folder, field, name)}`,
      ),
    );

    hash = { ...hash, take: sha(lines.join("\n")) };
  }

  if (demo.watch.length > 0) {
    const manifest = resolve(dirname(file), "manifest.json");

    hash = { ...hash, watch: await watched(root, demo.watch, manifest) };
  }

  return hash;
};

export const readManifest = async (folder: string): Promise<DemoManifest> => {
  const file = Bun.file(join(folder, "manifest.json"));

  return (await file.exists())
    ? decodeDemoManifest(await file.json())
    : { demos: {} };
};

export const writeEntry = async (
  folder: string,
  slug: string,
  entry: DemoEntry,
) => {
  const { demos } = await readManifest(folder);

  const sorted = Object.fromEntries(
    Object.entries({ ...demos, [slug]: entry }).toSorted(([a], [b]) =>
      a.localeCompare(b),
    ),
  );

  await Bun.write(
    join(folder, "manifest.json"),
    `${JSON.stringify({ demos: sorted }, null, 2)}\n`,
  );
};

/** The address a file is served from; without a base, its name alone. */
export const address = (base: string, name: string) =>
  base === "" ? name : `${base.replace(/\/*$/, "/")}${name}`;

/** Every clip in a folder that's out of date, and why, without recording. */
export const outOfDate = async (folder: string) => {
  const { demos } = await readManifest(folder);
  const stale = new Map<string, string[]>();
  const found = new Set<string>();

  for await (const name of new Bun.Glob(`*${suffix}`).scan({ cwd: folder })) {
    const file = join(folder, name);
    const reasons: string[] = [];
    let slug = name.slice(0, -suffix.length);

    try {
      slug = slugOf(file);
      found.add(slug);

      const text = await Bun.file(file).text();
      const demo = parseDemo(text);
      const entry = demos[slug];

      if (entry === undefined) {
        reasons.push("it isn't in the manifest, so no clip was made");
      } else {
        const now = await inputHashes(repositoryRoot(file), file, text, demo);

        if (now.demo !== entry.hash.demo) {
          reasons.push("the demo file changed");
        }

        if (now.sound !== entry.hash.sound) reasons.push("its sound changed");

        if (now.setup !== entry.hash.setup) {
          reasons.push("its setup script changed");
        }

        if (now.make !== entry.hash.make) {
          reasons.push("its make script changed");
        }

        if (now.take !== entry.hash.take) reasons.push("its take changed");

        if (now.watch !== entry.hash.watch) {
          reasons.push("a file it watches changed");
        }
      }
    } catch (error) {
      reasons.push(error instanceof Error ? error.message : String(error));
    }

    if (reasons.length > 0) stale.set(slug, reasons);
  }

  for (const slug of Object.keys(demos)) {
    if (!found.has(slug)) {
      stale.set(slug, ["it's in the manifest, but has no demo file"]);
    }
  }

  return { checked: found.size, stale };
};
