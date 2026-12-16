/**
 * A tear model test for `gw-list` in Chromium: scrolling by amounts and to
 * places, against the window and in its own `contained` frame, folding and
 * opening groups, starting them folded, grouping or not, and changing how
 * many items it has. Only the rows in view and its overscan exist, in
 * order, covering everything in view, each drawing its own item, and a
 * folded group hides its items. Motion is reduced, so no row is caught
 * mid-slide, and the page logs no errors, such as a ResizeObserver loop.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, knownBug, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

declare global {
  interface Window {
    /** The page's errors and unhandled rejections, as `initScript` logs them. */
    __pageErrors?: string[];
  }
}

interface Item {
  readonly id: string;
}

type Act =
  | { readonly op: "scroll-by"; readonly by: number }
  | { readonly op: "scroll-to"; readonly at: number }
  | { readonly op: "fold"; readonly heading: number }
  | { readonly op: "collapsed"; readonly collapsed: boolean }
  | { readonly op: "grouped"; readonly grouped: boolean }
  | { readonly op: "contained"; readonly contained: boolean }
  | { readonly op: "count"; readonly count: number };

interface Row {
  readonly index: number;
  /** The item's key, or the group's value for a heading. */
  readonly key: string;
  readonly kind: "group" | "item";
  readonly top: number;
  readonly bottom: number;
  /** A heading's `aria-expanded` and count chip. */
  readonly expanded: boolean;
  readonly count: string;
  /** What's drawn in an item's container, through its slot. */
  readonly drawn: string;
}

interface Snap {
  readonly count: number;
  readonly grouped: boolean;
  readonly collapsed: boolean;
  readonly toggled: readonly string[];
  readonly contained: boolean;
  /** What's in view, top and bottom, from the scroller's or the window's edges. */
  readonly viewTop: number;
  readonly viewBottom: number;
  readonly listTop: number;
  readonly listBottom: number;
  readonly rows: readonly Row[];
  /** The item containers in the list's light DOM. */
  readonly light: number;
  readonly none: boolean;
  /** Errors and unhandled rejections the page has reported, in order. */
  readonly errors: readonly string[];
}

/** The most items it ever has, each a different height. */
const total = 120;

/** How many rows TanStack Virtual draws past each end of the view. */
const overscan = 6;

const keyOf = (n: number) => `i${n}`;

const groupOf = (n: number) => `g${Math.floor(n / 15)}`;

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  // The page keeps its own errors, so each one fails as a named assertion
  failOnPageError: false,
  initScript: `(() => {
    const errors = [];
    window.__pageErrors = errors;
    addEventListener("error", (event) => errors.push(String(event.message)));
    addEventListener("unhandledrejection", (event) => errors.push(String(event.reason)));
  })();`,
  // Reduced, so rows sit in their places when observed rather than sliding
  start: async (tab) => {
    await tab.emulateMedia({ reducedMotion: "reduce" });
  },
  act: async (tab, action) => {
    await tab.evaluate((step) => {
      const list = document.querySelector("gw-list");
      const scroller = list?.shadowRoot?.querySelector(".scroller");

      if (list === null || !(scroller instanceof HTMLElement)) return;

      const frame = list.contained ? scroller : document.scrollingElement;

      if (step.op === "scroll-by") frame?.scrollBy(0, step.by);
      else if (step.op === "scroll-to" && frame !== null) {
        frame.scrollTo(0, (frame.scrollHeight - frame.clientHeight) * step.at);
      } else if (step.op === "fold") {
        const toggle =
          list.shadowRoot?.querySelectorAll(".group-toggle")[step.heading];

        if (toggle instanceof HTMLElement) toggle.click();
      } else if (step.op === "collapsed") list.groupsCollapsed = step.collapsed;
      else if (step.op === "grouped") {
        list.groupOf = step.grouped
          ? (item) =>
              `g${Math.floor(Number(("id" in item ? String(item.id) : "").slice(1)) / 15)}`
          : undefined;
      } else if (step.op === "contained") list.contained = step.contained;
      else if (step.op === "count") {
        list.items = Array.from({ length: step.count }, (_, n) => ({
          id: `i${n}`,
        }));
      }
    }, action);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const list = document.querySelector("gw-list");
      const root = list?.shadowRoot;
      const scroller = root?.querySelector(".scroller");
      const body = root?.querySelector("[part=list]");
      const frame = scroller?.getBoundingClientRect();
      const contained = list?.contained ?? false;
      const box = body?.getBoundingClientRect();

      const rows = [...(body?.children ?? [])].flatMap((row): Row[] => {
        if (!(row instanceof HTMLElement) || row.dataset["index"] === undefined)
          return [];

        const rect = row.getBoundingClientRect();
        const slot = row.querySelector("slot");
        const group = row.classList.contains("group");

        return [
          {
            index: Number(row.dataset["index"]),
            key: group
              ? (row.querySelector("span")?.textContent ?? "")
              : (slot?.name.replace(/^item-/, "") ?? ""),
            kind: group ? "group" : "item",
            top: rect.top,
            bottom: rect.bottom,
            expanded:
              row.querySelector("button")?.getAttribute("aria-expanded") ===
              "true",
            count: row.querySelector("gw-chip")?.textContent ?? "",
            drawn:
              slot
                ?.assignedElements()
                .map((each) => each.textContent)
                .join() ?? "",
          },
        ];
      });

      return JSON.stringify({
        count: list?.items.length ?? 0,
        grouped: list?.groupOf !== undefined,
        collapsed: list?.groupsCollapsed ?? false,
        toggled: list?.toggledGroups ?? [],
        contained,
        viewTop: contained ? (frame?.top ?? 0) : 0,
        viewBottom: contained ? (frame?.bottom ?? 0) : window.innerHeight,
        listTop: box?.top ?? 0,
        listBottom: box?.bottom ?? 0,
        rows,
        light: list?.children.length ?? 0,
        none:
          root?.querySelector("[part=none]")?.hasAttribute("hidden") === false,
        errors: window.__pageErrors ?? [],
      });
    }),
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap => JSON.parse(json);

/**
 * The page's snapshot, or `undefined` before the page has one. Tear hands
 * a browser host's snapshot over untyped, so it comes through JSON once to
 * arrive as the string `observe` wrote.
 */
const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? undefined : parseSnap(json);
};

type Expected =
  | {
      readonly kind: "group";
      readonly key: string;
      readonly expanded: boolean;
      readonly count: number;
    }
  | { readonly kind: "item"; readonly key: string; readonly group: string };

/** Every row the list should show, headings and items, in order. */
const expectedRows = (snap: Snap): Expected[] => {
  const items = Array.from({ length: snap.count }, (_, n) => n);

  if (!snap.grouped) {
    return items.map((n) => ({ kind: "item", key: keyOf(n), group: "" }));
  }

  const groups = new Map<string, number[]>();

  for (const n of items)
    groups.set(groupOf(n), [...(groups.get(groupOf(n)) ?? []), n]);

  return [...groups].flatMap(([value, members]): Expected[] => {
    const expanded = snap.toggled.includes(value) === snap.collapsed;

    return [
      { kind: "group", key: value, expanded, count: members.length },
      ...(expanded
        ? members.map((n): Expected => ({
            kind: "item",
            key: keyOf(n),
            group: value,
          }))
        : []),
    ];
  });
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, null, { ui: typeof page }>({
  id: "list",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    ...[-900, -260, -40, 40, 260, 900].map((by) =>
      step({ op: "scroll-by", by }, 2),
    ),
    ...[0, 0.3, 0.5, 0.8, 1].map((at) => step({ op: "scroll-to", at }, 2)),
    ...[0, 1, 2].map((heading) => step({ op: "fold", heading }, 2)),
    step({ op: "collapsed", collapsed: true }),
    step({ op: "collapsed", collapsed: false }),
    step({ op: "grouped", grouped: true }),
    step({ op: "grouped", grouped: false }),
    step({ op: "contained", contained: true }),
    step({ op: "contained", contained: false }),
    ...[0, 4, 40, total].map((count) => step({ op: "count", count })),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const expected = expectedRows(snap);
    const { rows } = snap;

    assert(
      snap.none === (snap.count === 0),
      "says-when-empty",
      `${snap.none ? "says it's empty" : "says nothing"} with ${snap.count} items`,
    );

    for (const [at, row] of rows.entries()) {
      const before = rows[at - 1];

      assert(
        before === undefined || row.index === before.index + 1,
        "rows-in-order",
        `row ${row.index} follows row ${before?.index}`,
      );

      const wanted = expected[row.index];

      assert(
        wanted !== undefined &&
          wanted.kind === row.kind &&
          wanted.key === row.key,
        "rows-match-items",
        `row ${row.index} is ${row.kind} ${row.key}, for ${wanted === undefined ? "nothing" : `${wanted.kind} ${wanted.key}`}`,
      );

      if (wanted?.kind === "group") {
        assert(
          row.expanded === wanted.expanded,
          "heading-folds-as-toggled",
          `${row.key} is ${row.expanded ? "open" : "folded"} with ${JSON.stringify(snap.toggled)} toggled${snap.collapsed ? " from collapsed" : ""}`,
        );
        assert(
          row.count === String(wanted.count),
          "heading-counts",
          `${row.key} counts ${row.count} for ${wanted.count} items`,
        );
      } else if (row.kind === "item") {
        const group = snap.grouped ? groupOf(Number(row.key.slice(1))) : "";

        assert(
          !snap.grouped || snap.toggled.includes(group) === snap.collapsed,
          "folded-groups-hide-items",
          `${row.key} shows in folded ${group}`,
        );
        assert(
          row.drawn === `Item ${row.key}`,
          "draws-its-item",
          `${row.key}'s container holds "${row.drawn}"`,
        );
      }
    }

    const items = rows.filter((row) => row.kind === "item").length;

    assert(
      snap.light === items,
      "only-shown-items-drawn",
      `${snap.light} item containers on the page for ${items} item rows`,
    );

    // What of the list is in view, clipped to the view
    const top = Math.max(snap.viewTop, snap.listTop);
    const bottom = Math.min(snap.viewBottom, snap.listBottom);
    const first = rows[0];
    const last = rows.at(-1);

    if (expected.length > 0 && bottom - top > 1) {
      assert(
        first !== undefined &&
          last !== undefined &&
          first.top <= top + 0.5 &&
          last.bottom >= bottom - 0.5,
        "rows-cover-view",
        `rows ${first?.index} to ${last?.index} span ${first?.top.toFixed(1)} to ${last?.bottom.toFixed(1)}, for the view ${top.toFixed(1)} to ${bottom.toFixed(1)}`,
      );
    }

    const outside = rows.filter(
      (row) => row.bottom <= snap.viewTop || row.top >= snap.viewBottom,
    ).length;

    // Overscan past each end, and a row on each edge it counts as in view
    assert(
      outside <= 2 * overscan + 2,
      "rows-bounded",
      `${outside} of ${rows.length} rows are out of view, past an overscan of ${overscan} each way`,
    );

    const loop =
      "ResizeObserver loop completed with undelivered notifications.";

    const others = snap.errors.filter((error) => error !== loop);

    assert(others.length === 0, "no-page-errors", others.join("; "));

    // The list draws again inside its rows' ResizeObserver callback
    if (snap.errors.includes(loop)) knownBug("resize-observer-loop");
  },
});

/** Runs in the page: a heading, then a list of items of varied heights. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-list.js");

  const header = document.createElement("header");

  // Above the list, and taller than its overscan, so the window's scroll and
  // the list's start differ by more than the rows it draws past the view
  header.style.height = "800px";
  header.textContent = "Backups";

  const list = document.createElement("gw-list");

  list.setAttribute("label", "Items");
  list.style.setProperty("--gw-list-max-height", "320px");
  list.keyOf = (item) => ("id" in item ? String(item.id) : "");
  list.draw = (item, target) => {
    const id = "id" in item ? String(item.id) : "";
    const n = Number(id.slice(1));
    const card = document.createElement("div");

    card.style.height = `${32 + ((n * 7) % 5) * 16}px`;
    card.textContent = `Item ${id}`;
    target.replaceChildren(card);
  };

  list.items = Array.from({ length: 120 }, (_, n): Item => ({ id: `i${n}` }));

  const footer = document.createElement("footer");

  footer.style.height = "300px";
  root.append(header, list, footer);
}
