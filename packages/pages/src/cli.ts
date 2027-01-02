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
import { renderPreview } from "./preview-card.ts";
import { parseVideoMode, videoModes, type VideoMode } from "./video-sweep.ts";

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
  groundwork-pages video new <folder> [--kind technical|release]
  groundwork-pages video perform <shot-list.json|yaml> [-o dir] [options]
  groundwork-pages video cut <take-dir> [options]
  groundwork-pages video check <page.html> [-o dir] [--size 1920x1080] [--theme id] [--mode dark|darker|light] [--data file.json]
  groundwork-pages video render <page.html> -o <out.mp4> [--fps 60] [--size 1920x1080] [--theme id] [--mode dark|darker|light] [--data file.json]
  groundwork-pages demo <docs/demos/slug.demo.yml> [--base <address>]
  groundwork-pages demo check [folder]
  groundwork-pages demo new <slug> [terminal|recording]

Link options set the page's link preview (Open Graph and Twitter tags, from
its title and description): --url <address> where it's published, --image
<address> for the card image, --image-alt <text> and --site-name <name>
(default Groundwork). Addresses must be absolute http or https. "build" takes
them for an HTML source; a page.ts passes them to page() itself. "preview"
draws the 1200x630 card to use as that image; it needs Chromium.

Video sizes: 1920x1080 (landscape, 16:9, the default), 1080x1350 (portrait,
4:5) and 1080x1920 (vertical, 9:16), by name or as <width>x<height>.
Video needs Bun on PATH, Chromium and ffmpeg. Run "video perform --help" for
performed walkthrough options (Linux/Hyprland, gpu-screen-recorder, auto-editor).
"demo" makes a captioned video of a web page or a terminal from a file; it needs
Chromium, ffmpeg, Vulkan and Bloodshot, a terminal demo also termctrl, and
--base sets where its files will be served.`;

const videoPerformUsage = `Usage:
  groundwork-pages video perform <shot-list.json|yaml> [-o dir] [options]
  groundwork-pages video cut <take-dir> [options]

Records one steady-frame-rate take on Linux/Hyprland with gpu-screen-recorder
(cursor hidden), logs pointer, clicks, scrolls and privacy-filtered keys, cuts
still stretches and silence with auto-editor, maps the events onto the cut,
scaffolds a Groundwork video page, and runs video check for a contact sheet.

Options:
  -o, --out <dir>          Output folder (default: ./take)
  --kind <technical|release>
                           Flat clip (technical, default) or framed window (release)
  --monitor <name>         Hyprland monitor to record (default: focused)
  --region <WxH+X+Y>       Logical desktop region to record (keeps notifications out)
  --fps <number>           Capture frame rate (default: 60)
  --size <WxH|name>        Stage size (default: 1920x1080)
  --theme <id>             Groundwork theme id (default: glazing)
  --mode <dark|darker|light>
                           Color mode (default: dark)
  --audio <source>         Optional gpu-screen-recorder audio input (silent by default)
  --keys <shortcuts|all|none>
                           Key logging mode (default: shortcuts; plain typing is never logged)
  --prompt <auto|notify|terminal|none>
                           How shot-list steps are shown during the take (default: auto)
  --duration <seconds>     Stop automatically after N seconds (for scripted takes)
  --margin <len>           auto-editor margin around motion/speech (default: 0.35s,0.35s)
  --threshold <number>     auto-editor motion threshold (default: 0.015)

Controls while recording:
  Enter / Space / n        Advance to the next step (stops after the last step)
  q / Ctrl+C               Stop recording and run cut + video check

Requirements (Linux/Hyprland):
  gpu-screen-recorder, auto-editor (mise use --global github:WyattBlue/auto-editor@latest),
  ffmpeg/ffprobe, Chromium, and membership in the "input" group for clicks/keys.`;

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
    kind: { type: "string" },
    data: { type: "string" },
    frames: { type: "string" },
    monitor: { type: "string" },
    region: { type: "string" },
    audio: { type: "string" },
    base: { type: "string" },
    keys: { type: "string" },
    prompt: { type: "string" },
    duration: { type: "string" },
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

const parseMode = (raw: string | undefined): VideoMode | undefined => {
  if (raw === undefined) return undefined;

  const mode = parseVideoMode(raw);

  if (mode !== undefined) return mode;

  fail(`Invalid --mode "${raw}": expected ${videoModes.join(", ")}`);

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

const videoKinds = ["technical", "release"] as const;
const keyLogModes = ["shortcuts", "all", "none"] as const;
const promptModes = ["auto", "notify", "terminal", "none"] as const;

const runVideo = async (
  subcommand: string | undefined,
  target: string | undefined,
) => {
  if (subcommand === "perform" || subcommand === "cut") {
    if (values.help === true) {
      console.log(videoPerformUsage);

      return;
    }

    if (target === undefined) return fail(videoPerformUsage);

    const kind =
      values.kind === undefined
        ? undefined
        : videoKinds.find((one) => one === values.kind);

    if (values.kind !== undefined && kind === undefined) {
      return fail(
        `Invalid --kind "${values.kind}": expected technical or release`,
      );
    }

    const mode = parseMode(values.mode);

    const threshold =
      values.threshold === undefined ? undefined : Number(values.threshold);

    if (
      threshold !== undefined &&
      (!Number.isFinite(threshold) || threshold <= 0 || threshold > 1)
    ) {
      return fail(
        `Invalid --threshold "${values.threshold}": expected a number between 0 and 1`,
      );
    }

    const { cutPerformTake, performVideo } = await import("./video-perform.ts");

    if (subcommand === "cut") {
      const result = await cutPerformTake({
        takeDir: target,
        kind,
        size: values.size,
        theme: values.theme,
        mode,
        margin: values.margin,
        threshold,
      });

      for (const warning of result.warnings) {
        console.warn(`${result.outDir}: ${warning}`);
      }

      for (const warning of result.check.warnings) {
        console.warn(
          `${result.pagePath}${warning.frame ? ` [${warning.frame}]` : ""}: ${warning.message}`,
        );
      }

      for (const error of result.check.errors) {
        console.error(
          `${result.pagePath}${error.frame ? ` [${error.frame}]` : ""}: ${error.message}`,
        );
      }

      console.log(
        `Cut ${result.rawDuration.toFixed(2)}s -> ${result.cutDuration.toFixed(2)}s (${result.segments.length} segment${result.segments.length === 1 ? "" : "s"}, ${result.waypointsCount} waypoints, ${result.keyCuesCount} key cues, ${result.captionCuesCount} captions). Page: ${result.pagePath}. Contact sheet: ${result.check.contactSheetPath}`,
      );

      if (result.check.errors.length > 0) process.exitCode = 1;

      return;
    }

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

    if (
      duration !== undefined &&
      (!Number.isFinite(duration) || duration <= 0)
    ) {
      return fail(
        `Invalid --duration "${values.duration}": expected a positive number of seconds`,
      );
    }

    const result = await performVideo({
      shotListPath: target,
      outDir: values.out ?? "./take",
      kind,
      monitor: values.monitor,
      region: values.region,
      fps,
      size: values.size,
      theme: values.theme,
      mode,
      audio: values.audio,
      keys,
      prompt,
      duration,
      margin: values.margin,
      threshold,
    });

    for (const warning of result.warnings) {
      console.warn(`${result.outDir}: ${warning}`);
    }

    for (const warning of result.check.warnings) {
      console.warn(
        `${result.pagePath}${warning.frame ? ` [${warning.frame}]` : ""}: ${warning.message}`,
      );
    }

    for (const error of result.check.errors) {
      console.error(
        `${result.pagePath}${error.frame ? ` [${error.frame}]` : ""}: ${error.message}`,
      );
    }

    console.log(
      `Performed take: ${result.rawDuration.toFixed(2)}s -> ${result.cutDuration.toFixed(2)}s (${result.segments.length} segment${result.segments.length === 1 ? "" : "s"}, ${result.waypointsCount} waypoints, ${result.keyCuesCount} key cues, ${result.captionCuesCount} captions). Page: ${result.pagePath}. Contact sheet: ${result.check.contactSheetPath}`,
    );

    if (result.check.errors.length > 0) process.exitCode = 1;

    return;
  }

  if (subcommand === "new") {
    if (target === undefined) return fail(usage);

    const kind = videoKinds.find((one) => one === (values.kind ?? "technical"));

    if (kind === undefined) {
      return fail(
        `Invalid --kind "${values.kind}": expected technical or release`,
      );
    }

    const from = new URL(`../templates/video-${kind}/`, import.meta.url);

    await mkdir(target, { recursive: true });

    for (const name of await readdir(fileURLToPath(from))) {
      const dest = join(target, name);

      if (await Bun.file(dest).exists()) {
        return fail(`${dest} already exists: pick an empty folder`);
      }

      await Bun.write(dest, Bun.file(new URL(name, from)));
    }

    const entry = join(target, "page.html");

    console.log(
      `Wrote the ${kind} video template to ${target}. Edit it, then run: groundwork-pages video check ${entry}`,
    );

    return;
  }

  if (target === undefined) return fail(usage);

  const { parseSize } = await import("./video-sweep.ts");

  const htmlSource = await Bun.file(target).text();

  // The page's own stage size, unless --size says otherwise
  const stageTag = /<gw-video-stage\b[^>]*>/i.exec(htmlSource)?.[0] ?? "";
  const stageWidth = /\bwidth="(\d+)"/.exec(stageTag)?.[1];
  const stageHeight = /\bheight="(\d+)"/.exec(stageTag)?.[1];

  const size =
    values.size !== undefined
      ? parseSize(values.size)
      : stageWidth !== undefined && stageHeight !== undefined
        ? parseSize(`${stageWidth}x${stageHeight}`)
        : { width: 1920, height: 1080 };

  const mode = parseMode(values.mode);
  const baseDir = dirname(resolve(target));

  const data =
    values.data === undefined
      ? undefined
      : JSON.parse(await Bun.file(values.data).text());

  if (subcommand === "check") {
    const { checkVideoPage } = await import("./video-check.ts");

    const outDir =
      values.out ??
      join(dirname(target), `${basename(target, extname(target))}-frames`);

    const result = await checkVideoPage({
      html: htmlSource,
      baseDir,
      outDir,
      size,
      theme: values.theme,
      mode,
      data,
    });

    for (const warning of result.warnings) {
      console.warn(
        `${target}${warning.frame ? ` [${warning.frame}]` : ""}: ${warning.message}`,
      );
    }

    for (const error of result.errors) {
      console.error(
        `${target}${error.frame ? ` [${error.frame}]` : ""}: ${error.message}`,
      );
    }

    console.log(
      `Checked ${result.frames.length} key frames (${result.duration.toFixed(2)}s @ ${size.width}x${size.height}). Contact sheet: ${result.contactSheetPath}`,
    );

    if (result.errors.length > 0) process.exitCode = 1;

    return;
  }

  if (subcommand === "render") {
    if (values.out === undefined) {
      return fail("groundwork-pages video render requires -o <out.mp4>");
    }

    const fps = values.fps === undefined ? 60 : Number(values.fps);
    const { renderVideoPage } = await import("./video-render.ts");

    const result = await renderVideoPage({
      html: htmlSource,
      baseDir,
      outPath: values.out,
      framesDir: values.frames,
      fps,
      size,
      theme: values.theme,
      mode,
      data,
      onProgress(frame, total) {
        if (frame === 1 || frame === total || frame % 60 === 0) {
          console.log(`Captured ${frame}/${total} frames...`);
        }
      },
    });

    for (const warning of result.warnings) {
      console.warn(`${result.outPath}: ${warning}`);
    }

    const kb = (result.bytes / 1024).toFixed(0);

    console.log(
      `Wrote ${result.outPath} (${result.frames} frames, ${result.duration.toFixed(2)}s @ ${result.fps} fps, ${result.size.width}x${result.size.height}, ${kb} KB). Contact sheet: ${result.check.contactSheetPath}`,
    );

    return;
  }

  fail(usage);
};

if (
  values.help === true &&
  !(command === "video" && (first === "perform" || first === "cut"))
) {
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
