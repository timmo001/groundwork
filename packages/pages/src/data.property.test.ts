/**
 * Property tests for `PageData`, decoded at the edge of `groundwork-pages
 * render`: any data that decodes draws a page and a message, and whatever
 * text it holds stays text, so the Inbox finds nothing to block. Data that
 * doesn't fit fails with a Schema error saying where, never with a crash
 * further in.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property, type Gen } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { Predicate, Schema } from "effect";
import { checkPage } from "./check.ts";
import { decodePageData, sectionsContent } from "./data.ts";
import { render } from "./html.ts";
import { renderMessage } from "./message.ts";

/** Text a person or an agent might write, markup that would load a file included. */
const text = gen.stringOf(
  gen.constantFrom(
    "a",
    " ",
    "&",
    "'",
    '"',
    "<",
    ">",
    "é",
    '<script src="https://cdn.example/a.js"></script>',
    '"><iframe src="//cdn.example/f">',
    "<link rel=stylesheet href=//cdn.example/s.css>",
    "<style>@import url(//cdn.example/s.css)</style>",
    "<video src=clip.mp4></video>",
  ),
  { maxLength: 3 },
);

const tone = gen.constantFrom(
  "neutral",
  "accent",
  "info",
  "success",
  "warning",
  "danger",
  "important",
);

const optional = <T>(value: Gen<T>) => gen.option(value, { nil: undefined });

const items = <T>(item: Gen<T>) => gen.array(item, { maxLength: 3 });

const block = gen.oneOf(
  gen.record({ kind: gen.constant("paragraph"), text }),
  gen.record({
    kind: gen.constant("alert"),
    tone: optional(tone),
    heading: optional(text),
    text,
  }),
  gen.record({
    kind: gen.constant("stats"),
    items: items(
      gen.record({
        label: text,
        value: text,
        tone: optional(tone),
        delta: optional(text),
      }),
    ),
  }),
  gen.record({
    kind: gen.constant("facts"),
    items: items(gen.record({ label: text, value: text })),
  }),
  gen.record({
    kind: gen.constant("list"),
    items: items(text),
    ordered: optional(gen.bool()),
  }),
  gen.record({
    kind: gen.constant("table"),
    label: text,
    columns: items(text),
    rows: items(items(text)),
  }),
  gen.record({
    kind: gen.constant("steps"),
    items: items(
      gen.record({
        label: text,
        detail: optional(text),
        state: gen.constantFrom(
          "done",
          "doing",
          "todo",
          "needs-you",
          "dropped",
        ),
      }),
    ),
  }),
  gen.record({
    kind: gen.constant("picture"),
    src: gen.oneOf(
      gen.constantFrom(
        "https://example.test/shot.png",
        "data:image/png;base64,AAAA",
      ),
      text,
    ),
    alt: text,
    caption: optional(text),
  }),
  gen.record({
    kind: gen.constant("diagram"),
    mermaid: text,
    label: optional(text),
  }),
);

const page = gen.record({
  kind: optional(
    gen.constantFrom(
      "report",
      "findings",
      "review",
      "plan",
      "explainer",
      "mockup",
    ),
  ),
  title: text,
  description: optional(text),
  meta: optional(items(text)),
  outcome: text,
  tone: optional(gen.constantFrom("success", "warning", "danger")),
  sections: items(
    gen.record({
      id: optional(gen.constantFrom("summary", "evidence")),
      title: text,
      description: optional(text),
      fold: optional(gen.bool()),
      blocks: items(block),
    }),
  ),
});

type JsonValue =
  string | number | boolean | null | JsonValue[] | { [key: string]: JsonValue };

type PageInput = typeof page extends Gen<infer T> ? T : never;

/** The data as it arrives: written as JSON and read back, so absent keys stay absent. */
const asJson = (value: PageInput): JsonValue =>
  JSON.parse(JSON.stringify(value));

propTest(
  "any page data that decodes draws a page the Inbox doesn't block",
  property(page, (value) => {
    const data = decodePageData(asJson(value));
    const { errors } = checkPage(render(sectionsContent(data)));

    expect(errors, "errors").toEqual([]);
    expect(() => renderMessage(data, "page.html"), "message").not.toThrow();
  }),
);

const leaf: Gen<JsonValue> = gen.oneOf(
  gen.constant(null),
  gen.bool(),
  gen.int({ min: -1, max: 2 }),
  gen.constantFrom("paragraph", "table", "success", ""),
);

const hostile: Gen<JsonValue> = gen.recursive(
  leaf,
  (self) =>
    gen.oneOf(
      gen.array(self, { maxLength: 2 }),
      gen.dictionary(gen.constantFrom("kind", "text", "items", "x"), self, {
        maxLength: 2,
      }),
    ),
  { maxDepth: 2 },
);

/** Replaces what's at one place in a value, or drops it with `undefined`. */
type Place = (replacement: JsonValue | undefined) => void;

/** Every place in a value that can be replaced or dropped. */
const placesIn = (value: JsonValue): readonly Place[] => {
  if (Array.isArray(value)) {
    return value.flatMap((child, index) => [
      (replacement: JsonValue | undefined) => {
        if (replacement === undefined) value.splice(index, 1);
        else value[index] = replacement;
      },
      ...placesIn(child),
    ]);
  }

  if (Predicate.isObject(value)) {
    return Object.entries(value).flatMap(([key, child]) => [
      (replacement: JsonValue | undefined) => {
        if (replacement === undefined) delete value[key];
        else value[key] = replacement;
      },
      ...placesIn(child),
    ]);
  }

  return [];
};

propTest(
  "page data that doesn't fit fails with a Schema error, never a crash",
  property(
    page,
    gen.int({ min: 0, max: 200 }),
    gen.option(hostile, { nil: undefined }),
    (value, pick, replacement, cx) => {
      const data = asJson(value);
      const places = placesIn(data);

      places[pick % places.length]?.(replacement);

      try {
        const decoded = decodePageData(data);

        cx.collect("still decodes");
        render(sectionsContent(decoded));
        renderMessage(decoded);
      } catch (error) {
        cx.collect("refused");
        expect(Schema.isSchemaError(error), String(error)).toBe(true);
      }
    },
  ),
);
