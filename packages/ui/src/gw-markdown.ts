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
import { GwElement, css, h, setAttribute } from "./element.js";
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

  // Text isn't an element, so without one the block before it reads as the
  // item's last, and loses the space under it
  for (const block of template.content.querySelectorAll(
    "li > :is(pre, ul, ol, blockquote, table, hr, h1, h2, h3, h4, h5, h6)",
  )) {
    const text = block.nextSibling;

    if (text?.nodeType !== Node.TEXT_NODE || !text.textContent?.trim()) {
      continue;
    }

    const span = h("span");

    text.replaceWith(span);
    span.append(text);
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
 * their own frame, and take a tab stop while they scroll, so the keys can
 * reach what's hidden.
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

  // A table or code block gets a tab stop only while it scrolls, and keeps it
  // while it has focus
  readonly #fit = new ResizeObserver((entries) => {
    const focused = this.shadowRoot?.activeElement;

    // Every read before any write, so layout is worked out once
    const stops = entries.map(({ target }) => ({
      target,
      stop:
        target === focused ||
        target.scrollWidth > target.clientWidth ||
        target.scrollHeight > target.clientHeight,
    }));

    for (const { target, stop } of stops) {
      setAttribute(target, "tabindex", stop ? 0 : null);
    }
  });

  constructor() {
    super();
    this.content = "";
  }

  /**
   * Watches the tables and code blocks in `nodes`, and checks again any it
   * already watches.
   */
  #watch(nodes: Iterable<Node> = this.#content.childNodes) {
    if (!this.isConnected) return;

    for (const node of nodes) {
      if (!(node instanceof Element)) continue;

      const scrollers = node.matches("pre, table")
        ? [node]
        : node.querySelectorAll("pre, table");

      for (const scroller of scrollers) {
        this.#fit.unobserve(scroller);
        this.#fit.observe(scroller);
      }
    }
  }

  /** For what changes whether one scrolls but may not change its size. */
  readonly #recheck = ({ target }: Event) => {
    const scroller =
      target instanceof Element ? target.closest("pre, table") : null;

    if (scroller) this.#watch([scroller]);
  };

  /**
   * A font that arrives late widens text, not the box around it. WebKit
   * reports when one starts loading, not when it's done.
   */
  readonly #afterFonts = () => {
    void document.fonts?.ready.then(() => this.#watch());
  };

  override connectedCallback() {
    super.connectedCallback();
    document.fonts?.addEventListener("loading", this.#afterFonts);
    this.#watch();
    this.#afterFonts();
  }

  override disconnectedCallback() {
    document.fonts?.removeEventListener("loading", this.#afterFonts);
    this.#fit.disconnect();
    super.disconnectedCallback();
  }

  #renderLater(markdown: string, generation: number) {
    this.#placeholder.hidden = false;

    whenIdle(() => {
      if (generation !== this.#generation) return;

      const blocks = toBlocks(markdown);

      this.#content.replaceChildren();
      this.#placeholder.hidden = true;

      this.#fit.disconnect();

      const next = () => {
        if (generation !== this.#generation) return;

        const added = blocks.splice(0, blocksPerFrame);

        this.#content.append(...added);
        this.#watch(added);

        if (blocks.length > 0) requestAnimationFrame(next);
      };

      next();
    });
  }

  protected override create(root: ShadowRoot) {
    // Neither of these bubbles but `focusout`, so all are heard on the way down
    for (const type of ["load", "error", "focusout"]) {
      this.#content.addEventListener(type, this.#recheck, true);
    }

    root.append(this.#placeholder, this.#content);
  }

  protected override update(changed: ReadonlySet<string>) {
    if (!changed.has("content")) return;

    this.#generation += 1;

    const markdown = this.content;

    if (markdown.length <= renderNow) {
      this.#placeholder.hidden = true;
      this.#fit.disconnect();
      this.#content.replaceChildren(...toBlocks(markdown));
      this.#watch();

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
