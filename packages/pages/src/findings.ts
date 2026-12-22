/**
 * The findings page: research written as Markdown, built into one Groundwork
 * page. The title and intro come first (with a legend for the tags), then
 * the summary as the top alert that links to every section, each section
 * linking back, the gaps as headed blocks and the sources as folds with
 * their tag as a chip. `groundwork-pages findings` runs it; see the findings
 * template for the shape of the Markdown.
 *
 * @module
 */
import {
  alert,
  backTo,
  chip,
  diagram,
  expansion,
  heading,
  list,
  paragraph,
  pointsTo,
  section,
  stats,
  type Tone,
} from "./blocks.ts";
import { escape, raw, type Content } from "./html.ts";
import type { LinkPreview } from "./link-preview.ts";
import {
  markdownRenderer,
  parseMarkdown,
  plainMarkdown,
  safeHref,
  type MarkdownBlock,
} from "./markdown.ts";
import { page, type PageAssets } from "./page.ts";
import { table } from "./table.ts";

/** How a finding was established, and the tone its chip takes. */
export const findingTags: ReadonlyMap<string, Tone> = new Map([
  ["documented", "info"],
  ["template", "accent"],
  ["maintainer practice", "warning"],
  ["one-off", "neutral"],
  ["implemented", "success"],
  ["measured", "info"],
  ["opinion", "neutral"],
  ["secondary", "warning"],
]);

export interface FindingsOptions extends LinkPreview {
  /** The page's script and themes, from `assets`. */
  readonly assets: PageAssets;
  /** The date chip under the title. Defaults to today. */
  readonly date?: string | undefined;
  /** The tags a code span may name, with their tones. Defaults to `findingTags`. */
  readonly tags?: ReadonlyMap<string, Tone> | undefined;
  /** Told about something in the Markdown that the page can't show as written. */
  readonly warn?: ((message: string) => void) | undefined;
}

interface Part {
  title: string;
  blocks: MarkdownBlock[];
}

const slug = (text: string) =>
  plainMarkdown(text)
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

const gaps = /^gaps\b/i;
const tagColumn = /^tags?$/i;
const trailingTags = /^(.*?)\s+\(((?:`[^`]+`)(?:, `[^`]+`)*)\)$/;
const onlyLink = /^\[([^\]]+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)$/;
const anyLink = /\[[^\]]+\]\((?:[^()\s]|\([^()\s]*\))+\)/;
const descriptionLimit = 300;

/** Text cut to `limit` at a word, with an ellipsis, or whole when it fits. */
const shortened = (text: string, limit: number) => {
  if (text.length <= limit) return text;

  const cut = text.slice(0, limit);
  const space = cut.lastIndexOf(" ");

  return `${(space > 0 ? cut.slice(0, space) : cut).replace(/[\s,.;:]+$/, "")}…`;
};

/**
 * Builds a findings page from Markdown: `# Title`, an intro, a `## Summary`
 * that opens with a list, any other `##` sections, `## Gaps` with numbered
 * items and `## Sources` with a `###` group each. An optional `## Stats`
 * section of `- Label: value` items becomes a strip of tiles under the
 * summary. Throws when there's no title or the summary doesn't open with a
 * list.
 */
export const findingsPage = (source: string, options: FindingsOptions) => {
  const md = markdownRenderer(options.tags ?? findingTags);
  const blocks = parseMarkdown(source);
  const intro: MarkdownBlock[] = [];
  const parts: Part[] = [];
  let title: string | undefined;

  for (const block of blocks) {
    if (block.type === "h" && block.level === 1 && title === undefined) {
      title = block.text;
    } else if (block.type === "h" && block.level === 2) {
      parts.push({ title: block.text, blocks: [] });
    } else if (parts.length === 0) {
      intro.push(block);
    } else {
      parts.at(-1)?.blocks.push(block);
    }
  }

  if (title === undefined) throw new Error('Needs a "# Title" heading');

  const named = (name: string) =>
    parts.find((part) => plainMarkdown(part.title).toLowerCase() === name);

  const summary = named("summary");

  if (summary?.blocks[0]?.type !== "list") {
    throw new Error('Needs a "## Summary" section that opens with a list');
  }

  const statsPart = named("stats");
  const sourcesPart = named("sources");
  const body = parts.filter((part) => part !== summary && part !== statsPart);

  const ids = new Set(["summary"]);
  const idOf = new Map<Part, string>();

  for (const [index, part] of body.entries()) {
    const base = slug(part.title) || `section-${index + 1}`;
    let id = base;

    for (let n = 2; ids.has(id); n++) id = `${base}-${n}`;

    ids.add(id);
    idOf.set(part, id);
  }

  const rawInline = (text: string) => raw(md.inline(text));

  const tagCell = (text: string) => {
    const names = plainMarkdown(text)
      .split(",")
      .map((name) => name.trim())
      .filter((name) => name !== "");

    return {
      value: names.join(", "),
      chips: names.map((name) => ({ text: name, tone: md.tone(name) })),
    };
  };

  // A cell shows one link, for the whole cell: it can't link part of its text
  const plainCell = (text: string) => {
    const link = onlyLink.exec(text.trim());
    const href = link === null ? undefined : safeHref(link[2] ?? "");

    if (link === null && anyLink.test(text)) {
      options.warn?.(
        `Table cell "${plainMarkdown(text)}" has a link among other text, which a table cell can't show: only a cell that is just a link keeps it. Make the cell the link, or put the link in the text around the table.`,
      );
    }

    return href === undefined
      ? plainMarkdown(text)
      : { text: plainMarkdown(link?.[1] ?? ""), href };
  };

  const renderTable = (
    block: Extract<MarkdownBlock, { type: "table" }>,
    label: string,
  ) => {
    const tags = block.header.findIndex((cell) =>
      tagColumn.test(plainMarkdown(cell)),
    );

    // Only the column with the longest text takes the spare width, so the
    // short ones keep theirs rather than all of them sharing it
    const longest = (index: number) =>
      Math.max(
        0,
        ...block.rows.map((row) => plainMarkdown(row[index] ?? "").length),
      );

    const wide = block.header
      .map((_cell, index) => index)
      .filter((index) => index !== tags)
      .reduce<number | undefined>(
        (best, index) =>
          best === undefined || longest(index) > longest(best) ? index : best,
        undefined,
      );

    return table({
      label,
      search: "never",
      columns: block.header.map((cell, index) =>
        index === wide
          ? { id: `c${index}`, header: plainMarkdown(cell), wide: true }
          : { id: `c${index}`, header: plainMarkdown(cell) },
      ),
      rows: block.rows.map((row) =>
        Object.fromEntries(
          block.header.map((_cell, index) => [
            `c${index}`,
            index === tags
              ? tagCell(row[index] ?? "")
              : plainCell(row[index] ?? ""),
          ]),
        ),
      ),
    });
  };

  const renderBlock = (block: MarkdownBlock, under: string): Content => {
    switch (block.type) {
      case "h":
        return heading(rawInline(block.text));
      case "p":
        return paragraph(rawInline(block.text));
      case "list":
        return raw(md.list(block.items));
      case "table":
        return renderTable(block, plainMarkdown(under));
      case "fence":
        return block.lang === "mermaid"
          ? [
              raw("<!-- prettier-ignore -->\n"),
              diagram({
                mermaid: block.text,
                label: `Diagram: ${plainMarkdown(under)}`,
              }),
            ]
          : raw(`<pre><code>${escape(block.text)}</code></pre>`);
    }
  };

  const gapContent = (part: Part): Content =>
    part.blocks.map((block): Content => {
      if (block.type !== "list") return renderBlock(block, part.title);

      return block.items.map((item, index) => [
        heading(rawInline(`${index + 1}. ${item.text}`)),
        item.children.length > 0 ? raw(md.list(item.children)) : "",
        item.trailing.map((line) => paragraph(rawInline(line))),
      ]);
    });

  const sourceContent = (part: Part): Content => {
    const groups: Part[] = [];
    const loose: MarkdownBlock[] = [];

    for (const block of part.blocks) {
      if (block.type === "h") groups.push({ title: block.text, blocks: [] });
      else if (groups.length === 0) loose.push(block);
      else groups.at(-1)?.blocks.push(block);
    }

    return [
      loose.map((block) => renderBlock(block, part.title)),
      groups.map((group) => {
        const match = trailingTags.exec(group.title);

        const tags = [...(match?.[2] ?? "").matchAll(/`([^`]+)`/g)].map(
          (tag) => tag[1] ?? "",
        );

        return expansion(
          {
            heading: plainMarkdown(match?.[1] ?? group.title),
            aside:
              tags.length === 0
                ? undefined
                : tags.map((tag) => raw(md.chip(tag))),
          },
          group.blocks.map((block) => renderBlock(block, group.title)),
        );
      }),
    ];
  };

  const sectionContent = (part: Part): Content => {
    const content =
      part === sourcesPart
        ? sourceContent(part)
        : gaps.test(plainMarkdown(part.title))
          ? gapContent(part)
          : part.blocks.map((block) => renderBlock(block, part.title));

    return section(
      { id: idOf.get(part), title: plainMarkdown(part.title) },
      content,
      backTo("#summary"),
    );
  };

  const statTiles = (part: Part) =>
    part.blocks.flatMap((block) =>
      block.type !== "list"
        ? []
        : block.items.map((item) => {
            const text = plainMarkdown(item.text);
            const colon = text.indexOf(":");

            if (colon < 1) {
              throw new Error(
                `Stats items read "- Label: value", got "${text}"`,
              );
            }

            return {
              label: text.slice(0, colon).trim(),
              value: text.slice(colon + 1).trim(),
            };
          }),
    );

  const firstParagraph = intro.find((block) => block.type === "p");
  const pageTitle = plainMarkdown(title);
  const tiles = statsPart === undefined ? [] : statTiles(statsPart);

  const introText =
    firstParagraph?.type === "p"
      ? plainMarkdown(firstParagraph.text)
      : pageTitle;

  const description = shortened(introText, descriptionLimit);

  // The header shows the first paragraph, so it's only drawn below when the
  // header cuts it short
  const inHeader = description === introText ? firstParagraph : undefined;

  return page({
    kind: "findings",
    title: pageTitle,
    description,
    assets: options.assets,
    url: options.url,
    image: options.image,
    imageAlt: options.imageAlt,
    imageSize: options.imageSize,
    siteName: options.siteName,
    meta: [chip(options.date ?? new Date().toISOString().slice(0, 10))],
    body: [
      intro.flatMap((block) =>
        block === inHeader ? [] : [renderBlock(block, pageTitle)],
      ),
      alert(
        { tone: "info", heading: "Summary", id: "summary" },
        summary.blocks.map((block) => renderBlock(block, "Summary")),
      ),
      tiles.length === 0 ? "" : stats(tiles),
      list(
        body.map((part) =>
          pointsTo(`#${idOf.get(part)}`, plainMarkdown(part.title)),
        ),
      ),
      body.map(sectionContent),
    ],
  });
};
