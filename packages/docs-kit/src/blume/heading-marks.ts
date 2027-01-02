/**
 * Takes the marks on headings, such as `[#id]`, out of the built Markdown:
 * each page's `.md` and `llms-full.txt`. They pin an anchor on the page and
 * mean nothing as text. Blume has no hook for it, so this is an Astro
 * integration over the built files. `.mdx` stays as written.
 *
 * @module
 */
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

import type { BlumeConfig } from "blume";

const fence = /^ {0,3}(?:>[ \t]*)*(?<ticks>`{3,}|~{3,})(?<rest>.*)$/u;

const heading = /^ {0,3}(?:>[ \t]*)*#{1,6}[ \t]/u;

// `[#id]`, `{#id}`, `[toc]` or `[!toc]` at a heading's end
const mark =
  /[ \t]*(?:\\?\{#[^\s{}\\]+\\?\}|\[(?:#[^\s\]]+|!?toc)\])(?=(?:[ \t]+#+)?\s*$)/u;

/** Markdown with its headings' marks taken out, leaving code as it is. */
export const withoutHeadingMarks = (markdown: string): string => {
  // The marks that opened the code block being read
  let open = "";

  return markdown
    .split("\n")
    .map((line) => {
      const { ticks, rest } = fence.exec(line)?.groups ?? {};

      if (open !== "") {
        if (ticks?.startsWith(open) && rest?.trim() === "") open = "";

        return line;
      }

      if (ticks !== undefined) {
        // CommonMark 4.5: a backtick fence's info string cannot contain backticks,
        // so single-line inline code spans like ```inline``` are not opening fences
        if (ticks[0] === "`" && rest?.includes("`")) return line;

        open = ticks;

        return line;
      }

      if (!heading.test(line)) return line;

      let text = line;

      while (mark.test(text)) text = text.replace(mark, "");

      return text;
    })
    .join("\n");
};

export const headingMarks = (): NonNullable<
  BlumeConfig["integrations"]
>[number] => ({
  name: "docs-kit:heading-marks",
  hooks: {
    "astro:build:done": async ({ dir }) => {
      const root = fileURLToPath(dir);
      const files = await readdir(root, { recursive: true });
      const built = new Set(files);

      // A page's `.md` has its `.mdx` beside it. Other Markdown, such as a
      // published skill, is the site's own
      const pages = files.filter(
        (file) =>
          file === "llms-full.txt" ||
          (file.endsWith(".md") && built.has(`${file}x`)),
      );

      await Promise.all(
        pages.map(async (file) => {
          const path = join(root, file);
          const text = await readFile(path, "utf-8");
          const clean = withoutHeadingMarks(text);

          if (clean !== text) await writeFile(path, clean);
        }),
      );
    },
  },
});
