#!/usr/bin/env bun
/**
 * `groundwork-pages`: makes Groundwork pages from the command line, the way
 * an agent works. `new` copies a template, `build` puts Groundwork inside a
 * page so it's one file, `render` turns data into a page and its Inbox
 * message, and `check` lists what the Inbox would block. Run it with
 * `bunx @timmo001/groundwork-pages`, which keeps it in Bun's cache.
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
import { raw } from "./html.ts";
import { renderMessage } from "./message.ts";
import { page, type PageKind } from "./page.ts";

const templates = ["report", "mockup", "plan", "explainer"] as const;

const pageKinds: readonly PageKind[] = [
  "report",
  "findings",
  "review",
  "plan",
  "explainer",
  "mockup",
];

const usage = `Usage:
  groundwork-pages new <report|mockup|plan|explainer> <folder>
  groundwork-pages build <page.html|page.ts> [-o out.html]
  groundwork-pages render <data.json> [-o out.html] [--message out.md]
  groundwork-pages check <page.html>`;

/** Kinds of page that start at their header, with no app bar. */
const withoutAppBar = (kind: PageKind) => kind === "mockup" || kind === "plan";

const isLocal = (src: string) =>
  !/^(?:[a-z][a-z0-9+.-]*:|\/\/|#)/i.test(src.trim()) && src.trim() !== "";

const fail = (message: string) => {
  console.error(message);
  process.exit(1);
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
    help: { type: "boolean", short: "h" },
  },
});

const [command, first, second] = positionals;

const outputFor = (input: string) =>
  values.out ?? join(dirname(input), `${basename(input, extname(input))}.html`);

if (values.help === true || command === undefined) {
  console.log(usage);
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
} else if (command === "render") {
  await render(first, outputFor(first), values.message);
} else if (command === "check") {
  report(first, checkPage(await Bun.file(first).text()));
} else {
  fail(usage);
}
