/**
 * A tear model test for `gw-table`'s quick filters in Chromium: choices are
 * pressed, a select picked, the search typed and the rows changed. After each,
 * the rows shown are those matching the search and a picked choice in every
 * set, and each choice counts the rows matching it, the search and the other
 * sets. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "press"; readonly at: number }
  | { readonly op: "select"; readonly value: string }
  | { readonly op: "search"; readonly query: string }
  /** The rows set again with some matching other choices. */
  | { readonly op: "change" }
  | { readonly op: "clear" };

interface Snap {
  readonly query: string;
  readonly picked: Readonly<Record<string, readonly string[]>>;
  readonly rows: readonly {
    readonly id: string;
    readonly name: string;
    readonly team: string;
    readonly tags: string;
  }[];
  readonly shown: readonly string[];
  /** Each button's set, value and count, as drawn. */
  readonly counts: readonly (readonly [string, string, number])[];
  /** The count at the bar's end. */
  readonly total: string;
}

interface State {
  act: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 900 },
  act: async (tab, action) => {
    await tab.evaluate((step) => {
      const table = document.querySelector("gw-table");
      const bar = table?.shadowRoot?.querySelector("gw-filter-bar");
      const root = bar?.shadowRoot;

      if (!table || !bar || !root) return;

      if (step.op === "press") {
        const buttons = root.querySelectorAll("gw-button.choice");

        buttons[step.at % buttons.length]?.shadowRoot
          ?.querySelector("button")
          ?.click();
      } else if (step.op === "select") {
        const select = root.querySelector("gw-select");

        if (!select) return;

        select.value = step.value;
        select.dispatchEvent(new Event("change", { bubbles: true }));
      } else if (step.op === "search") {
        const input = root.querySelector("gw-input");

        if (!input) return;

        input.value = step.query;
        input.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (step.op === "clear") {
        bar.clear();
      } else {
        const turn = Number(table.dataset["turn"] ?? "0") + 1;

        table.dataset["turn"] = String(turn);
        table.rows = table.rows.map((row, at) =>
          (at + turn) % 5 === 0 ? { ...row, tags: "slow" } : row,
        );
      }
    }, action);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const table = document.querySelector("gw-table");
      const bar = table?.shadowRoot?.querySelector("gw-filter-bar");

      if (!table || !bar?.shadowRoot) return JSON.stringify(null);

      return JSON.stringify({
        query: table.query,
        picked: table.filterValues,
        rows: table.rows,
        shown: [
          ...(table.shadowRoot?.querySelectorAll("tbody tr[data-key]") ?? []),
        ].flatMap((row) => {
          const key = row.getAttribute("data-key") ?? "";

          return key.startsWith("row:") ? [key.slice(4)] : [];
        }),
        counts: [...bar.shadowRoot.querySelectorAll("gw-button.choice")].map(
          (button) => [
            button.closest(".set")?.getAttribute("aria-label"),
            button.getAttribute("data-value"),
            Number(button.querySelector(".choice-count")?.textContent),
          ],
        ),
        total:
          bar.shadowRoot.querySelector(".count .now span")?.textContent ?? "",
      });
    }),
});

/** The page's snapshot, or `undefined` before the page has one. */
const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? undefined : (JSON.parse(json) ?? undefined);
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, State, { ui: typeof page }>({
  id: "table-filters",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ act: null }),
  choices: (): Choice<Step>[] => [
    ...[0, 1, 2, 3].map((at) => step({ op: "press", at }, 3)),
    ...["", "Red", "Blue"].map((value) => step({ op: "select", value })),
    ...["", "1", "job 2", "none"].map((query) => step({ op: "search", query })),
    step({ op: "change" }, 2),
    step({ op: "clear" }),
  ],
  act(w, { ui }) {
    w.state.act = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (!snap) return;

    const sets = {
      Team: (row: Snap["rows"][number]) => [row.team],
      Tags: (row: Snap["rows"][number]) => row.tags.split(" "),
    };

    const ids = { Team: "team", Tags: "tags" } as const;

    const searched = snap.rows.filter((row) =>
      [row.name, row.team, row.tags].some((value) =>
        value.toLowerCase().includes(snap.query.toLowerCase()),
      ),
    );

    const passes = (row: Snap["rows"][number], but?: string) =>
      (["Team", "Tags"] as const).every((set) => {
        const on = snap.picked[ids[set]] ?? [];

        return (
          set === but ||
          on.length === 0 ||
          sets[set](row).some((value) => on.includes(value))
        );
      });

    const shown = searched.filter((row) => passes(row)).map((row) => row.id);

    assert(
      snap.shown.join() === shown.join(),
      "rows-match",
      `shown ${snap.shown.join()}, not ${shown.join()}`,
    );

    assert(snap.counts.length === 4, "choices", JSON.stringify(snap.counts));

    for (const [set, value, count] of snap.counts) {
      const matching = searched.filter(
        (row) =>
          passes(row, set) &&
          (set === "Team" ? sets.Team : sets.Tags)(row).includes(value),
      ).length;

      assert(
        count === matching,
        "count-against-the-other-sets",
        `${value} says ${count}, not ${matching}, with ${JSON.stringify(snap.picked)} and “${snap.query}”`,
      );
    }

    assert(
      snap.total.startsWith(String(shown.length)),
      "total",
      `“${snap.total}” with ${shown.length} shown`,
    );
  },
});

/** Runs in the page: a table with a select and a set of buttons over it. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-table.js");

  const table = document.createElement("gw-table");

  table.label = "Jobs";
  table.rowKey = "id";
  table.search = "always";
  table.columns = [
    { id: "name", header: "Name", rowName: true },
    { id: "team", header: "Team" },
    { id: "tags", header: "Tags" },
  ];
  table.filters = [
    { id: "team", label: "Team", as: "select" },
    {
      id: "tags",
      label: "Tags",
      choices: [
        { value: "fast", label: "Fast" },
        { value: "slow", label: "Slow" },
        { value: "new", label: "New" },
        { value: "old", label: "Old" },
      ],
      match: (row) => String(row["tags"]).split(" "),
    },
  ];
  table.rows = Array.from({ length: 16 }, (_, at) => ({
    id: `r${at}`,
    name: `Job ${at}`,
    team: ["Red", "Green", "Blue"][at % 3] ?? "",
    tags: `${at % 2 ? "slow" : "fast"}${at % 5 === 0 ? " new" : ""}${at % 7 === 0 ? " old" : ""}`,
  }));

  root.append(table);
}
