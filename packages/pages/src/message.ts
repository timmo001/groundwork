/**
 * A page's Inbox message, in the shape Groundwork's message standard sets:
 * the outcome as the first line, a colored box only when something landed
 * or something is wrong, tables for numbers and facts, and every section
 * after the first folded away. See the Messages page of the Groundwork docs.
 *
 * @module
 */
import type { Block, PageData } from "./data.ts";

const escapeMarkdown = (text: string) =>
  text.replace(/([[\]\\*_`|<>])/g, "\\$1");

const row = (cells: readonly string[]) =>
  `| ${cells.map((cell) => escapeMarkdown(cell)).join(" | ")} |`;

const markdownTable = (
  header: readonly string[],
  rows: readonly (readonly string[])[],
) => [row(header), row(header.map(() => "---")), ...rows.map(row)];

const blockLines = (block: Block): readonly string[] => {
  switch (block.kind) {
    case "paragraph":
      return [escapeMarkdown(block.text)];
    case "alert":
      return [
        block.heading === undefined
          ? escapeMarkdown(block.text)
          : `**${escapeMarkdown(block.heading)}:** ${escapeMarkdown(block.text)}`,
      ];
    case "stats":
      return markdownTable(
        block.items.map((item) => item.label),
        [block.items.map((item) => item.value)],
      );
    case "facts":
      return markdownTable(
        ["", ""],
        block.items.map((item) => [item.label, item.value]),
      );
    case "list":
      return block.items.map((item, index) =>
        block.ordered === true
          ? `${index + 1}. ${escapeMarkdown(item)}`
          : `- ${escapeMarkdown(item)}`,
      );
    case "table":
      return markdownTable(block.columns, block.rows);
    case "steps":
      return block.items.map(
        (item) =>
          `- ${escapeMarkdown(item.label)} (${item.state.replace("-", " ")})`,
      );
    case "picture":
      return [`![${escapeMarkdown(block.alt)}](${block.src})`];
    case "diagram":
      return ["```mermaid", block.mermaid, "```"];
  }
};

const boxKind = {
  success: "success",
  warning: "warning",
  danger: "danger",
} as const;

/** The link to the attached page, in words that fit its kind. */
const attachmentWords = {
  report: "The whole report",
  findings: "All the findings",
  review: "The whole review",
  plan: "The whole plan",
  explainer: "The whole explainer",
  mockup: "The mockup",
} as const;

/**
 * Writes the Inbox message for a page's data. `attachment` names the page
 * file, linked at the end so the person can open the whole page.
 */
export const renderMessage = (data: PageData, attachment?: string) => {
  const lines: string[] = [];

  if (data.tone === undefined) {
    lines.push(escapeMarkdown(data.outcome));
  } else {
    lines.push(`:::${boxKind[data.tone]}`, escapeMarkdown(data.outcome), ":::");
  }

  data.sections.forEach((part, index) => {
    const body = part.blocks.flatMap((block) => [...blockLines(block), ""]);

    if (index === 0 && part.fold !== true) {
      lines.push("", ...body);
    } else {
      lines.push(
        "",
        "<details>",
        `<summary>${escapeMarkdown(part.title)}</summary>`,
        "",
        ...body,
        "</details>",
      );
    }
  });

  if (attachment !== undefined) {
    lines.push(
      "",
      `[${attachmentWords[data.kind ?? "report"]}](${attachment})`,
    );
  }

  return `${lines
    .join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim()}\n`;
};
