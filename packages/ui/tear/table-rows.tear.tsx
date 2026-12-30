/**
 * A tear model test for `gw-table`'s kept and pressable rows in Chromium,
 * over a windowed table: new data, sorting and state from outside the rows
 * arrive while a switch has the focus or a popover is open in a cell, rows are
 * pressed on and off their controls, once or twice over, and the arrow keys, Home and End move
 * between them. A switch keeps the focus and a popover stays open through
 * what arrives, every cell shows the outside state, only a press off the
 * controls fires `row-press`, once even for a double click, and the keys land
 * on the right row, in view.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Key = "ArrowUp" | "ArrowDown" | "Home" | "End";

type Act =
  /** The rows set again with new values, as live data does. */
  | { readonly op: "reload" }
  | { readonly op: "sort" }
  /** What the cells read beside their rows changes, then the rows are set. */
  | { readonly op: "outside" }
  | { readonly op: "switch"; readonly at: number }
  | { readonly op: "popover"; readonly at: number }
  | {
      readonly op: "press";
      readonly at: number;
      /** `twice` is a double click on a cell. */
      readonly on: "cell" | "twice" | "link" | "switch" | "info";
    }
  | { readonly op: "key"; readonly key: Key };

interface Snap {
  /** The focused row and what in it has the focus. */
  readonly focused: { readonly row: string; readonly on: string } | null;
  /** The rows whose popover is open. */
  readonly open: readonly string[];
  /** Switches that don't show the state outside the rows. */
  readonly stale: readonly string[];
  /** Every row's key, in the order the table shows them. */
  readonly order: readonly string[];
  /** The rows `row-press` has named. */
  readonly presses: readonly string[];
  /** The row the last action was on. */
  readonly target: string;
  /** Whether what has the focus is inside the window. */
  readonly inView: boolean;
}

interface State {
  act: Act | null;
  before: Snap | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (tab, action) => {
    if (action.op === "key") {
      await tab.evaluate(() => {
        const root = document.querySelector("gw-table")?.shadowRoot;

        const press = root?.querySelector('.press[tabindex="0"]');

        if (
          root?.activeElement?.classList.contains("press") !== true &&
          press instanceof HTMLElement
        ) {
          press.focus();
        }
      });
      await tab.keyboard.press(action.key);

      return;
    }

    const twice = await tab.evaluate((step) => {
      const table = document.querySelector("gw-table");
      const root = table?.shadowRoot;

      if (!table || !root) return null;

      if (step.op === "sort") {
        table.sort = table.sort === "" ? "n" : "";
      } else if (step.op === "reload" || step.op === "outside") {
        if (step.op === "outside") {
          table.dataset["outside"] = String(
            Number(table.dataset["outside"] ?? "0") + 1,
          );
        }

        const bump = Number(table.dataset["bump"] ?? "0") + 1;

        table.dataset["bump"] = String(bump);
        table.rows = table.rows.map((row) => ({
          ...row,
          n: (Number(row["n"]) + 7 * bump) % 211,
        }));
      } else {
        // A real mouse needs the rows where they'll stay, not still sliding
        if (step.op === "press" && step.on === "twice") {
          for (const animation of root.getAnimations()) animation.finish();
        }

        const rows = [...root.querySelectorAll("tbody tr")].filter((row) => {
          const box = row.getBoundingClientRect();

          return (
            row.getAttribute("data-key")?.startsWith("row:") === true &&
            box.top >= 0 &&
            box.bottom <= innerHeight
          );
        });

        const row = rows[step.at % Math.max(1, rows.length)];

        if (!(row instanceof HTMLTableRowElement)) return null;

        table.dataset["target"] = row.dataset["key"]?.slice(4) ?? "";

        const on = step.op === "press" ? step.on : step.op;

        // A real mouse's clicks, which count how many there were
        if (on === "twice") {
          const box = row.cells[1]?.getBoundingClientRect();

          return box
            ? { x: box.x + box.width / 2, y: box.y + box.height / 2 }
            : null;
        }

        const target = {
          cell: row.cells[1],
          link: row.querySelector("a"),
          switch: row.querySelector("input"),
          info: row.querySelector("button[popovertarget]"),
          popover: row.querySelector("button[popovertarget]"),
        }[on];

        if (!(target instanceof HTMLElement)) return null;

        if (step.op === "switch") target.focus({ preventScroll: true });
        else target.click();
      }

      return null;
    }, action);

    if (twice) await tab.mouse.dblclick(twice.x, twice.y);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const table = document.querySelector("gw-table");
      const root = table?.shadowRoot;

      if (!table || !root) return JSON.stringify(null);

      const active = root.activeElement;
      const row = active?.closest("tr[data-key]");
      const box = active?.getBoundingClientRect();
      const outside = table.dataset["outside"] ?? "0";
      const rows = [...table.rows];

      if (table.sort === "n") {
        rows.sort((a, b) => Number(a["n"]) - Number(b["n"]));
      }

      return JSON.stringify({
        focused: row
          ? {
              row: row.getAttribute("data-key")?.slice(4) ?? "",
              on: active?.matches(".press")
                ? "press"
                : (active?.localName ?? ""),
            }
          : null,
        open: [...root.querySelectorAll("[popover]:popover-open")].map(
          (each) =>
            each.closest("tr")?.getAttribute("data-key")?.slice(4) ?? "",
        ),
        stale: [...root.querySelectorAll("tbody input")].flatMap((input) => {
          const label = input.closest("gw-switch")?.getAttribute("label") ?? "";

          return label.endsWith(` ${outside}`) ? [] : [label];
        }),
        order: rows.map((each) => String(each["id"])),
        presses: JSON.parse(table.dataset["presses"] ?? "[]"),
        target: table.dataset["target"] ?? "",
        inView: !box || (box.top >= 0 && box.bottom <= innerHeight),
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
  id: "table-rows",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ act: null, before: null }),
  choices: (): Choice<Step>[] => [
    step({ op: "reload" }, 4),
    step({ op: "outside" }, 3),
    step({ op: "sort" }, 2),
    ...[0, 2, 5].flatMap((at) => [
      step({ op: "switch", at }, 2),
      step({ op: "popover", at }),
      ...(["cell", "twice", "link", "switch", "info"] as const).map((on) =>
        step({ op: "press", at, on }),
      ),
    ]),
    ...(["ArrowUp", "ArrowDown", "Home", "End"] as const).map((key) =>
      step({ op: "key", key }, 3),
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
      snap.stale.length === 0,
      "reads-outside",
      `${snap.stale.join()} don't show the state outside`,
    );

    if (!act || !before) return;

    if (act.op === "reload" || act.op === "outside" || act.op === "sort") {
      if (before.focused?.on === "input") {
        assert(
          snap.focused?.row === before.focused.row &&
            snap.focused.on === "input",
          "switch-keeps-focus",
          `${before.focused.row}'s switch lost the focus to ${JSON.stringify(snap.focused)}`,
        );
      }

      for (const row of before.open) {
        assert(
          snap.open.includes(row),
          "popover-stays-open",
          `${row}'s popover closed`,
        );
      }
    }

    if (act.op === "press") {
      const added = snap.presses.slice(before.presses.length);

      const onRow = act.on === "cell" || act.on === "twice";

      assert(
        added.join() === (onRow ? snap.target : ""),
        "row-press",
        `a press on ${act.on} in ${snap.target} fired ${JSON.stringify(added)}`,
      );
    }

    if (act.op === "key") {
      // From the row that had the focus, or the one Tab would reach
      const from =
        before.focused?.on === "press" ? before.focused.row : undefined;

      const at = from === undefined ? -1 : before.order.indexOf(from);

      const to = {
        Home: before.order[0],
        End: before.order.at(-1),
        ArrowUp: before.order[Math.max(0, at - 1)],
        ArrowDown: before.order[Math.min(before.order.length - 1, at + 1)],
      }[act.key];

      if (at !== -1 || act.key === "Home" || act.key === "End") {
        assert(
          snap.focused?.on === "press" && snap.focused.row === to,
          "keys-reach",
          `${act.key} from ${from} reached ${JSON.stringify(snap.focused)}, not ${to}`,
        );
        assert(snap.inView, "keys-reach-in-view", `${to} is out of view`);
      }
    }
  },
});

/** Runs in the page: a long table with a switch, a popover and a link. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-table.js");
  await import("@timmo001/groundwork-ui/define/gw-checkbox.js");

  const { on } = await import("@timmo001/groundwork-ui");

  const table = document.createElement("gw-table");

  table.label = "Services";
  table.rowKey = "id";
  table.search = "never";
  table.pressableRows = true;
  table.columns = [
    { id: "id", header: "Id", cell: (row) => String(row["id"]) },
    { id: "n", header: "Count", numeric: true },
    {
      id: "watch",
      header: "Watch",
      cell: (row, shown) => {
        const toggle =
          shown instanceof HTMLElement
            ? shown
            : document.createElement("gw-switch");

        toggle.setAttribute(
          "label",
          `Watch ${String(row["id"])} ${table.dataset["outside"] ?? "0"}`,
        );

        return toggle;
      },
    },
    {
      id: "info",
      header: "Info",
      cell: (row, shown) => {
        if (shown !== undefined) return shown;

        const holder = document.createElement("span");
        const button = document.createElement("button");
        const popover = document.createElement("div");

        popover.id = `info-${String(row["id"])}`;
        popover.popover = "manual";
        popover.textContent = `About ${String(row["id"])}`;
        button.type = "button";
        button.textContent = "Info";
        button.setAttribute("popovertarget", popover.id);
        holder.append(button, popover);

        return holder;
      },
    },
    {
      id: "link",
      header: "Link",
      cell: (row) => {
        const link = document.createElement("a");

        link.href = `#${String(row["id"])}`;
        link.textContent = "Open";

        return link;
      },
    },
  ];
  table.rows = Array.from({ length: 200 }, (_, at) => ({
    id: `s${at}`,
    n: (at * 37) % 211,
  }));
  on(table, "row-press", (event) => {
    table.dataset["presses"] = JSON.stringify([
      ...JSON.parse(table.dataset["presses"] ?? "[]"),
      event.detail.value,
    ]);
  });

  root.append(table);
}
