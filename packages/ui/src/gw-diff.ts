/**
 * `gw-diff`: a change of one or many files, each in a card, with its lines
 * drawn by `@pierre/diffs` and comments on them.
 * Docs: https://groundwork.timmo.dev/components/diff
 *
 * @module
 */
import { CopyFeedback, copiedIcon, copyIcon, type CopyState } from "./copy.js";
import {
  describeFile,
  foldKind,
  holdsLine,
  modeChange,
  rowsOf,
  splitPatch,
  type DiffFile,
  type DiffRow,
  type DiffSide,
} from "./diff-files.js";
import {
  loadDiffs,
  waitingForDiffs,
  type FileView,
  type LibraryAnnotation,
  type LibraryBothContents,
  type LibraryOptions,
  type LibraryRange,
  type LibrarySide,
  type ParsedFile,
  type Scroller,
  type Viewer,
} from "./diffs.js";
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-button.js";
import type {} from "./gw-code.js";
import type {} from "./gw-segmented.js";
import { getStorage } from "./storage.js";
import { base } from "./styles.js";

export type { DiffFile, DiffSide } from "./diff-files.js";

/** A comment an app keeps on a line, or on several, of one file. */
export interface DiffNote {
  readonly id: string;
  readonly path: string;
  readonly side: DiffSide;
  /** The first line. The note sits under the last. */
  readonly start: number;
  readonly end?: number;
}

/** The lines someone picked, first to last as they read down the file. */
export interface DiffSelection {
  readonly path: string;
  /** The side `start` is on. */
  readonly side: DiffSide;
  readonly start: number;
  readonly end: number;
  /** The side `end` is on, which differs for a pick across a change. */
  readonly endSide: DiffSide;
}

/** A file's whole text before and after, so its gaps can open. */
export interface DiffText {
  readonly before: string;
  readonly after: string;
}

export type DiffTexts =
  Readonly<Record<string, DiffText>> | ((file: DiffFile) => Promise<DiffText>);

/** The component's words, to put into another language. */
export interface DiffMessages {
  readonly toolbar: string;
  readonly columns: string;
  readonly oneColumn: string;
  readonly twoColumns: string;
  readonly wrap: string;
  readonly copy: string;
  readonly copied: string;
  readonly copyFailed: string;
  readonly unavailable: string;
  readonly loadError: string;
  readonly fileError: string;
  readonly noChanges: string;
  readonly binary: string;
  readonly mode: string;
  readonly newEmpty: string;
  readonly deletedEmpty: string;
  readonly renamed: string;
  readonly foldedLockfile: string;
  readonly foldedGenerated: string;
  readonly foldedLarge: string;
  readonly keys: string;
}

const defaultMessages: DiffMessages = {
  toolbar: "Diff",
  columns: "Columns",
  oneColumn: "One column",
  twoColumns: "Two columns",
  wrap: "Wrap",
  copy: "Copy",
  copied: "Copied",
  copyFailed: "Couldn't copy",
  unavailable: "The diff viewer isn't available, so this is the patch.",
  loadError: "The diff viewer didn't load, so this is the patch.",
  fileError: "This file's patch couldn't be read, so here it is as it is.",
  noChanges: "No changes.",
  binary: "Binary file, so there are no lines to show.",
  mode: "Its mode changed from {from} to {to}.",
  newEmpty: "A new, empty file.",
  deletedEmpty: "An empty file, deleted.",
  renamed: "Renamed, with no other changes.",
  foldedLockfile: "Folded: lockfile",
  foldedGenerated: "Folded: generated file",
  foldedLarge: "Folded: {count} changed lines",
  keys: "{path}. Up and Down pick a line, Shift extends, Enter selects.",
};

// One box and two boxes for the columns, and MDI's wrap
const oneIcon =
  "M19,3H5C3.89,3 3,3.89 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5C21,3.89 20.1,3 19,3M19,19H5V5H19V19Z";

const twoIcon =
  "M19,3H5A2,2 0 0,0 3,5V19A2,2 0 0,0 5,21H19A2,2 0 0,0 21,19V5A2,2 0 0,0 19,3M11,19H5V5H11V19M19,19H13V5H19V19Z";

const wrapIcon =
  "M21,5H3V7H21V5M3,19H10V17H3V19M3,13H18C19,13 20,13.43 20,15C20,16.57 19,17 18,17H16V15L12,18L16,21V19H18C20.95,19 22,17.73 22,15C22,12.28 21,11 18,11H3V13Z";

// The narrowest the component shows two columns at all, in pixels
const twoColumnsFit = 640;

const theme = "groundwork";

// Code sits on tints, so each color leans toward the strong text to keep
// 4.5:1 against them in every theme and mode
const readable = (color: string, strength: number) =>
  `color-mix(in oklab, var(--gw-color-${color}), var(--gw-color-text-strong) ${strength}%)`;

// The library draws in the page's own colors, which reach into its shadow
// trees as custom properties, so a change of theme or mode needs no redraw
const themeColors = {
  foreground: "var(--gw-color-text-strong)",
  background: "var(--gw-color-surface-lower)",
  "token-keyword": readable("important", 45),
  "token-string": readable("success", 50),
  "token-string-expression": readable("success", 50),
  "token-constant": readable("warning", 60),
  "token-function": readable("info", 50),
  "token-parameter": "var(--gw-color-text-primary)",
  "token-punctuation": readable("text-secondary", 50),
  "token-comment": readable("text-secondary", 50),
  "token-link": readable("accent", 50),
};

// Goes into the library's shadow trees
const libraryCSS = `
  [data-line] { scroll-margin-block: 5rem; }

  @media (forced-colors: active) {
    [data-diff-span] { text-decoration: underline; }
    [data-selected-line] { outline: 1px solid Highlight; outline-offset: -1px; }
  }
`;

const publicSide = (side: LibrarySide): DiffSide =>
  side === "deletions" ? "old" : "new";

const librarySide = (side: DiffSide): LibrarySide =>
  side === "old" ? "deletions" : "additions";

const fill = (text: string, values: Readonly<Record<string, string>>) =>
  text.replaceAll(/\{(\w+)\}/g, (match, key: string) => values[key] ?? match);

/** The nearest box that scrolls up and down around a node, or the page. */
const scrollBoxOf = (node: Node) => {
  let current: Node | null = node;

  while (current !== null) {
    current =
      current instanceof ShadowRoot
        ? current.host
        : ((current instanceof Element ? current.assignedSlot : null) ??
          current.parentNode);

    if (
      current instanceof HTMLElement &&
      current !== document.body &&
      current !== document.documentElement &&
      /auto|scroll/.test(getComputedStyle(current).overflowY)
    ) {
      return current;
    }
  }

  return undefined;
};

/** What the reader picked in the toolbar, over the app's own. */
interface Choice {
  view?: "unified" | "split";
  lines?: "wrap" | "scroll";
}

/** One file's card and what has been drawn in it. */
interface Card {
  readonly file: DiffFile;
  readonly parsed: ParsedFile;
  readonly section: HTMLElement;
  readonly toggle: HTMLButtonElement;
  readonly reason: HTMLElement;
  readonly body: HTMLElement;
  readonly outside: HTMLElement;
  readonly code: HTMLElement | undefined;
  readonly container: HTMLElement | undefined;
  readonly rows: readonly DiffRow[];
  open: boolean;
  view: FileView | undefined;
  annotations: string;
  cursor: { anchor: number; head: number } | undefined;
}

/**
 * A change of one or many files, from a unified patch. Each file is a card
 * with its path, how many lines it adds and removes, and room for an app's
 * own badge or buttons in a slot named `actions:` then the file's path. It
 * folds, and its heading stays at the top while its file scrolls. Files with
 * many changed lines, lockfiles and generated files start folded and say
 * why, and only open files near the screen are drawn.
 *
 * `@pierre/diffs` draws the lines: syntax colors, changed words, gaps and one
 * or two columns, in the theme's colors. It's an optional package an app
 * passes to `setDiffsLoader`; without it, or if it can't load, the patch is
 * shown as it is with a short note.
 *
 * Pressing a line number, or dragging over several, picks them and fires
 * `line-select`; Shift and press extends. From the keyboard, focus a file and
 * use Up and Down, Shift to extend and Enter. An app's comments go in
 * `notes`, each drawn by `renderNote` under its last line, or above the file
 * when that line isn't in the diff.
 *
 * @element gw-diff
 * @summary A change of several files, with comments on lines.
 *
 * @attr {string} patch - The unified diff, of one or many files.
 * @attr {"auto"|"unified"|"split"} view - One column, two, or two when there's room. Defaults to `auto`. The reader's own choice wins where two fit.
 * @attr {"wrap"|"scroll"} lines - Whether long lines wrap or scroll sideways. Defaults to `wrap`.
 * @attr {number} split-width - The component's width, in pixels, from which `auto` shows two columns. Defaults to `1000`. Two columns are never offered below 640.
 * @attr {number} fold-lines - Files with more changed lines than this start folded. Defaults to `150`; `0` folds none for its size.
 * @attr {string} storage-key - Keeps the reader's columns and wrapping in `localStorage` under this key.
 *
 * @prop {DiffTexts} texts - Each file's text before and after, by path, or a function that fetches them, so gaps can open.
 * @prop {DiffNote[]} notes - The comments, by path, side and lines.
 * @prop {(note: DiffNote, target: HTMLElement) => void} renderNote - Draws a note into `target`, which is in the page's own tree and stays while other notes change.
 * @prop {(file: DiffFile, reason: string | undefined) => string | undefined} foldReason - Says why a file starts folded, given the usual reason, or `undefined` to start it open.
 * @prop {Partial<DiffMessages>} messages - The component's words.
 *
 * @slot actions:<path> - A badge or buttons in that file's heading.
 *
 * @csspart toolbar - The toolbar.
 * @csspart file - Each file's card.
 * @csspart header - A file's heading.
 * @csspart body - What's under the heading.
 * @csspart note - A line of the component's own, such as why a file can't be shown.
 *
 * @cssprop --gw-diff-sticky-top - Where headings stick, below an app's own bar. Defaults to `0px`.
 * @cssprop --gw-diff-gap - The space between files. Defaults to `--gw-space-3`.
 *
 * @fires {CustomEvent<DiffSelection>} line-select - When lines are picked.
 */
export class GwDiff extends GwElement {
  static override properties = {
    patch: {},
    view: {},
    lines: {},
    splitWidth: { attribute: "split-width", type: "number" },
    foldLines: { attribute: "fold-lines", type: "number" },
    storageKey: { attribute: "storage-key" },
    texts: { attribute: false },
    notes: { attribute: false },
    renderNote: { attribute: false },
    foldReason: { attribute: false },
    messages: { attribute: false },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-diff-gap, var(--gw-space-3));
        min-width: 0;
        --diffs-font-family: var(--gw-font-mono);
        --diffs-font-size: var(--gw-font-size-s);
        --diffs-line-height: 1.625rem;
        --diffs-addition-color-override: var(--gw-color-success);
        --diffs-deletion-color-override: var(--gw-color-danger);
        --diffs-bg-addition-emphasis-override: color-mix(
          in oklch,
          var(--gw-color-success) 14%,
          transparent
        );
        --diffs-bg-deletion-emphasis-override: color-mix(
          in oklch,
          var(--gw-color-danger) 14%,
          transparent
        );
        --diffs-bg-separator-override: var(--gw-color-surface-default);
        --diffs-fg-number-override: var(--gw-color-text-secondary);
        --diffs-fg-number-addition-override: color-mix(
          in oklab,
          var(--gw-color-success),
          var(--gw-color-text-strong) 60%
        );
        --diffs-fg-number-deletion-override: color-mix(
          in oklab,
          var(--gw-color-danger),
          var(--gw-color-text-strong) 60%
        );
      }

      .bar {
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
        justify-content: flex-end;
      }

      .bar gw-segmented {
        margin-inline-end: auto;
      }

      .files {
        display: contents;
      }

      .bar[hidden],
      .bar [hidden],
      .body[hidden],
      .reason[hidden] {
        display: none;
      }

      .file {
        overflow: clip;
        background: var(--gw-color-surface-lower);
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      .head {
        position: sticky;
        inset-block-start: var(--gw-diff-sticky-top, 0px);
        z-index: 3;
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-1) var(--gw-space-3);
        align-items: center;
        min-height: 3.5rem;
        padding: var(--gw-space-2) var(--gw-space-3) var(--gw-space-2)
          var(--gw-space-4);
        background: var(--gw-color-surface-raised);
        font-size: var(--gw-font-size-s);
      }

      .file[data-open] .head {
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-normal);
      }

      /* The whole heading folds the file; an app's own controls sit over it */
      .toggle {
        display: flex;
        flex: 1 1 10rem;
        flex-direction: column;
        gap: var(--gw-space-0-5);
        align-items: flex-start;
        min-width: 0;
        padding: 0;
        font: inherit;
        color: var(--gw-color-text-strong);
        text-align: start;
        cursor: pointer;
        background: none;
        border: 0;
      }

      .toggle::after {
        position: absolute;
        inset: 0;
        content: "";
      }

      .toggle:focus-visible {
        outline: none;
      }

      .toggle:focus-visible::after {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      .path {
        max-width: 100%;
        font-family: var(--gw-font-mono);
        font-weight: var(--gw-font-weight-strong);
        overflow-wrap: anywhere;
      }

      .reason {
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .actions {
        position: relative;
        display: flex;
        flex-wrap: wrap;
        gap: var(--gw-space-2);
        align-items: center;
      }

      .end {
        display: flex;
        gap: var(--gw-space-3);
        align-items: center;
        margin-inline-start: auto;
        pointer-events: none;
      }

      .counts {
        display: flex;
        gap: var(--gw-space-2);
        font-family: var(--gw-font-mono);
        direction: ltr;
      }

      .added {
        color: color-mix(
          in oklab,
          var(--gw-color-success),
          var(--gw-color-text-strong) 40%
        );
      }

      .removed {
        color: color-mix(
          in oklab,
          var(--gw-color-danger),
          var(--gw-color-text-strong) 40%
        );
      }

      .chevron {
        display: grid;
        place-items: center;
        width: 2rem;
        height: 2rem;
        background: var(--gw-color-fill-neutral-resting);
        border-radius: 50%;
      }

      .chevron::before {
        width: 0.45rem;
        height: 0.45rem;
        content: "";
        border-right: 1.5px solid var(--gw-color-text-primary);
        border-bottom: 1.5px solid var(--gw-color-text-primary);
        rotate: 45deg;
        translate: 0 -0.125rem;
      }

      .file[data-open] .chevron::before {
        rotate: 225deg;
        translate: 0 0.125rem;
      }

      .head:has(.toggle:hover) .chevron {
        background: var(--gw-color-fill-neutral-pressed);
      }

      .note {
        margin: 0;
        padding: var(--gw-space-3) var(--gw-space-4);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      .outside:empty {
        display: none;
      }

      .outside,
      .annotation {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-2);
        padding: var(--gw-space-2);
        font-family: var(--gw-font-sans);
        font-size: var(--gw-font-size-s);
        line-height: 1.5;
        white-space: normal;
      }

      .code:focus-visible {
        outline: var(--gw-focus-width) solid var(--gw-color-focus);
        outline-offset: calc(-1 * var(--gw-focus-width));
      }

      /* Code reads left to right in any page, and follows the page's mode
         rather than the library's own */
      diffs-container {
        display: block;
        direction: ltr;
        color-scheme: inherit;
      }

      .annotation:dir(ltr) {
        direction: inherit;
      }

      @media (forced-colors: active) {
        .chevron {
          border: var(--gw-border-width) solid ButtonBorder;
        }
      }
    `,
  ];

  declare patch: string;
  declare view: "auto" | "unified" | "split";
  declare lines: "wrap" | "scroll";
  declare splitWidth: number;
  declare foldLines: number;
  declare storageKey: string;
  declare texts: DiffTexts | undefined;
  declare notes: readonly DiffNote[];

  declare renderNote:
    ((note: DiffNote, target: HTMLElement) => void) | undefined;

  declare foldReason:
    | ((file: DiffFile, reason: string | undefined) => string | undefined)
    | undefined;

  declare messages: Partial<DiffMessages> | undefined;

  readonly #columns = h("gw-segmented", { size: "small" });

  readonly #wrap = h("gw-button", {
    size: "small",
    variant: "neutral",
    appearance: "plain",
    labels: "auto",
    icon: wrapIcon,
    toggle: true,
  });

  readonly #copy = h("gw-button", {
    size: "small",
    variant: "neutral",
    appearance: "plain",
    labels: "auto",
    icon: copyIcon,
  });

  readonly #bar = h(
    "div",
    { class: "bar", part: "toolbar", role: "toolbar", hidden: "" },
    this.#columns,
    this.#wrap,
    this.#copy,
  );

  readonly #files = h("div", { class: "files" });

  readonly #feedback = new CopyFeedback((state) => this.#showCopy(state));

  /** The drawing in progress or done; a newer one leaves it. */
  #token = 0;

  #scroller: Scroller | undefined;

  #cards: Card[] = [];

  #near: IntersectionObserver | undefined;

  #width = 0;

  readonly #resize = new ResizeObserver(([entry]) => {
    if (entry === undefined) return;

    const before = this.#layout();
    const fitted = this.#width >= twoColumnsFit;

    this.#width = entry.contentRect.width;

    if (fitted !== this.#width >= twoColumnsFit) this.#showBar();

    if (before !== this.#layout()) this.#redraw();
  });

  /** The containers `renderNote` draws into, in the page's own tree. */
  readonly #noteTargets = new Map<
    string,
    { note: DiffNote; target: HTMLElement }
  >();

  #choice: Choice = {};

  #left = false;

  constructor() {
    super();
    this.patch = "";
    this.view = "auto";
    this.lines = "wrap";
    this.splitWidth = 1000;
    this.foldLines = 150;
    this.storageKey = "";
    this.texts = undefined;
    this.notes = [];
    this.renderNote = undefined;
    this.foldReason = undefined;
    this.messages = undefined;
  }

  get #words(): DiffMessages {
    return { ...defaultMessages, ...this.messages };
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#resize.observe(this);

    // Back in the page after leaving it, so draw what leaving took down
    if (this.#left) this.requestUpdate("patch");

    this.#left = false;
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#left = true;
    this.#resize.disconnect();
    waitingForDiffs.delete(this);
    this.#clear();
  }

  /**
   * Unfolds a file, draws it and scrolls to it, once the diff is drawn.
   * Resolves with whether the patch has that path.
   */
  async openFile(path: string) {
    await this.#drawing;

    const card = this.#cards.find((each) => each.file.path === path);

    if (card === undefined) return false;

    this.#setOpen(card, true);
    this.#drawCard(card);
    card.section.scrollIntoView({ block: "start" });
    // Files above that draw on the way can move it
    requestAnimationFrame(() =>
      card.section.scrollIntoView({ block: "start" }),
    );

    return true;
  }

  /** Lets go of the picked lines. */
  clearSelection() {
    for (const card of this.#cards) {
      card.cursor = undefined;
      card.view?.select(null);
    }
  }

  #layout(): "unified" | "split" {
    if (this.#width < twoColumnsFit) return "unified";

    const chosen =
      this.#choice.view ?? (this.view === "auto" ? undefined : this.view);

    return chosen ?? (this.#width >= this.splitWidth ? "split" : "unified");
  }

  #overflow() {
    return this.#choice.lines ?? this.lines;
  }

  #showBar() {
    const words = this.#words;

    this.#bar.setAttribute("aria-label", words.toolbar);
    this.#columns.setAttribute("label", words.columns);
    this.#columns.options = [
      { value: "unified", label: words.oneColumn, icon: oneIcon },
      { value: "split", label: words.twoColumns, icon: twoIcon },
    ];
    this.#columns.value = this.#layout();
    this.#columns.hidden = this.#width < twoColumnsFit;
    setAttribute(this.#wrap, "pressed", this.#overflow() === "wrap");
    this.#wrap.textContent = words.wrap;
    this.#showCopy(this.#feedback.state);
  }

  #showCopy(state: CopyState) {
    const words = this.#words;

    this.#copy.setAttribute("icon", state === "copied" ? copiedIcon : copyIcon);
    this.#copy.textContent = {
      idle: words.copy,
      copied: words.copied,
      failed: words.copyFailed,
    }[state];
  }

  #clear() {
    this.#token++;
    this.#near?.disconnect();
    this.#near = undefined;

    for (const card of this.#cards) card.view?.close();

    this.#cards = [];
    this.#scroller?.close();
    this.#scroller = undefined;
  }

  #note(text: string) {
    return h("p", { class: "note", part: "note" }, text);
  }

  #raw(patch: string) {
    return h("gw-code", { diff: true, content: patch });
  }

  #fallback(words: string) {
    this.#bar.hidden = true;
    this.#files.replaceChildren(this.#note(words), this.#raw(this.patch));
  }

  #drawing: Promise<void> = Promise.resolve();

  async #draw() {
    this.#clear();

    const token = this.#token;

    if (this.patch.trim() === "") {
      this.#bar.hidden = true;
      this.#files.replaceChildren(this.#note(this.#words.noChanges));

      return;
    }

    const loading = loadDiffs();

    if (loading === undefined) {
      waitingForDiffs.add(this);
      this.#fallback(this.#words.unavailable);

      return;
    }

    let viewer: Viewer;

    try {
      viewer = await loading;
    } catch {
      if (token === this.#token) this.#fallback(this.#words.loadError);

      return;
    }

    if (token !== this.#token) return;

    const box = scrollBoxOf(this);

    this.#scroller = viewer.open(box ?? document, theme, themeColors);
    this.#near = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const card = this.#cards.find(
            (each) => each.section === entry.target,
          );

          if (entry.isIntersecting && card !== undefined) this.#drawCard(card);
        }
      },
      { root: box ?? null, rootMargin: "800px 0px" },
    );

    const chunks = splitPatch(this.patch);

    this.#files.replaceChildren();

    for (const [index, chunk] of chunks.entries()) {
      this.#addFile(chunk, `${token}-${index}`);
    }

    if (chunks.length === 0) {
      this.#fallback(this.#words.fileError);

      return;
    }

    this.#bar.hidden = false;
    this.#showBar();
    this.#showNotes();

    for (const card of this.#cards) this.#near.observe(card.section);
  }

  #parse(chunk: string, key: string, contents?: LibraryBothContents) {
    try {
      return this.#scroller?.parse(chunk, key, contents);
    } catch {
      return undefined;
    }
  }

  /** A file's texts as the library takes them, when the app gave them whole. */
  #knownText(file: DiffFile) {
    const texts = this.texts;

    const text = texts instanceof Function ? undefined : texts?.[file.path];

    return text && this.#contents(file, text);
  }

  #contents(file: DiffFile, text: DiffText): LibraryBothContents {
    const key = `${this.#token}:${file.path}`;

    return {
      oldFile: {
        name: file.oldPath ?? file.path,
        contents: text.before,
        cacheKey: `${key}:before`,
      },
      newFile: {
        name: file.path,
        contents: text.after,
        cacheKey: `${key}:after`,
      },
    };
  }

  #addFile(chunk: string, key: string) {
    let parsed = this.#parse(chunk, key);
    const known = parsed && this.#knownText(describeFile(chunk, parsed.meta));

    // With its texts read too, each gap knows its size. Texts that don't fit
    // the patch are left out
    if (parsed && known) {
      parsed =
        this.#parse(chunk, `${key}:whole`, known) ?? this.#parse(chunk, key);
    }

    // A hunk header with nothing read under it is a patch cut short
    if (
      parsed === undefined ||
      (parsed.meta.hunks.length === 0 && /^@@/m.test(chunk))
    ) {
      this.#files.append(
        h(
          "section",
          { class: "file", part: "file" },
          this.#note(this.#words.fileError),
          this.#raw(chunk),
        ),
      );

      return;
    }

    const words = this.#words;
    const file = describeFile(chunk, parsed.meta);
    const kind = foldKind(file, chunk, this.foldLines);

    const usual =
      kind === undefined
        ? undefined
        : fill(
            {
              lockfile: words.foldedLockfile,
              generated: words.foldedGenerated,
              large: words.foldedLarge,
            }[kind],
            { count: String(file.additions + file.deletions) },
          );

    const why = this.foldReason ? this.foldReason(file, usual) : usual;
    const mode = modeChange(chunk);
    const drawn = parsed.meta.hunks.length > 0;

    const remarks = [
      file.binary ? words.binary : undefined,
      mode ? fill(words.mode, mode) : undefined,
      !drawn && !file.binary && file.status === "new"
        ? words.newEmpty
        : undefined,
      !drawn && !file.binary && file.status === "deleted"
        ? words.deletedEmpty
        : undefined,
      !drawn && !file.binary && !mode && file.status === "renamed"
        ? words.renamed
        : undefined,
    ].filter((remark) => remark !== undefined);

    const container = drawn
      ? document.createElement("diffs-container")
      : undefined;

    const code = container
      ? h(
          "div",
          {
            class: "code",
            tabindex: "0",
            role: "group",
            "aria-label": fill(words.keys, { path: file.path }),
          },
          container,
        )
      : undefined;

    const outside = h("div", { class: "outside" });

    const body = h(
      "div",
      { class: "body", part: "body" },
      outside,
      ...remarks.map((remark) => this.#note(remark)),
      ...(code ? [code] : []),
    );

    const path =
      file.oldPath === undefined ? file.path : `${file.oldPath} → ${file.path}`;

    const reason = h("span", { class: "reason" }, why ?? "");

    const toggle = h(
      "button",
      { class: "toggle", type: "button" },
      h("span", { class: "path" }, h("bdi", { dir: "ltr" }, path)),
      reason,
    );

    const section = h(
      "section",
      { class: "file", part: "file", "aria-label": file.path },
      h(
        "div",
        { class: "head", part: "header" },
        toggle,
        h(
          "span",
          { class: "actions" },
          h("slot", { name: `actions:${file.path}` }),
        ),
        h(
          "span",
          { class: "end" },
          ...(drawn
            ? [
                h(
                  "span",
                  { class: "counts" },
                  h("span", { class: "added" }, `+${file.additions}`),
                  h("span", { class: "removed" }, `−${file.deletions}`),
                ),
              ]
            : []),
          h("span", { class: "chevron", "aria-hidden": "true" }),
        ),
      ),
      body,
    );

    const card: Card = {
      file,
      parsed,
      section,
      toggle,
      reason,
      body,
      outside,
      code,
      container,
      rows: rowsOf(parsed.meta),
      open: true,
      view: undefined,
      annotations: "",
      cursor: undefined,
    };

    toggle.addEventListener("click", () => {
      this.#setOpen(card, !card.open);

      if (card.open) this.#drawCard(card);
    });
    code?.addEventListener("keydown", (event) => this.#onKey(card, event));

    this.#cards.push(card);
    this.#files.append(section);
    this.#setOpen(card, why === undefined);
  }

  #setOpen(card: Card, open: boolean) {
    card.open = open;
    card.body.hidden = !open;
    card.toggle.setAttribute("aria-expanded", String(open));
    card.section.toggleAttribute("data-open", open);
    card.reason.hidden = open || card.reason.textContent === "";

    // Holds its height until it's drawn, so the page scrolls true
    if (card.container && !card.view) {
      card.container.style.minBlockSize = `${card.rows.length * 1.625}rem`;
    }
  }

  #options(card: Card): LibraryOptions {
    const texts = this.texts;
    const { file } = card;

    const options: LibraryOptions = {
      theme,
      themeType: "system",
      diffStyle: this.#layout(),
      diffIndicators: "classic",
      lineDiffType: "word-alt",
      hunkSeparators: "line-info",
      overflow: this.#overflow(),
      disableFileHeader: true,
      enableLineSelection: true,
      lineHoverHighlight: "number",
      unsafeCSS: libraryCSS,
      onLineSelectionEnd: (range) => this.#picked(card, range),
      renderAnnotation: (annotation) =>
        h(
          "div",
          { class: "annotation" },
          ...annotation.metadata
            .split("\n")
            .map((id) => h("slot", { name: `gw-note-${id}` })),
        ),
    };

    // Texts given whole are read with the patch; only a fetch waits for a gap
    if (!(texts instanceof Function)) return options;

    return {
      ...options,
      loadDiffFiles: async () => this.#contents(file, await texts(file)),
    };
  }

  #drawCard(card: Card) {
    if (!card.open || card.view || !card.container) return;

    const rem = Number.parseFloat(
      getComputedStyle(document.documentElement).fontSize,
    );

    card.view = card.parsed.view(this.#options(card), {
      hunkLineCount: 50,
      lineHeight: rem * 1.625,
      diffHeaderHeight: 44,
      spacing: 8,
    });
    card.container.style.minBlockSize = "";
    card.view.draw(card.container, this.#annotationsOf(card));
  }

  /** Draws the files again with the columns and wrapping they have now. */
  #redraw() {
    this.#showBar();

    for (const card of this.#cards) {
      if (!card.view || !card.container) continue;

      card.view.setOptions(this.#options(card));
      card.view.draw(card.container, this.#annotationsOf(card));
    }
  }

  /** The file's notes that sit under a line, one entry for each such line. */
  #annotationsOf(card: Card) {
    const lines = new Map<string, LibraryAnnotation>();

    for (const note of this.notes) {
      const line = note.end ?? note.start;

      if (
        note.path !== card.file.path ||
        !holdsLine(card.parsed.meta, note.side, line)
      ) {
        continue;
      }

      const key = `${note.side}:${line}`;
      const before = lines.get(key)?.metadata;

      lines.set(key, {
        side: librarySide(note.side),
        lineNumber: line,
        metadata: before === undefined ? note.id : `${before}\n${note.id}`,
      });
    }

    return [...lines.values()];
  }

  #showNotes() {
    const kept = new Set<string>();

    for (const note of this.notes) {
      kept.add(note.id);

      let entry = this.#noteTargets.get(note.id);
      const fresh = entry?.note !== note;

      if (entry === undefined) {
        const target = h("div", {
          slot: `gw-note-${note.id}`,
          "data-gw-note": note.id,
        });

        entry = { note, target };
        this.#noteTargets.set(note.id, entry);
        this.append(target);
      }

      entry.note = note;

      if (fresh) this.renderNote?.(note, entry.target);
    }

    for (const [id, { target }] of this.#noteTargets) {
      if (kept.has(id)) continue;

      target.remove();
      this.#noteTargets.delete(id);
    }

    for (const card of this.#cards) {
      const outside = this.notes.filter(
        (note) =>
          note.path === card.file.path &&
          !holdsLine(card.parsed.meta, note.side, note.end ?? note.start),
      );

      card.outside.replaceChildren(
        ...outside.map((note) => h("slot", { name: `gw-note-${note.id}` })),
      );

      const annotations = this.#annotationsOf(card);
      const signature = JSON.stringify(annotations);

      if (card.view && card.container && signature !== card.annotations) {
        card.view.draw(card.container, annotations);
      }

      card.annotations = signature;
    }
  }

  #emit(card: Card, first: DiffRow, last: DiffRow) {
    this.dispatchEvent(
      new CustomEvent<DiffSelection>("line-select", {
        bubbles: true,
        composed: true,
        detail: {
          path: card.file.path,
          side: publicSide(first.side),
          start: first.line,
          end: last.line,
          endSide: publicSide(last.side),
        },
      }),
    );
  }

  /** One pick at a time, whichever file it's in. */
  #only(card: Card) {
    for (const other of this.#cards) {
      if (other === card) continue;

      other.cursor = undefined;
      other.view?.select(null);
    }
  }

  #picked(card: Card, range: LibraryRange | null) {
    if (range === null) return;

    const side = range.side ?? "additions";
    let first: DiffRow = { side, line: range.start };
    let last: DiffRow = { side: range.endSide ?? side, line: range.end };

    // A drag upwards gives its lines the other way round
    const from = card.view?.row(first.line, first.side) ?? first.line;
    const to = card.view?.row(last.line, last.side) ?? last.line;

    if (from > to) [first, last] = [last, first];

    this.#only(card);
    this.#emit(card, first, last);
  }

  #onKey(card: Card, event: KeyboardEvent) {
    if (event.altKey || event.ctrlKey || event.metaKey) return;

    // An app's own controls inside a note keep their keys
    if (event.composedPath()[0] !== card.code) return;

    const { cursor, rows } = card;

    if (event.key === "Escape" && cursor) {
      event.preventDefault();
      card.cursor = undefined;
      card.view?.select(null);

      return;
    }

    if ((event.key === "Enter" || event.key === " ") && cursor) {
      event.preventDefault();

      const first = rows[Math.min(cursor.anchor, cursor.head)];
      const last = rows[Math.max(cursor.anchor, cursor.head)];

      if (first && last) this.#emit(card, first, last);

      return;
    }

    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];

    if (step === undefined || rows.length === 0) return;

    event.preventDefault();
    this.#only(card);

    const head = cursor
      ? Math.min(rows.length - 1, Math.max(0, cursor.head + step))
      : 0;

    const anchor = event.shiftKey ? (cursor?.anchor ?? head) : head;
    const from = rows[anchor];
    const to = rows[head];

    if (!from || !to) return;

    card.cursor = { anchor, head };
    card.view?.select({
      start: from.line,
      side: from.side,
      end: to.line,
      endSide: to.side,
    });
    requestAnimationFrame(() => {
      const picked = card.container?.shadowRoot?.querySelectorAll(
        "[data-line][data-selected-line]",
      );

      const end = picked?.[head < anchor ? 0 : picked.length - 1];

      end?.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
  }

  protected override create(root: ShadowRoot) {
    this.#columns.addEventListener("change", () => {
      this.#choose(
        "view",
        this.#columns.value === "split" ? "split" : "unified",
      );
    });
    this.#wrap.addEventListener("click", () => {
      this.#choose("lines", this.#overflow() === "wrap" ? "scroll" : "wrap");
    });
    this.#copy.addEventListener("click", () => {
      void this.#feedback.copy(this.patch);
    });
    root.append(this.#bar, this.#files);
  }

  #choose(name: "view" | "lines", value: string) {
    this.#choice = { ...this.#choice, [name]: value };

    if (this.storageKey !== "") {
      getStorage().set(`${this.storageKey}-${name}`, value);
    }

    this.#redraw();
  }

  #readChoice() {
    if (this.storageKey === "") return;

    const view = getStorage().get(`${this.storageKey}-view`);
    const lines = getStorage().get(`${this.storageKey}-lines`);

    const choice: Choice = {};

    if (view === "unified" || view === "split") choice.view = view;

    if (lines === "wrap" || lines === "scroll") choice.lines = lines;

    this.#choice = choice;
  }

  protected override update(changed: ReadonlySet<string>) {
    if (changed.has("storageKey")) this.#readChoice();

    if (
      ["patch", "texts", "foldLines", "foldReason", "messages"].some((name) =>
        changed.has(name),
      )
    ) {
      this.#drawing = this.#draw();

      return;
    }

    if (changed.has("notes") || changed.has("renderNote")) {
      // A new way to draw them draws every note again
      if (changed.has("renderNote")) {
        for (const [id, entry] of this.#noteTargets) {
          this.renderNote?.(entry.note, entry.target);
          this.#noteTargets.set(id, entry);
        }
      }

      this.#showNotes();
    }

    if (
      ["view", "lines", "splitWidth", "storageKey"].some((name) =>
        changed.has(name),
      )
    ) {
      this.#redraw();
    }
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-diff": GwDiff;
  }
}
