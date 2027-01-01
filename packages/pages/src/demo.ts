/**
 * Makes a demo's video: records it, draws its words, writes the Bloodshot
 * project, checks it, renders, checks the clip and makes its contact sheet.
 *
 * @module
 */
import { mkdir } from "node:fs/promises";
import { join, resolve } from "node:path";

import { findBloodshot } from "./bloodshot.ts";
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
import { checkClip, checkProject, type Report } from "./demo-check.ts";
import { parseDemo, type Demo } from "./demo-file.ts";
import { buildProject, stage } from "./demo-project.ts";
import { recordDemo, type Take } from "./demo-record.ts";
import { launchVideoBrowser } from "./video-browser.ts";

const cardSpecs = (demo: Demo, takes: readonly Take[]): CardSpec[] => {
  const specs: CardSpec[] = [
    {
      id: "title",
      ...stage,
      html: [
        words(demo.title, "name"),
        words(demo.tagline, "tagline"),
        demo.note === undefined ? "" : words(demo.note, "note"),
      ].join(""),
    },
    {
      id: "end",
      ...stage,
      html: [
        words(demo.title, "name"),
        ...demo.end.map((line, index) =>
          words(line, index === 0 ? "tagline" : "note"),
        ),
      ].join(""),
    },
    { id: "pointer", html: pointerArrow },
    { id: "press", html: pressRing },
  ];

  for (const step of demo.steps) {
    specs.push({
      id: `caption.${step.id}`,
      html: words(step.caption, "caption"),
    });
  }

  for (const [name, view] of Object.entries(demo.views)) {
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

const run = async (command: readonly string[]) => {
  const child = Bun.spawn([...command], {
    stdout: "inherit",
    stderr: "inherit",
  });

  if ((await child.exited) !== 0) {
    throw new Error(`${command.slice(0, 3).join(" ")} failed`);
  }
};

const assertClean = (report: Report, what: string) => {
  for (const warning of report.warnings) console.warn(`Warning: ${warning}`);

  if (report.problems.length > 0) {
    throw new Error(
      `${what} failed its checks:\n${report.problems.map((p) => `- ${p}`).join("\n")}`,
    );
  }
};

export interface MakeDemoOptions {
  /** The demo file. */
  readonly file: string;
  /** The folder of the built site or demo to record. */
  readonly build: string;
  readonly out: string;
  /** A sound file to play under the clip; silent without one. */
  readonly music?: string | undefined;
}

export const makeDemo = async (options: MakeDemoOptions) => {
  const demo = parseDemo(await Bun.file(options.file).text());
  const bloodshot = await findBloodshot();
  const out = resolve(options.out);
  const build = resolve(options.build);
  const parts = join(out, "parts");

  await mkdir(parts, { recursive: true });

  const timings: Record<string, number> = {};
  let from = performance.now();

  const timed = (name: string) => {
    timings[name] = (performance.now() - from) / 1000;
    from = performance.now();
  };

  const browser = await launchVideoBrowser(undefined, "recording a demo");
  const cards = new Map<string, Card>();
  let takes: Take[];
  let colors: { background: string; border: string };

  try {
    takes = await recordDemo(browser, demo, build, parts);
    timed("record");

    const drawer = await openCards(browser, {
      theme: demo.theme ?? "glazing",
      mode: demo.mode ?? "dark",
      project: build,
      dir: parts,
    });

    colors = drawer.theme;

    for (const spec of cardSpecs(demo, takes)) {
      cards.set(spec.id, await drawer.draw(spec));
    }

    await drawer.close();
    timed("draw");
  } finally {
    await browser.close();
  }

  await Bun.write(join(out, "markers.json"), JSON.stringify(takes, null, 2));

  /** Renders one project of this take and checks what comes out. */
  const render = async (name: string, music?: string) => {
    const built = buildProject(demo, takes, cards, colors, music);
    const project = join(out, `${name}.json`);
    const video = join(out, `${name}.mp4`);

    await Bun.write(project, JSON.stringify(built.project, null, 2));

    assertClean(checkProject(built, cards.values()), "The project");
    await run([bloodshot, "project", "validate", project, "--preflight"]);
    await run([
      bloodshot,
      "project",
      "render",
      project,
      "-o",
      video,
      "--replace",
    ]);
    timed(`render ${name}`);
    assertClean(await checkClip(bloodshot, video), "The clip");
    await run([
      bloodshot,
      "sheet",
      "--in",
      video,
      "--every",
      "2s",
      "--cols",
      "4",
      "--tile-w",
      "480",
      "--labels",
      "--out",
      join(out, `${name}-sheet.png`),
    ]);
    timed(`check ${name}`);

    return video;
  };

  // Silent, and the same take again with the music under it if there is one.
  const videos = [await render("silent")];

  if (options.music !== undefined) {
    videos.push(await render("music", resolve(options.music)));
  }

  return { videos, timings };
};
