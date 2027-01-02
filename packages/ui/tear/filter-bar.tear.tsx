/**
 * A tear model test for `gw-filter-bar` in Chromium, at a phone's width and
 * a wider one: presses by mouse and keys, Clear filters, and the app taking
 * counts to 0 or a choice away. A press reports once and marks the button,
 * one at 0 can't be pressed unless it's on, the focus never falls to the
 * page, and the page never scrolls sideways. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { FilterBarSet } from "../src/gw-filter-bar.js";

const choices = ["on", "off", "parked"] as const;

type Value = (typeof choices)[number];

type Act =
  | {
      readonly op: "press";
      readonly value: Value;
      readonly by: "mouse" | "key";
    }
  | { readonly op: "clear" }
  /** The app sets a choice's count, or takes the choice away with `null`. */
  | {
      readonly op: "count";
      readonly value: Value;
      readonly count: number | null;
    }
  | { readonly op: "resize"; readonly width: number };

interface Button {
  readonly value: string;
  readonly pressed: boolean;
  readonly off: boolean;
  readonly count: string;
}

interface Snap {
  readonly on: readonly string[];
  readonly changes: number;
  readonly buttons: readonly Button[];
  /** Whether the focus is on the page's body. */
  readonly dropped: boolean;
  readonly clearShown: boolean;
  /** How far the page scrolls sideways. */
  readonly spill: number;
  /** How many radios are named Work 79, its mark and all. */
  readonly named: number;
  /** Whether the "on" button, if it's there, has the mark it first had. */
  readonly markKept: boolean;
  /** How much taller each choice's box is than the button in it. */
  readonly heights: readonly number[];
}

interface State {
  before: Snap | null;
  op: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 320, height: 600 },
  act: async (tab, action) => {
    if (action.op === "resize") {
      await tab.setViewportSize({ width: action.width, height: 600 });

      return;
    }

    if (action.op === "count") {
      await tab.evaluate(
        ({ value, count }) => {
          const bar = document.querySelector("gw-filter-bar");

          if (bar === null) return;

          const all = ["on", "off", "parked"];
          const [state, ...rest] = bar.sets;

          if (state === undefined) return;

          const kept = all.flatMap((each) => {
            const known = state.choices.find((item) => item.value === each);

            if (each !== value) return known ? [known] : [];

            const mark = value === "on" ? { icon: "M4 4H20V20H4Z" } : undefined;

            return count === null ? [] : [{ value, label: value, count, mark }];
          });

          bar.sets = [{ ...state, choices: kept }, ...rest];
        },
        { value: action.value, count: action.count },
      );

      return;
    }

    const target =
      action.op === "clear"
        ? tab.locator("gw-filter-bar gw-button.clear:not([hidden])").first()
        : tab.locator(
            `gw-filter-bar gw-button.choice[data-value="${action.value}"]`,
          );

    if (!(await target.isVisible())) return;

    if (action.op === "press" && action.by === "key") {
      // A disabled button takes no focus, so the key would go elsewhere
      if (await target.evaluate((button) => button.matches("[disabled]")))
        return;

      await target.focus();
      await tab.keyboard.press("Space");

      return;
    }

    // Under a finger or pointer, wherever it is on a scrolled set
    await target.scrollIntoViewIfNeeded();

    const box = await target.boundingBox();

    if (box !== null) {
      await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: async (tab) => {
    const named = await tab
      .getByRole("radio", {
        name: "Work 79",
        exact: true,
        includeHidden: true,
      })
      .count();

    return tab.evaluate((named) => {
      const bar = document.querySelector("gw-filter-bar");
      const root = bar?.shadowRoot;
      const marked = root?.querySelector('gw-button[data-value="on"]');
      const mark = marked?.querySelector("gw-mark");

      // Its first one, to see that later draws of the button keep it
      if (marked && mark && !marked.hasAttribute("data-marked")) {
        marked.setAttribute("data-marked", "");
        mark.setAttribute("data-first", "");
      }

      return JSON.stringify({
        named,
        markKept: marked == null || mark?.getAttribute("data-first") === "",
        on: bar?.values.state ?? [],
        changes: Number(bar?.dataset.changes ?? 0),
        buttons: [...(root?.querySelectorAll("gw-button.choice") ?? [])].map(
          (button) => {
            const inner = button.shadowRoot?.querySelector("button");

            return {
              value: button.getAttribute("data-value") ?? "",
              pressed: inner?.getAttribute("aria-pressed") === "true",
              off:
                inner?.disabled === true ||
                inner?.getAttribute("aria-disabled") === "true",
              count: button.querySelector(".choice-count")?.textContent ?? "",
            };
          },
        ),
        dropped: document.activeElement === document.body,
        clearShown:
          root?.querySelector("gw-button.clear:not([hidden])") != null,
        spill: document.documentElement.scrollWidth - window.innerWidth,
        heights: [...(root?.querySelectorAll("gw-button.choice") ?? [])].map(
          (button) =>
            button.getBoundingClientRect().height -
            (button.shadowRoot?.querySelector("button")?.getBoundingClientRect()
              .height ?? 0),
        ),
      });
    }, named);
  },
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
  id: "filter-bar",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ before: null, op: null }),
  choices: (): Choice<Step>[] => [
    ...choices.flatMap((value) => [
      step({ op: "press", value, by: "mouse" }, 3),
      step({ op: "press", value, by: "key" }, 3),
      step({ op: "count", value, count: 0 }),
      step({ op: "count", value, count: 7 }),
      step({ op: "count", value, count: null }),
    ]),
    step({ op: "clear" }, 3),
    step({ op: "resize", width: 320 }),
    step({ op: "resize", width: 900 }),
  ],
  act(w, { ui }) {
    w.state.before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.op = ui;
    w.hosts.ui.send(ui);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { before, op } = w.state;

    if (snap === undefined || before === null || op === null) return;

    const fired = snap.changes - before.changes;

    const pressed =
      op.op === "press"
        ? before.buttons.find(({ value }) => value === op.value)
        : undefined;

    // A pointer on a disabled button moves the focus as it would on blank page
    assert(
      before.dropped ||
        !snap.dropped ||
        (op.op === "press" && op.by === "mouse" && pressed?.off === true),
      "focus-kept",
      `the focus fell to the page on ${JSON.stringify(op)}`,
    );

    if (op.op === "count" || op.op === "resize") {
      assert(fired === 0, "no-change-on-set", `${fired} change events`);
    } else if (op.op === "clear") {
      assert(
        fired === (before.clearShown ? 1 : 0),
        "clear-reports-once",
        `${fired} change events on clear`,
      );
      assert(snap.on.length === 0, "clear-empties", snap.on.join(", "));
    } else {
      const can = pressed !== undefined && !pressed.off;

      assert(
        fired === (can ? 1 : 0),
        "press-reports-once",
        `${fired} change events pressing ${op.value}, ${can ? "pressable" : "not"}`,
      );
      assert(
        snap.on.includes(op.value) ===
          (can ? !before.on.includes(op.value) : before.on.includes(op.value)),
        "press-turns-over",
        `${snap.on.join(", ")} on after pressing ${op.value}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    for (const button of snap.buttons) {
      const on = snap.on.includes(button.value);

      assert(
        button.pressed === on,
        "marked",
        `${button.value} is ${button.pressed ? "" : "not "}pressed`,
      );
      assert(
        button.off === (button.count === "0" && !on),
        "off-at-zero",
        `${button.value} at ${button.count}, ${on ? "on" : "off"}, is ${button.off ? "" : "not "}disabled`,
      );
    }

    assert(
      snap.clearShown === snap.on.length > 0,
      "clear-shows-when-filtering",
      `clear ${snap.clearShown ? "shows" : "is hidden"} with ${snap.on.join(", ") || "nothing"} on`,
    );
    assert(snap.spill <= 0, "no-sideways-page", `${snap.spill}px over`);
    assert(
      snap.heights.every((extra) => extra === 0),
      "icon-mark-keeps-height",
      `the choices' boxes are ${snap.heights.join(", ")}px taller than their buttons`,
    );
    assert(snap.markKept, "mark-kept", "the choice's mark went or was redrawn");
    assert(
      snap.named === 1,
      "name-said-once",
      `${snap.named} radios are named Work 79`,
    );
  },
});

/** Runs in the page: one bar, counting `change` in `data-changes`. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-filter-bar.js");

  const bar = document.createElement("gw-filter-bar");

  const sets: FilterBarSet[] = [
    {
      id: "state",
      label: "State",
      choices: [
        {
          value: "on",
          label: "Running now",
          count: 12,
          mark: { icon: "M4 4H20V20H4Z" },
        },
        { value: "off", label: "Switched off", count: 3 },
        { value: "parked", label: "Parked", count: 0 },
      ],
    },
    { id: "host", label: "Host", as: "select", choices: [] },
    { id: "team", label: "Team", as: "select", choices: [] },
    {
      id: "scope",
      label: "Scope",
      as: "segmented",
      choices: [
        // Its mark says nothing, so the radio is named by its words
        { value: "work", label: "Work", count: 79, mark: {} },
        { value: "personal", label: "Personal", count: 61 },
      ],
    },
  ];

  bar.sets = sets;
  bar.shown = 3;
  bar.total = 91;
  bar.dataset.changes = "0";
  bar.addEventListener("change", () => {
    bar.dataset.changes = String(Number(bar.dataset.changes) + 1);
  });
  root.append(bar);
}
