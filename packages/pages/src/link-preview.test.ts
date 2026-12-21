/**
 * The link preview tags in a page's head: Open Graph and the Twitter card
 * type from the title and description, an address and an image when given,
 * every value escaped, and nothing guessed when a value isn't given.
 *
 * @module
 */
import { expect, test } from "bun:test";

import { findingsPage } from "./findings.ts";
import { render } from "./html.ts";
import { linkPreviewTags } from "./link-preview.ts";
import { page } from "./page.ts";

const assets = { css: "", script: "" };

const headOf = (markup: string) =>
  /<head>[\s\S]*?<\/head>/.exec(markup)?.[0].replace(/\s+/g, " ") ?? "";

const tags = (head: string) =>
  [
    ...head.matchAll(/<meta (?:property|name)="([^"]+)" content="([^"]*)"/g),
  ].flatMap((tag) =>
    tag[1]?.startsWith("og:") || tag[1]?.startsWith("twitter:")
      ? [[tag[1], tag[2]] as const]
      : [],
  );

const built = (
  extra: Parameters<typeof page>[0] extends infer P ? Partial<P> : never,
) =>
  headOf(
    page({
      title: "Findings: a question",
      description: "What was read.",
      assets,
      body: "",
      ...extra,
    }),
  );

test("a page says its title, type, site and description to a preview", () => {
  expect(tags(built({}))).toEqual([
    ["og:title", "Findings: a question"],
    ["og:type", "article"],
    ["og:site_name", "Groundwork"],
    ["og:description", "What was read."],
    ["twitter:card", "summary"],
  ]);
});

test("an address and an image add their tags and make the card large", () => {
  expect(
    tags(
      built({
        url: "https://example.test/findings.html",
        image: "https://example.test/findings.png",
        imageAlt: "The card",
        siteName: "Notes",
      }),
    ),
  ).toEqual([
    ["og:title", "Findings: a question"],
    ["og:type", "article"],
    ["og:site_name", "Notes"],
    ["og:description", "What was read."],
    ["og:url", "https://example.test/findings.html"],
    ["og:image", "https://example.test/findings.png"],
    ["og:image:width", "1200"],
    ["og:image:height", "630"],
    ["og:image:alt", "The card"],
    ["twitter:card", "summary_large_image"],
  ]);
});

test("the image's alt text defaults to the title, and its size can be set", () => {
  const head = tags(
    built({
      image: "https://example.test/a.png",
      imageSize: { width: 800, height: 418 },
    }),
  );

  expect(head).toContainEqual(["og:image:alt", "Findings: a question"]);
  expect(head).toContainEqual(["og:image:width", "800"]);
  expect(head).toContainEqual(["og:image:height", "418"]);
});

test("without a description or an address those tags are left out", () => {
  const head = tags(headOf(page({ title: "T", assets, body: "" }))).map(
    ([name]) => name,
  );

  expect(head).not.toContain("og:description");
  expect(head).not.toContain("og:url");
  expect(head).not.toContain("og:image");
  expect(head).not.toContain("og:image:alt");
});

test("every value is escaped, so none can close its attribute", () => {
  const markup = render(
    linkPreviewTags({
      title: 'A "quoted" <title> & more',
      description: '"/><script src="https://cdn.example/a.js"></script>',
      url: 'https://example.test/?a="1"&b=<2>',
      image: "https://example.test/a.png?x='1'",
      imageAlt: '"><img src=x onerror=alert(1)>',
      siteName: "<b>Site</b>",
    }),
  );

  expect(markup).not.toContain("<script");
  expect(markup).not.toContain("<img");
  expect(markup).not.toContain("<b>");
  expect(markup.match(/<meta/g)).toHaveLength(10);
  expect(markup).toContain(
    'content="A &quot;quoted&quot; &lt;title&gt; &amp; more"',
  );
});

test("a blank description leaves og:description out", () => {
  for (const description of ["", "   ", "\n"]) {
    expect(
      tags(headOf(page({ title: "T", description, assets, body: "" }))).map(
        ([name]) => name,
      ),
    ).not.toContain("og:description");
  }
});

test("an address that isn't absolute http or https is refused with why", () => {
  for (const bad of [
    "logo.png",
    "/logo.png",
    "//cdn.test/a.png",
    "ftp://x.test/a",
    "javascript:alert(1)",
  ]) {
    expect(() => linkPreviewTags({ title: "T", image: bad })).toThrow(
      /image must be an absolute http or https address/,
    );
    expect(() => linkPreviewTags({ title: "T", url: bad })).toThrow(
      /url must be an absolute http or https address/,
    );
  }
});

test("a findings page carries them too", () => {
  const head = tags(
    headOf(
      findingsPage("# Findings\n\nIntro.\n\n## Summary\n\n- One.\n", {
        assets,
        date: "2026-12-21",
        url: "https://example.test/f.html",
        image: "https://example.test/f.png",
      }),
    ),
  );

  expect(head).toContainEqual(["og:url", "https://example.test/f.html"]);
  expect(head).toContainEqual(["twitter:card", "summary_large_image"]);
});
