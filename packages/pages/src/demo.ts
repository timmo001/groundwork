/**
 * Makes a demo's video: records its web page or terminal, draws its words, writes
 * the Bloodshot project, checks it, renders, checks the clip, and writes the
 * clip, captions, poster, contact sheet and manifest entry.
 *
 * @module
 */
import { copyFile, mkdir, mkdtemp, rename, rm, stat } from "node:fs/promises";
import { dirname, join, relative, resolve } from "node:path";
import { fileURLToPath } from "node:url";

import { bloodshotVersion, findBloodshot, tryBloodshot } from "./bloodshot.ts";
import {
  highlightRing,
  keyCaps,
  openCards,
  pointerArrow,
  pressRing,
  words,
  type Card,
  type CardSpec,
} from "./demo-cards.ts";
import {
  checkClip,
  checkProject,
  checkTakes,
  type Report,
} from "./demo-check.ts";
import { parseDemo, type Demo } from "./demo-file.ts";
import { terminalFont } from "./demo-font.ts";
import type { DemoEntry } from "./demo-manifest.ts";
import {
  address,
  inputHashes,
  readManifest,
  repositoryRoot,
  sha,
  slugOf,
  transcript,
  vtt,
  writeEntry,
} from "./demo-outputs.ts";
import { buildProject, stage } from "./demo-project.ts";
import { recordDemo, type Recording, type Take } from "./demo-record.ts";
import { recordFootage } from "./demo-recording.ts";
import {
  afterStop,
  hold,
  interrupted,
  must,
  run,
  stopAll,
  stopOnSignals,
} from "./demo-run.ts";
import { checkSound, prepareSound } from "./demo-sound.ts";
import { findTermctrl, recordTerminal } from "./demo-terminal.ts";
import { launchVideoBrowser } from "./video-browser.ts";

const cardSpecs = (demo: Demo, takes: readonly Take[]): CardSpec[] => {
  const specs: CardSpec[] = [
    {
      id: "title",
      ...stage,
      html: [
        words(demo.title, "name"),
        demo.tagline === undefined ? "" : words(demo.tagline, "tagline"),
        demo.note === undefined ? "" : words(demo.note, "note"),
      ].join(""),
    },
    { id: "pointer", html: pointerArrow },
    { id: "press", html: pressRing },
  ];

  if (demo.end.length > 0) {
    specs.push({
      id: "end",
      ...stage,
      html: [
        words(demo.title, "name"),
        ...demo.end.map((line, index) =>
          words(line, index === 0 ? "tagline" : "note"),
        ),
      ].join(""),
    });
  }

  for (const step of demo.steps) {
    if (step.caption === undefined) continue;

    specs.push({
      id: `caption.${step.id}`,
      html: words(step.caption, "caption"),
    });
  }

  for (const [name, view] of Object.entries(
    demo.source === "web" ? demo.views : {},
  )) {
    if (view.label !== undefined) {
      specs.push({ id: `label.${name}`, html: words(view.label, "label") });
    }
  }

  const keys = new Set(
    takes.flatMap((take) =>
      take.steps.flatMap((step) => step.keys.map((press) => press.key)),
    ),
  );

  for (const key of keys) {
    specs.push({ id: `key.${key}`, html: keyCaps(key) });
  }

  for (const take of takes) {
    for (const step of take.steps) {
      if (step.highlight === undefined) continue;

      specs.push({
        id: `highlight.${step.id}`,
        html: highlightRing,
        width: step.highlight.width + 44,
        height: step.highlight.height + 44,
      });
    }
  }

  return specs;
};

const assertClean = (report: Report, what: string) => {
  for (const warning of report.warnings) console.warn(`Warning: ${warning}`);

  if (report.problems.length > 0) {
    throw new Error(
      `${what} failed its checks:\n${report.problems.map((p) => `- ${p}`).join("\n")}`,
    );
  }
};

/** Where the theme's fonts are: the demo's project, or else this package. */
const fontsFrom = (folders: readonly string[]) => {
  const found = folders.find((folder) => {
    try {
      Bun.resolveSync("@fontsource-variable/mona-sans/package.json", folder);

      return true;
    } catch {
      return false;
    }
  });

  return found ?? fileURLToPath(new URL(".", import.meta.url));
};

const checkBrowser = async () => {
  const browser = await launchVideoBrowser(undefined, "recording a demo", [], {
    demo: true,
  });

  await browser.close();
};

export interface MakeDemoOptions {
  /** The demo file. */
  readonly file: string;
  /** The address the files will be served from. */
  readonly base?: string | undefined;
}

export interface MadeDemo {
  readonly slug: string;
  readonly entry: DemoEntry;
  /** The files to upload. */
  readonly files: readonly string[];
  readonly sheet: string;
  readonly manifest: string;
  /** Addresses outside the site that the page tried to reach. */
  readonly blocked: readonly string[];
  readonly timings: Readonly<Record<string, number>>;
}

/** A run's own folder, and where it's kept if the run fails. */
interface Folders {
  readonly parts: string;
  readonly kept: string;
}

const build = async (
  options: MakeDemoOptions,
  opened: (folders: Folders) => void,
): Promise<MadeDemo> => {
  const file = resolve(options.file);
  const slug = slugOf(file);
  const text = await Bun.file(file).text();
  const demo = parseDemo(text);
  const root = repositoryRoot(file);
  const hash = await inputHashes(root, file, text, demo);
  const folder = dirname(file);
  const out = join(folder, ".out");
  const runs = join(out, "runs");

  const timings: Record<string, number> = {};
  let from = performance.now();

  const timed = (name: string) => {
    timings[name] = (performance.now() - from) / 1000;
    from = performance.now();
    console.log(`${name}: ${timings[name].toFixed(1)} s`);
  };

  await mkdir(runs, { recursive: true });
  await Bun.write(join(out, ".gitignore"), "*\n");
  // Older versions worked in `parts/<slug>` and could leave it behind.
  await rm(join(out, "parts"), { recursive: true, force: true });

  // A folder of this run's own, so two at once leave each other's files alone.
  const parts = await mkdtemp(join(runs, `${slug}-`));

  opened({ parts, kept: join(out, "failed", slug) });

  const bloodshot = await findBloodshot();

  await tryBloodshot(bloodshot, parts);
  await checkBrowser();

  if (demo.source === "recording") {
    console.warn(
      "Nothing hides names in footage Groundwork didn't record: look at every frame on the contact sheet before you publish it.",
    );
  }

  const failure = join(out, `${slug}-failed.png`);

  await rm(failure, { force: true });

  /** The page the words are drawn on, which also reads the theme. */
  const openDrawer = async (folders: readonly string[]) => {
    const browser = await launchVideoBrowser(
      undefined,
      "drawing a demo's words",
      [],
      { demo: true },
    );

    const release = hold(() => browser.close());

    const close = async () => {
      await browser.close();
      release();
    };

    try {
      const drawer = await openCards(browser, {
        theme: demo.theme,
        mode: demo.mode,
        project: fontsFrom(folders),
        dir: parts,
      });

      return { ...drawer, close };
    } catch (error) {
      await close();

      throw error;
    }
  };

  let takes: readonly Take[];
  let blocked: readonly string[] = [];
  let drawer: Awaited<ReturnType<typeof openDrawer>> | undefined;
  const cards = new Map<string, Card>();
  let colors: { background: string; border: string };

  try {
    if (demo.source === "terminal") {
      const termctrl = await findTermctrl();

      // The terminal is recorded in the theme's colors, so they're read first.
      drawer = await openDrawer([root]);

      const font = drawer.theme.fonts[1] ?? "";

      const env = await terminalFont(font, parts);

      takes = [
        await recordTerminal(demo, {
          root,
          parts,
          failure,
          termctrl,
          colors: drawer.theme.terminal,
          font,
          env,
        }),
      ];
    } else if (demo.source === "recording") {
      takes = [await recordFootage(demo, { root, parts })];
    } else {
      if (demo.site.build !== undefined) {
        console.log(`site: build: ${demo.site.build}`);

        const built = await run(["sh", "-c", demo.site.build], {
          cwd: root,
          echo: true,
        });

        if (built.code !== 0) {
          throw new Error(`site: build: "${demo.site.build}" failed`);
        }

        timed("build");
      }

      const site = resolve(root, demo.site.dir);

      if (!(await stat(site).catch(() => undefined))?.isDirectory()) {
        throw new Error(`site: dir: there's no folder at ${demo.site.dir}`);
      }

      const recording: Recording = await recordDemo(demo, {
        site,
        parts,
        failure,
      });

      ({ takes, blocked } = recording);
    }

    timed("record");

    if (blocked.length > 0) {
      console.warn(
        `The page tried to reach outside its site, and was blocked:\n${blocked.map((url) => `- ${url}`).join("\n")}`,
      );
    }

    await Bun.write(
      join(parts, "markers.json"),
      JSON.stringify(takes, null, 2),
    );

    drawer ??= await openDrawer(
      demo.source === "web" ? [resolve(root, demo.site.dir), root] : [root],
    );
    colors = drawer.theme;

    for (const spec of cardSpecs(demo, takes)) {
      cards.set(spec.id, await drawer.draw(spec));
    }

    timed("draw");
  } finally {
    await drawer?.close();
  }

  const built = buildProject(demo, takes, cards, colors);
  const project = join(parts, "project.json");
  const rendered = join(parts, "rendered.mp4");

  await Bun.write(project, JSON.stringify(built.project, null, 2));

  const report = checkProject(built, cards.values());

  assertClean(
    { ...report, problems: [...checkTakes(takes), ...report.problems] },
    "The project",
  );

  const bloodshotRun = (...args: string[]) =>
    must(`bloodshot ${bloodshotVersion}, ${args.slice(0, 2).join(" ")},`, [
      bloodshot,
      ...args,
    ]);

  await bloodshotRun("project", "validate", project, "--preflight");
  await bloodshotRun("project", "render", project, "-o", rendered, "--replace");
  timed("render");

  const clip = join(parts, "clip.mp4");

  const length =
    Math.max(...built.project.clips.map((c) => c.at + c.duration)) / 30;

  // The index goes first, so a page can seek before it has the whole file.
  const sounds =
    demo.sound === undefined
      ? ["-i", rendered, "-map", "0:v", "-c", "copy"]
      : [
          "-i",
          rendered,
          "-i",
          await prepareSound(join(root, demo.sound), length, parts),
          "-map",
          "0:v",
          "-map",
          "1:a",
          "-c:v",
          "copy",
          "-c:a",
          "aac",
          "-b:a",
          "192k",
        ];

  await must("Putting the clip together", [
    "ffmpeg",
    "-v",
    "error",
    "-y",
    ...sounds,
    "-movflags",
    "+faststart",
    clip,
  ]);

  const sheet = join(out, `${slug}-sheet.png`);

  await bloodshotRun(
    "sheet",
    "--in",
    clip,
    "--every",
    // Footage from elsewhere has every frame's names still in it.
    demo.source === "recording" ? "0.5s" : "2s",
    "--cols",
    "4",
    "--tile-w",
    "480",
    "--labels",
    "--out",
    sheet,
  );

  const checked = await checkClip(bloodshot, clip);
  const heard = demo.sound === undefined ? undefined : await checkSound(clip);

  if (heard !== undefined) {
    console.log(`sound: ${heard.loudness} LUFS, peak ${heard.peak} dB`);
  }

  assertClean(
    {
      warnings: checked.warnings,
      problems: [...checked.problems, ...(heard?.problems ?? [])],
    },
    `The clip (see ${relative(process.cwd(), sheet)})`,
  );

  const poster = join(parts, "poster.webp");

  await must("Taking the poster", [
    "ffmpeg",
    "-v",
    "error",
    "-y",
    "-ss",
    (built.ends.get(demo.poster) ?? 0).toFixed(3),
    "-i",
    clip,
    "-frames:v",
    "1",
    "-quality",
    "90",
    poster,
  ]);

  const captions = join(parts, "captions.vtt");

  await Bun.write(captions, vtt(built.captions));

  // One name for the three, new whenever any of them differs.
  const stem = `${slug}-${sha(
    (
      await Promise.all(
        [clip, captions, poster].map(async (each) =>
          sha(await Bun.file(each).bytes()),
        ),
      )
    ).join(" "),
  )}`;

  const files = [
    [clip, `${stem}.mp4`],
    [captions, `${stem}.vtt`],
    [poster, `${stem}.webp`],
  ] as const;

  for (const [source, name] of files) await copyFile(source, join(out, name));

  const before = (await readManifest(folder)).demos[slug];

  // Left out, the address stays where the last clip was said to be.
  const base =
    options.base ?? before?.src.slice(0, before.src.lastIndexOf("/") + 1) ?? "";

  const listed: DemoEntry = {
    src: address(base, `${stem}.mp4`),
    poster: address(base, `${stem}.webp`),
    captions: address(base, `${stem}.vtt`),
    ...stage,
    title: demo.title,
    transcript: transcript(built.captions),
    length: Math.round(length * 10) / 10,
    size: Bun.file(clip).size,
    made: new Date().toISOString(),
    hash,
  };

  const entry: DemoEntry = /^(https?:)?\/\//.test(base)
    ? { ...listed, crossorigin: "anonymous" }
    : listed;

  await writeEntry(folder, slug, entry);
  timed("check and write");

  return {
    slug,
    entry,
    files: files.map(([, name]) => join(out, name)),
    sheet,
    manifest: join(folder, "manifest.json"),
    blocked,
    timings,
  };
};

export const makeDemo = async (options: MakeDemoOptions): Promise<MadeDemo> => {
  stopOnSignals();

  let folders: Folders | undefined;
  let failed = false;

  /** The run's folder goes, or is moved to be looked into. */
  const tidy = async ({ parts, kept }: Folders) => {
    const remove = () => rm(kept, { recursive: true, force: true });

    if (!failed) return await rm(parts, { recursive: true, force: true });

    await mkdir(dirname(kept), { recursive: true });
    await remove();
    // Another run of this demo may have failed just now; the last one wins.
    await rename(parts, kept).catch(async () => {
      await remove();
      await rename(parts, kept);
    });
  };

  try {
    const made = await build(options, (opened) => {
      folders = opened;
      afterStop(() => tidy(opened));
    });

    if (folders !== undefined) {
      await rm(folders.kept, { recursive: true, force: true });
    }

    return made;
  } catch (error) {
    // Ctrl+C keeps nothing, and neither does a run that never got a folder.
    if (folders === undefined || interrupted()) throw error;

    failed = true;

    const said = error instanceof Error ? error.message : String(error);
    const { parts, kept } = folders;

    throw new Error(
      `${said.replaceAll(parts, kept)}\nThe run's files are kept in ${relative(process.cwd(), kept)}`,
      { cause: error },
    );
  } finally {
    // After Ctrl+C this waits on the same stop, so the exit comes first.
    await stopAll();
  }
};
