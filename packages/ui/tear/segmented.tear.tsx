/**
 * A tear model test for `gw-segmented` in Chromium: clicking options, moving
 * with the arrow keys and Space, and the app setting `value` as a property or
 * an attribute. Exactly one option is ever checked and never a disabled one,
 * the property, the attribute and the checked radio agree, an arrow moves to
 * the next option that can be picked with focus on it, and `change` fires
 * once per change a person makes and never when the app sets `value`. It
 * doesn't check the form's value: the radios sit in the shadow root, so a
 * form around it submits nothing for `name`, though the docs say it does.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { Segment } from "../src/gw-segmented.js";

type Act =
  | { readonly op: "click"; readonly index: number }
  | { readonly op: "key"; readonly key: string }
  /** The app sets `value`, as a property or as the attribute. */
  | {
      readonly op: "set";
      readonly value: string;
      readonly as: "prop" | "attr";
    };

interface Snap {
  /** The values of the checked radios. */
  readonly checked: readonly string[];
  readonly value: string;
  readonly attr: string | null;
  /** The value of the radio with focus, if one has it. */
  readonly focused: string | null;
  /** How many `change` events have fired. */
  readonly changes: number;
}

/** What showed before the step, and whether a person made it. */
interface State {
  before: { value: string; focused: string | null; changes: number } | null;
  user: boolean;
  arrow: boolean;
}

export const options: Segment[] = [
  { value: "day", label: "Day" },
  { value: "week", label: "Week", disabled: true },
  { value: "month", label: "Month" },
  { value: "year", label: "Year" },
];

const disabled = new Set(
  options.flatMap(({ value, disabled: off }) => (off ? [value] : [])),
);

const page = browser<void, Act, string>({
  viewport: { width: 700, height: 300 },
  act: async (tab, action) => {
    if (action.op === "click") {
      const box = await tab
        .locator("gw-segmented label")
        .nth(action.index)
        .boundingBox();

      if (box !== null) {
        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      }
    } else if (action.op === "key") {
      // Keys reach it as they would once a person has tabbed in
      await tab.evaluate(() => {
        const segmented = document.querySelector("gw-segmented");

        if (segmented !== null && document.activeElement !== segmented) {
          segmented.focus();
        }
      });
      await tab.keyboard.press(action.key);
    } else {
      await tab.evaluate(({ value, as }) => {
        const segmented = document.querySelector("gw-segmented");

        if (segmented === null) return;

        if (as === "prop") segmented.value = value;
        else segmented.setAttribute("value", value);
      }, action);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const segmented = document.querySelector("gw-segmented");
      const root = segmented?.shadowRoot;
      const radios = [...(root?.querySelectorAll("input") ?? [])];
      const active = root?.activeElement;

      return JSON.stringify({
        checked: radios.flatMap((radio) =>
          radio.checked ? [radio.value] : [],
        ),
        value: segmented?.value ?? "",
        attr: segmented?.getAttribute("value") ?? null,
        focused: active instanceof HTMLInputElement ? active.value : null,
        changes: Number(segmented?.dataset.changes ?? 0),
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

const arrows = ["ArrowRight", "ArrowLeft", "ArrowDown", "ArrowUp"];

export default test<Step, State, { ui: typeof page }>({
  id: "segmented",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ before: null, user: false, arrow: false }),
  choices: (): Choice<Step>[] => [
    ...options.map((_, index) => step({ op: "click", index }, 2)),
    ...arrows.map((key) => step({ op: "key", key }, 3)),
    step({ op: "key", key: " " }, 2),
    ...options
      .filter(({ value }) => !disabled.has(value))
      .flatMap(({ value }) => [
        step({ op: "set", value, as: "prop" }),
        step({ op: "set", value, as: "attr" }),
      ]),
  ],
  act(w, { ui }) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    w.state.before =
      snap === undefined
        ? null
        : { value: snap.value, focused: snap.focused, changes: snap.changes };
    w.state.user = ui.op !== "set";
    w.state.arrow = ui.op === "key" && arrows.includes(ui.key);
    w.hosts.ui.send(ui);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const before = w.state.before;

    if (snap === undefined || before === null) return;

    const fired = snap.changes - before.changes;
    const moved = snap.value !== before.value;

    if (w.state.user) {
      assert(
        fired === (moved ? 1 : 0),
        "change-once",
        `${fired} change events for ${before.value} to ${snap.value}`,
      );
    } else {
      assert(
        fired === 0,
        "no-change-on-set",
        `${fired} change events when the app set ${snap.value}`,
      );
    }

    if (w.state.arrow) {
      // From the radio with focus, or the chosen one it takes focus on; three
      // can be picked, so an arrow always reaches another
      const from = before.focused ?? before.value;

      assert(
        snap.focused !== from,
        "arrow-moves",
        `an arrow left focus on ${from}`,
      );
      assert(
        snap.focused === snap.value,
        "focus-follows",
        `focus on ${snap.focused} with ${snap.value} chosen`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.checked.length === 1,
      "one-checked",
      `checked: ${snap.checked.join(", ") || "none"}`,
    );
    assert(
      snap.checked[0] === snap.value && snap.attr === snap.value,
      "value-agrees",
      `checked ${snap.checked[0]}, value ${snap.value}, attribute ${snap.attr}`,
    );
    assert(
      !disabled.has(snap.value),
      "never-disabled",
      `${snap.value} is disabled`,
    );
  },
});

/** Runs in the page: one segmented control, counting `change` in `data-changes`. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-segmented.js");

  const segmented = document.createElement("gw-segmented");

  segmented.setAttribute("label", "View");
  segmented.setAttribute("name", "view");
  segmented.setAttribute("options", JSON.stringify(options));
  segmented.setAttribute("value", "day");
  segmented.dataset.changes = "0";
  segmented.addEventListener("change", () => {
    segmented.dataset.changes = String(Number(segmented.dataset.changes) + 1);
  });

  const form = document.createElement("form");

  form.append(segmented);
  root.append(form);
}
