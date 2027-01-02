/**
 * A tear model test for `gw-table`'s folded columns and group extras in
 * Chromium: the columns fold and come back, new rows arrive and the search
 * changes while a switch in a folding column has the focus. The same switch
 * keeps it, under the other column when folded, and each group's extra counts
 * the rows the search has left. A second table, too wide for its frame, keeps
 * its weighted `shrink` columns giving in proportion, the one at its limit
 * passing the rest on. It folds through `fold-below` rather than the
 * table's width: a fold from a resize, with the switch focused, hangs tear's
 * frame-stepped headless Chromium, which no browser drawing its own frames
 * does. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "resize"; readonly width: 400 | 800 }
  | { readonly op: "switch"; readonly at: number }
  /** The rows set again with others failing, as live data does. */
  | { readonly op: "reload" }
  | { readonly op: "search"; readonly query: "" | "alpha" | "beta" };

interface Snap {
  /** Whether each group's heading has the mark it first had, named for it. */
  readonly marks: readonly boolean[];
  /** How many buttons' names start with a group's. */
  readonly named: number;
  /** The switch with the focus: its row, and which element it is. */
  readonly focused: { readonly row: string; readonly made: string } | null;
  /**
   * A second table, too wide for its frame: how far it still is, and what
   * the columns weighted 1 and 3 and one at its limit have given up.
   */
  readonly shares: {
    readonly over: number;
    readonly one: number;
    readonly three: number;
    readonly limited: number;
  };
  /** The rows the search leaves. */
  readonly shown: readonly string[];
  /** Switches not where the width says: folded when narrow, else not. */
  readonly misplaced: number;
  /** Each group heading's extra, and what it should read. */
  readonly extras: readonly (readonly [string, string])[];
}

interface State {
  act: Act | null;
  before: Snap | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 900 },
  act: async (tab, action) => {
    await tab.evaluate((step) => {
      const table = document.querySelector("gw-table");
      const root = table?.shadowRoot;

      if (!table || !root) return;

      if (step.op === "resize") {
        // Folded by the width it folds below, as tear's frames hang on a
        // focused switch moved by a resize
        table.foldBelow = step.width === 400 ? 10_000 : 0;
      } else if (step.op === "search") {
        table.query = step.query;
      } else if (step.op === "reload") {
        const bump = Number(table.dataset["bump"] ?? "0") + 1;

        table.dataset["bump"] = String(bump);
        table.rows = table.rows.map((row, at) => ({
          ...row,
          failing: (at + bump) % 3 === 0,
        }));
      } else {
        const inputs = [...root.querySelectorAll("tbody input")];
        const input = inputs[step.at % Math.max(1, inputs.length)];

        if (input instanceof HTMLElement) input.focus();
      }
    }, action);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: async (tab) => {
    // Headings named by the group alone at their start, so the mark is silent
    const named = await tab
      .getByRole("button", { name: /^(?:red|green|blue)\b/u })
      .count();

    return tab.evaluate((named) => {
      const table = document.querySelector("gw-table");
      const root = table?.shadowRoot;

      if (!table || !root) return JSON.stringify(null);

      const active = root.activeElement;
      const toggle = active?.closest("gw-switch");
      const narrow = table.offsetWidth < table.foldBelow;

      const shown = table.rows.filter((row) =>
        String(row["note"]).includes(table.query),
      );

      // Its columns but the last hold the same text, so that one's width is
      // what each had before giving way
      const weighed = document.querySelector("#shares");
      const grid = weighed?.shadowRoot?.querySelector("table");

      const widths = [
        ...(weighed?.shadowRoot?.querySelectorAll("thead th") ?? []),
      ].map((th) => th.getBoundingClientRect().width);

      const [one = 0, three = 0, limited = 0, whole = 0] = widths;

      const marks = [...root.querySelectorAll("tr.group")].map((tr) => {
        const team = tr.querySelector("[part=group-label]")?.textContent ?? "";
        const mark = tr.querySelector("[part=mark]");

        // Its first one, to see that later draws of the heading keep it
        if (
          mark instanceof HTMLElement &&
          table.dataset[`mark${team}`] === undefined
        ) {
          table.dataset[`mark${team}`] = "";
          mark.dataset["first"] = team;
        }

        return (
          mark?.getAttribute("name") === team &&
          mark.getAttribute("data-first") === team
        );
      });

      return JSON.stringify({
        named,
        marks,
        shares: {
          over: (grid?.offsetWidth ?? 0) - (weighed?.clientWidth ?? 0),
          one: whole - one,
          three: whole - three,
          limited,
        },
        focused:
          toggle instanceof HTMLElement
            ? {
                row:
                  toggle.closest("tr")?.getAttribute("data-key")?.slice(4) ??
                  "",
                made: toggle.dataset["made"] ?? "",
              }
            : null,
        shown: shown.map((row) => String(row["id"])),
        misplaced: [...root.querySelectorAll("tbody gw-switch")].filter(
          (each) => (each.closest(".folded-line") !== null) !== narrow,
        ).length,
        extras: [...root.querySelectorAll("tr.group")].map((tr) => {
          const team = tr.querySelector("[part=group-label]")?.textContent;

          const failing = shown.filter(
            (row) => row["team"] === team && row["failing"] === true,
          ).length;

          return [
            tr.querySelector(".group-extra")?.textContent ?? "",
            failing === 0 ? "" : `${failing} failing`,
          ];
        }),
      });
    }, named);
  },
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
  id: "table-fold",
  maxSteps: 12,
  hosts: { ui: page },
  state: () => ({ act: null, before: null }),
  choices: (): Choice<Step>[] => [
    step({ op: "resize", width: 400 }, 3),
    step({ op: "resize", width: 800 }, 3),
    step({ op: "reload" }, 2),
    ...[0, 3, 7].map((at) => step({ op: "switch", at }, 2)),
    ...(["", "alpha", "beta"] as const).map((query) =>
      step({ op: "search", query }),
    ),
  ],
  act(w, { ui }) {
    w.state.act = ui;
    w.state.before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const { act, before } = w.state;
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (!snap) return;

    assert(
      snap.marks.every(Boolean),
      "mark-kept",
      "a group's heading lacks its mark, or drew it again",
    );
    assert(
      snap.named === snap.marks.length,
      "name-said-once",
      `${snap.named} of ${snap.marks.length} headings are named by their group`,
    );
    assert(
      snap.misplaced === 0,
      "switch-folds",
      `${snap.misplaced} switches are on the wrong side of the fold`,
    );

    for (const [reads, wanted] of snap.extras) {
      assert(
        reads === wanted,
        "extra-follows",
        `a heading reads "${reads}", not "${wanted}"`,
      );
    }

    // Once something has happened, and the table has had its frame to fit
    if (act) {
      const { over, one, three, limited } = snap.shares;

      assert(
        over <= 0 && limited > 40 && one > 0 && Math.abs(three - 3 * one) <= 4,
        "shares-weighted",
        `still ${over}px over, giving ${one}px at 1 and ${three}px at 3, the limited column ${limited}px`,
      );
    }

    const held = before?.focused;

    if (
      !act ||
      !held ||
      act.op === "switch" ||
      !snap.shown.includes(held.row)
    ) {
      return;
    }

    assert(
      snap.focused?.row === held.row && snap.focused.made === held.made,
      "switch-keeps-focus",
      `${held.row}'s switch lost the focus to ${JSON.stringify(snap.focused)}`,
    );
  },
});

/** Runs in the page: grouped services, with columns that fold. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-table.js");
  await import("@timmo001/groundwork-ui/define/gw-checkbox.js");

  const table = document.createElement("gw-table");
  let made = 0;

  table.label = "Services";
  table.rowKey = "id";
  table.group = "team";
  table.search = "never";
  table.style.width = "800px";
  table.foldBelow = 0;
  table.columns = [
    { id: "id", header: "Id" },
    { id: "note", header: "Note", foldInto: "id" },
    {
      id: "watch",
      header: "Watch",
      searchable: false,
      foldInto: "id",
      cell: (row, shown) => {
        if (shown !== undefined) return shown;

        const toggle = document.createElement("gw-switch");

        toggle.setAttribute("label", `Watch ${String(row["id"])}`);
        toggle.dataset["made"] = String(made++);

        return toggle;
      },
    },
    {
      id: "team",
      header: "Team",
      groupMark: () => ({}),
      groupExtra: (rows) => {
        const failing = rows.filter((row) => row["failing"] === true).length;

        return failing === 0 ? undefined : `${failing} failing`;
      },
    },
  ];
  table.rows = Array.from({ length: 12 }, (_, at) => ({
    id: `s${at}`,
    note: at % 2 === 0 ? "alpha" : "beta",
    team: ["red", "green", "blue"][at % 3] ?? "red",
    failing: at % 4 === 0,
  }));
  root.append(table);

  const shares = document.createElement("gw-table");
  const long = "A value long enough to be cut off";

  shares.id = "shares";
  shares.label = "Shares";
  shares.search = "never";
  shares.style.width = "840px";
  shares.columns = [
    { id: "one", header: "One", shrink: true },
    { id: "three", header: "Two", shrink: 3 },
    // Weighed to give far more than it has, so the rest must take it up
    { id: "limited", header: "Cut", shrink: 50 },
    { id: "whole", header: "All" },
  ];
  shares.rows = [
    { one: long, three: long, limited: "Somewhat long", whole: long },
  ];
  root.append(shares);
}
