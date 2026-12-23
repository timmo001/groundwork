/**
 * A small Markdown reader for pages written as text, such as findings: the
 * blocks it parses (headings, paragraphs, nested lists, tables, fences) and
 * the inline markup it renders (code, bold, emphasis, links). A code span
 * that names a known tag renders as a chip, and a parenthesis of tags after
 * a sentence renders as bare chips. Everything is escaped, and a link only
 * keeps its address when it's a web, mail, relative or in-page one.
 *
 * @module
 */
import { chip, type Tone } from "./blocks.ts";
import { escape } from "./html.ts";

/** A list item, with the lists nested under it and the paragraphs that follow them. */
export interface MarkdownItem {
  text: string;
  ordered: boolean;
  indent: number;
  col: number;
  children: MarkdownItem[];
  trailing: string[];
}

/** One block of a Markdown document. */
export type MarkdownBlock =
  | { type: "h"; level: number; text: string }
  | { type: "p"; text: string }
  | { type: "list"; items: MarkdownItem[] }
  | { type: "table"; header: string[]; rows: string[][] }
  | { type: "fence"; lang: string; text: string };

const marker = /^(\s*)([-*]|\d+\.)\s+(.*)$/;

const cells = (line: string) =>
  line
    .trim()
    .replace(/^\||\|$/g, "")
    .split(/(?<!\\)\|/)
    .map((cell) => cell.trim().replaceAll("\\|", "|"));

/** Reads Markdown into blocks. Lines that aren't one of the supported blocks are paragraphs. */
export const parseMarkdown = (source: string): MarkdownBlock[] => {
  const lines = source.replaceAll("\r\n", "\n").split("\n");
  const blocks: MarkdownBlock[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i] ?? "";

    if (line.trim() === "") {
      i++;
      continue;
    }

    const head = /^(#{1,6})\s+(.*?)\s*$/.exec(line);

    if (head) {
      blocks.push({
        type: "h",
        level: head[1]?.length ?? 1,
        text: head[2] ?? "",
      });
      i++;
      continue;
    }

    // The language is the first word after the marks, whatever follows it
    const fence = /^(`{3,})\s*([^\s`]*)[^`]*$/.exec(line);

    if (fence) {
      const body: string[] = [];
      const close = new RegExp(`^${fence[1]}\`*\\s*$`);

      i++;

      while (i < lines.length && !close.test(lines[i] ?? "")) {
        body.push(lines[i] ?? "");
        i++;
      }

      i++;
      blocks.push({
        type: "fence",
        lang: fence[2] ?? "",
        text: body.join("\n"),
      });
      continue;
    }

    if (line.startsWith("|")) {
      const rows: string[][] = [];

      while (i < lines.length && (lines[i] ?? "").startsWith("|")) {
        rows.push(cells(lines[i] ?? ""));
        i++;
      }

      // Without the line of dashes under the header, the second line is a row
      const under = rows[1]?.join("") ?? "";
      const ruled = under.includes("-") && /^[:-]+$/.test(under);

      blocks.push({
        type: "table",
        header: rows[0] ?? [],
        rows: rows.slice(ruled ? 2 : 1),
      });
      continue;
    }

    if (marker.test(line)) {
      const root: MarkdownItem[] = [];
      const stack: MarkdownItem[] = [];

      while (i < lines.length) {
        const current = lines[i] ?? "";

        if (current.trim() === "") {
          let j = i;

          while (j < lines.length && (lines[j] ?? "").trim() === "") j++;

          if (j < lines.length && marker.test(lines[j] ?? "")) {
            i = j;
            continue;
          }

          break;
        }

        const m = marker.exec(current);

        if (m) {
          const indent = (m[1] ?? "").length;
          const mark = m[2] ?? "-";

          const item: MarkdownItem = {
            text: m[3] ?? "",
            ordered: /\d/.test(mark),
            indent,
            col: indent + mark.length + 1,
            children: [],
            trailing: [],
          };

          while (stack.length > 0 && (stack.at(-1)?.indent ?? 0) >= indent)
            stack.pop();

          const parent = stack.at(-1);

          (parent === undefined ? root : parent.children).push(item);
          stack.push(item);
          i++;
          continue;
        }

        const indent = current.length - current.trimStart().length;

        if (indent === 0) break;

        const owner = [...stack].reverse().find((item) => item.col <= indent);

        if (owner === undefined) break;

        if (owner.children.length > 0) owner.trailing.push(current.trim());
        else owner.text += ` ${current.trim()}`;

        i++;
      }

      blocks.push({ type: "list", items: root });
      continue;
    }

    const para: string[] = [];

    // The first line is always taken, even one that looks like the start of
    // another block, since none of the ones above could read it
    do {
      para.push((lines[i] ?? "").trim());
      i++;
    } while (
      i < lines.length &&
      (lines[i] ?? "").trim() !== "" &&
      !/^(#{1,6}\s|```|\|)/.test(lines[i] ?? "") &&
      !marker.test(lines[i] ?? "")
    );

    blocks.push({ type: "p", text: para.join(" ") });
  }

  return blocks;
};

// Code, bold, a link, then emphasis with either mark. Bold and emphasis hug
// their text, so a sum such as `2 * 3 * 4` keeps its marks
const token =
  /`([^`]+)`|\*\*(?!\s)(.+?)(?<!\s)\*\*|\[((?:[^\][]|\[[^\]]*\])+)\]\(((?:[^()\s]|\([^()\s]*\))+)\)|\*(?!\s)([^*\n]+)(?<!\s)\*|(?<!\w)_(?!\s)((?:[^_\n]|(?<=\w)_(?=\w))+)(?<!\s)_(?!\w)/g;

/**
 * Inline Markdown as text: links, code, bold and emphasis marks removed, for
 * attributes and table cells. What's inside code stays as written.
 */
export const plainMarkdown = (text: string): string => {
  let out = "";
  let last = 0;

  for (const match of text.matchAll(token)) {
    out += text.slice(last, match.index);
    last = match.index + match[0].length;
    out +=
      match[1] ??
      plainMarkdown(match[2] ?? match[3] ?? match[5] ?? match[6] ?? "");
  }

  return out + text.slice(last);
};

/** A link's address when it's safe to follow: no scheme, or http, https or mailto. */
export const safeHref = (href: string) => {
  // Read the way a browser reads it, which skips control characters around a
  // scheme. A relative or in-page address takes the page's own
  const url = URL.parse(href, "https://page.invalid");

  return url !== null && ["http:", "https:", "mailto:"].includes(url.protocol)
    ? href.trim()
    : undefined;
};

const escapeRegExp = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

/** Markup for Markdown text and lists, drawing the tags it knows as chips. */
export interface MarkdownRenderer {
  /** Inline Markdown to markup. A parenthesis of only tags becomes bare chips. */
  readonly inline: (text: string) => string;
  /** A list as markup, nested lists included. */
  readonly list: (items: readonly MarkdownItem[], top?: boolean) => string;
  /** A tag as a chip's markup. */
  readonly chip: (tag: string) => string;
  /** A tag's tone. */
  readonly tone: (tag: string) => Tone;
}

/** A renderer for Markdown whose code spans may name a tag in `tags`, with its tone. */
export const markdownRenderer = (
  tags: ReadonlyMap<string, Tone>,
): MarkdownRenderer => {
  const names = [...tags.keys()].map(escapeRegExp).join("|");

  const tagParens =
    names === ""
      ? undefined
      : new RegExp(
          `\\s\\(((?:\`(?:${names})\`)(?:, \`(?:${names})\`)*)\\)`,
          "g",
        );

  const tone = (tag: string): Tone => tags.get(tag) ?? "neutral";
  const tagChip = (tag: string) => chip(tag, { tone: tone(tag) }).value;

  const inlineRaw = (text: string): string => {
    let out = "";
    let last = 0;

    for (const match of text.matchAll(token)) {
      out += escape(text.slice(last, match.index));
      last = match.index + match[0].length;

      if (match[1] !== undefined) {
        out += tags.has(match[1])
          ? tagChip(match[1])
          : `<code>${escape(match[1])}</code>`;
      } else if (match[2] !== undefined) {
        out += `<strong>${inlineRaw(match[2])}</strong>`;
      } else if (match[3] !== undefined) {
        const href = safeHref(match[4] ?? "");

        out +=
          href === undefined
            ? inlineRaw(match[3])
            : `<a href="${escape(href)}">${inlineRaw(match[3])}</a>`;
      } else {
        out += `<em>${inlineRaw(match[5] ?? match[6] ?? "")}</em>`;
      }
    }

    return out + escape(text.slice(last));
  };

  const inline = (text: string) =>
    inlineRaw(
      tagParens === undefined
        ? text
        : text.replace(
            tagParens,
            (_all, group: string) => ` ${group.split(", ").join(" ")}`,
          ),
    );

  const list = (items: readonly MarkdownItem[], top = true): string => {
    const tag = items[0]?.ordered === true ? "ol" : "ul";

    return `<${tag}${top ? ' class="gw-report-list"' : ""}>${items
      .map(
        (item) =>
          `<li>${inline(item.text)}${
            item.children.length > 0 ? list(item.children, false) : ""
          }${item.trailing.map((line) => `<p>${inline(line)}</p>`).join("")}</li>`,
      )
      .join("")}</${tag}>`;
  };

  return { inline, list, chip: tagChip, tone };
};
