/**
 * `gw-markdown`: written text, such as a description or an agent's summary,
 * rendered from markdown with GitHub's extensions, safely and in the
 * theme's type. Parsed with micromark, which escapes HTML and drops unsafe
 * links by default.
 * Docs: https://groundwork.timmo.dev/components/text-keys-and-codes#markdown
 *
 * @module
 */
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-skeleton.js";
import { base, formattedText } from "./styles.js";

/** Up to this many characters render at once; longer text waits for idle time. */
const renderNow = 2000;

/** How many blocks a long text adds per frame. */
const blocksPerFrame = 20;

/** Runs `work` when the page is idle, or soon where there's no idle callback. */
const whenIdle = (work: () => void) => {
  if ("requestIdleCallback" in window) {
    requestIdleCallback(work, { timeout: 200 });
  } else {
    setTimeout(work);
  }
};

const toBlocks = (markdown: string) => {
  const template = h("template");

  template.innerHTML = micromark(markdown, {
    extensions: [gfm()],
    htmlExtensions: [gfmHtml()],
  });

  // Links leave for another tab, without handing it this page
  for (const link of template.content.querySelectorAll("a[href]")) {
    if (!link.getAttribute("href")?.startsWith("#")) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    }
  }

  // A task's checkbox is named by its task, so it's read as more than "checkbox"
  for (const box of template.content.querySelectorAll(
    'li > input[type="checkbox"]',
  )) {
    const task = box.parentElement?.textContent?.trim() ?? "";

    if (task !== "") box.setAttribute("aria-label", task);
  }

  // CSS counts a numbered list's items, but can't read where it starts
  for (const list of template.content.querySelectorAll("ol")) {
    if (list.start === 1) continue;

    const last = list.start + list.children.length - 1;

    list.style.setProperty("--gw-list-digits", `${`${last}`.length}`);
  }

  return [...template.content.childNodes];
};

/**
 * Written text, such as a description, a reason or an agent's summary,
 * rendered from markdown with GitHub's extensions: tables, task lists,
 * strikethrough and bare links. HTML in the text shows as text, and links
 * with unsafe protocols are dropped, so text from anyone is safe to show.
 * Links open in another tab.
 *
 * Short text renders at once. Long text is parsed when the page is idle,
 * behind skeleton lines, and added a few blocks a frame, so it never holds
 * up a click or a scroll. Headings are sized for text inside a page, not as
 * the page's own headings. Code blocks and wide tables scroll sideways in
 * their own frame.
 *
 * @element gw-markdown
 * @summary Written text rendered from markdown, safely.
 *
 * @attr {string} content - The markdown.
 *
 * @csspart content - The rendered text.
 *
 * @cssprop --gw-markdown-scrollbar-size - Its scrollbars' thickness, on code blocks and wide tables. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-markdown-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-markdown-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-markdown-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-markdown-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 */
export class GwMarkdown extends GwElement {
  static override properties = {
    content: {},
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
        min-width: 0;
        line-height: 1.5;
        overflow-wrap: anywhere;
      }

      /* The host's, so a page's own on gw-markdown still reaches the text */
      .content {
        line-height: inherit;
        overflow-wrap: inherit;
      }
    `,
    formattedText(".content"),
  ];

  declare content: string;

  readonly #content = h("div", { class: "content", part: "content" });

  readonly #placeholder = h("gw-skeleton-lines", { lines: 3, hidden: true });

  /** Counts renders, so a long one stops once newer text arrives. */
  #generation = 0;

  constructor() {
    super();
    this.content = "";
  }

  #renderLater(markdown: string, generation: number) {
    this.#placeholder.hidden = false;

    whenIdle(() => {
      if (generation !== this.#generation) return;

      const blocks = toBlocks(markdown);

      this.#content.replaceChildren();
      this.#placeholder.hidden = true;

      const next = () => {
        if (generation !== this.#generation) return;

        this.#content.append(...blocks.splice(0, blocksPerFrame));

        if (blocks.length > 0) requestAnimationFrame(next);
      };

      next();
    });
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#placeholder, this.#content);
  }

  protected override update(changed: ReadonlySet<string>) {
    if (!changed.has("content")) return;

    this.#generation += 1;

    const markdown = this.content;

    if (markdown.length <= renderNow) {
      this.#placeholder.hidden = true;
      this.#content.replaceChildren(...toBlocks(markdown));

      return;
    }

    this.#renderLater(markdown, this.#generation);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-markdown": GwMarkdown;
  }
}
