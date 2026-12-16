/**
 * The Inbox message `groundwork-pages render --message` writes: the outcome
 * comes first, every section after the first is folded, and no title can
 * break out of its fold, since the person reads the top of the message and
 * opens the rest only when they need it.
 *
 * @module
 */
import { expect, test } from "bun:test";

import type { PageData, PageSection } from "./data.ts";
import { renderMessage } from "./message.ts";

const part = (title: string, text: string): PageSection => ({
  title,
  blocks: [{ kind: "paragraph", text }],
});

const data = (overrides: Partial<PageData> = {}): PageData => ({
  title: "Page",
  outcome: "Three checks failed",
  sections: [
    part("Summary", "First words"),
    part("Evidence", "Second words"),
    part("Recap", "Third words"),
  ],
  ...overrides,
});

const lines = (message: string) => message.split("\n");

test("the outcome is the first line, in a box only with a tone", () => {
  expect(lines(renderMessage(data()))[0]).toBe("Three checks failed");
  expect(lines(renderMessage(data({ tone: "warning" }))).slice(0, 3)).toEqual([
    ":::warning",
    "Three checks failed",
    ":::",
  ]);
});

test("the first section stays open and every later one is folded", () => {
  const message = lines(renderMessage(data()));
  const firstFold = message.indexOf("<details>");

  expect(message.indexOf("First words")).toBeGreaterThan(0);
  expect(message.indexOf("First words")).toBeLessThan(firstFold);
  expect(message.filter((line) => line === "<details>")).toHaveLength(2);

  for (const [title, text] of [
    ["Evidence", "Second words"],
    ["Recap", "Third words"],
  ] as const) {
    const summary = message.indexOf(`<summary>${title}</summary>`);

    expect(message[summary - 1]).toBe("<details>");
    expect(message.indexOf(text)).toBeGreaterThan(summary);
    expect(message.indexOf("</details>", summary)).toBeGreaterThan(
      message.indexOf(text),
    );
  }
});

test("a first section marked fold is folded too", () => {
  const message = lines(
    renderMessage(
      data({
        sections: [
          { ...part("Summary", "First words"), fold: true },
          part("More", "Rest"),
        ],
      }),
    ),
  );

  expect(message.filter((line) => line === "<details>")).toHaveLength(2);
  expect(message.indexOf("First words")).toBeGreaterThan(
    message.indexOf("<details>"),
  );
});

test("a title or text can't close its fold early", () => {
  const message = renderMessage(
    data({
      outcome: "</details> done",
      sections: [
        part("Summary", "Open"),
        part("</summary></details><details>", "</details> inside"),
      ],
    }),
  );

  expect(message.match(/<details>/g)).toHaveLength(1);
  expect(message.match(/<\/details>/g)).toHaveLength(1);
  expect(lines(message).at(-2)).toBe("</details>");
});

test("the whole page is linked at the end, in words for its kind", () => {
  expect(lines(renderMessage(data({ kind: "plan" }), "plan.html")).at(-2)).toBe(
    "[The whole plan](plan.html)",
  );
  expect(lines(renderMessage(data(), "page.html")).at(-2)).toBe(
    "[The whole report](page.html)",
  );
});
