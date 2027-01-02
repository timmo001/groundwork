/**
 * `gw-diagram`: a flow or structure drawn from Mermaid source, or one drawn
 * as SVG from nodes and edges, which can show live state and be picked from.
 * Docs: https://groundwork.timmo.dev/components/diagram
 *
 * @module
 */
import { GwElement, css, h, setAttribute } from "./element.js";
import type {} from "./gw-code.js";
import { dragScroll } from "./drag-scroll.js";
import { base, type Tone } from "./styles.js";

/** A node's live state, drawn as a dot in its tone. */
export interface DiagramNodeStatus {
  readonly tone: Tone;
  /** The state in words, as part of the node's name. */
  readonly label: string;
  readonly pulse?: boolean;
}

export interface DiagramNode {
  readonly id: string;
  readonly label: string;
  /** A smaller second line, cut to two lines. */
  readonly detail?: string;
  readonly tone?: Tone;
  readonly status?: DiagramNodeStatus;
  /** A short pill under the label. */
  readonly badge?: string;
  readonly muted?: boolean;
  /** Can't be picked. */
  readonly disabled?: boolean;
}

export interface DiagramEdge {
  readonly from: string;
  readonly to: string;
  readonly label?: string;
  readonly tone?: Tone;
  readonly dashed?: boolean;
}

/** The part of Mermaid's API the diagram uses. */
export interface Mermaid {
  initialize(config: {
    readonly startOnLoad: boolean;
    readonly securityLevel: "strict";
    readonly theme: "base";
    readonly themeVariables: Readonly<Record<string, string | boolean>>;
  }): void;
  render(id: string, source: string): Promise<{ svg: string }>;
}

declare global {
  // A page that inlines Mermaid provides it here
  var mermaid: Mermaid | undefined;
}

const svgNamespace = "http://www.w3.org/2000/svg";

const tones: readonly Tone[] = [
  "accent",
  "info",
  "success",
  "warning",
  "danger",
  "important",
];

/** Loads Mermaid's module, as `() => import("mermaid")` does. */
export type MermaidLoader = () => Promise<{ readonly default: Mermaid }>;

let mermaidLoader: MermaidLoader | undefined;

// Diagrams that found no Mermaid, drawn again once a loader is set
const waiting = new Set<GwDiagram>();

/**
 * Where `gw-diagram` loads Mermaid from when the page has no `mermaid`
 * global. An app that installs the optional `mermaid` package passes its own
 * import, so only its bundle names Mermaid and an app without it builds
 * unchanged. Diagrams already on the page that found no Mermaid draw again.
 *
 * ```ts
 * setMermaidLoader(() => import("mermaid"));
 * ```
 */
export const setMermaidLoader = (loader: MermaidLoader) => {
  mermaidLoader = loader;

  for (const diagram of waiting) diagram.requestUpdate("source");

  waiting.clear();
};

/**
 * Mermaid, from the page when it provides one, else the app's loader, or
 * `undefined` straight away when there's neither yet.
 */
const loadMermaid = (): Promise<Mermaid> | undefined => {
  if (globalThis.mermaid) return Promise.resolve(globalThis.mermaid);

  return mermaidLoader?.().then((module) => module.default);
};

// Mermaid's configuration and render ids are global, so renders go one at a
// time, each with its own theme
let queue: Promise<unknown> = Promise.resolve();

let renders = 0;

const element = <K extends keyof SVGElementTagNameMap>(
  tag: K,
  attributes: Readonly<Record<string, string | number | undefined>> = {},
  ...children: readonly (Node | string)[]
) => {
  const node = document.createElementNS(svgNamespace, tag);

  for (const [name, value] of Object.entries(attributes)) {
    if (value !== undefined) node.setAttribute(name, String(value));
  }

  node.append(...children);

  return node;
};

/** The average width of a character, as a share of the font size. */
const charWidth = 0.58;

/** Text cut to `chars` characters, ending in an ellipsis. */
const ellipsize = (text: string, chars: number) =>
  text.length <= chars
    ? text
    : `${text.slice(0, Math.max(1, chars - 1)).trimEnd()}…`;

/**
 * Wraps a label into lines of at most `chars` characters, on spaces, breaking
 * a longer word. Past `most` lines, the last ends in an ellipsis.
 */
const wrap = (
  label: string,
  chars: number,
  most = Number.POSITIVE_INFINITY,
) => {
  const lines: string[] = [];
  let line = "";

  for (let word of label.trim().split(/\s+/)) {
    if (line !== "" && line.length + word.length + 1 > chars) {
      lines.push(line);
      line = "";
    }

    while (word.length > chars) {
      lines.push(word.slice(0, chars));
      word = word.slice(chars);
    }

    line = line === "" ? word : `${line} ${word}`;
  }

  if (line !== "") lines.push(line);

  if (lines.length <= most) return lines;

  const kept = lines.slice(0, most);

  kept[most - 1] = `${(kept[most - 1] ?? "").slice(0, chars - 1).trimEnd()}…`;

  return kept;
};

// Where the browser can't move a node in place, it's inserted again
const canMove = "moveBefore" in Element.prototype;

/**
 * Makes `wanted` the element children of `parent`, moving as few as it can,
 * so the ones that stay keep their focus and animations.
 */
const reconcile = (parent: Element, wanted: readonly Element[]) => {
  const keep = new Set(wanted);

  for (const child of Array.from(parent.children)) {
    if (!keep.has(child)) child.remove();
  }

  let at = parent.firstElementChild;

  for (const child of wanted) {
    if (child === at) {
      at = at.nextElementSibling;
    } else if (child.parentNode === parent && canMove) {
      // Unlike insertBefore, this moves without restarting anything
      parent.moveBefore(child, at);
    } else {
      parent.insertBefore(child, at);
    }
  }
};

/** A node's elements, kept while its id is drawn. */
interface Drawn {
  readonly group: SVGGElement;
  readonly title: SVGTitleElement;
  readonly hit: SVGRectElement;
  readonly box: SVGRectElement;
  readonly ring: SVGRectElement;
  readonly dot: SVGCircleElement;
  readonly text: SVGTextElement;
  readonly detail: SVGTextElement;
  readonly badge: SVGGElement;
  readonly pill: SVGRectElement;
  readonly pillText: SVGTextElement;
}

/** Where a node was last drawn, for the keys. */
interface Placed {
  readonly node: DiagramNode;
  readonly depth: number;
  /** Its center across the flow, as drawn. */
  readonly across: number;
  readonly parent: string | undefined;
  readonly children: readonly string[];
  readonly into: readonly string[];
  readonly out: readonly string[];
}

/** Sizes in pixels, from the page's tokens. */
interface Metrics {
  readonly width: number;
  readonly gap: number;
  readonly crossGap: number;
  readonly fontSize: number;
  readonly small: number;
  readonly smallest: number;
  readonly target: number;
  readonly focusWidth: number;
  readonly focusOffset: number;
}

const drawn = (): Drawn => {
  const parts = {
    group: element("g", { class: "node" }),
    title: element("title"),
    hit: element("rect", { class: "node-hit", "aria-hidden": "true" }),
    box: element("rect", { class: "node-box" }),
    ring: element("rect", {
      class: "node-focus",
      part: "node-focus",
      "aria-hidden": "true",
    }),
    dot: element("circle", {
      class: "status-dot",
      part: "node-status",
      "aria-hidden": "true",
    }),
    text: element("text", { class: "node-label" }),
    detail: element("text", { class: "node-detail", part: "node-detail" }),
    badge: element("g", { class: "node-badge", part: "node-badge" }),
    pill: element("rect"),
    pillText: element("text", { "dominant-baseline": "central" }),
  };

  parts.badge.append(parts.pill, parts.pillText);

  return parts;
};

const attributes = (
  target: Element,
  values: Readonly<Record<string, string | number | null | undefined>>,
) => {
  for (const [name, value] of Object.entries(values)) {
    setAttribute(target, name, value);
  }
};

const rows = (
  target: SVGTextElement,
  lines: readonly string[],
  x: number,
  first: number,
  lineHeight: number,
) => {
  target.replaceChildren(
    ...lines.map((line, index) =>
      element(
        "tspan",
        { x, y: first + index * lineHeight, "dominant-baseline": "central" },
        line,
        // Takes no width, and keeps the words apart where the text is read
        element("tspan", { class: "break" }, " "),
      ),
    ),
  );
};

/**
 * A flow or structure, drawn two ways. With Mermaid source, in its text or
 * `source`, it's drawn by Mermaid, themed from the page's tokens and drawn
 * again when the theme or mode changes. Mermaid comes from the page's own
 * `mermaid` global when it has one, else from the loader an app that installs
 * the optional `mermaid` package passes to `setMermaidLoader`; without
 * either, or if it can't load, the source is shown in a code block with a
 * short note.
 * Without source, `nodes` and `edges` are drawn as SVG in the theme's colors.
 * In the `rank` layout each node's column (or row) is its longest path from a
 * start. The `tree` layout places each node under one parent, centered on its
 * children, and draws any other edge dashed behind them. With `interactive`,
 * nodes are picked with a press, Enter or Space, and the arrows, Home and End
 * move between them. New `nodes` update the drawing in place, so focus and
 * scrolling stay put.
 *
 * @element gw-diagram
 * @summary A diagram from Mermaid source, or from nodes and edges.
 *
 * @attr {string} source - Mermaid source. Its text content does the same, and `source` wins when both are set.
 * @attr {DiagramNode[]} nodes - The lite diagram's nodes, as JSON: `{ id, label, detail?, tone?, status?, badge?, muted?, disabled? }`, with `status` as `{ tone, label, pulse? }`.
 * @attr {DiagramEdge[]} edges - The lite diagram's edges, as JSON: `{ from, to, label?, tone?, dashed? }`.
 * @attr {"right"|"down"} direction - Which way the lite diagram flows. Defaults to `right`.
 * @attr {"rank"|"tree"} layout - How the lite diagram places its nodes. Defaults to `rank`.
 * @attr {boolean} interactive - Lite nodes can be picked, by pointer and keys. Without it the drawing is one image.
 * @attr {string} selected - The id of the node shown as selected. A pick doesn't change it; set it from `pick`.
 * @attr {"contain"|"scroll"} fit - Whether a wide lite diagram shrinks to fit or keeps its size and scrolls sideways. Defaults to `contain`, or `scroll` with `interactive` or the `tree` layout.
 * @attr {string} label - The flow in words, for assistive technology. Without it the lite diagram builds one from its edges.
 * @attr {string} to-label - The word between two nodes in the built description. Defaults to `to`.
 * @attr {string} unavailable-label - The note shown with the source when Mermaid can't load. Defaults to `Mermaid isn't available, so this is its source.`
 * @attr {string} error-label - The note shown with the source when Mermaid can't draw it. Defaults to `Mermaid couldn't draw this, so this is its source.`
 *
 * @slot - Mermaid source, as text, in place of `source`.
 *
 * @fires {CustomEvent<{ id: string, node: DiagramNode }>} pick - A node of an `interactive` diagram was pressed, unless it's `disabled`.
 *
 * @csspart diagram - The drawing's frame, for both kinds.
 * @csspart node - Each lite node.
 * @csspart selected - The selected node, as `::part(node selected)`.
 * @csspart node-detail - A node's second line.
 * @csspart node-status - A node's status dot.
 * @csspart node-badge - A node's badge.
 * @csspart node-focus - The ring around a focused node.
 * @csspart edge - Each lite edge's line.
 * @csspart edge-label - Each lite edge's label.
 * @csspart note - The note shown above the source when Mermaid can't draw it.
 *
 * @cssprop --gw-diagram-node-width - A lite node's width. Defaults to `9rem`, and grows with `--gw-font-size-multiplier`.
 * @cssprop --gw-diagram-gap - The space between lite nodes along the flow. Defaults to `2.5rem`.
 * @cssprop --gw-diagram-cross-gap - The space between lite nodes across the flow. Defaults to `--gw-diagram-gap`, or `0.75rem` in the `tree` layout.
 * @cssprop --gw-diagram-selected-border - The selected node's border. Defaults to `--gw-color-accent`.
 * @cssprop --gw-diagram-muted-dash - A muted node's border dashes. Defaults to `4 3`.
 * @cssprop --gw-diagram-edge-dash - A dashed edge's dashes. Defaults to `6 4`.
 */
export class GwDiagram extends GwElement {
  static override properties = {
    source: {},
    nodes: { type: "json" },
    edges: { type: "json" },
    direction: { reflect: true },
    layout: { reflect: true },
    interactive: { type: "boolean", reflect: true },
    selected: { reflect: true },
    fit: { reflect: true },
    label: {},
    toLabel: { attribute: "to-label" },
    unavailableLabel: { attribute: "unavailable-label" },
    errorLabel: { attribute: "error-label" },
  } as const;

  static override styles = [
    base,
    css`
      :host {
        display: block;
      }

      .diagram {
        overflow-x: auto;
      }

      .diagram svg {
        display: block;
        max-width: 100%;
        height: auto;
        margin-inline: auto;
      }

      .diagram[data-fit="scroll"] {
        overscroll-behavior-x: contain;
      }

      .diagram[data-fit="scroll"] svg {
        max-width: none;
      }

      /* Only watched for size, as the tokens it's made of change */
      .ruler {
        position: absolute;
        visibility: hidden;
        pointer-events: none;
        width: calc(
          var(--gw-diagram-node-width, 9rem) + var(--gw-diagram-gap, 2.5rem) +
            var(--gw-diagram-cross-gap, 0px) + var(--gw-target-min, 0px)
        );
        height: 1em;
        font-size: var(--gw-font-size-s);
      }

      .node-box {
        fill: var(--gw-color-surface-raised);
        stroke: var(--gw-color-border-loud);
        stroke-width: 1.5;
      }

      .node text,
      .edge-label {
        font-family: var(--gw-font-sans);
        font-size: var(--gw-font-size-s);
      }

      .node text {
        fill: var(--gw-color-text-strong);
        text-anchor: middle;
      }

      .node text.node-detail {
        font-size: var(--gw-font-size-xs);
        fill: var(--gw-color-text-secondary);
      }

      .node .break {
        font-size: 0;
      }

      .node-badge rect {
        fill: var(--gw-color-fill-neutral-resting);
      }

      .node .node-badge text {
        font-size: var(--gw-font-size-2xs);
      }

      .node-hit {
        fill: transparent;
      }

      .node-focus {
        fill: none;
        stroke: var(--gw-color-focus);
        stroke-width: var(--gw-focus-width);
        visibility: hidden;
        pointer-events: none;
      }

      .node:focus-visible {
        outline: none;
      }

      .node:focus-visible .node-focus {
        visibility: visible;
      }

      .node[role="button"] {
        cursor: pointer;
        user-select: none;
      }

      .node[aria-disabled="true"] {
        cursor: default;
        opacity: 0.6;
      }

      @media (hover: hover) {
        .node[role="button"]:not([aria-disabled="true"]):hover .node-box {
          stroke-width: 2.5;
        }
      }

      .status-dot[data-pulse] {
        animation: gw-diagram-pulse 1.6s ease-in-out infinite;
      }

      @keyframes gw-diagram-pulse {
        50% {
          opacity: 0.4;
        }
      }

      @media (prefers-reduced-motion: reduce) {
        .status-dot[data-pulse] {
          animation: none;
        }
      }

      .status-dot {
        fill: var(--gw-color-text-secondary);
      }

      .edge {
        fill: none;
        stroke: var(--gw-color-text-secondary);
        stroke-width: 1.5;
      }

      .edge[data-dashed] {
        stroke-dasharray: var(--gw-diagram-edge-dash, 6 4);
      }

      .arrow {
        fill: var(--gw-color-text-secondary);
      }

      /* A halo in the page's surface keeps a label readable over its line */
      .edge-label {
        font-size: var(--gw-font-size-xs);
        fill: var(--gw-color-text-secondary);
        text-anchor: middle;
        paint-order: stroke;
        stroke: var(--gw-color-surface-default);
        stroke-width: 4px;
        stroke-linejoin: round;
      }

      .note {
        margin: 0 0 var(--gw-space-2);
        font-size: var(--gw-font-size-xs);
        color: var(--gw-color-text-secondary);
      }

      ${tones
        .map(
          (tone) => `.node[data-tone="${tone}"] .node-box {
        fill: var(--gw-color-fill-${tone}-quiet);
        stroke: var(--gw-color-border-${tone});
      }

      .status-dot[data-tone="${tone}"] {
        fill: var(--gw-color-${tone});
      }

      .edge[data-tone="${tone}"] {
        stroke: var(--gw-color-${tone});
      }

      .arrow[data-tone="${tone}"] {
        fill: var(--gw-color-${tone});
      }`,
        )
        .join("\n")}

      .node[data-muted] .node-box {
        fill: var(--gw-color-surface-default);
        stroke: var(--gw-color-border-loud);
        stroke-dasharray: var(--gw-diagram-muted-dash, 4 3);
      }

      .node[data-muted] text.node-label {
        fill: var(--gw-color-text-secondary);
      }

      .node[data-selected] .node-box {
        stroke: var(--gw-diagram-selected-border, var(--gw-color-accent));
        stroke-width: 2;
        stroke-dasharray: none;
      }

      @media (forced-colors: active) {
        .node .node-box,
        .node[data-tone] .node-box,
        .node[data-muted] .node-box,
        .node-badge rect {
          fill: Canvas;
          stroke: CanvasText;
        }

        .node text,
        .node text.node-detail,
        .node[data-muted] text.node-label,
        .edge-label {
          fill: CanvasText;
          stroke: none;
        }

        .node[data-muted] .node-box,
        .node[aria-disabled="true"] .node-box {
          stroke: GrayText;
        }

        .node[data-muted] text.node-label,
        .node[aria-disabled="true"] text {
          fill: GrayText;
        }

        .node[aria-disabled="true"] {
          opacity: 1;
        }

        .node[data-selected] .node-box {
          stroke: Highlight;
          stroke-width: 3;
        }

        .node .node-focus {
          stroke: Highlight;
        }

        .status-dot,
        .status-dot[data-tone] {
          fill: CanvasText;
        }

        .edge,
        .edge[data-tone] {
          stroke: CanvasText;
        }

        .arrow,
        .arrow[data-tone] {
          fill: CanvasText;
        }
      }
    `,
  ];

  declare source: string;
  declare nodes: readonly DiagramNode[];
  declare edges: readonly DiagramEdge[];
  declare direction: "right" | "down";
  declare layout: "rank" | "tree";
  declare interactive: boolean;
  declare selected: string;
  declare fit: "contain" | "scroll" | undefined;
  declare label: string;
  declare toLabel: string;
  declare unavailableLabel: string;
  declare errorLabel: string;

  readonly #view = h("div", { class: "diagram", part: "diagram" });

  readonly #ruler = h("span", { class: "ruler", "aria-hidden": "true" });

  // The lite drawing stays, and updates in place
  readonly #svg = element("svg");

  readonly #edgeLayer = element("g", { "aria-hidden": "true" });

  readonly #nodeLayer = element("g");

  readonly #group = element("g", {}, this.#edgeLayer, this.#nodeLayer);

  readonly #drawn = new Map<string, Drawn>();

  #placed = new Map<string, Placed>();

  // Node ids in reading order
  #order: readonly string[] = [];

  // The node last focused, which keeps the tab stop
  #current: string | undefined;

  // Whether the drawing runs right to left, as the keys follow it
  #mirrored = false;

  #metrics: Metrics | undefined;

  #rulerSize = "";

  readonly #resize = new ResizeObserver(() => {
    const { width, height } = this.#ruler.getBoundingClientRect();
    const size = `${width} ${height}`;

    if (size === this.#rulerSize) return;

    this.#rulerSize = size;
    this.#remeasure();
  });

  // The host's own sizes and direction can change with its attributes
  readonly #hostAttributes = new MutationObserver(() => {
    this.#remeasure();
  });

  readonly #coarse = window.matchMedia("(any-pointer: coarse)");

  readonly #remeasure = () => {
    this.#metrics = undefined;
    this.requestUpdate("metrics");
  };

  // Resolves tokens to colors, the way the page's cascade does
  readonly #probe = h("span", { hidden: true });

  #token = 0;

  // The text content is the source, so its edits redraw
  readonly #text = new MutationObserver(() => {
    this.requestUpdate("source");
  });

  // The theme and mode are attributes on the page's root
  readonly #theme = new MutationObserver(() => {
    this.requestUpdate("theme");
  });

  readonly #scheme = window.matchMedia("(prefers-color-scheme: dark)");

  readonly #onScheme = () => {
    this.requestUpdate("theme");
  };

  readonly #direction = new MutationObserver(() => {
    this.#remeasure();
  });

  constructor() {
    super();
    this.source = "";
    this.nodes = [];
    this.edges = [];
    this.direction = "right";
    this.layout = "rank";
    this.interactive = false;
    this.selected = "";
    this.fit = undefined;
    this.label = "";
    this.toLabel = "to";
    this.unavailableLabel = "Mermaid isn't available, so this is its source.";
    this.errorLabel = "Mermaid couldn't draw this, so this is its source.";
  }

  override connectedCallback() {
    super.connectedCallback();
    this.#text.observe(this, {
      characterData: true,
      childList: true,
      subtree: true,
    });
    this.#theme.observe(document.documentElement, {
      attributeFilter: ["data-gw-theme", "data-gw-mode"],
    });
    this.#scheme.addEventListener("change", this.#onScheme);
    this.#resize.observe(this.#ruler);
    this.#hostAttributes.observe(this, {
      attributeFilter: ["style", "class", "dir"],
    });
    this.#direction.observe(document.documentElement, {
      attributeFilter: ["dir"],
    });
    this.#coarse.addEventListener("change", this.#remeasure);
    document.fonts.addEventListener("loadingdone", this.#remeasure);
    this.#remeasure();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#text.disconnect();
    this.#theme.disconnect();
    this.#scheme.removeEventListener("change", this.#onScheme);
    this.#resize.disconnect();
    this.#hostAttributes.disconnect();
    this.#direction.disconnect();
    this.#coarse.removeEventListener("change", this.#remeasure);
    document.fonts.removeEventListener("loadingdone", this.#remeasure);
    this.#token++;
    waiting.delete(this);
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#probe, this.#ruler, this.#view);

    dragScroll(this.#view, this.#view, {
      canStart: () => this.#view.scrollWidth > this.#view.clientWidth,
    });

    this.#svg.addEventListener("click", (event) => {
      this.#pick(this.#idOf(event));
    });

    // Not on the svg: Chromium gives an SVG element with a focus listener
    // a tab stop of its own
    this.#view.addEventListener("focusin", (event) => {
      const id = this.#idOf(event);

      if (id === undefined) return;

      this.#current = id;
      this.#tabStop();
    });

    this.#svg.addEventListener("keydown", (event) => {
      this.#key(event);
    });
  }

  /** Scrolls a lite node into view, smoothly unless motion is reduced. */
  scrollToNode(id: string) {
    this.#drawn.get(id)?.group.scrollIntoView({
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "auto"
        : "smooth",
      block: "nearest",
      inline: "center",
    });
  }

  protected override update(changed: ReadonlySet<string>) {
    const source = (this.source || this.textContent || "").trim();

    if (source !== "") {
      void this.#drawMermaid(source);

      return;
    }

    // The lite drawing follows the theme through CSS, so a theme change
    // alone leaves it as it is
    if (changed.size === 1 && changed.has("theme")) return;

    // Data alone keeps the sizes already read, so a live update reads none
    const data = ["nodes", "edges", "selected", "label", "toLabel", "theme"];

    if ([...changed].some((name) => !data.includes(name))) {
      this.#metrics = undefined;
    }

    this.#token++;
    this.#drawLite();
  }

  /** A token as a color Mermaid can read, and whether it's dark. */
  #color(token: string) {
    this.#probe.style.color = `var(${token})`;

    const color = getComputedStyle(this.#probe).color;

    const context = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });

    if (context === null) return { css: color, dark: false };

    // The canvas turns any CSS color, such as oklch, into sRGB
    context.fillStyle = "#000";
    context.fillStyle = color;
    context.fillRect(0, 0, 1, 1);

    const data = context.getImageData(0, 0, 1, 1).data;
    const [red = 0, green = 0, blue = 0, alpha = 255] = data;
    const hex = (value: number) => value.toString(16).padStart(2, "0");

    return {
      css:
        alpha === 255
          ? `#${hex(red)}${hex(green)}${hex(blue)}`
          : `rgba(${red}, ${green}, ${blue}, ${(alpha / 255).toFixed(3)})`,
      dark: (0.2126 * red + 0.7152 * green + 0.0722 * blue) / 255 < 0.5,
    };
  }

  /** Mermaid's `themeVariables`, from the tokens as they are now. */
  #themeVariables() {
    const color = (token: string) => this.#color(token).css;

    this.#probe.style.fontFamily = "var(--gw-font-sans)";

    return {
      darkMode: this.#color("--gw-color-surface-default").dark,
      fontFamily: getComputedStyle(this.#probe).fontFamily,
      background: color("--gw-color-surface-default"),
      mainBkg: color("--gw-color-surface-raised"),
      textColor: color("--gw-color-text-primary"),
      titleColor: color("--gw-color-text-strong"),
      lineColor: color("--gw-color-text-secondary"),
      arrowheadColor: color("--gw-color-text-secondary"),
      primaryColor: color("--gw-color-surface-raised"),
      primaryTextColor: color("--gw-color-text-strong"),
      primaryBorderColor: color("--gw-color-accent"),
      secondaryColor: color("--gw-color-surface-lower"),
      secondaryTextColor: color("--gw-color-text-strong"),
      secondaryBorderColor: color("--gw-color-border-loud"),
      tertiaryColor: color("--gw-color-surface-low"),
      tertiaryTextColor: color("--gw-color-text-strong"),
      tertiaryBorderColor: color("--gw-color-border-normal"),
      nodeBorder: color("--gw-color-accent"),
      clusterBkg: color("--gw-color-surface-lower"),
      clusterBorder: color("--gw-color-border-normal"),
      edgeLabelBackground: color("--gw-color-surface-default"),
    };
  }

  async #drawMermaid(source: string) {
    const token = ++this.#token;

    this.#view.setAttribute("aria-busy", "true");
    delete this.#view.dataset.fit;

    const fallback = (note: string) => {
      if (token !== this.#token) return;

      this.#view.replaceChildren(
        h("p", { class: "note", part: "note", role: "status" }, note),
        h("gw-code", {
          content: source,
          label: this.label || null,
          wrap: true,
        }),
      );
      this.#view.removeAttribute("aria-busy");
      this.#view.removeAttribute("role");
      this.#view.removeAttribute("aria-label");
    };

    const loading = loadMermaid();

    // Checked as the drawing starts, so an app that sets its loader just
    // after defining the elements still has this diagram drawn again
    if (loading === undefined) {
      fallback(this.unavailableLabel);
      waiting.add(this);

      return;
    }

    let mermaid: Mermaid;

    try {
      mermaid = await loading;
    } catch {
      fallback(this.unavailableLabel);

      return;
    }

    // Each render reads the tokens when its turn comes, so a theme change
    // while another diagram draws still lands on the new colors
    const drawn = queue.then(async () => {
      if (token !== this.#token) return undefined;

      mermaid.initialize({
        startOnLoad: false,
        securityLevel: "strict",
        theme: "base",
        themeVariables: this.#themeVariables(),
      });

      const id = `gw-diagram-${++renders}`;

      try {
        return await mermaid.render(id, source);
      } finally {
        // A failed render leaves its error drawing in the page
        document.getElementById(`d${id}`)?.remove();
      }
    });

    queue = drawn.catch(() => undefined);

    try {
      const result = await drawn;

      if (token !== this.#token || result === undefined) return;

      const template = document.createElement("template");

      template.innerHTML = result.svg;

      // Mermaid 13 gives its svg role="img", named only by an accTitle in
      // the source. The label names the view instead, and without either
      // the svg's own text is left for assistive tech to read.
      const svg = template.content.querySelector("svg");

      if (this.label) {
        svg?.setAttribute("aria-hidden", "true");
      } else if (
        svg?.getAttribute("role") === "img" &&
        !svg.hasAttribute("aria-labelledby") &&
        !svg.hasAttribute("aria-label")
      ) {
        svg.removeAttribute("role");
      }

      this.#view.replaceChildren(template.content);

      if (this.label) {
        this.#view.setAttribute("role", "img");
        this.#view.setAttribute("aria-label", this.label);
      } else {
        this.#view.removeAttribute("role");
        this.#view.removeAttribute("aria-label");
      }

      this.#view.removeAttribute("aria-busy");
    } catch {
      fallback(this.errorLabel);
    }
  }

  /** The flow in words, from `label` or built from the edges. */
  #description(nodes: readonly DiagramNode[], edges: readonly DiagramEdge[]) {
    if (this.label) return this.label;

    const names = new Map(
      nodes.map((node) => {
        const state = [node.detail, node.status?.label, node.badge]
          .filter(Boolean)
          .join(", ");

        return [node.id, state ? `${node.label} (${state})` : node.label];
      }),
    );

    const name = (id: string) => names.get(id) ?? id;

    if (edges.length === 0) return [...names.values()].join(", ");

    return edges
      .map((edge) => {
        const flow = `${name(edge.from)} ${this.toLabel} ${name(edge.to)}`;

        return edge.label ? `${flow} (${edge.label})` : flow;
      })
      .join(", ");
  }

  /** The sizes the drawing is made from, read once until they change. */
  #measure(): Metrics {
    if (this.#metrics !== undefined) return this.#metrics;

    const style = this.#probe.style;

    style.display = "block";
    style.padding = "0";

    const length = (value: string) => {
      style.width = value;

      return this.#probe.getBoundingClientRect().width;
    };

    const fontSize = (value: string, fallback: number) => {
      style.fontSize = value;

      return (
        Number.parseFloat(getComputedStyle(this.#probe).fontSize) || fallback
      );
    };

    const tree = this.layout === "tree";

    const multiplier =
      Number.parseFloat(
        getComputedStyle(this.#probe).getPropertyValue(
          "--gw-font-size-multiplier",
        ),
      ) || 1;

    // Larger text takes a wider node with it
    const width =
      (length("var(--gw-diagram-node-width, 9rem)") || 144) *
      Math.max(1, multiplier);

    const gap = length("var(--gw-diagram-gap, 2.5rem)") || 40;

    const crossGap =
      length(
        `var(--gw-diagram-cross-gap, ${tree ? "0.75rem" : "var(--gw-diagram-gap, 2.5rem)"})`,
      ) || (tree ? 12 : 40);

    const metrics = {
      width,
      gap,
      // Room between hit areas under a finger
      crossGap: this.#coarse.matches ? Math.max(crossGap, 12) : crossGap,
      target: length("var(--gw-target-min, 0px)"),
      focusWidth: length("var(--gw-focus-width, 2px)"),
      focusOffset: length("var(--gw-focus-offset, 2px)"),
      fontSize: fontSize("var(--gw-font-size-s)", 14),
      small: fontSize("var(--gw-font-size-xs)", 12),
      smallest: fontSize("var(--gw-font-size-2xs)", 11),
    };

    style.width = "";
    style.display = "";
    style.padding = "";
    style.fontSize = "";

    // Nothing to read while it isn't laid out, so read again next time
    if (this.isConnected && this.getClientRects().length > 0) {
      this.#metrics = metrics;
    }

    return metrics;
  }

  #drawLite() {
    this.#view.removeAttribute("aria-busy");
    this.#view.removeAttribute("role");
    this.#view.removeAttribute("aria-label");

    const interactive = this.interactive;
    const tree = this.layout === "tree";

    this.#view.dataset.fit =
      this.fit === "scroll" || (this.fit !== "contain" && (interactive || tree))
        ? "scroll"
        : "contain";

    const byId = new Map<string, DiagramNode>();

    for (const node of Array.isArray(this.nodes) ? this.nodes : []) {
      if (!byId.has(node.id)) byId.set(node.id, node);
    }

    const nodes = [...byId.values()];

    const edges = (Array.isArray(this.edges) ? this.edges : []).filter(
      (edge) =>
        byId.has(edge.from) &&
        byId.has(edge.to) &&
        !(tree && edge.from === edge.to),
    );

    const focused = this.shadowRoot?.activeElement;

    const focusedId =
      focused instanceof SVGElement ? focused.dataset.id : undefined;

    if (nodes.length === 0) {
      this.#drawn.clear();
      this.#placed.clear();
      this.#order = [];
      this.#nodeLayer.replaceChildren();
      this.#view.replaceChildren();

      return;
    }

    const right = this.direction !== "down";
    const sizes = this.#measure();
    const { width, gap, crossGap, fontSize, small, smallest } = sizes;
    const lineHeight = fontSize * 1.3;
    const detailHeight = small * 1.3;
    const badgeHeight = smallest * 1.6;
    const between = fontSize * 0.25;
    const padding = fontSize * 0.75;

    const chars = (size: number) =>
      Math.max(4, Math.floor((width - 2 * padding) / (size * charWidth)));

    const content = new Map(
      nodes.map((node) => {
        const label = wrap(node.label, chars(fontSize));
        const detail = node.detail ? wrap(node.detail, chars(small), 2) : [];

        const tall =
          label.length * lineHeight +
          (detail.length > 0 ? between + detail.length * detailHeight : 0) +
          (node.badge ? between + badgeHeight : 0);

        const height = Math.max(
          fontSize * 2.8,
          tall + 2 * padding,
          interactive ? sizes.target : 0,
        );

        return [node.id, { label, detail, tall, height }];
      }),
    );

    // Each node's one parent in the tree, from the starts outwards, with a

    // start of its own for a cycle nothing leads into
    const into = new Map(
      nodes.map((node): [string, string[]] => [node.id, []]),
    );

    const out = new Map(nodes.map((node): [string, string[]] => [node.id, []]));

    for (const edge of edges) {
      out.get(edge.from)?.push(edge.to);
      into.get(edge.to)?.push(edge.from);
    }

    const parents = new Map<string, string>();

    const children = new Map(
      nodes.map((node): [string, string[]] => [node.id, []]),
    );

    const treeEdges = new Set<DiagramEdge>();
    const roots: string[] = [];
    const ranks = new Map(nodes.map((node) => [node.id, 0]));

    if (tree) {
      const seen = new Set<string>();

      const from = new Map<string, DiagramEdge[]>();

      for (const edge of edges) {
        from.set(edge.from, [...(from.get(edge.from) ?? []), edge]);
      }

      const grow = (starts: readonly string[]) => {
        const queue = [...starts];

        for (const id of starts) {
          seen.add(id);
          roots.push(id);
        }

        for (const id of queue) {
          for (const edge of from.get(id) ?? []) {
            if (seen.has(edge.to)) continue;

            seen.add(edge.to);
            parents.set(edge.to, id);
            children.get(id)?.push(edge.to);
            treeEdges.add(edge);
            ranks.set(edge.to, (ranks.get(id) ?? 0) + 1);
            queue.push(edge.to);
          }
        }
      };

      grow(
        nodes.flatMap((node) =>
          into.get(node.id)?.length === 0 ? [node.id] : [],
        ),
      );

      for (const node of nodes) {
        if (seen.has(node.id)) continue;

        // Back along the edges until they loop, which finds the cycle
        const walked = new Set<string>();
        let at = node.id;

        while (!walked.has(at)) {
          walked.add(at);
          at = into.get(at)?.find((id) => !seen.has(id)) ?? at;
        }

        grow([at]);
      }
    } else {
      // Each node's rank is its longest path from a start, capped so a cycle
      // settles instead of climbing forever
      for (let pass = 0; pass < nodes.length; pass++) {
        for (const edge of edges) {
          const next = Math.min(
            (ranks.get(edge.from) ?? 0) + 1,
            nodes.length - 1,
          );

          if (next > (ranks.get(edge.to) ?? 0)) ranks.set(edge.to, next);
        }
      }
    }

    const columns = new Map<number, DiagramNode[]>();

    for (const node of nodes) {
      const rank = ranks.get(node.id) ?? 0;

      columns.set(rank, [...(columns.get(rank) ?? []), node]);
    }

    const rankCount = Math.max(...columns.keys()) + 1;

    // The rank layout's nodes are all one height; a tree's are their own,
    // or their row's when it flows down
    const uniform = Math.max(...[...content.values()].map((c) => c.height));

    const rowHeights = Array.from({ length: rankCount }, (_, rank) =>
      Math.max(
        0,
        ...(columns.get(rank) ?? []).map(
          (node) => content.get(node.id)?.height ?? 0,
        ),
      ),
    );

    const heightOf = (id: string) => {
      if (!tree) return uniform;

      return right
        ? (content.get(id)?.height ?? uniform)
        : (rowHeights[ranks.get(id) ?? 0] ?? uniform);
    };

    // Positions in a frame where "main" runs along the flow and "cross"
    // across it, mapped to x and y once the direction is known
    const mainSizes = Array.from({ length: rankCount }, (_, rank) => {
      if (right) return width;

      return tree ? (rowHeights[rank] ?? uniform) : uniform;
    });

    const mains: number[] = [];
    let mainTotal = 0;

    for (const size of mainSizes) {
      mains.push(mainTotal);
      mainTotal += size + gap;
    }

    mainTotal -= gap;

    const crossOf = (id: string) => (right ? heightOf(id) : width);
    const place = new Map<string, { main: number; cross: number }>();
    let crossTotal = 0;

    if (tree) {
      const spans = new Map<string, number>();

      const childrenSpan = (id: string) => {
        const list = children.get(id) ?? [];

        return list.reduce(
          (total, child) => total + (spans.get(child) ?? 0),
          Math.max(0, list.length - 1) * crossGap,
        );
      };

      const span = (id: string) => {
        for (const child of children.get(id) ?? []) span(child);

        spans.set(id, Math.max(crossOf(id), childrenSpan(id)));
      };

      const put = (id: string, start: number) => {
        const list = children.get(id) ?? [];
        const total = spans.get(id) ?? 0;
        const size = crossOf(id);
        let at = start + Math.max(0, total - childrenSpan(id)) / 2;

        for (const child of list) {
          put(child, at);
          at += (spans.get(child) ?? 0) + crossGap;
        }

        const center = (child: string | undefined) =>
          child === undefined
            ? undefined
            : (place.get(child)?.cross ?? 0) + crossOf(child) / 2;

        const first = center(list[0]);
        const last = center(list.at(-1));

        const middle =
          first === undefined || last === undefined
            ? start + total / 2
            : (first + last) / 2;

        place.set(id, {
          main: mains[ranks.get(id) ?? 0] ?? 0,
          cross: Math.min(
            Math.max(middle - size / 2, start),
            start + total - size,
          ),
        });
      };

      const rootGap = Math.max(crossGap * 2.5, gap * 0.75);

      for (const root of roots) {
        span(root);
        put(root, crossTotal);
        crossTotal += (spans.get(root) ?? 0) + rootGap;
      }

      crossTotal -= rootGap;
    } else {
      const crossSize = right ? uniform : width;

      for (const [rank, members] of columns) {
        members.forEach((node, index) => {
          place.set(node.id, {
            main: mains[rank] ?? 0,
            cross: index * (crossSize + crossGap),
          });
        });
      }

      const tallest = Math.max(...[...columns.values()].map((c) => c.length));

      crossTotal = tallest * crossSize + (tallest - 1) * crossGap;
    }

    const edgesBack = edges.some(
      (edge) =>
        !treeEdges.has(edge) &&
        (ranks.get(edge.to) ?? 0) < (ranks.get(edge.from) ?? 0),
    );

    if (edgesBack) crossTotal += gap;

    // A focused node's ring stays inside the drawing
    const margin = interactive
      ? Math.max(8, Math.ceil(sizes.focusOffset + sizes.focusWidth + 1))
      : 4;

    const drawnWidth = right ? mainTotal : crossTotal;
    const viewWidth = drawnWidth + 2 * margin;
    const viewHeight = (right ? crossTotal : mainTotal) + 2 * margin;

    // Right to left mirrors the positions, and leaves the text as it reads
    this.#mirrored =
      (interactive || tree) && getComputedStyle(this).direction === "rtl";

    const flip = (x: number) => (this.#mirrored ? drawnWidth - x : x);

    const point = (main: number, cross: number) =>
      right ? { x: flip(main), y: cross } : { x: flip(cross), y: main };

    const description = this.#description(nodes, edges);
    const svg = this.#svg;

    attributes(svg, {
      viewBox: `0 0 ${viewWidth} ${viewHeight}`,
      width: viewWidth,
      role: interactive ? "group" : "img",
      "aria-label": description,
    });

    if (svg.firstElementChild === null) {
      const marker = (tone: Tone | undefined) =>
        element(
          "marker",
          {
            id: tone === undefined ? "arrow" : `arrow-${tone}`,
            viewBox: "0 0 10 10",
            refX: 9,
            refY: 5,
            markerWidth: 8,
            markerHeight: 8,
            orient: "auto-start-reverse",
          },
          element("path", {
            class: "arrow",
            "data-tone": tone,
            d: "M0,0 L10,5 L0,10 z",
          }),
        );

      svg.append(
        element("defs", {}, marker(undefined), ...tones.map(marker)),
        this.#group,
      );
    }

    this.#group.setAttribute("transform", `translate(${margin} ${margin})`);

    const cross: SVGElement[] = [];
    const main: SVGElement[] = [];
    const labels: SVGElement[] = [];

    for (const edge of edges) {
      const from = place.get(edge.from);
      const to = place.get(edge.to);

      if (from === undefined || to === undefined) continue;

      const fromRank = ranks.get(edge.from) ?? 0;
      const toRank = ranks.get(edge.to) ?? 0;
      const fromMain = mainSizes[fromRank] ?? 0;
      const toMain = mainSizes[toRank] ?? 0;
      const fromMiddle = from.cross + crossOf(edge.from) / 2;
      const toMiddle = to.cross + crossOf(edge.to) / 2;

      let start = point(0, 0);
      let end = point(0, 0);
      let first = point(0, 0);
      let second = point(0, 0);

      if (toRank > fromRank) {
        const reach = (to.main - (from.main + fromMain)) / 2;

        start = point(from.main + fromMain, fromMiddle);
        end = point(to.main, toMiddle);
        first = point(from.main + fromMain + reach, fromMiddle);
        second = point(to.main - reach, toMiddle);
      } else if (toRank === fromRank) {
        const below = to.cross >= from.cross;
        const out = below ? from.cross + crossOf(edge.from) : from.cross;
        const into = below ? to.cross : to.cross + crossOf(edge.to);
        const reach = (into - out) / 2;

        start = point(from.main + fromMain / 2, out);
        end = point(to.main + toMain / 2, into);
        first = point(from.main + fromMain / 2, out + reach);
        second = point(to.main + toMain / 2, into - reach);
      } else {
        const out = from.cross + crossOf(edge.from);
        const into = to.cross + crossOf(edge.to);

        start = point(from.main + fromMain / 2, out);
        end = point(to.main + toMain / 2, into);
        first = point(from.main + fromMain / 2, out + gap);
        second = point(to.main + toMain / 2, into + gap);
      }

      const other = tree && !treeEdges.has(edge);
      const tone = tones.find((each) => each === edge.tone);

      (other ? cross : main).push(
        element("path", {
          class: "edge",
          part: "edge",
          "data-tone": tone,
          "data-dashed": (edge.dashed ?? other) ? "" : undefined,
          d: `M${start.x},${start.y} C${first.x},${first.y} ${second.x},${second.y} ${end.x},${end.y}`,
          "marker-end": `url(#arrow${tone === undefined ? "" : `-${tone}`})`,
        }),
      );

      if (edge.label) {
        // A cubic's midpoint
        labels.push(
          element(
            "text",
            {
              class: "edge-label",
              part: "edge-label",
              x: (start.x + 3 * first.x + 3 * second.x + end.x) / 8,
              y: (start.y + 3 * first.y + 3 * second.y + end.y) / 8,
              "dominant-baseline": "central",
            },
            edge.label,
          ),
        );
      }
    }

    this.#edgeLayer.replaceChildren(...cross, ...main, ...labels);

    const previous = this.#placed;
    const previousOrder = this.#order;
    const placed = new Map<string, Placed>();
    const groups: SVGGElement[] = [];

    for (const node of nodes) {
      const at = place.get(node.id);
      const text = content.get(node.id);

      if (at === undefined || text === undefined) continue;

      const height = heightOf(node.id);

      const corner = point(at.main, at.cross);

      // A mirrored node's position is its far corner
      const x = this.#mirrored ? corner.x - width : corner.x;
      const y = corner.y;
      const parts = this.#drawn.get(node.id) ?? drawn();

      this.#drawn.set(node.id, parts);
      groups.push(parts.group);

      placed.set(node.id, {
        node,
        depth: ranks.get(node.id) ?? 0,
        across: right ? y + height / 2 : x + width / 2,
        parent: parents.get(node.id),
        children: children.get(node.id) ?? [],
        into: into.get(node.id) ?? [],
        out: out.get(node.id) ?? [],
      });

      this.#drawNode(parts, node, {
        ...text,
        x,
        y,
        width,
        height,
        lineHeight,
        detailHeight,
        badgeHeight,
        between,
        sizes,
        right,
      });
    }

    for (const id of this.#drawn.keys()) {
      if (!placed.has(id)) this.#drawn.delete(id);
    }

    this.#placed = placed;

    this.#order = [...placed.keys()].sort((a, b) => {
      const first = placed.get(a);
      const second = placed.get(b);

      if (first === undefined || second === undefined) return 0;

      const across = first.across - second.across;

      return (
        first.depth - second.depth ||
        (this.#mirrored && !right ? -across : across)
      );
    });

    if (this.#view.firstElementChild !== svg) this.#view.replaceChildren(svg);

    reconcile(this.#nodeLayer, groups);

    // Where the focus goes when its node has gone: its parent, a neighbor,
    // else the first
    let focusId = focusedId;

    if (focusId !== undefined && !placed.has(focusId)) {
      const was = previous.get(focusId);
      let above = was?.parent ?? was?.into[0];
      const tried = new Set<string>();

      while (above !== undefined && !placed.has(above) && !tried.has(above)) {
        tried.add(above);
        above = previous.get(above)?.parent ?? previous.get(above)?.into[0];
      }

      const index = previousOrder.indexOf(focusId);

      const beside = [previousOrder[index + 1], previousOrder[index - 1]].find(
        (id) =>
          id !== undefined &&
          placed.has(id) &&
          previous.get(id)?.depth === was?.depth,
      );

      focusId =
        above !== undefined && placed.has(above)
          ? above
          : (beside ?? this.#order[0]);

      this.#current = focusId;
    }

    this.#tabStop();

    if (focusId !== undefined && interactive) {
      const group = this.#drawn.get(focusId)?.group;

      if (group !== undefined && this.shadowRoot?.activeElement !== group) {
        group.focus({ preventScroll: true });
      }
    }
  }

  #drawNode(
    parts: Drawn,
    node: DiagramNode,
    placing: {
      readonly x: number;
      readonly y: number;
      readonly width: number;
      readonly height: number;
      readonly label: readonly string[];
      readonly detail: readonly string[];
      readonly tall: number;
      readonly lineHeight: number;
      readonly detailHeight: number;
      readonly badgeHeight: number;
      readonly between: number;
      readonly sizes: Metrics;
      readonly right: boolean;
    },
  ) {
    const { width, height, sizes, lineHeight, between } = placing;
    const { fontSize, smallest, target, gap, crossGap } = sizes;
    const interactive = this.interactive;
    const selected = this.selected === node.id;
    const radius = fontSize * 0.5;
    const middle = width / 2;
    const top = (height - placing.tall) / 2;

    const name = [node.label, node.detail, node.badge, node.status?.label]
      .filter(Boolean)
      .join(", ");

    attributes(parts.group, {
      transform: `translate(${placing.x} ${placing.y})`,
      part: selected ? "node selected" : "node",
      "data-id": node.id,
      "data-tone": node.tone,
      "data-muted": node.muted ? "" : null,
      "data-selected": selected ? "" : null,
      role: interactive ? "button" : null,
      "aria-label": interactive ? name : null,
      "aria-current": interactive && selected ? "true" : null,
      "aria-disabled": interactive && node.disabled ? "true" : null,
    });

    if (!interactive) parts.group.removeAttribute("tabindex");

    // The full text, where two lines can't hold it
    const cut = placing.detail.at(-1)?.endsWith("…") === true;

    parts.title.textContent = cut ? name : "";

    // Reaching past a small node to a finger's size, never over the next one
    const grow = (size: number, room: number) =>
      Math.min(Math.max(0, target - size) / 2, room / 2);

    const beside = grow(width, placing.right ? gap : crossGap);
    const beyond = grow(height, placing.right ? crossGap : gap);

    attributes(parts.hit, {
      x: -beside,
      y: -beyond,
      width: width + 2 * beside,
      height: height + 2 * beyond,
    });

    attributes(parts.box, { width, height, rx: radius });

    const outset = sizes.focusOffset + sizes.focusWidth / 2;

    attributes(parts.ring, {
      x: -outset,
      y: -outset,
      width: width + 2 * outset,
      height: height + 2 * outset,
      rx: radius + outset,
    });

    // In the padding at the label's start, clear of its text
    attributes(parts.dot, {
      cx: this.#mirrored ? width - fontSize * 0.45 : fontSize * 0.45,
      cy: top + lineHeight / 2,
      r: fontSize * 0.25,
      "data-tone": node.status?.tone,
      "data-pulse": node.status?.pulse ? "" : null,
    });

    rows(parts.text, placing.label, middle, top + lineHeight / 2, lineHeight);

    let below = top + placing.label.length * lineHeight;

    if (placing.detail.length > 0) {
      below += between;
      rows(
        parts.detail,
        placing.detail,
        middle,
        below + placing.detailHeight / 2,
        placing.detailHeight,
      );
      below += placing.detail.length * placing.detailHeight;
    }

    if (node.badge) {
      const room = width - 1.5 * fontSize;

      const text = ellipsize(
        node.badge,
        Math.max(3, Math.floor((room - smallest) / (smallest * charWidth))),
      );

      const pill = Math.min(room, (text.length * charWidth + 1) * smallest);

      attributes(parts.pill, {
        x: middle - pill / 2,
        y: below + between,
        width: pill,
        height: placing.badgeHeight,
        rx: placing.badgeHeight / 2,
      });
      attributes(parts.pillText, {
        x: middle,
        y: below + between + placing.badgeHeight / 2,
      });
      parts.pillText.textContent = text;
    }

    reconcile(
      parts.group,
      [
        cut ? parts.title : undefined,
        interactive ? parts.hit : undefined,
        parts.box,
        interactive ? parts.ring : undefined,
        node.status ? parts.dot : undefined,
        parts.text,
        placing.detail.length > 0 ? parts.detail : undefined,
        node.badge ? parts.badge : undefined,
      ].filter((part) => part !== undefined),
    );
  }

  #idOf(event: Event) {
    const target = event.target;

    const group =
      target instanceof Element ? target.closest(".node") : undefined;

    return group instanceof SVGElement ? group.dataset.id : undefined;
  }

  #pick(id: string | undefined) {
    if (!this.interactive || id === undefined) return;

    const node = this.#placed.get(id)?.node;

    if (node === undefined || node.disabled) return;

    this.dispatchEvent(
      new CustomEvent("pick", {
        detail: { id: node.id, node },
        bubbles: true,
        composed: true,
      }),
    );
  }

  /** One node takes Tab: the last focused, else the selected, else the first. */
  #tabStop() {
    if (!this.interactive) return;

    const stop =
      [this.#current, this.selected].find(
        (id) => id !== undefined && this.#drawn.has(id),
      ) ?? this.#order[0];

    for (const [id, parts] of this.#drawn) {
      parts.group.setAttribute("tabindex", id === stop ? "0" : "-1");
    }
  }

  #key(event: KeyboardEvent) {
    const id = this.#idOf(event);

    if (
      !this.interactive ||
      id === undefined ||
      event.altKey ||
      event.ctrlKey ||
      event.metaKey
    )
      return;

    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();

      if (!event.repeat) this.#pick(id);

      return;
    }

    const right = this.direction !== "down";
    const mirrored = this.#mirrored;

    // Along the flow, then across it, each back and on as drawn
    const along = right
      ? mirrored
        ? ["ArrowRight", "ArrowLeft"]
        : ["ArrowLeft", "ArrowRight"]
      : ["ArrowUp", "ArrowDown"];

    const across = right
      ? ["ArrowUp", "ArrowDown"]
      : ["ArrowLeft", "ArrowRight"];

    let next: string | undefined;

    if (event.key === "Home") next = this.#order[0];
    else if (event.key === "End") next = this.#order.at(-1);
    else if (along.includes(event.key)) {
      next = this.#step(id, event.key === along[1]);
    } else if (across.includes(event.key)) {
      const here = this.#placed.get(id);

      const row = [...this.#placed]
        .filter(([, each]) => each.depth === here?.depth)
        .sort(([, a], [, b]) => a.across - b.across)
        .map(([each]) => each);

      next = row[row.indexOf(id) + (event.key === across[1] ? 1 : -1)];
    } else return;

    event.preventDefault();

    if (next !== undefined) this.#drawn.get(next)?.group.focus();
  }

  /** The node a step along the flow from `id`, on or back. */
  #step(id: string, on: boolean) {
    const here = this.#placed.get(id);

    if (here === undefined) return undefined;

    const nearest = (ids: readonly string[]) =>
      ids
        .flatMap((each) => {
          const at = this.#placed.get(each);

          return at === undefined
            ? []
            : [{ id: each, far: Math.abs(at.across - here.across), at }];
        })
        .filter(({ at }) =>
          on ? at.depth > here.depth : at.depth < here.depth,
        )
        .sort((a, b) => a.far - b.far)[0]?.id;

    const own = on ? here.children[0] : here.parent;

    return (
      own ??
      nearest(on ? here.out : here.into) ??
      nearest(
        this.#order.filter(
          (each) =>
            this.#placed.get(each)?.depth === here.depth + (on ? 1 : -1),
        ),
      )
    );
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-diagram": GwDiagram;
  }
}
