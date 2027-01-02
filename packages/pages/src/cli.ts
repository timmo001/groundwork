#!/usr/bin/env bun
/**
 * `groundwork-pages`: makes Groundwork pages from the command line, the way
 * an agent works. `new` copies a template, `build` puts Groundwork inside a
 * page so it's one file, `findings` builds a findings page from Markdown,
 * `render` turns data into a page and its Inbox message, `preview` draws a
 * page's link preview card, and `check` lists what the Inbox would block.
 * Run it with `bunx @timmo001/groundwork-pages`, which keeps it in Bun's cache.
 *
 * @module
 */
import { mkdir, readdir } from "node:fs/promises";
import { basename, dirname, extname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { parseArgs } from "node:util";

import { assets } from "./assets.ts";
import { alert, chip, paragraph } from "./blocks.ts";
import { checkPage, type PageProblems } from "./check.ts";
import { decodePageData, sectionsContent, type PageData } from "./data.ts";
import { embed, pictureType } from "./files.ts";
import { findingsPage } from "./findings.ts";
import { raw } from "./html.ts";
import { absoluteUrl } from "./link-preview.ts";
import { renderMessage } from "./message.ts";
import { page, type PageKind } from "./page.ts";
import {
  colorModes,
  parseColorMode,
  renderPreview,
  type ColorMode,
} from "./preview-card.ts";

const templates = [
  "report",
  "findings",
  "mockup",
  "plan",
  "explainer",
] as const;

const pageKinds: readonly PageKind[] = [
  "report",
  "findings",
  "review",
  "plan",
  "explainer",
  "mockup",
];

const usage = `Usage:
  groundwork-pages new <report|findings|mockup|plan|explainer> <folder>
  groundwork-pages build <page.html|page.ts> [-o out.html] [link options]
  groundwork-pages findings <findings.md> [-o out.html] [link options]
  groundwork-pages render <data.json> [-o out.html] [--message out.md] [link options]
  groundwork-pages check <page.html>
  groundwork-pages preview <page.html> [-o out.png] [--theme id] [--mode dark|darker|light] [--site-name name]
  groundwork-pages video perform <shot-list.json|yaml> [-o dir] [options]
  groundwork-pages demo <docs/demos/slug.demo.yml> [--base <address>]
  groundwork-pages demo check [folder]
  groundwork-pages demo new <slug> [terminal|recording]

Link options set the page's link preview (Open Graph and Twitter tags, from
its title and description): --url <address> where it's published, --image
<address> for the card image, --image-alt <text> and --site-name <name>
(default Groundwork). Addresses must be absolute http or https. "build" takes
them for an HTML source; a page.ts passes them to page() itself. "preview"
draws the 1200x630 card to use as that image; it needs Chromium.

"demo" makes a captioned video of a web page, a terminal or footage you
recorded, from a file; it needs Chromium, ffmpeg, Vulkan and Bloodshot, a
terminal demo also termctrl, and --base sets where its files will be served.
"video perform" records a Linux/Hyprland desktop as footage for a demo; run
"video perform --help" for its options.`;

const videoPerformUsage = `Usage:
  groundwork-pages video perform <shot-list.json|yaml> [-o dir] [options]

Records one steady-frame-rate take on Linux/Hyprland with gpu-screen-recorder
(cursor hidden), and logs pointer, clicks, scrolls and privacy-filtered keys.
It writes raw.mp4, events.jsonl and take.json, then says how to make a
"recording" demo of the take.

Options:
  -o, --out <dir>          Output folder (default: ./take)
  --monitor <name>         Hyprland monitor to record (default: focused)
  --region <WxH+X+Y>       Logical desktop region to record (keeps notifications out)
  --fps <number>           Capture frame rate (default: 60)
  --audio <source>         Optional gpu-screen-recorder audio input (silent by
                           default; a demo doesn't use it)
  --keys <shortcuts|all|none>
                           Key logging mode (default: shortcuts; plain typing is never logged)
  --prompt <auto|notify|terminal|none>
                           How shot-list steps are shown during the take (default: auto)
  --duration <seconds>     Stop automatically after N seconds (for scripted takes)

Controls while recording:
  Enter / Space / n        Advance to the next step (stops after the last step)
  q / Ctrl+C               Stop recording

Requirements (Linux/Hyprland):
  gpu-screen-recorder, and membership in the "input" group for clicks/keys.`;

const oldRenderer =
  "The old renderer is still in @timmo001/groundwork-pages@0.133.0.";

/** What replaced each video command that went with the old renderer. */
const removedVideoCommands = new Map([
  [
    "new",
    `"groundwork-pages demo new <slug> [terminal|recording]" starts a demo file.`,
  ],
  [
    "check",
    `"groundwork-pages demo <file>" checks a demo as it renders, and "groundwork-pages demo check" says which clips are out of date.`,
  ],
  [
    "render",
    `"groundwork-pages demo <docs/demos/slug.demo.yml>" renders a video from a demo file.`,
  ],
  [
    "cut",
    `"groundwork-pages demo" makes the video from a take as a "recording" demo. It doesn't cut still stretches.`,
  ],
]);

/** The `video perform` options only its cut and page read. */
const removedPerformOptions = [
  "kind",
  "size",
  "theme",
  "mode",
  "margin",
  "threshold",
] as const;

/** Kinds of page that start at their header, with no app bar. */
const withoutAppBar = (kind: PageKind) => kind === "mockup" || kind === "plan";

const isLocal = (src: string) =>
  !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src.trim()) && src.trim() !== "";

const fail = (message: string) => {
  console.error(message);
  process.exit(1);
};

/**
 * The link preview options: each flag, or what the data says. An address
 * that isn't absolute stops the command with what's wrong.
 */
const linkOptions = (data?: Partial<PageData>) => {
  const link = {
    url: values.url ?? data?.url,
    image: values.image ?? data?.image,
    imageAlt: values["image-alt"] ?? data?.imageAlt,
    siteName: values["site-name"] ?? data?.siteName,
  };

  try {
    if (link.url !== undefined) absoluteUrl("--url", link.url);

    if (link.image !== undefined) absoluteUrl("--image", link.image);
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }

  return link;
};

/** Prints what `check` found, and fails when the Inbox would block anything. */
const report = (path: string, problems: PageProblems) => {
  for (const warning of problems.warnings) console.warn(`${path}: ${warning}`);

  for (const error of problems.errors) console.error(`${path}: ${error}`);

  if (problems.errors.length > 0) process.exitCode = 1;
};

/** Embeds each local picture a page names, keyed by how the page names it. */
const embedAll = async (folder: string, sources: Iterable<string>) =>
  new Map(
    await Promise.all(
      [...new Set(sources)].flatMap((src) =>
        isLocal(src) && pictureType(src) !== undefined
          ? [(async () => [src, await embed(resolve(folder, src))] as const)()]
          : [],
      ),
    ),
  );

const newPage = async (
  kind: string | undefined,
  folder: string | undefined,
) => {
  const template = templates.find((name) => name === kind);

  if (template === undefined || folder === undefined) return fail(usage);

  const from = new URL(`../templates/${template}/`, import.meta.url);

  await mkdir(folder, { recursive: true });

  for (const name of await readdir(fileURLToPath(from))) {
    const target = join(folder, name);

    if (await Bun.file(target).exists()) {
      return fail(`${target} already exists: pick an empty folder`);
    }

    await Bun.write(target, Bun.file(new URL(name, from)));
  }

  if (template === "findings") {
    const entry = join(folder, "findings.md");

    console.log(
      `Wrote the findings template to ${folder}. Edit it, then run: groundwork-pages findings ${entry}`,
    );

    return;
  }

  const entry = join(folder, template === "report" ? "page.ts" : "page.html");

  console.log(
    `Wrote the ${template} template to ${folder}. Edit it, then run: groundwork-pages build ${entry}`,
  );
};

/** The page's own words and settings from its head, and its pictures. */
const readHead = (source: string) => {
  let title = "";
  let description: string | undefined;
  let kind: PageKind = "report";
  const pictures: string[] = [];

  new HTMLRewriter()
    .on("title", {
      text(chunk) {
        title += chunk.text;
      },
    })
    .on('meta[name="description"]', {
      element(element) {
        description = element.getAttribute("content") ?? undefined;
      },
    })
    .on('meta[name="groundwork-kind"]', {
      element(element) {
        const named = pageKinds.find(
          (one) => one === element.getAttribute("content"),
        );

        if (named !== undefined) kind = named;
      },
    })
    .on("img[src]", {
      element(element) {
        pictures.push(element.getAttribute("src") ?? "");
      },
    })
    .transform(source);

  return { title: title.trim(), description, kind, pictures };
};

const buildHtml = async (input: string, output: string) => {
  const source = await Bun.file(input).text();
  const head = readHead(source);
  const embedded = await embedAll(dirname(resolve(input)), head.pictures);

  const rewritten = new HTMLRewriter()
    .on("img[src]", {
      element(element) {
        const data = embedded.get(element.getAttribute("src") ?? "");

        if (data !== undefined) element.setAttribute("src", data);
      },
    })
    .transform(source);

  // The body's contents, or the whole file when it's only a fragment
  const body =
    /<body[^>]*>([\s\S]*)<\/body>/i.exec(rewritten)?.[1] ?? rewritten;

  const markup = page({
    title: head.title === "" ? basename(input, extname(input)) : head.title,
    description: head.description,
    kind: head.kind,
    appBar: !withoutAppBar(head.kind),
    body: raw(body),
    assets: await assets(),
    ...linkOptions(),
  });

  await Bun.write(output, markup);
  console.log(`Wrote ${output}`);
  report(output, checkPage(markup));
};

const buildScript = async (input: string, output: string) => {
  const run = Bun.spawnSync([process.execPath, "run", input, output], {
    stdio: ["inherit", "inherit", "inherit"],
  });

  if (!run.success) {
    process.exitCode = run.exitCode ?? 1;

    return;
  }

  if (await Bun.file(output).exists()) {
    report(output, checkPage(await Bun.file(output).text()));
  }
};

const buildFindings = async (input: string, output: string) => {
  let markup: string;

  try {
    markup = findingsPage(await Bun.file(input).text(), {
      assets: await assets(),
      warn: (message) => console.warn(`${input}: ${message}`),
      ...linkOptions(),
    });
  } catch (error) {
    return fail(
      `${input}: ${error instanceof Error ? error.message : String(error)}`,
    );
  }

  await Bun.write(output, markup);
  console.log(`Wrote ${output}`);
  report(output, checkPage(markup));
};

const picturesIn = (data: PageData) =>
  data.sections.flatMap((part) =>
    part.blocks.flatMap((block) =>
      block.kind === "picture" ? [block.src] : [],
    ),
  );

const render = async (input: string, output: string, messagePath?: string) => {
  const data = decodePageData(JSON.parse(await Bun.file(input).text()));
  const embedded = await embedAll(dirname(resolve(input)), picturesIn(data));
  const kind = data.kind ?? "report";

  const markup = page({
    title: data.title,
    description: data.description,
    kind,
    appBar: !withoutAppBar(kind),
    meta: data.meta?.map((item) => chip(item)),
    body: [
      data.tone === undefined
        ? paragraph(data.outcome)
        : alert({ tone: data.tone }, data.outcome),
      sectionsContent(data, (src) => embedded.get(src) ?? src),
    ],
    assets: await assets(),
    ...linkOptions(data),
  });

  await Bun.write(output, markup);
  console.log(`Wrote ${output}`);

  if (messagePath !== undefined) {
    await Bun.write(messagePath, renderMessage(data, basename(output)));
    console.log(`Wrote ${messagePath}`);
  }

  report(output, checkPage(markup));
};

const { positionals, values } = parseArgs({
  allowPositionals: true,
  options: {
    out: { type: "string", short: "o" },
    message: { type: "string" },
    fps: { type: "string" },
    size: { type: "string" },
    theme: { type: "string" },
    mode: { type: "string" },
    monitor: { type: "string" },
    region: { type: "string" },
    audio: { type: "string" },
    base: { type: "string" },
    keys: { type: "string" },
    prompt: { type: "string" },
    duration: { type: "string" },
    // Only read by removed video commands, which then say what replaced them
    kind: { type: "string" },
    data: { type: "string" },
    frames: { type: "string" },
    margin: { type: "string" },
    threshold: { type: "string" },
    url: { type: "string" },
    image: { type: "string" },
    "image-alt": { type: "string" },
    "site-name": { type: "string" },
    help: { type: "boolean", short: "h" },
  },
});

const [command, first, second] = positionals;

const outputFor = (input: string) =>
  values.out ?? join(dirname(input), `${basename(input, extname(input))}.html`);

const parseMode = (raw: string | undefined): ColorMode | undefined => {
  if (raw === undefined) return undefined;

  const mode = parseColorMode(raw);

  if (mode !== undefined) return mode;

  fail(`Invalid --mode "${raw}": expected ${colorModes.join(", ")}`);

  return undefined;
};

/** Draws the 1200x630 card for a built page as a PNG. */
const previewCard = async (input: string, output: string) => {
  const source = await Bun.file(input).text();
  const mode = parseMode(values.mode);

  try {
    await Bun.write(
      output,
      await renderPreview(source, {
        theme: values.theme,
        mode,
        siteName: values["site-name"],
      }),
    );
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }

  console.log(`Wrote ${output} (1200x630)`);
};

const keyLogModes = ["shortcuts", "all", "none"] as const;
const promptModes = ["auto", "notify", "terminal", "none"] as const;

const runVideo = async (
  subcommand: string | undefined,
  target: string | undefined,
) => {
  if (subcommand === undefined) {
    if (values.help !== true) return fail(videoPerformUsage);

    console.log(videoPerformUsage);

    return;
  }

  const removed = removedVideoCommands.get(subcommand);

  if (removed !== undefined) {
    return fail(
      `"video ${subcommand}" is gone with the old renderer. ${removed}\n${oldRenderer}`,
    );
  }

  if (subcommand !== "perform") return fail(usage);

  const option = removedPerformOptions.find(
    (name) => values[name] !== undefined,
  );

  if (option !== undefined) {
    return fail(
      `"video perform" no longer takes --${option}: it only records the take, and "groundwork-pages demo" makes the video from it.\n${oldRenderer}`,
    );
  }

  if (values.help === true) {
    console.log(videoPerformUsage);

    return;
  }

  if (target === undefined) return fail(videoPerformUsage);

  const keys =
    values.keys === undefined
      ? undefined
      : keyLogModes.find((one) => one === values.keys);

  if (values.keys !== undefined && keys === undefined) {
    return fail(
      `Invalid --keys "${values.keys}": expected ${keyLogModes.join(", ")}`,
    );
  }

  const prompt =
    values.prompt === undefined
      ? undefined
      : promptModes.find((one) => one === values.prompt);

  if (values.prompt !== undefined && prompt === undefined) {
    return fail(
      `Invalid --prompt "${values.prompt}": expected ${promptModes.join(", ")}`,
    );
  }

  const fps = values.fps === undefined ? undefined : Number(values.fps);

  if (fps !== undefined && (!Number.isFinite(fps) || fps < 1 || fps > 120)) {
    return fail(
      `Invalid --fps "${values.fps}": expected a number between 1 and 120`,
    );
  }

  const duration =
    values.duration === undefined ? undefined : Number(values.duration);

  if (duration !== undefined && (!Number.isFinite(duration) || duration <= 0)) {
    return fail(
      `Invalid --duration "${values.duration}": expected a positive number of seconds`,
    );
  }

  const { demoSteps, performVideo } = await import("./video-perform.ts");

  const result = await performVideo({
    shotListPath: target,
    outDir: values.out ?? "./take",
    monitor: values.monitor,
    region: values.region,
    fps,
    audio: values.audio,
    keys,
    prompt,
    duration,
  });

  console.log(
    `Performed take: ${result.duration.toFixed(2)}s, ${result.steps.length} step${result.steps.length === 1 ? "" : "s"}. Wrote raw.mp4, events.jsonl and take.json to ${result.outDir}\n\n${demoSteps(result.outDir, result.steps)}`,
  );
};

if (values.help === true && command !== "video") {
  console.log(usage);
} else if (command === undefined) {
  console.log(usage);
} else if (command === "video") {
  await runVideo(first, second);
} else if (command === "demo") {
  const { runDemo } = await import("./demo-cli.ts");

  try {
    await runDemo(positionals.slice(1), values.base);
  } catch (error) {
    fail(error instanceof Error ? error.message : String(error));
  }
} else if (command === "new") {
  await newPage(first, second);
} else if (first === undefined) {
  fail(usage);
} else if (command === "build") {
  if (extname(first) === ".ts") await buildScript(first, outputFor(first));
  else
    await buildHtml(
      first,
      values.out ?? outputFor(first).replace(/\.html$/, ".built.html"),
    );
} else if (command === "findings") {
  await buildFindings(first, outputFor(first));
} else if (command === "preview") {
  await previewCard(
    first,
    values.out ??
      join(dirname(first), `${basename(first, extname(first))}.png`),
  );
} else if (command === "render") {
  await render(first, outputFor(first), values.message);
} else if (command === "check") {
  report(first, checkPage(await Bun.file(first).text()));
} else {
  fail(usage);
}
