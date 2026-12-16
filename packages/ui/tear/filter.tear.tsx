/**
 * A tear model test for `gw-filter` in Chromium: ticking and unticking
 * options, clearing it, opening and closing it and the app setting `value`.
 * The count chip and the ticked boxes always show how many options pass,
 * ticking everything is the same as ticking nothing, the last ticked option
 * can't be unticked, Clear shows exactly while the ticks differ from
 * `default-value` and puts them back, and `change` fires once per tick or
 * clear and never when the app sets `value`. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { FilterOption } from "../src/gw-filter.js";

type Act =
  | { readonly op: "tick"; readonly index: number }
  | { readonly op: "clear" }
  | { readonly op: "toggle" }
  /** The app sets `value`, as a property. */
  | { readonly op: "set"; readonly value: readonly string[] };

interface Snap {
  readonly value: readonly string[];
  readonly expanded: boolean;
  /** The ticked boxes' options and which of them can't be unticked, while it's open. */
  readonly ticked: readonly string[];
  readonly locked: readonly string[];
  /** The count chip's text. */
  readonly count: string;
  readonly clearShown: boolean;
  readonly changes: number;
}

interface State {
  before: Snap | null;
  op: Act["op"] | null;
}

export const options: FilterOption[] = [
  { value: "kitchen", label: "Kitchen", count: 4 },
  { value: "hall", label: "Hall", count: 2 },
  { value: "office", label: "Office" },
  { value: "garage", label: "Garage", count: 0 },
];

export const defaultValue = ["kitchen", "hall"];

const values = options.map(({ value }) => value);

/** The options that pass with `value` ticked: all of them for none. */
const passing = (value: readonly string[]) =>
  value.length === 0 ? values : values.filter((each) => value.includes(each));

const sameSet = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((each) => b.includes(each));

const page = browser<void, Act, string>({
  viewport: { width: 500, height: 600 },
  act: async (tab, action) => {
    if (action.op === "set") {
      await tab.evaluate((value) => {
        const filter = document.querySelector("gw-filter");

        if (filter !== null) filter.value = value;
      }, action.value);

      return;
    }

    const target =
      action.op === "tick"
        ? tab.locator("gw-filter li[data-value] label").nth(action.index)
        : tab.locator(`gw-filter .${action.op}`);

    // A hidden clear or a closed list has nothing to press
    if (!(await target.isVisible())) return;

    const box = await target.boundingBox();

    if (box !== null) {
      await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const filter = document.querySelector("gw-filter");
      const root = filter?.shadowRoot;
      const body = root?.getElementById("body");

      const boxes = body?.hidden
        ? []
        : [...(root?.querySelectorAll("li[data-value]") ?? [])].flatMap(
            (row) => {
              const input = row.querySelector("input");

              return input === null
                ? []
                : [
                    {
                      value: row.getAttribute("data-value") ?? "",
                      checked: input.checked,
                      disabled: input.disabled,
                    },
                  ];
            },
          );

      return JSON.stringify({
        value: filter?.value ?? [],
        expanded: filter?.expanded ?? false,
        ticked: boxes.filter((box) => box.checked).map((box) => box.value),
        locked: boxes.filter((box) => box.disabled).map((box) => box.value),
        count: root?.querySelector(".shown")?.textContent?.trim() ?? "",
        clearShown: [...(root?.querySelectorAll("button") ?? [])].some(
          (button) => button.classList.contains("clear") && !button.hidden,
        ),
        changes: Number(filter?.dataset.changes ?? 0),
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

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, State, { ui: typeof page }>({
  id: "filter",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ before: null, op: null }),
  choices: (): Choice<Step>[] => [
    ...options.map((_, index) => step({ op: "tick", index }, 3)),
    step({ op: "clear" }, 2),
    step({ op: "toggle" }),
    step({ op: "set", value: [] }),
    step({ op: "set", value: ["garage"] }),
    step({ op: "set", value: ["office", "kitchen"] }),
  ],
  act(w, { ui }) {
    w.state.before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.op = ui.op;
    w.hosts.ui.send(ui);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { before, op } = w.state;

    if (snap === undefined || before === null) return;

    const fired = snap.changes - before.changes;
    const passed = passing(snap.value);
    const moved = !sameSet(passing(before.value), passed);

    if (op === "set" || op === "toggle") {
      assert(
        fired === 0,
        "no-change-on-set",
        `${fired} change events on ${op}`,
      );
    } else if (op === "tick") {
      assert(
        fired === (moved ? 1 : 0),
        "change-once",
        `${fired} change events for a tick that ${moved ? "changed" : "kept"} the filter`,
      );
    } else if (op === "clear" && before.clearShown) {
      assert(fired === 1, "change-once", `${fired} change events on clear`);
      assert(
        sameSet(passed, passing(defaultValue)),
        "clear-restores-default",
        `clear left ${passed.join(", ")}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const passed = passing(snap.value);

    assert(
      snap.count === `${passed.length}/${values.length}`,
      "count-matches",
      `the chip says ${snap.count} with ${passed.join(", ")} passing`,
    );
    assert(
      snap.value.length < values.length,
      "all-is-none",
      `value lists every option: ${snap.value.join(", ")}`,
    );
    assert(
      snap.clearShown === !sameSet(passed, passing(defaultValue)),
      "clear-shows-when-filtering",
      `clear ${snap.clearShown ? "shows" : "is hidden"} with ${passed.join(", ")} passing`,
    );

    if (!snap.expanded) return;

    assert(
      sameSet(snap.ticked, passed),
      "ticked-matches",
      `${snap.ticked.join(", ")} ticked with ${passed.join(", ")} passing`,
    );
    assert(
      sameSet(snap.locked, passed.length === 1 ? passed : []),
      "last-locked",
      `${snap.locked.join(", ") || "none"} locked with ${passed.join(", ")} passing`,
    );
  },
});

/** Runs in the page: one filter, counting `change` in `data-changes`. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-filter.js");

  const filter = document.createElement("gw-filter");

  filter.setAttribute("label", "Room");
  filter.setAttribute("options", JSON.stringify(options));
  filter.setAttribute("default-value", JSON.stringify(defaultValue));
  filter.dataset.changes = "0";
  filter.addEventListener("change", () => {
    filter.dataset.changes = String(Number(filter.dataset.changes) + 1);
  });
  root.append(filter);
}
