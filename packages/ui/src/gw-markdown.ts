/**
 * `gw-markdown`: written text, such as a description or an agent's summary,
 * rendered from markdown with GitHub's extensions, safely and in the
 * theme's type, with colored boxes and folds. Parsed by `markdown.ts`, which
 * shows HTML as text and drops unsafe links. A picture's address is only
 * asked for once it's drawn, so an app can give another in its place.
 * Docs: https://groundwork.timmo.dev/components/text-keys-and-codes#markdown
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-alert.js";
import type {} from "./gw-expansion.js";
import type { GwImage } from "./gw-image-viewer.js";
import type {} from "./gw-skeleton.js";
import { renderMarkdownHtml } from "./markdown.js";
import { base, formattedText } from "./styles.js";

/** What an app's `resolveImage` answers with, in place of a picture's address. */
export interface ResolvedImage {
  /** Where the picture comes from, such as a `blob:` address the app made. */
  readonly src: string;
  /** What the viewer opens as the original and saves. Defaults to `src`. */
  readonly original?: string;
  /** Its width in pixels, which keeps its room before it loads. */
  readonly width?: number;
  /** Its height in pixels, which keeps its room before it loads. */
  readonly height?: number;
}

/** Gives the address to load for the one in the text, or none. */
export type ResolveImage = (
  src: string,
  signal: AbortSignal,
) => ResolvedImage | undefined | Promise<ResolvedImage | undefined>;

/** One `resolveImage` call, for every picture with the same address. */
interface Ask {
  readonly controller: AbortController;
  /** None yet while it waits, and `null` when it can't be had. */
  image?: ResolvedImage | null;
}

/** What one picture in the text has drawn. */
interface Picture {
  img?: HTMLImageElement | undefined;
  button?: HTMLButtonElement | undefined;
  failed?: boolean;
}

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

const isPicture = (node: Node): node is HTMLElement =>
  node instanceof HTMLElement && node.classList.contains("picture");

/** Every picture's stand-in inside `node`. */
const picturesIn = (node: ParentNode) =>
  [...node.querySelectorAll(".picture")].filter(isPicture);

const keyOf = ({ dataset }: HTMLElement) =>
  JSON.stringify([dataset.src, dataset.alt, dataset.title]);

const toBlocks = (markdown: string, detailsLabel: string) => {
  const template = h("template");

  template.innerHTML = renderMarkdownHtml(markdown, { detailsLabel });

  // Links leave for another tab, without handing it this page
  for (const link of template.content.querySelectorAll("a[href]")) {
    if (!link.getAttribute("href")?.startsWith("#")) {
      link.setAttribute("target", "_blank");
      link.setAttribute("rel", "noopener noreferrer");
    }
  }

  // A task's checkbox is named by its task, so it's read as more than
  // "checkbox". In a loose list it's inside the task's paragraph
  for (const box of template.content.querySelectorAll(
    'li > input[type="checkbox"], li > p:first-child > input[type="checkbox"]',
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
    "li > :is(pre, ul, ol, blockquote, table, hr, h1, h2, h3, h4, h5, h6, gw-alert, gw-expansion)",
  )) {
    const text = block.nextSibling;

    if (text?.nodeType !== Node.TEXT_NODE || !text.textContent?.trim()) {
      continue;
    }

    const span = h("span");

    text.replaceWith(span);
    span.append(text);
  }

  // A template's content loads nothing, and a picture moved out of it would,
  // so each leaves only a stand-in, which is drawn once it's on the page
  for (const image of template.content.querySelectorAll("img")) {
    image.replaceWith(
      h("span", {
        class: "picture",
        "data-src": image.getAttribute("src") ?? "",
        "data-alt": image.alt,
        "data-title": image.getAttribute("title"),
      }),
    );
  }

  // Pictures with a paragraph, or a tight list's item, to themselves
  for (const paragraph of template.content.querySelectorAll("p, li")) {
    const nodes = [...paragraph.childNodes];

    const alone =
      nodes.some(isPicture) &&
      nodes.every(
        (node) =>
          isPicture(node) ||
          node.nodeName === "BR" ||
          (node.nodeType === Node.TEXT_NODE && node.textContent?.trim() === ""),
      );

    if (!alone) continue;

    for (const node of nodes.filter(isPicture)) {
      node.toggleAttribute("data-alone", true);
    }

    const row = h("span", { class: "pictures" });

    row.append(...nodes);
    paragraph.append(row);
  }

  return [...template.content.childNodes];
};

const isFold = (node: Node) =>
  node instanceof Element && node.localName === "gw-expansion";

/** The heading of every fold that is, or is inside, one of `nodes`. */
const headingsOf = (nodes: Iterable<Node>) =>
  [...nodes].flatMap((node) =>
    node instanceof Element
      ? [
          ...(isFold(node) ? [node] : []),
          ...node.querySelectorAll("gw-expansion"),
        ].map((fold) => fold.getAttribute("heading"))
      : [],
  );

const holdsFold = (node: Node) =>
  isFold(node) ||
  (node instanceof Element && node.querySelector("gw-expansion") !== null);

/**
 * What an element is, apart from what's in it: a fold by its heading, as it's
 * the same one open or shut, and any other by its tag and attributes, but for
 * the tab stop and style it's given on the page.
 */
const nameOf = (element: Element) => {
  if (isFold(element))
    return `${element.localName} ${element.getAttribute("heading")}`;

  let attributes = "";

  for (const { name, value } of element.attributes) {
    if (name !== "tabindex" && name !== "style") {
      attributes += JSON.stringify([name, value]);
    }
  }

  return element.localName + attributes;
};

/** What a node reads as, whatever its pictures have drawn. */
const readsAs = (node: Node): string => {
  if (!(node instanceof Element)) return node.textContent ?? "";

  if (isPicture(node)) return keyOf(node);

  return `<${nameOf(node)}${Array.from(node.childNodes, readsAs).join("")}>`;
};

/**
 * Whether `old` can become `next` without taking a picture off the page or
 * shutting a fold.
 */
const canBecome = (old: Node, next: Node) => {
  if (old.nodeType !== next.nodeType) return false;

  if (!(old instanceof Element && next instanceof Element)) return true;

  if (isPicture(old) || isPicture(next)) {
    return isPicture(old) && isPicture(next) && keyOf(old) === keyOf(next);
  }

  if (nameOf(old) !== nameOf(next)) return false;

  // What is or holds a fold stays for its sake, whatever its pictures do
  if (holdsFold(old)) return true;

  const keys = picturesIn(next).map(keyOf);

  return picturesIn(old).every(
    (picture, index) => keyOf(picture) === keys[index],
  );
};

/**
 * Pairs each of `nodes` that is or holds a fold with its old self among `old`:
 * first one that reads the same, wherever it has moved to, then for those left,
 * such as a fold whose text is growing, the next of the same name, in order.
 */
const pairUp = (old: Iterable<Node>, nodes: readonly Node[]) => {
  const withFolds = (all: Iterable<Node>) =>
    [...all].filter(
      (node): node is Element => node instanceof Element && holdsFold(node),
    );

  const before = withFolds(old);
  const after = withFolds(nodes);
  const pairs = new Map<Node, Node>();
  const claimed = new Set<Node>();

  for (const by of [readsAs, nameOf]) {
    const left = new Map<string, Element[]>();

    for (const element of before) {
      if (claimed.has(element)) continue;

      const key = by(element);
      const alike = left.get(key);

      if (alike) alike.push(element);
      else left.set(key, [element]);
    }

    for (const element of after) {
      if (pairs.has(element)) continue;

      const match = left.get(by(element))?.shift();

      if (!match) continue;

      pairs.set(element, match);
      claimed.add(match);
    }
  }

  return { pairs, claimed };
};

/** Makes `parent`'s children read as `nodes`, leaving what's the same alone. */
const patch = (parent: Node, nodes: readonly Node[]) => {
  // All paired before any changes, so no block is taken for another
  const { pairs, claimed } = pairUp(parent.childNodes, nodes);
  let at = parent.firstChild;

  for (const node of nodes) {
    const pair = pairs.get(node);
    // No block moves past another, so one already gone by can't be kept
    const kept = pair?.parentNode === parent ? pair : undefined;

    while (kept && at && at !== kept) {
      const next: ChildNode | null = at.nextSibling;

      at.remove();
      at = next;
    }

    // Another's old self is left for it
    if (!at || (at !== kept && claimed.has(at)) || !canBecome(at, node)) {
      parent.insertBefore(node, at);

      continue;
    }

    // A matched picture stays as it is, and a matched fold stays open or shut
    if (node instanceof Element) {
      // The one style the text sets, which grows with a list's numbers
      if (node instanceof HTMLOListElement && at instanceof HTMLOListElement) {
        at.style.cssText = node.style.cssText;
      }

      if (!isPicture(node)) patch(at, [...node.childNodes]);
    } else if (at.textContent !== node.textContent) {
      at.textContent = node.textContent;
    }

    at = at.nextSibling;
  }

  while (at) {
    const next = at.nextSibling;

    at.remove();
    at = next;
  }
};

const waitingPicture = (alt: string) =>
  h("span", {
    class: "waiting",
    role: alt === "" ? null : "img",
    "aria-label": alt === "" ? null : alt,
  });

const failedPicture = (alt: string, label: string) =>
  h(
    "span",
    { class: "failed" },
    alt !== "" && h("span", {}, alt),
    alt !== "" && " ",
    h("span", {}, label),
  );

/**
 * Written text, such as a description, a reason or an agent's summary,
 * rendered from markdown with GitHub's extensions: tables, task lists,
 * strikethrough and bare links. HTML in the text shows as text, and links
 * with unsafe protocols are dropped, so text from anyone is safe to show.
 * Links open in another tab.
 *
 * A colored box is `:::success`, `:::warning`, `:::danger` or `:::info`,
 * with an optional title (`:::warning Check the key` or
 * `:::warning[Check the key]`), closed by `:::`. It draws as a `gw-alert`
 * that's a note, so it isn't announced. A fold is `<details>` or
 * `<details open>` with a `<summary>`, closed by `</details>`, each on its
 * own line, and draws as a `gw-expansion`. Both take markdown, and nest. It's
 * the only HTML that isn't shown as text.
 *
 * Short text renders at once. Long text is parsed when the page is idle,
 * behind skeleton lines, and added a few blocks a frame, so clicks and scrolls
 * get in between. Text that grew, or keeps a picture or a fold, changes all at
 * once. Headings are sized for text inside a page, not as the page's own
 * headings. Code blocks and wide tables scroll sideways in their own frame,
 * and take a tab stop while they scroll, so the keys can reach what's hidden.
 *
 * A picture with a paragraph to itself, or several that share one with
 * nothing else, shows on its own line at its own size, never wider than the
 * text or taller than `--gw-markdown-image-max-height`. With `images-open`
 * each is a button that fires `gw-image-open`, for the app to show in a
 * `gw-image-viewer`. A picture among words or in a link stays in its line.
 * One that can't be had shows its alternative text and says so. A picture in a
 * shut fold isn't asked for or fetched until the fold is opened.
 *
 * When `content` changes, a picture that's still there stays as it is, and so
 * does a fold with the same summary, open or shut.
 *
 * Set `resolveImage` to fetch pictures the app's own way, such as with a
 * sign-in. Nothing is then asked of an address in the text: only what it
 * returns is loaded. Its signal aborts once the answer isn't wanted: the text
 * no longer has the picture, `resolveImage` is replaced, or the element
 * leaves the page before it answered. The app owns any `blob:` address it
 * returns. Set it before `content`, or in the same task.
 *
 * The element's own box changes as pictures come in, so a `ResizeObserver` on
 * it sees every change of height.
 *
 * @element gw-markdown
 * @summary Written text rendered from markdown, safely.
 *
 * @attr {string} content - The markdown.
 * @attr {string} details-label - The heading of a `<details>` with no `<summary>`. Defaults to `Details`.
 * @attr {boolean} images-open - Makes each picture on its own line a button that fires `gw-image-open`.
 * @attr {string} open-image-label - The name of a picture's button when it has no alternative text. Defaults to `Open image`.
 * @attr {string} image-failed-label - What a picture that can't be had says. Defaults to `This image couldn't be loaded`.
 *
 * @fires {CustomEvent<{ images: readonly GwImage[], index: number }>} gw-image-open - When a picture is pressed, with `images-open`. `images` is every picture on its own line that has an address, in order, leaving out one in a shut fold that was never shown, and `index` the pressed one's place in it, ready for `gw-image-viewer`'s `show()`.
 *
 * @csspart content - The rendered text.
 *
 * @cssprop --gw-markdown-image-max-height - The tallest a picture on its own line shows, as a length. Defaults to `24rem`.
 * @cssprop --gw-markdown-scrollbar-size - Its scrollbars' thickness, on code blocks and wide tables. Defaults to `--gw-scrollbar-inner-size`, `0.25rem`.
 * @cssprop --gw-markdown-scrollbar-radius - Its scrollbar thumbs' corners. Defaults to `--gw-scrollbar-inner-radius`, the thickness, fully round.
 * @cssprop --gw-markdown-scrollbar-thumb - Its scrollbar thumbs' fill. Defaults to `--gw-scrollbar-inner-thumb`.
 * @cssprop --gw-markdown-scrollbar-thumb-hovered - A thumb's fill under the pointer. Defaults to `--gw-scrollbar-inner-thumb-hovered`.
 * @cssprop --gw-markdown-scrollbar-track - Its scrollbars' track. Defaults to `--gw-scrollbar-inner-track`, clear.
 * @cssprop --gw-target-min - The least width and height of a picture's button, with `images-open`. The theme sets it, larger on a touch screen; `0px` turns it off.
 */
export class GwMarkdown extends GwElement {
  static override properties = {
    content: {},
    detailsLabel: { attribute: "details-label" },
    imagesOpen: { attribute: "images-open", type: "boolean" },
    openImageLabel: { attribute: "open-image-label" },
    imageFailedLabel: { attribute: "image-failed-label" },
    resolveImage: { attribute: false },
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

      .picture {
        display: contents;
      }

      .picture img {
        height: auto;
      }

      .pictures {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: flex-start;
      }

      .pictures > br {
        display: none;
      }

      /* A list's marker sits by the top of its pictures, not under them */
      li > .pictures::before {
        content: "\\200b";
        align-self: baseline;
        margin-inline-end: calc(-1 * var(--gw-space-2));
      }

      /* Sized inside the border, so a small one isn't shrunk by it */
      .pictures img,
      .pictures .waiting {
        box-sizing: content-box;
        display: block;
        min-width: 0;
        max-width: calc(100% - 2 * var(--gw-border-width));
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-panel);
      }

      .pictures img {
        max-height: calc(
          var(--gw-markdown-image-max-height, 24rem) - 2 *
            var(--gw-border-width)
        );
      }

      /* A known size keeps its room before the picture loads */
      .pictures img[style] {
        width: min(
          var(--gw-picture-width) * 1px,
          (
              var(--gw-markdown-image-max-height, 24rem) - 2 *
                var(--gw-border-width)
            ) *
            var(--gw-picture-width) / var(--gw-picture-height)
        );
        aspect-ratio: auto var(--gw-picture-width) / var(--gw-picture-height);
      }

      .waiting {
        display: inline-block;
        vertical-align: middle;
        color: transparent;
        background: var(--gw-color-fill-neutral-resting);
        border-radius: var(--gw-radius-xs);
      }

      .waiting:not([width]) {
        width: 3em;
        height: 1em;
      }

      .pictures .waiting:not([width]) {
        width: 12rem;
        height: 6rem;
      }

      /* Big enough to press before its picture loads, or around a tiny one */
      .open {
        display: block;
        min-width: var(--gw-target-min, 0px);
        max-width: 100%;
        min-height: var(--gw-target-min, 0px);
        padding: 0;
        font: inherit;
        color: inherit;
        cursor: zoom-in;
        /* No press look of its own, so the browser's tap highlight stays */
        -webkit-tap-highlight-color: inherit;
        background: none;
        border: 0;
        border-radius: var(--gw-radius-panel);
      }

      .failed {
        display: inline-block;
        max-width: 100%;
        padding-inline: var(--gw-space-2);
        color: var(--gw-color-text-secondary);
        border: var(--gw-border-width) solid var(--gw-color-border-quiet);
        border-radius: var(--gw-radius-control);
      }

      .pictures .failed {
        padding: var(--gw-space-2) var(--gw-space-3);
        border-radius: var(--gw-radius-panel);
      }

      .failed > :first-child:not(:only-child)::after {
        content: " ·" / "";
      }
    `,
    formattedText(".content"),
  ];

  declare content: string;
  declare detailsLabel: string;
  declare imagesOpen: boolean;
  declare openImageLabel: string;
  declare imageFailedLabel: string;

  /**
   * Gives the address to load for each picture's address in the text, such as
   * a `blob:` one the app fetched with a sign-in, or `undefined` when it can't
   * be had. It gets `http:`, `https:` and relative addresses.
   */
  declare resolveImage: ResolveImage | undefined;

  readonly #content = h("div", { class: "content", part: "content" });

  readonly #placeholder = h("gw-skeleton-lines", { lines: 3, hidden: true });

  /** Counts renders, so a long one stops once newer text arrives. */
  #generation = 0;

  /** The text on the page. */
  #drawn = "";

  /** Calls to `resolveImage`, by the address in the text. */
  readonly #asks = new Map<string, Ask>();

  #pictures = new WeakMap<HTMLElement, Picture>();

  /** Whether it has left the page since it last drew. */
  #left = false;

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
    this.detailsLabel = "Details";
    this.imagesOpen = false;
    this.openImageLabel = "Open image";
    this.imageFailedLabel = "This image couldn't be loaded";
    this.resolveImage = undefined;
  }

  override connectedCallback() {
    super.connectedCallback();
    document.fonts?.addEventListener("loading", this.#afterFonts);
    this.#watch();
    this.#afterFonts();

    if (!this.#left) return;

    this.#left = false;

    // What it hadn't got is tried again
    for (const shell of picturesIn(this.#content)) {
      if (this.#pictures.get(shell)?.failed) this.#pictures.delete(shell);
    }

    this.#drawAll();
  }

  override disconnectedCallback() {
    document.fonts?.removeEventListener("loading", this.#afterFonts);
    this.#fit.disconnect();
    super.disconnectedCallback();

    // A move takes it out and puts it back in one task, which isn't leaving
    queueMicrotask(() => {
      if (this.isConnected) return;

      this.#left = true;

      for (const [src, ask] of this.#asks) {
        if (ask.image) continue;

        ask.controller.abort();
        this.#asks.delete(src);
      }
    });
  }

  /** Aborts and drops every call whose address isn't in `kept`. */
  #drop(kept: ReadonlySet<string>) {
    for (const [src, ask] of this.#asks) {
      if (kept.has(src)) continue;

      ask.controller.abort();
      this.#asks.delete(src);
    }
  }

  /** What `resolveImage` has said of `src`, asking it the first time. */
  #ask(src: string) {
    const asked = this.#asks.get(src);

    if (asked) return asked.image;

    const resolve = this.resolveImage;

    if (!resolve || !this.isConnected) return undefined;

    const ask: Ask = { controller: new AbortController() };

    this.#asks.set(src, ask);

    const answer = (image: ResolvedImage | undefined) => {
      if (this.#asks.get(src) !== ask) return;

      if (!this.isConnected) {
        this.#asks.delete(src);

        return;
      }

      ask.image = image ?? null;
      this.#drawAll(src);
    };

    try {
      const result = resolve(src, ask.controller.signal);

      if (result && "then" in result) {
        result.then(answer, () => answer(undefined));
      } else {
        ask.image = result ?? null;
      }
    } catch {
      ask.image = null;
    }

    return ask.image;
  }

  #newImage(shell: HTMLElement, picture: Picture, image: ResolvedImage) {
    const { alt = "", title } = shell.dataset;
    const img = h("img", { alt, title });

    if (this.resolveImage) img.classList.add("waiting");

    if (image.width && image.height) {
      img.width = image.width;
      img.height = image.height;
      img.style.setProperty("--gw-picture-width", `${image.width}`);
      img.style.setProperty("--gw-picture-height", `${image.height}`);
    }

    img.addEventListener("load", () => img.classList.remove("waiting"));
    img.addEventListener("error", () => {
      if (picture.img !== img) return;

      picture.failed = true;
      this.#draw(shell);
    });

    return img;
  }

  /** Fills a picture's stand-in with what there is to show of it. */
  #draw(shell: HTMLElement) {
    const { src = "", alt = "" } = shell.dataset;
    const alone = shell.hasAttribute("data-alone");
    const drawn = this.#pictures.get(shell);

    // In a shut fold nobody sees it, so it isn't asked for or fetched yet
    if (!drawn && shell.closest("gw-expansion:not([open])")) {
      shell.replaceChildren();

      return;
    }

    const picture = drawn ?? {};

    this.#pictures.set(shell, picture);

    // An address micromark dropped as unsafe is left empty
    const image =
      picture.failed || src === ""
        ? null
        : this.resolveImage
          ? this.#ask(src)
          : { src };

    if (!image) {
      picture.img = undefined;
      picture.button = undefined;
      shell.replaceChildren(
        image === null
          ? failedPicture(alt, this.imageFailedLabel)
          : waitingPicture(alt),
      );

      return;
    }

    const img = picture.img ?? this.#newImage(shell, picture, image);

    picture.img = img;

    // Before its address, so it isn't fetched ahead of being seen
    if (alone) {
      img.loading = "lazy";
      img.decoding = "async";
    }

    if (!img.hasAttribute("src")) img.src = image.src;

    let face: HTMLElement = img;

    if (alone && this.imagesOpen) {
      picture.button ??= h("button", { type: "button", class: "open" });
      picture.button.setAttribute("aria-label", alt || this.openImageLabel);
      // The button has its name, which would be read twice
      img.setAttribute("aria-hidden", "true");

      if (img.parentNode !== picture.button) picture.button.append(img);

      face = picture.button;
    } else {
      img.removeAttribute("aria-hidden");
    }

    // Left where it is when it can be, so a focused button keeps the focus
    if (shell.firstChild !== face) shell.replaceChildren(face);
  }

  #drawAll(src?: string) {
    for (const shell of picturesIn(this.#content)) {
      if (src === undefined || shell.dataset.src === src) this.#draw(shell);
    }

    // A picture in a table changes how wide it is, not always its box
    this.#watch();
  }

  /** Draws the new stand-ins, from the pictures the text lost where it can. */
  #fill(lost: HTMLElement[]) {
    for (const shell of picturesIn(this.#content)) {
      if (shell.hasChildNodes()) continue;

      const at = lost.findIndex((old) => keyOf(old) === keyOf(shell));
      const [old] = at < 0 ? [] : lost.splice(at, 1);

      if (!old) {
        this.#draw(shell);

        continue;
      }

      old.toggleAttribute("data-alone", shell.hasAttribute("data-alone"));
      shell.replaceWith(old);
      this.#draw(old);
    }
  }

  #show(blocks: readonly ChildNode[]) {
    const before = picturesIn(this.#content);

    this.#drop(sourcesOf(blocks));
    // Lets go of the blocks about to leave; what stays is watched again below
    this.#fit.disconnect();

    if (this.#content.querySelector(".picture, gw-expansion")) {
      patch(this.#content, blocks);
    } else {
      this.#content.replaceChildren(...blocks);
    }

    this.#fill(before.filter((shell) => !this.#content.contains(shell)));
    this.#watch();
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

  #renderLater(markdown: string, generation: number) {
    // Lines above text that's already drawn would push it down
    this.#placeholder.hidden = this.#content.hasChildNodes();

    whenIdle(() => {
      if (generation !== this.#generation) return;

      const blocks = toBlocks(markdown, this.detailsLabel);
      const sources = sourcesOf(blocks);
      let headings: Set<string | null> | undefined;
      const grew = this.#drawn !== "" && markdown.startsWith(this.#drawn);

      this.#placeholder.hidden = true;
      this.#drawn = markdown;

      // Text that grew, or keeps a picture or a fold, changes in place, all at
      // once
      if (
        grew ||
        picturesIn(this.#content).some((shell) =>
          sources.has(shell.dataset.src ?? ""),
        ) ||
        headingsOf(this.#content.childNodes).some((heading) =>
          (headings ??= new Set(headingsOf(blocks))).has(heading),
        )
      ) {
        this.#show(blocks);

        return;
      }

      this.#drop(sources);
      this.#fit.disconnect();
      this.#content.replaceChildren();

      const next = () => {
        if (generation !== this.#generation) return;

        const added = blocks.splice(0, blocksPerFrame);

        this.#content.append(...added);
        this.#fill([]);
        this.#watch(added);

        if (blocks.length > 0) requestAnimationFrame(next);
      };

      next();
    });
  }

  #open(pressed: HTMLElement) {
    const shells: HTMLElement[] = [];
    const images: GwImage[] = [];

    for (const shell of picturesIn(this.#content)) {
      const img = this.#pictures.get(shell)?.img;

      if (!img || !shell.hasAttribute("data-alone")) continue;

      const { src = "", alt } = shell.dataset;

      const resolved = this.resolveImage
        ? this.#asks.get(src)?.image
        : undefined;

      const width = resolved?.width ?? img.naturalWidth;
      const height = resolved?.height ?? img.naturalHeight;

      shells.push(shell);
      images.push({
        src: img.getAttribute("src") ?? "",
        ...(alt && { name: alt }),
        ...(resolved?.original && { original: resolved.original }),
        ...(width && height && { width, height }),
      });
    }

    this.dispatchEvent(
      new CustomEvent("gw-image-open", {
        detail: { images, index: shells.indexOf(pressed) },
        bubbles: true,
        composed: true,
      }),
    );
  }

  protected override create(root: ShadowRoot) {
    // Neither of these bubbles but `focusout`, so all are heard on the way down
    for (const type of ["load", "error", "focusout"]) {
      this.#content.addEventListener(type, this.#recheck, true);
    }

    // A fold says it has opened this way, however it was opened
    this.#content.addEventListener("toggle", ({ target }) => {
      if (!(target instanceof Element)) return;

      for (const shell of picturesIn(target)) {
        if (!this.#pictures.has(shell)) this.#draw(shell);
      }

      this.#watch([target]);
    });

    this.#content.addEventListener("click", ({ target }) => {
      if (!(target instanceof Element)) return;

      const shell = target.closest("button.open")?.parentElement;

      if (shell) this.#open(shell);
    });

    root.append(this.#placeholder, this.#content);
  }

  protected override update(changed: ReadonlySet<string>) {
    const resolver = changed.has("resolveImage");

    // A new `resolveImage` is asked again for everything
    if (resolver) {
      this.#drop(new Set());
      this.#pictures = new WeakMap();
    }

    if (changed.has("content") || changed.has("detailsLabel")) {
      this.#generation += 1;

      const markdown = this.content;

      if (markdown.length <= renderNow) {
        this.#placeholder.hidden = true;
        this.#drawn = markdown;
        this.#show(toBlocks(markdown, this.detailsLabel));
      } else {
        this.#renderLater(markdown, this.#generation);
      }
    }

    if (
      resolver ||
      changed.has("imagesOpen") ||
      changed.has("openImageLabel") ||
      changed.has("imageFailedLabel")
    ) {
      this.#drawAll();
    }
  }
}

/** The pictures' addresses in the text `blocks` came from. */
const sourcesOf = (blocks: readonly ChildNode[]) =>
  new Set(
    blocks.flatMap((block) =>
      block instanceof Element
        ? picturesIn(block).map((shell) => shell.dataset.src ?? "")
        : [],
    ),
  );

declare global {
  interface HTMLElementTagNameMap {
    "gw-markdown": GwMarkdown;
  }
}
