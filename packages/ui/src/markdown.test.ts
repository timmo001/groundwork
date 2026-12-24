/**
 * What `renderMarkdownHtml` accepts as a box or a fold, what it leaves as it
 * was, and that no text gets a tag of its own into the HTML.
 */
import { describe, expect, test } from "bun:test";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { renderMarkdownHtml } from "./markdown.js";

/** The HTML without boxes and folds */
const plain = (markdown: string) =>
  micromark(markdown, {
    extensions: [gfm()],
    htmlExtensions: [gfmHtml()],
  });

/** The boxes, folds and text of the HTML, without its line breaks */
const flat = (markdown: string) =>
  renderMarkdownHtml(markdown).replaceAll(/\r?\n/g, "");

const info = (body: string) =>
  `<gw-alert static tone="info">${body}</gw-alert>`;

const fold = (heading: string, body: string) =>
  `<gw-expansion heading="${heading}">${body}</gw-expansion>`;

describe("boxes", () => {
  test.each([
    ["success", ":::success\nDone\n:::", "success", ""],
    ["danger", ":::danger\nDone\n:::", "danger", ""],
    [
      "a heading",
      ":::warning[Back up &amp; &#x3c;go&gt;]\nDone\n:::",
      "warning",
      ' heading="Back up &amp; &lt;go&gt;"',
    ],
    [
      "a heading after a space",
      ":::warning  Back up &amp; &#x3c;go&gt; \nDone\n:::",
      "warning",
      ' heading="Back up &amp; &lt;go&gt;"',
    ],
    [
      "brackets after a space, kept",
      ":::info [a] {b}\nDone\n:::",
      "info",
      ' heading="[a] {b}"',
    ],
    ["an empty heading", ":::info[]\nDone\n:::", "info", ""],
    ["more colons and an indent", "  ::::info \nDone\n:::::", "info", ""],
    ["CRLF", ":::info\r\nDone\r\n:::\r\n", "info", ""],
    ["no close", ":::info\nDone", "info", ""],
  ])("%s", (_name, markdown, tone, heading) => {
    expect(flat(markdown)).toBe(
      `<gw-alert static tone="${tone}"${heading}><p>Done</p></gw-alert>`,
    );
  });

  test("follows a paragraph without a blank line", () => {
    expect(flat("Text\n:::info\nDone\n:::\nMore")).toBe(
      `<p>Text</p>${info("<p>Done</p>")}<p>More</p>`,
    );
  });
});

describe("folds", () => {
  test.each([
    [
      "a summary on the next line",
      "<details>\n<summary>Recap</summary>\n\nDone\n\n</details>",
    ],
    [
      "a summary after blank lines",
      "<details>\n\n  \n<summary>Recap</summary>\nDone\n</details>",
    ],
    ["all on one line", "<DETAILS><Summary>Recap</summary>\nDone\n</details>"],
    ["CRLF", "<details>\r\n<summary>Recap</summary>\r\nDone\r\n</details>\r\n"],
    ["no close", "<details>\n<summary>Recap</summary>\nDone"],
  ])("%s", (_name, markdown) => {
    expect(flat(markdown)).toBe(fold("Recap", "<p>Done</p>"));
  });

  test("starts open", () => {
    expect(flat("<details open>\nDone\n</details>")).toBe(
      '<gw-expansion open heading="Details"><p>Done</p></gw-expansion>',
    );
  });

  test.each([
    ["<details>\nDone\n</details>", fold("More", "<p>Done</p>")],
    ["<details>\n<summary></summary>\n</details>", fold("More", "")],
    ["<details>\n</details>", fold("More", "")],
  ])("takes the given label without a summary: %j", (markdown, html) => {
    expect(
      renderMarkdownHtml(markdown, { detailsLabel: "More" }).replaceAll(
        "\n",
        "",
      ),
    ).toBe(html);
  });
});

describe("together", () => {
  test.each([
    [
      "a box in a box",
      ":::info\n:::info\nA\n:::\nB\n:::",
      info(`${info("<p>A</p>")}<p>B</p>`),
    ],
    [
      "a shorter box in a longer one",
      "::::info\n:::info\nA\n:::\nB\n::::",
      info(`${info("<p>A</p>")}<p>B</p>`),
    ],
    [
      "a fold in a box",
      ":::info\n<details>\nA\n</details>\n:::",
      info(fold("Details", "<p>A</p>")),
    ],
    [
      "a box in a fold",
      "<details>\n:::info\nA\n:::\n</details>",
      fold("Details", info("<p>A</p>")),
    ],
    [
      "a fold in a fold",
      "<details>\n<details>\nA\n</details>\nB\n</details>",
      fold("Details", `${fold("Details", "<p>A</p>")}<p>B</p>`),
    ],
    [
      "a box in a tight list",
      "- :::info\n  A\n  :::\n- B",
      `<ul><li>${info("<p>A</p>")}</li><li>B</li></ul>`,
    ],
    [
      "a fold in a list",
      "- A\n\n  <details>\n  B\n  </details>",
      `<ul><li><p>A</p>${fold("Details", "<p>B</p>")}</li></ul>`,
    ],
    [
      "a box in a quote",
      "> :::info\n> A\n> :::\n\nB",
      `<blockquote>${info("<p>A</p>")}</blockquote><p>B</p>`,
    ],
    [
      "a box that ends with its quote",
      "> :::info\nA",
      `<blockquote>${info("")}</blockquote><p>A</p>`,
    ],
    [
      "an empty box before a line outside its quote",
      "> :::info\n>\nA",
      `<blockquote>${info("")}</blockquote><p>A</p>`,
    ],
  ])("%s", (_name, markdown, html) => {
    expect(flat(markdown)).toBe(html);
  });

  test.each([
    [
      "backticks",
      ":::info\n```\n:::\n```\nA\n:::",
      info("<pre><code>:::</code></pre><p>A</p>"),
    ],
    [
      "tildes around backticks",
      ":::info\n~~~~\n```\n:::\n~~~~\nA\n:::",
      info("<pre><code>```:::</code></pre><p>A</p>"),
    ],
    [
      "a fold's tags",
      "<details>\n```\n<details>\n</details>\n```\nA\n</details>",
      fold(
        "Details",
        "<pre><code>&lt;details&gt;&lt;/details&gt;</code></pre><p>A</p>",
      ),
    ],
  ])("code keeps its closing lines: %s", (_name, markdown, html) => {
    expect(flat(markdown)).toBe(html);
  });

  test.each([
    ["outside, used inside", ":::info\n[a][b]\n:::\n\n[b]: https://e.com"],
    ["inside, used outside", ":::info\n[b]: https://e.com\n:::\n\n[a][b]"],
  ])("a link definition %s", (_name, markdown) => {
    expect(renderMarkdownHtml(markdown)).toContain(
      '<a href="https://e.com">a</a>',
    );
  });

  test.each([
    [":::info\n", ":::\n", "<gw-alert"],
    ["<details>\n", "</details>\n", "<gw-expansion"],
  ])("stops at five deep: %j", (open, close, tag) => {
    const html = renderMarkdownHtml(`${open.repeat(7)}A\n${close.repeat(7)}B`);

    expect(html.split(tag)).toHaveLength(6);
    // The deeper pairs are text inside the fifth, which closes where it should
    expect(html).toEndWith("<p>B</p>");
    expect(html).not.toContain("<p>:::</p>\n<p>B</p>");
  });

  test("counts boxes and folds together", () => {
    const html = renderMarkdownHtml(":::info\n<details>\n".repeat(4));

    expect(html.match(/<gw-(alert|expansion)/g)).toHaveLength(5);
  });
});

test.each([
  "# Title\n\n*a* **b** ~~c~~ https://e.com <https://e.com>\n\n- [x] done",
  "| a |\n| :-: |\n| b |\n\nA[^1]\n\n[^1]: note\n\n---\n",
  "Use :host, :focus-visible and :tada: here.\n: and :: and :::",
  "<div>\nA\n</div>\n\n<!-- b -->\n\n<br>\r\n<span>c</span>",
  ":::question\nPick\n:::",
  "::info\nA\n::",
  "::: info\nA\n:::",
  ":::Info\nA\n:::",
  ":::information\nA\n:::",
  ":::info[a] trailing\nA\n:::",
  ":::info{a} trailing\nA\n:::",
  ":::info{.a}\nA\n:::",
  ":::info[open\nA\n:::",
  "    :::info\n    A\n    :::",
  "```\n:::info\n<details>\n```",
  "Text <details> and :::info",
  "<detail>\nA\n</detail>",
  '<details class="a">\nA\n</details>',
  '<details open="">\nA\n</details>',
  "<details> A </details>",
  "<details\nopen>\nA\n</details>",
  "A\n\n</details>\n\nB",
  '![<gw-alert tone="danger">x</gw-alert>](https://x.com/p.png)',
])("leaves a text without boxes or folds as it was: %j", (markdown) => {
  expect(renderMarkdownHtml(markdown)).toBe(plain(markdown));
});

test.each([
  '<details onclick="alert(1)">\n<summary>Hi</summary>\nBody\n</details>',
  '<details open ontoggle="alert(1)">\n<summary>Hi</summary>\nB\n</details>',
  '<details open="1">\n<summary>Hi</summary>\nBody\n</details>',
  '<details style="position:fixed">\n<summary>Hi</summary>\nB\n</details>',
  '<details>\n<summary onclick="alert(1)">Hi</summary>\nBody\n</details>',
  "<details>\n<summary><script>alert(1)</script></summary>\nB\n</details>",
  "<details>\n<summary><img src=x onerror=alert(1)></summary>\n</details>",
  '<details>\n<summary>" onmouseover="alert(1)</summary>\n</details>',
  ":::warning[<script>alert(1)</script>]\nBody\n:::",
  ':::warning[" onmouseover="alert(1)]\nBody\n:::',
  ":::warning{onclick=alert(1)}\nBody\n:::",
  "<details>\n<summary>Hi</summary>\n\n<script>alert(1)</script>\n</details>",
  "<details><script>alert(1)</script></details>",
  "<details><summary>Hi</summary><script>alert(1)</script></details>",
  "<details>\nBody\n</details><script>alert(1)</script>",
  ":::info\n[click](javascript:alert(1))\n:::",
  "<details>\n:::warning\nText\n</details>\n:::",
  ":::warning\n<details>\nText\n:::\n</details>",
  "Hello\n\n</details>\n\nWorld",
  "<details>\n<summary>No close\n\nBody\n</details>",
  ":::danger\n<svg onload=alert(1)>\n:::",
  '<details>\n\n<iframe src="https://evil.example"></iframe>\n</details>',
  ":::warning <script>alert(1)</script>\nBody\n:::",
  ':::warning " onmouseover="alert(1)\nBody\n:::',
  ':::info\n![<b>x</b>](/p.png "<b>y</b>")\n:::',
  ':::info\n[<b>x</b>](/a "<b>y</b>")\n:::',
  '![a](/p.png "\\"><gw-alert>")',
])("writes only its own tags: %j", (markdown) => {
  const rest = renderMarkdownHtml(markdown).replaceAll(
    /<\/?(?:p|a|img|gw-alert|gw-expansion)(?: (?:tone|heading|href|src|alt|title)="[^"<>]*"| open| static| \/)*>/g,
    "",
  );

  expect(rest).not.toContain("<");
  expect(renderMarkdownHtml(markdown)).not.toContain('href="javascript:');
});
