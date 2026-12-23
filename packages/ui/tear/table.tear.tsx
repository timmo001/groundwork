/**
 * A tear model test for `gw-table` in Chromium: sorting by its headers,
 * searching, grouping by a plain or a computed column, folding groups, and
 * resizing columns by dragging, the keyboard, the resize menu and widths
 * set from outside. What it shows always matches the data: the rows the
 * search matches, in the order the sort asks for, under one heading per
 * group that counts its rows and folds on its own. However the columns are
 * resized, every heading shows whole, clear of its handle, no column is
 * narrower than its heading, the rows' cells line up under the headings, and
 * a listener on the table hears none of the handles' own events. A row's
 * menu stays with its row while the rows are drawn again, its choice names
 * that row, and the row keeps the focus and takes it back as the menu closes.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type MenuAction = "wider" | "narrower" | "fit" | "reset";

type Act =
  | { readonly op: "sort"; readonly column: number }
  | { readonly op: "query"; readonly query: string }
  | { readonly op: "group"; readonly group: string }
  | { readonly op: "fold"; readonly heading: number }
  | { readonly op: "collapsed"; readonly collapsed: boolean }
  | { readonly op: "drag"; readonly column: number; readonly by: number }
  | {
      readonly op: "key";
      readonly column: number;
      readonly key: "ArrowLeft" | "ArrowRight";
      readonly shift: boolean;
    }
  | {
      readonly op: "menu";
      readonly column: number;
      readonly action: MenuAction;
    }
  | {
      readonly op: "widths";
      readonly widths: Readonly<Record<string, number>>;
    }
  /** The rows set again, as live data does. */
  | { readonly op: "reload" }
  /** Shift+F10 on a row with a menu. */
  | { readonly op: "row-menu"; readonly row: number }
  | { readonly op: "row-menu-key"; readonly key: "Enter" | "Escape" };

type Item =
  | {
      readonly kind: "group";
      readonly label: string;
      readonly expanded: boolean;
      readonly count: string;
    }
  | { readonly kind: "row"; readonly name: string };

interface Snap {
  readonly sort: string;
  readonly descending: boolean;
  readonly query: string;
  readonly group: string;
  readonly toggled: readonly string[];
  readonly collapsed: boolean;
  readonly items: readonly Item[];
  /** Headings cut off, or reaching under their column's resize handle. */
  readonly cut: readonly string[];
  /** Columns drawn narrower than their handle says they can go. */
  readonly narrow: readonly string[];
  /** Rows whose cells don't line up under the headings. */
  readonly misaligned: readonly string[];
  /** The resize handles' own events a listener on the table heard. */
  readonly strays: string;
  /** The row the open row menu names. */
  readonly menu: string | null;
  /** The rows marked `data-menu-open`. */
  readonly marked: readonly string[];
  /** The row with the focus. */
  readonly focused: string | null;
  /** The last choice from a row's menu, as `row:item`. */
  readonly picked: string;
}

/** The last step and what the page showed before it. */
interface State {
  act: Act | null;
  before: Snap | null;
  /** Whether this run has dragged a resize handle with the mouse. */
  dragged: boolean;
  /** Whether this run has opened a row's menu. */
  opened: boolean;
}

/** Steps that draw the rows again and leave the focus alone. */
const redraws: readonly Act["op"][] = [
  "reload",
  "sort",
  "query",
  "group",
  "fold",
  "collapsed",
  "widths",
];

interface Plant {
  readonly name: string;
  readonly n: number;
  readonly kind: string;
}

const plants: readonly Plant[] = [
  { name: "ash", n: 3, kind: "tree" },
  { name: "birch", n: 7, kind: "tree" },
  { name: "cedar", n: 10, kind: "tree" },
  { name: "daisy", n: 1, kind: "flower" },
  { name: "elm", n: 6, kind: "tree" },
  { name: "fern", n: 2, kind: "plant" },
  { name: "gorse", n: 6, kind: "plant" },
  { name: "heather", n: 4, kind: "plant" },
  { name: "iris", n: 8, kind: "flower" },
  { name: "juniper", n: 9, kind: "tree" },
];

/** The computed `size` column's value, as the page's column works it out. */
const sizeOf = (plant: Plant) => (plant.n >= 6 ? "big" : "small");

/** A plant's value in a column, by the column's id. */
const valueOf = (plant: Plant, column: string): string | number =>
  column === "size"
    ? sizeOf(plant)
    : column === "n"
      ? plant.n
      : column === "kind"
        ? plant.kind
        : plant.name;

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 1400 },
  act: async (tab, action) => {
    // Clicked by event: rows slide to new places on the page's animation
    // frames, which tear holds while an action runs, so Playwright's wait
    // for a still target would never end
    if (action.op === "sort") {
      const button = tab.locator("gw-table th button").nth(action.column);

      if ((await button.count()) > 0) await button.dispatchEvent("click");
    } else if (action.op === "fold") {
      const toggle = tab.locator("gw-table .group-toggle").nth(action.heading);

      if ((await toggle.count()) > 0) await toggle.dispatchEvent("click");
    } else if (action.op === "drag") {
      // With the mouse itself, as a person drags, since the handle holds
      // the pointer and reads where it moves
      const handle = tab.locator("gw-table .resize-handle").nth(action.column);

      const box =
        (await handle.count()) > 0 ? await handle.boundingBox() : null;

      if (box === null) return;

      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;

      await tab.mouse.move(x, y);
      await tab.mouse.down();
      await tab.mouse.move(x + action.by / 2, y);
      await tab.mouse.move(x + action.by, y);
      await tab.mouse.up();
    } else if (action.op === "row-menu") {
      const focused = await tab.evaluate((at) => {
        const row = document
          .querySelector("gw-table")
          ?.shadowRoot?.querySelectorAll("tbody tr[data-menu]")[at];

        if (!(row instanceof HTMLElement)) return false;

        row.focus();

        return true;
      }, action.row);

      if (focused) await tab.keyboard.press("Shift+F10");
    } else if (action.op === "row-menu-key") {
      await tab.keyboard.press(action.key);
    } else if (action.op === "key" || action.op === "menu") {
      await tab.evaluate((step) => {
        const root = document.querySelector("gw-table")?.shadowRoot;
        const handle = root?.querySelectorAll("gw-resize-handle")[step.column];

        if (handle === undefined) return;

        const press = (key: string, shiftKey = false) =>
          handle.dispatchEvent(
            new KeyboardEvent("keydown", { key, shiftKey, bubbles: true }),
          );

        if (step.op === "key") {
          press(step.key, step.shift);

          return;
        }

        // Enter opens the menu, as a press on the handle does
        press("Enter");

        const entry = {
          wider: "increase",
          narrower: "decrease",
          fit: "fit",
          reset: "reset",
        }[step.action];

        const button = handle.shadowRoot?.querySelector(
          `[part~="item-${entry}"]`,
        );

        if (button instanceof HTMLElement) button.click();

        handle.closeMenu();
      }, action);
    } else {
      await tab.evaluate((step) => {
        const table = document.querySelector("gw-table");

        if (table === null) return;

        if (step.op === "query") table.query = step.query;
        else if (step.op === "group") table.group = step.group;
        else if (step.op === "collapsed")
          table.groupsCollapsed = step.collapsed;
        else if (step.op === "widths") table.columnWidths = step.widths;
        else if (step.op === "reload") table.rows = [...table.rows];
      }, action);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const table = document.querySelector("gw-table");
      const body = table?.shadowRoot?.querySelectorAll("tbody tr") ?? [];

      const items = [...body].flatMap((tr): Item[] => {
        if (tr.getAttribute("part") === "group") {
          return [
            {
              kind: "group",
              label: tr.querySelector("[part=group-label]")?.textContent ?? "",
              expanded:
                tr
                  .querySelector(".group-toggle")
                  ?.getAttribute("aria-expanded") === "true",
              count: tr.querySelector("[part=group-count]")?.textContent ?? "",
            },
          ];
        }

        if (tr.getAttribute("part") === "row") {
          return [
            { kind: "row", name: tr.querySelector("td")?.textContent ?? "" },
          ];
        }

        return [];
      });

      const root = table?.shadowRoot;
      const heads = [...(root?.querySelectorAll("thead th") ?? [])];

      const textWidth = (element: Element) => {
        const range = document.createRange();

        range.selectNodeContents(element);

        return range.getBoundingClientRect().width;
      };

      // A heading shows whole, before its handle starts
      const cut = heads.flatMap((th) => {
        const label = th.querySelector(".label");

        if (label === null) return [];

        const handle = th.querySelector(".resize-handle");

        const content = (
          th.querySelector("button") ?? label
        ).getBoundingClientRect();

        const rtl = getComputedStyle(th).direction === "rtl";
        const edge = (handle ?? th).getBoundingClientRect();

        const clear =
          handle === null
            ? true
            : rtl
              ? content.left >= edge.right - 0.5
              : content.right <= edge.left + 0.5;

        const whole =
          textWidth(label) <= label.getBoundingClientRect().width + 0.5;

        return clear && whole
          ? []
          : [
              `${label.textContent ?? ""} (${clear ? "" : `ends at ${content.right.toFixed(1)} past its handle at ${edge.left.toFixed(1)}, in a cell ${th.getBoundingClientRect().left.toFixed(1)} to ${th.getBoundingClientRect().right.toFixed(1)} padded ${getComputedStyle(th).paddingInlineEnd}, button from ${content.left.toFixed(1)}`}${whole ? "" : `${textWidth(label).toFixed(1)} wide in ${label.getBoundingClientRect().width.toFixed(1)}`})`,
            ];
      });

      // A column given a width keeps room for its sort arrow too; one without
      // sizes to its content, which makes room for the arrow when it shows
      const narrow = heads.flatMap((th) => {
        const least = th.querySelector("gw-resize-handle")?.min ?? 0;

        return getComputedStyle(th).maxWidth === "0px" &&
          th.getBoundingClientRect().width + 0.5 < least
          ? [
              `${th.textContent ?? ""} (${th.getBoundingClientRect().width.toFixed(1)} wide, at least ${least}, set ${JSON.stringify(table?.columnWidths)})`,
            ]
          : [];
      });

      const widths = heads.map((th) => th.getBoundingClientRect().width);

      const misaligned = [...body].flatMap((tr) =>
        tr.getAttribute("part") === "row" &&
        [...tr.children].some(
          (td, index) =>
            Math.abs(td.getBoundingClientRect().width - (widths[index] ?? 0)) >
            1,
        )
          ? [tr.querySelector("td")?.textContent ?? ""]
          : [],
      );

      const name = (row: Element | null | undefined) =>
        row?.querySelector("td")?.textContent ?? "";

      const rowMenu = root?.querySelector("gw-context-menu");
      const surface = rowMenu?.shadowRoot?.querySelector("[part=menu]");
      const active = root?.activeElement;

      return JSON.stringify({
        cut,
        narrow,
        misaligned,
        strays: table?.dataset["strays"] ?? "",
        menu:
          surface?.matches(":popover-open") === true
            ? surface.getAttribute("aria-label")
            : null,
        marked: [...(root?.querySelectorAll("tr[data-menu-open]") ?? [])].map(
          name,
        ),
        focused: active?.matches("tr") === true ? name(active) : null,
        picked: table?.dataset["picked"] ?? "",
        sort: table?.sort ?? "",
        descending: table?.descending ?? false,
        query: table?.query ?? "",
        group: table?.group ?? "",
        toggled: table?.toggledGroups ?? [],
        collapsed: table?.groupsCollapsed ?? false,
        items,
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

/** Checks a run of rows is in the sort's order. */
const checkOrder = (snap: Snap, names: readonly string[]) => {
  if (snap.sort === "") return;

  for (const [index, name] of names.entries()) {
    const before = plants.find((plant) => plant.name === names[index - 1]);
    const plant = plants.find((each) => each.name === name);

    if (before === undefined || plant === undefined) continue;

    const [a, b] = [valueOf(before, snap.sort), valueOf(plant, snap.sort)];

    assert(
      snap.descending ? a >= b : a <= b,
      "sorted",
      `${names[index - 1]} (${a}) comes before ${name} (${b}) sorting by ${snap.sort}${snap.descending ? " descending" : ""}`,
    );
  }
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, State, { ui: typeof page }>({
  id: "table",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ act: null, before: null, dragged: false, opened: false }),
  choices: (w): Choice<Step>[] => [
    // What an app does to a table, whether or not a row menu is open: widths
    // from outside, such as a page's kept ones, even absurd ones, and new data
    step({ op: "widths", widths: {} }),
    step({ op: "widths", widths: { name: 1, kind: 2000 } }),
    step({ op: "widths", widths: { n: 40, size: 90 } }),
    step({ op: "reload" }, 6),
    ...(snapOf(JSON.stringify(w.snapshots.ui ?? null))?.menu == null
      ? [
          ...[0, 1, 2].map((column) => step({ op: "sort", column }, 2)),
          ...["", "e", "big", "1", "tree"].map((query) =>
            step({ op: "query", query }),
          ),
          ...["", "kind", "size"].map((group) =>
            step({ op: "group", group }, 2),
          ),
          ...[0, 1, 2].map((heading) => step({ op: "fold", heading }, 2)),
          step({ op: "collapsed", collapsed: true }),
          step({ op: "collapsed", collapsed: false }),
          ...[0, 1, 2].flatMap((column) => [
            // A run drags a handle or opens row menus, not both: after both,
            // Chromium under tear's frame control stops answering on a regroup
            ...(w.state.dragged
              ? []
              : [step({ op: "row-menu", row: column }, 6)]),
            ...(w.state.opened
              ? []
              : [-400, -60, 90, 240].map((by) =>
                  step({ op: "drag", column, by }),
                )),
            ...(["ArrowLeft", "ArrowRight"] as const).flatMap((key) =>
              [false, true].map((shift) =>
                step({ op: "key", column, key, shift }),
              ),
            ),
            ...(["wider", "narrower", "fit", "reset"] as const).map((action) =>
              step({ op: "menu", column, action }),
            ),
          ]),
        ]
      : // The open menu's scrim keeps a person off the table
        [
          step({ op: "row-menu-key", key: "Enter" }, 12),
          step({ op: "row-menu-key", key: "Escape" }, 12),
        ]),
  ],
  act(w, { ui }) {
    w.state.act = ui;
    w.state.dragged ||= ui.op === "drag";
    w.state.opened ||= ui.op === "row-menu";
    w.state.before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { act, before } = w.state;

    const shown = (name: string) =>
      snap.items.some((item) => item.kind === "row" && item.name === name);

    if (snap.menu !== null) {
      assert(
        snap.marked.join() === (shown(snap.menu) ? snap.menu : ""),
        "row-menu-marks-its-row",
        `the menu for ${snap.menu} marks ${snap.marked.join() || "no row"}`,
      );
    }

    if (act?.op === "row-menu-key" && before?.menu != null) {
      const name = before.menu;

      assert(
        act.key === "Escape" || snap.picked === `${name}:open`,
        "row-menu-names-its-row",
        `choosing in the menu for ${name} picked ${snap.picked}`,
      );
      assert(
        !shown(name) || snap.focused === name,
        "row-menu-gives-focus-back",
        `the menu for ${name} closed with the focus on ${snap.focused}`,
      );
    }

    if (
      act !== null &&
      redraws.includes(act.op) &&
      before?.menu === null &&
      before.focused !== null &&
      shown(before.focused)
    ) {
      assert(
        snap.focused === before.focused,
        "row-keeps-focus",
        `${act.op} moved the focus from ${before.focused} to ${snap.focused}`,
      );
    }

    assert(
      snap.cut.length === 0,
      "headings-whole",
      `headings cut off or under their handle: ${snap.cut.join()}`,
    );
    assert(
      snap.narrow.length === 0,
      "columns-fit-headings",
      `columns narrower than their heading: ${snap.narrow.join()}`,
    );
    assert(
      snap.misaligned.length === 0,
      "cells-under-headings",
      `rows whose cells don't line up under the headings: ${snap.misaligned.join()}`,
    );

    assert(
      snap.strays === "",
      "handle-events-stay-in",
      `the table let its handles' events out: ${snap.strays}`,
    );

    const query = snap.query.toLowerCase();

    const matched = plants.filter((plant) =>
      ["name", "n", "kind", "size"].some((column) =>
        String(valueOf(plant, column)).toLowerCase().includes(query),
      ),
    );

    if (snap.group === "") {
      const names = snap.items.flatMap((item) =>
        item.kind === "row" ? [item.name] : [],
      );

      assert(
        [...names].sort().join() ===
          matched
            .map((plant) => plant.name)
            .sort()
            .join(),
        "shows-matches",
        `shows ${names.join()} for "${snap.query}"`,
      );
      checkOrder(snap, names);

      return;
    }

    const groups = new Map<string, Plant[]>();

    for (const plant of matched) {
      const value = String(valueOf(plant, snap.group));

      groups.set(value, [...(groups.get(value) ?? []), plant]);
    }

    const headings = snap.items.flatMap((item) =>
      item.kind === "group" ? [item] : [],
    );

    assert(
      headings
        .map((heading) => heading.label)
        .sort()
        .join() === [...groups.keys()].sort().join(),
      "one-heading-per-group",
      `headings ${headings.map((heading) => JSON.stringify(heading.label)).join()} grouping by ${snap.group}, for groups ${[...groups.keys()].join()}`,
    );

    for (const [index, item] of snap.items.entries()) {
      if (item.kind !== "group") continue;

      const members = groups.get(item.label) ?? [];

      const next = snap.items.findIndex(
        (each, at) => at > index && each.kind === "group",
      );

      const names = snap.items
        .slice(index + 1, next === -1 ? undefined : next)
        .flatMap((each) => (each.kind === "row" ? [each.name] : []));

      assert(
        item.count === String(members.length),
        "heading-counts",
        `${item.label} counts ${item.count} for ${members.length} rows`,
      );
      assert(
        item.expanded ===
          (snap.toggled.includes(item.label) === snap.collapsed),
        "folds-as-toggled",
        `${item.label} is ${item.expanded ? "open" : "folded"} with ${JSON.stringify(snap.toggled)} toggled${snap.collapsed ? " from collapsed" : ""}`,
      );
      assert(
        [...names].sort().join() ===
          (item.expanded
            ? members.map((plant) => plant.name).sort()
            : []
          ).join(),
        "group-shows-its-rows",
        `${item.label} shows ${names.join()}`,
      );
      checkOrder(snap, names);
    }
  },
});

/** Runs in the page: a table of plants, with a computed `size` column. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-table.js");

  const table = document.createElement("gw-table");

  table.label = "Plants";
  table.rowKey = "name";
  table.search = "never";
  table.resizable = true;
  table.columns = [
    { id: "name", header: "Name" },
    { id: "n", header: "Count", numeric: true },
    { id: "kind", header: "Kind" },
    {
      id: "size",
      header: "Size",
      value: (row) => (Number(row["n"]) >= 6 ? "big" : "small"),
    },
  ];
  table.rows = [
    { name: "ash", n: 3, kind: "tree" },
    { name: "birch", n: 7, kind: "tree" },
    { name: "cedar", n: 10, kind: "tree" },
    { name: "daisy", n: 1, kind: "flower" },
    { name: "elm", n: 6, kind: "tree" },
    { name: "fern", n: 2, kind: "plant" },
    { name: "gorse", n: 6, kind: "plant" },
    { name: "heather", n: 4, kind: "plant" },
    { name: "iris", n: 8, kind: "flower" },
    { name: "juniper", n: 9, kind: "tree" },
  ];

  // The table's own `change` is a plain event, and the handles' has a detail.
  // Its `menu-select` names an item, and the handles' doesn't
  for (const type of ["input", "change", "cancel", "menu-select"]) {
    table.addEventListener(type, (event) => {
      if (type === "menu-select") {
        if (event instanceof CustomEvent && "item" in event.detail) {
          table.dataset["picked"] =
            `${event.detail.value}:${event.detail.item}`;

          return;
        }
      } else if (type === "change" && !(event instanceof CustomEvent)) return;

      table.dataset["strays"] = `${table.dataset["strays"] ?? ""} ${type}`;
    });
  }

  // A row without a menu among those with one
  table.menu = (row) =>
    row["name"] === "daisy" ? [] : [{ value: "open", label: "Open" }];

  root.append(table);
}
