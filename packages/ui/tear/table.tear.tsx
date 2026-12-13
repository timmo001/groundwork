/**
 * A tear model test for `gw-table` in Chromium: sorting by its headers,
 * searching, grouping by a plain or a computed column, and folding groups.
 * What it shows always matches the data: the rows the search matches, in
 * the order the sort asks for, under one heading per group that counts its
 * rows and folds on its own. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "sort"; readonly column: number }
  | { readonly op: "query"; readonly query: string }
  | { readonly op: "group"; readonly group: string }
  | { readonly op: "fold"; readonly heading: number }
  | { readonly op: "collapsed"; readonly collapsed: boolean };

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
}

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
    } else {
      await tab.evaluate((step) => {
        const table = document.querySelector("gw-table");

        if (table === null) return;

        if (step.op === "query") table.query = step.query;
        else if (step.op === "group") table.group = step.group;
        else if (step.op === "collapsed")
          table.groupsCollapsed = step.collapsed;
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

      return JSON.stringify({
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

export default test<Step, null, { ui: typeof page }>({
  id: "table",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    ...[0, 1, 2].map((column) => step({ op: "sort", column }, 2)),
    ...["", "e", "big", "1", "tree"].map((query) =>
      step({ op: "query", query }),
    ),
    ...["", "kind", "size"].map((group) => step({ op: "group", group }, 2)),
    ...[0, 1, 2].map((heading) => step({ op: "fold", heading }, 2)),
    step({ op: "collapsed", collapsed: true }),
    step({ op: "collapsed", collapsed: false }),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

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
  root.append(table);
}
