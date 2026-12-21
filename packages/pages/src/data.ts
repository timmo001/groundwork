/**
 * The data `groundwork-pages render` takes: one description of a page that
 * becomes both the page and its Inbox message, so the two never drift apart.
 * Agents and tools write it as JSON; `PageData` decodes it at the edge.
 *
 * @module
 */
import { Schema } from "effect";

import {
  alert,
  diagram,
  expansion,
  facts,
  list,
  paragraph,
  picture,
  section,
  stats,
  steps,
} from "./blocks.ts";
import { type Content } from "./html.ts";
import { table } from "./table.ts";

const ToneSchema = Schema.Literals([
  "neutral",
  "accent",
  "info",
  "success",
  "warning",
  "danger",
  "important",
]);

const ParagraphBlock = Schema.Struct({
  kind: Schema.Literal("paragraph"),
  text: Schema.String,
});

const AlertBlock = Schema.Struct({
  kind: Schema.Literal("alert"),
  tone: Schema.optionalKey(ToneSchema),
  heading: Schema.optionalKey(Schema.String),
  text: Schema.String,
});

const StatsBlock = Schema.Struct({
  kind: Schema.Literal("stats"),
  items: Schema.Array(
    Schema.Struct({
      label: Schema.String,
      value: Schema.String,
      tone: Schema.optionalKey(ToneSchema),
      delta: Schema.optionalKey(Schema.String),
    }),
  ),
});

const FactsBlock = Schema.Struct({
  kind: Schema.Literal("facts"),
  items: Schema.Array(
    Schema.Struct({ label: Schema.String, value: Schema.String }),
  ),
});

const ListBlock = Schema.Struct({
  kind: Schema.Literal("list"),
  items: Schema.Array(Schema.String),
  ordered: Schema.optionalKey(Schema.Boolean),
});

const TableBlock = Schema.Struct({
  kind: Schema.Literal("table"),
  label: Schema.String,
  columns: Schema.Array(Schema.String),
  rows: Schema.Array(Schema.Array(Schema.String)),
});

const StepsBlock = Schema.Struct({
  kind: Schema.Literal("steps"),
  items: Schema.Array(
    Schema.Struct({
      label: Schema.String,
      detail: Schema.optionalKey(Schema.String),
      state: Schema.Literals(["done", "doing", "todo", "needs-you", "dropped"]),
    }),
  ),
});

const PictureBlock = Schema.Struct({
  kind: Schema.Literal("picture"),
  /** A path beside the data file, or an address; `render` embeds local files. */
  src: Schema.String,
  alt: Schema.String,
  caption: Schema.optionalKey(Schema.String),
});

const DiagramBlock = Schema.Struct({
  kind: Schema.Literal("diagram"),
  mermaid: Schema.String,
  label: Schema.optionalKey(Schema.String),
});

/** One block of a section. */
export const Block = Schema.Union([
  ParagraphBlock,
  AlertBlock,
  StatsBlock,
  FactsBlock,
  ListBlock,
  TableBlock,
  StepsBlock,
  PictureBlock,
  DiagramBlock,
]);

export type Block = typeof Block.Type;

/** A titled part of the page; `fold` closes it until it's opened. */
export const PageSection = Schema.Struct({
  id: Schema.optionalKey(Schema.String),
  title: Schema.String,
  description: Schema.optionalKey(Schema.String),
  fold: Schema.optionalKey(Schema.Boolean),
  blocks: Schema.Array(Block),
});

export type PageSection = typeof PageSection.Type;

/**
 * A page and its message. `outcome` is the first line of both. `tone` is set
 * only when something landed or finished (`success`) or something is wrong
 * (`warning`, `danger`): it's the one colored box the message gets.
 */
export const PageData = Schema.Struct({
  kind: Schema.optionalKey(
    Schema.Literals([
      "report",
      "findings",
      "review",
      "plan",
      "explainer",
      "mockup",
    ]),
  ),
  title: Schema.String,
  description: Schema.optionalKey(Schema.String),
  meta: Schema.optionalKey(Schema.Array(Schema.String)),
  /** Where the page is published, absolute, for its link preview. */
  url: Schema.optionalKey(Schema.String),
  /** The link preview's image, an absolute address. */
  image: Schema.optionalKey(Schema.String),
  imageAlt: Schema.optionalKey(Schema.String),
  siteName: Schema.optionalKey(Schema.String),
  outcome: Schema.String,
  tone: Schema.optionalKey(Schema.Literals(["success", "warning", "danger"])),
  sections: Schema.Array(PageSection),
});

export type PageData = typeof PageData.Type;

/** Decodes a page's data, failing with what's wrong and where. */
export const decodePageData = Schema.decodeUnknownSync(PageData);

/**
 * Draws one block. `pictureSrc` turns a picture's `src` into what the page
 * shows, so `render` can embed local files first.
 */
export const blockContent = (
  block: Block,
  pictureSrc: (src: string) => string = (src) => src,
): Content => {
  switch (block.kind) {
    case "paragraph":
      return paragraph(block.text);
    case "alert":
      return alert({ tone: block.tone, heading: block.heading }, block.text);
    case "stats":
      return stats(block.items);
    case "facts":
      return facts(block.items);
    case "list":
      return list(block.items, { ordered: block.ordered === true });
    case "table":
      return table({
        label: block.label,
        columns: block.columns.map((header, index) => ({
          id: `c${index}`,
          header,
        })),
        rows: block.rows.map((row) =>
          Object.fromEntries(row.map((cell, index) => [`c${index}`, cell])),
        ),
      });
    case "steps":
      return steps(block.items);
    case "picture":
      return picture({
        src: pictureSrc(block.src),
        alt: block.alt,
        caption: block.caption,
      });
    case "diagram":
      return diagram({ mermaid: block.mermaid, label: block.label });
  }
};

/** Draws a page's sections: folded ones as expansions, the rest as sections. */
export const sectionsContent = (
  data: PageData,
  pictureSrc?: (src: string) => string,
): Content =>
  data.sections.map((part) => {
    const blocks = part.blocks.map((block) => blockContent(block, pictureSrc));

    return part.fold === true
      ? expansion(
          { heading: part.title, description: part.description, id: part.id },
          ...blocks,
        )
      : section(
          { id: part.id, title: part.title, description: part.description },
          ...blocks,
        );
  });
