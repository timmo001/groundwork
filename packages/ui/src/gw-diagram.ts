/**
 * `gw-diagram`: a flow or structure drawn from Mermaid source, or a small
 * one drawn as SVG from nodes and edges.
 * Docs: https://groundwork.timmo.dev/components/diagram
 *
 * @module
 */
import { GwElement, css, h } from "./element.js";
import type {} from "./gw-code.js";
import { base, type Tone } from "./styles.js";

export interface DiagramNode {
  readonly id: string;
  readonly label: string;
  readonly tone?: Tone;
}

export interface DiagramEdge {
  readonly from: string;
  readonly to: string;
  readonly label?: string;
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

/** Wraps a label into lines of about `chars` characters, on spaces. */
const wrap = (label: string, chars: number) => {
  const lines: string[] = [];
  let line = "";

  for (const word of label.split(/\s+/)) {
    if (line !== "" && line.length + word.length + 1 > chars) {
      lines.push(line);
      line = word;
    } else {
      line = line === "" ? word : `${line} ${word}`;
    }
  }

  lines.push(line);

  return lines;
};

/**
 * A flow or structure, drawn two ways. With Mermaid source, in its text or
 * `source`, it's drawn by Mermaid, themed from the page's tokens and drawn
 * again when the theme or mode changes. Mermaid comes from the page's own
 * `mermaid` global when it has one, else from the loader an app that installs
 * the optional `mermaid` package passes to `setMermaidLoader`; without
 * either, or if it can't load, the source is shown in a code block with a
 * short note.
 * Without source, `nodes` and `edges` are drawn as SVG in the theme's colors,
 * for a small overview: each node's column (or row) is its longest path from
 * a start. For anything bigger, split it into a drill-down.
 *
 * @element gw-diagram
 * @summary A diagram from Mermaid source, or a small one from nodes and edges.
 *
 * @attr {string} source - Mermaid source. Its text content does the same, and `source` wins when both are set.
 * @attr {DiagramNode[]} nodes - The lite diagram's nodes, as JSON: `{ id, label, tone? }`.
 * @attr {DiagramEdge[]} edges - The lite diagram's edges, as JSON: `{ from, to, label? }`.
 * @attr {"right"|"down"} direction - Which way the lite diagram flows. Defaults to `right`.
 * @attr {string} label - The flow in words, for assistive technology. Without it the lite diagram builds one from its edges.
 * @attr {string} to-label - The word between two nodes in the built description. Defaults to `to`.
 * @attr {string} unavailable-label - The note shown with the source when Mermaid can't load. Defaults to `Mermaid isn't available, so this is its source.`
 * @attr {string} error-label - The note shown with the source when Mermaid can't draw it. Defaults to `Mermaid couldn't draw this, so this is its source.`
 *
 * @slot - Mermaid source, as text, in place of `source`.
 *
 * @csspart diagram - The drawing's frame, for both kinds.
 * @csspart node - Each lite node.
 * @csspart edge - Each lite edge's line.
 * @csspart edge-label - Each lite edge's label.
 * @csspart note - The note shown above the source when Mermaid can't draw it.
 *
 * @cssprop --gw-diagram-node-width - A lite node's width. Defaults to `9rem`.
 * @cssprop --gw-diagram-gap - The space between lite nodes. Defaults to `2.5rem`.
 */
export class GwDiagram extends GwElement {
  static override properties = {
    source: {},
    nodes: { type: "json" },
    edges: { type: "json" },
    direction: { reflect: true },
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

      .node rect {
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

      .edge {
        fill: none;
        stroke: var(--gw-color-text-secondary);
        stroke-width: 1.5;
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
          (tone) => `.node[data-tone="${tone}"] rect {
        fill: var(--gw-color-fill-${tone}-quiet);
        stroke: var(--gw-color-border-${tone});
      }`,
        )
        .join("\n")}

      @media (forced-colors: active) {
        .node rect,
        .node[data-tone] rect {
          fill: Canvas;
          stroke: CanvasText;
        }

        .node text,
        .edge-label {
          fill: CanvasText;
          stroke: none;
        }

        .edge {
          stroke: CanvasText;
        }

        .arrow {
          fill: CanvasText;
        }
      }
    `,
  ];

  declare source: string;
  declare nodes: readonly DiagramNode[];
  declare edges: readonly DiagramEdge[];
  declare direction: "right" | "down";
  declare label: string;
  declare toLabel: string;
  declare unavailableLabel: string;
  declare errorLabel: string;

  readonly #view = h("div", { class: "diagram", part: "diagram" });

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

  constructor() {
    super();
    this.source = "";
    this.nodes = [];
    this.edges = [];
    this.direction = "right";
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
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    this.#text.disconnect();
    this.#theme.disconnect();
    this.#scheme.removeEventListener("change", this.#onScheme);
    this.#token++;
    waiting.delete(this);
  }

  protected override create(root: ShadowRoot) {
    root.append(this.#probe, this.#view);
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

    const names = new Map(nodes.map((node) => [node.id, node.label]));
    const name = (id: string) => names.get(id) ?? id;

    if (edges.length === 0) return nodes.map((node) => node.label).join(", ");

    return edges
      .map((edge) => {
        const flow = `${name(edge.from)} ${this.toLabel} ${name(edge.to)}`;

        return edge.label ? `${flow} (${edge.label})` : flow;
      })
      .join(", ");
  }

  #drawLite() {
    this.#view.removeAttribute("aria-busy");
    this.#view.removeAttribute("role");
    this.#view.removeAttribute("aria-label");

    const nodes = Array.isArray(this.nodes) ? this.nodes : [];
    const known = new Set(nodes.map((node) => node.id));

    const edges = (Array.isArray(this.edges) ? this.edges : []).filter(
      (edge) => known.has(edge.from) && known.has(edge.to),
    );

    if (nodes.length === 0) {
      this.#view.replaceChildren();

      return;
    }

    const right = this.direction !== "down";

    // Sizes in pixels, from the page's own rem, width and gap
    const sizing = getComputedStyle(this.#probe);

    this.#probe.style.width = "var(--gw-diagram-node-width, 9rem)";
    this.#probe.style.display = "block";
    this.#probe.style.padding = "0";

    const width = this.#probe.getBoundingClientRect().width || 144;

    this.#probe.style.width = "var(--gw-diagram-gap, 2.5rem)";

    const gap = this.#probe.getBoundingClientRect().width || 40;

    this.#probe.style.width = "";
    this.#probe.style.display = "";
    this.#probe.style.fontSize = "var(--gw-font-size-s)";

    const fontSize = Number.parseFloat(sizing.fontSize) || 14;

    this.#probe.style.fontSize = "";

    const lineHeight = fontSize * 1.3;
    const padding = fontSize * 0.75;

    const chars = Math.max(
      4,
      Math.floor((width - 2 * padding) / (fontSize * 0.58)),
    );

    const wrapped = new Map(
      nodes.map((node) => [node.id, wrap(node.label, chars)]),
    );

    const lines = Math.max(1, ...[...wrapped.values()].map((l) => l.length));

    const height = Math.max(fontSize * 2.8, lines * lineHeight + 2 * padding);

    // Each node's rank is its longest path from a start, capped so a cycle
    // settles instead of climbing forever
    const ranks = new Map(nodes.map((node) => [node.id, 0]));

    for (let pass = 0; pass < nodes.length; pass++) {
      for (const edge of edges) {
        const next = Math.min(
          (ranks.get(edge.from) ?? 0) + 1,
          nodes.length - 1,
        );

        if (next > (ranks.get(edge.to) ?? 0)) ranks.set(edge.to, next);
      }
    }

    const columns = new Map<number, DiagramNode[]>();

    for (const node of nodes) {
      const rank = ranks.get(node.id) ?? 0;

      columns.set(rank, [...(columns.get(rank) ?? []), node]);
    }

    // Positions in a frame where "main" runs along the flow and "cross"
    // across it, mapped to x and y once the direction is known
    const mainSize = right ? width : height;
    const crossSize = right ? height : width;
    const place = new Map<string, { main: number; cross: number }>();

    for (const [rank, members] of columns) {
      members.forEach((node, index) => {
        place.set(node.id, {
          main: rank * (mainSize + gap),
          cross: index * (crossSize + gap),
        });
      });
    }

    const point = (main: number, cross: number) =>
      right ? { x: main, y: cross } : { x: cross, y: main };

    const edgesBack = edges.some(
      (edge) => (ranks.get(edge.to) ?? 0) < (ranks.get(edge.from) ?? 0),
    );

    const rankCount = Math.max(...columns.keys()) + 1;
    const tallest = Math.max(...[...columns.values()].map((c) => c.length));
    const margin = 4;
    const mainTotal = rankCount * mainSize + (rankCount - 1) * gap;

    const crossTotal =
      tallest * crossSize + (tallest - 1) * gap + (edgesBack ? gap : 0);

    const total = point(mainTotal, crossTotal);
    const viewWidth = total.x + 2 * margin;
    const viewHeight = total.y + 2 * margin;

    const svg = element("svg", {
      viewBox: `0 0 ${viewWidth} ${viewHeight}`,
      width: viewWidth,
      role: "img",
      "aria-label": this.#description(nodes, edges),
    });

    svg.append(
      element(
        "defs",
        {},
        element(
          "marker",
          {
            id: "arrow",
            viewBox: "0 0 10 10",
            refX: 9,
            refY: 5,
            markerWidth: 8,
            markerHeight: 8,
            orient: "auto-start-reverse",
          },
          element("path", { class: "arrow", d: "M0,0 L10,5 L0,10 z" }),
        ),
      ),
    );

    const group = element("g", { transform: `translate(${margin} ${margin})` });

    for (const edge of edges) {
      const from = place.get(edge.from);
      const to = place.get(edge.to);

      if (from === undefined || to === undefined) continue;

      const fromRank = ranks.get(edge.from) ?? 0;
      const toRank = ranks.get(edge.to) ?? 0;

      let start = point(0, 0);
      let end = point(0, 0);
      let first = point(0, 0);
      let second = point(0, 0);

      if (toRank > fromRank) {
        const reach = (to.main - (from.main + mainSize)) / 2;

        start = point(from.main + mainSize, from.cross + crossSize / 2);
        end = point(to.main, to.cross + crossSize / 2);
        first = point(from.main + mainSize + reach, from.cross + crossSize / 2);
        second = point(to.main - reach, to.cross + crossSize / 2);
      } else if (toRank === fromRank) {
        const below = to.cross >= from.cross;
        const out = below ? from.cross + crossSize : from.cross;
        const into = below ? to.cross : to.cross + crossSize;
        const reach = (into - out) / 2;

        start = point(from.main + mainSize / 2, out);
        end = point(to.main + mainSize / 2, into);
        first = point(from.main + mainSize / 2, out + reach);
        second = point(to.main + mainSize / 2, into - reach);
      } else {
        const out = from.cross + crossSize;
        const into = to.cross + crossSize;

        start = point(from.main + mainSize / 2, out);
        end = point(to.main + mainSize / 2, into);
        first = point(from.main + mainSize / 2, out + gap);
        second = point(to.main + mainSize / 2, into + gap);
      }

      group.append(
        element("path", {
          class: "edge",
          part: "edge",
          d: `M${start.x},${start.y} C${first.x},${first.y} ${second.x},${second.y} ${end.x},${end.y}`,
          "marker-end": "url(#arrow)",
        }),
      );

      if (edge.label) {
        // A cubic's midpoint
        group.append(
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

    for (const node of nodes) {
      const at = place.get(node.id);

      if (at === undefined) continue;

      const corner = point(at.main, at.cross);
      const text = wrapped.get(node.id) ?? [node.label];

      const first =
        corner.y + height / 2 - ((text.length - 1) * lineHeight) / 2;

      group.append(
        element(
          "g",
          { class: "node", part: "node", "data-tone": node.tone },
          element("rect", {
            x: corner.x,
            y: corner.y,
            width,
            height,
            rx: fontSize * 0.5,
          }),
          element(
            "text",
            {},
            ...text.map((line, index) =>
              element(
                "tspan",
                {
                  x: corner.x + width / 2,
                  y: first + index * lineHeight,
                  "dominant-baseline": "central",
                },
                line,
              ),
            ),
          ),
        ),
      );
    }

    svg.append(group);
    this.#view.replaceChildren(svg);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    "gw-diagram": GwDiagram;
  }
}
