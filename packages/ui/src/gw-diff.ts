/**
 * `gw-diff`: a change of one or many files, each in a card, drawn by
 * `@pierre/diffs`.
 * Docs: https://groundwork.timmo.dev/components/diff
 *
 * @module
 */
import {
  loadDiffs,
  waitingForDiffs,
  type Diffs,
  type LibraryFile,
  type LibraryInstance,
  type LibraryVirtualizer,
} from "./diffs.js";
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-code.js";
import { base } from "./styles.js";

const theme = "groundwork";

// The library draws in the page's own colors, which reach into its shadow
// trees as custom properties, so a change of theme or mode needs no redraw
const themeColors = {
  foreground: "var(--gw-color-text-primary)",
  background: "var(--gw-color-surface-lower)",
  "token-keyword": "var(--gw-color-important)",
  "token-string": "var(--gw-color-success)",
  "token-string-expression": "var(--gw-color-success)",
  "token-constant": "var(--gw-color-warning)",
  "token-function": "var(--gw-color-info)",
  "token-parameter": "var(--gw-color-text-primary)",
  "token-punctuation": "var(--gw-color-text-secondary)",
  "token-comment": "var(--gw-color-text-secondary)",
  "token-link": "var(--gw-color-accent)",
};

const registered = new WeakSet<Diffs>();

const splitPatch = (patch: string) => {
  const git = /^diff --git /m.test(patch);

  return patch
    .split(git ? /^(?=diff --git )/m : /^(?=--- [^\n]*\n\+\+\+ )/m)
    .filter((chunk) => chunk.startsWith(git ? "diff --git " : "--- "));
};

export class GwDiff extends GwElement {
  static override properties = {
    patch: {},
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: flex;
        flex-direction: column;
        gap: var(--gw-space-3);
        --diffs-font-family: var(--gw-font-mono);
        --diffs-font-size: var(--gw-font-size-s);
        --diffs-line-height: 1.625rem;
        --diffs-addition-color-override: var(--gw-color-success);
        --diffs-deletion-color-override: var(--gw-color-danger);
        --diffs-bg-addition-emphasis-override: color-mix(
          in oklch,
          var(--gw-color-success) 30%,
          transparent
        );
        --diffs-bg-deletion-emphasis-override: color-mix(
          in oklch,
          var(--gw-color-danger) 30%,
          transparent
        );
        --diffs-bg-separator-override: var(--gw-color-surface-default);
        --diffs-fg-number-override: var(--gw-color-text-secondary);
      }

      .file {
        overflow: clip;
        border: var(--gw-border-width) solid var(--gw-color-border-normal);
        border-radius: var(--gw-radius-panel);
      }

      .head {
        position: sticky;
        inset-block-start: var(--gw-diff-sticky-top, 0px);
        z-index: 2;
        padding: var(--gw-space-3) var(--gw-space-4);
        background: var(--gw-color-surface-raised);
        border-block-end: var(--gw-border-width) solid
          var(--gw-color-border-normal);
        font: var(--gw-font-weight-strong) var(--gw-font-size-s)
          var(--gw-font-mono);
        color: var(--gw-color-text-strong);
      }

      /* Code reads left to right in any page, and follows the page's mode
         rather than the library's own */
      diffs-container {
        direction: ltr;
        color-scheme: inherit;
      }
    `,
  ];

  declare patch: string;

  readonly #view = h("div", { style: "display: contents" });

  #token = 0;

  #virtualizer: LibraryVirtualizer | undefined;

  #instances: LibraryInstance[] = [];

  constructor() {
    super();
    this.patch = "";
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    waitingForDiffs.delete(this);
    this.#clear();
  }

  override connectedCallback() {
    super.connectedCallback();
    if (this.#token > 0) this.requestUpdate("patch");
  }

  #clear() {
    this.#token++;

    for (const instance of this.#instances) instance.cleanUp();

    this.#instances = [];
    this.#virtualizer?.cleanUp();
    this.#virtualizer = undefined;
  }

  #fallback(note: string) {
    const code = h("gw-code", { diff: true, content: this.patch });

    this.#view.replaceChildren(h("p", { part: "note" }, note), code);
  }

  async #draw() {
    this.#clear();

    const token = this.#token;
    const loading = loadDiffs();

    if (loading === undefined) {
      waitingForDiffs.add(this);
      this.#fallback("The diff viewer isn't available, so this is the patch.");

      return;
    }

    let diffs: Diffs;

    try {
      diffs = await loading;
    } catch {
      if (token === this.#token) {
        this.#fallback("The diff viewer didn't load, so this is the patch.");
      }

      return;
    }

    if (token !== this.#token) return;

    if (!registered.has(diffs)) {
      diffs.registerCustomCSSVariableTheme(theme, themeColors);
      registered.add(diffs);
    }

    const virtualizer = new diffs.Virtualizer();

    virtualizer.setup(document);
    this.#virtualizer = virtualizer;
    this.#view.replaceChildren();

    for (const [index, chunk] of splitPatch(this.patch).entries()) {
      const file: LibraryFile | undefined = diffs.processFile(chunk, {
        cacheKey: `${token}-${index}`,
        isGitDiff: chunk.startsWith("diff --git "),
        throwOnError: false,
      });

      if (file === undefined) continue;

      const container = document.createElement("diffs-container");

      this.#view.append(
        h(
          "section",
          { class: "file", part: "file" },
          h("div", { class: "head", part: "header" }, file.name),
          container,
        ),
      );

      const instance = new diffs.VirtualizedFileDiff(
        {
          theme,
          themeType: "system",
          diffStyle: "unified",
          diffIndicators: "classic",
          lineDiffType: "word-alt",
          hunkSeparators: "line-info",
          overflow: "wrap",
          disableFileHeader: true,
        } as never,
        virtualizer as never,
      ) as LibraryInstance;

      this.#instances.push(instance);
      instance.render({ fileDiff: file, fileContainer: container });
    }
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#view);
  }

  protected override update() {
    void this.#draw();
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-diff": GwDiff;
  }
}
