/**
 * A tear model test for `gw-segmented` in Chromium: clicking options, moving
 * with the arrow keys, Space and Enter, and the app setting `value` as a
 * property or an attribute. Exactly one option is ever checked and never a disabled one,
 * the property, the attribute and the checked radio agree, an arrow moves to
 * the next option that can be picked with focus on it, and `change` fires
 * once per change a person makes and never when the app sets `value`, and
 * Space or Enter on the chosen option fires `pick` once. The form around it
 * carries
 * `value` under `name`, nothing while its fieldset is disabled or no option
 * matches it, and resetting the form puts back the value it started with.
 * The app setting `options` again leaves the focus where it was.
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
  /** The form around it is reset. */
  | { readonly op: "reset" }
  /** The app sets `value`, as a property or as the attribute. */
  | {
      readonly op: "set";
      readonly value: string;
      readonly as: "prop" | "attr";
    }
  /** The app sets `options` again, as a new array, with the labels given. */
  | { readonly op: "options"; readonly suffix: string };

interface Snap {
  /** The values of the checked radios. */
  readonly checked: readonly string[];
  readonly value: string;
  readonly attr: string | null;
  /** The value of the radio with focus, if one has it. */
  readonly focused: string | null;
  /** How many `change` events have fired. */
  readonly changes: number;
  /** How many `pick` events have fired. */
  readonly picks: number;
  /** What the form's data holds for `view`. */
  readonly submitted: readonly string[];
  /** What it holds for `view` while the fieldset around it is disabled. */
  readonly submittedDisabled: readonly string[];
  /** How the extra controls measure, on a touch screen. */
  readonly layout: Layout;
}

interface Layout {
  readonly coarse: boolean;
  /** Whether the overflowing control shows More. */
  readonly more: boolean;
  /** The heights of its shown options and its pill. */
  readonly single: readonly number[];
  /** The block padding of each option that wraps. */
  readonly padding: readonly number[];
  /** How far each of those options' radios reaches past it. */
  readonly protrudes: readonly number[];
}

/** What showed before the step, and whether a person made it. */
interface State {
  before: {
    value: string;
    focused: string | null;
    changes: number;
    picks: number;
  } | null;
  user: boolean;
  arrow: boolean;
  reset: boolean;
  /** Whether it was Space or Enter. */
  press: boolean;
  /** Whether the app set the options again. */
  redraw: boolean;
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

const matches = (chosen: string) =>
  options.some(({ value }) => value === chosen);

const page = browser<void, Act, string>({
  viewport: { width: 700, height: 300 },
  start: async (tab) => {
    // Left open, as detaching would drop the touch screen
    const cdp = await tab.context().newCDPSession(tab);

    await cdp.send("Emulation.setTouchEmulationEnabled", { enabled: true });
  },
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
    } else if (action.op === "reset") {
      await tab.evaluate(() => document.querySelector("form")?.reset());
    } else if (action.op === "options") {
      await tab.evaluate(
        ({ list, suffix }) => {
          const segmented = document.querySelector("gw-segmented");

          if (segmented === null) return;

          segmented.options = list.map((option) => ({
            ...option,
            label: `${option.label}${suffix}`,
          }));
        },
        { list: options, suffix: action.suffix },
      );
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
      const form = document.querySelector("form");
      const fieldset = document.querySelector("fieldset");

      const data = () =>
        form === null
          ? []
          : new FormData(form)
              .getAll("view")
              .flatMap((entry) => (entry instanceof File ? [] : [entry]));

      const submitted = data();

      // Disabled only while it reads, so the steps still reach the options
      if (fieldset !== null) fieldset.disabled = true;

      const submittedDisabled = data();

      if (fieldset !== null) fieldset.disabled = false;

      // Disabling it can drop the focus, which the next step is to keep
      if (active instanceof HTMLInputElement) active.focus();

      const overflow = document.querySelector("#overflow")?.shadowRoot;

      const wrapped = [
        ...(document
          .querySelector("#wrapped")
          ?.shadowRoot?.querySelectorAll("label") ?? []),
      ];

      const height = (element: Element) =>
        element.getBoundingClientRect().height;

      const layout = {
        coarse: matchMedia("(any-pointer: coarse)").matches,
        more: overflow?.querySelector(".more:not([hidden])") != null,
        single: [
          ...(overflow?.querySelectorAll("label:not([hidden]), .indicator") ??
            []),
        ].map(height),
        padding: wrapped.map((label) =>
          Number.parseFloat(getComputedStyle(label).paddingTop),
        ),
        protrudes: wrapped.map((label) => {
          const outer = label.getBoundingClientRect();
          const radio = label.querySelector("input")?.getBoundingClientRect();

          return radio === undefined
            ? 0
            : Math.max(outer.top - radio.top, radio.bottom - outer.bottom);
        }),
      };

      return JSON.stringify({
        layout,
        submitted,
        submittedDisabled,
        checked: radios.flatMap((radio) =>
          radio.checked ? [radio.value] : [],
        ),
        value: segmented?.value ?? "",
        attr: segmented?.getAttribute("value") ?? null,
        focused: active instanceof HTMLInputElement ? active.value : null,
        changes: Number(segmented?.dataset.changes ?? 0),
        picks: Number(segmented?.dataset.picks ?? 0),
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
  state: () => ({
    before: null,
    user: false,
    arrow: false,
    reset: false,
    press: false,
    redraw: false,
  }),
  choices: (): Choice<Step>[] => [
    ...options.map((_, index) => step({ op: "click", index }, 2)),
    ...arrows.map((key) => step({ op: "key", key }, 3)),
    step({ op: "key", key: " " }, 2),
    step({ op: "key", key: "Enter" }, 2),
    step({ op: "reset" }),
    ...options
      .filter(({ value }) => !disabled.has(value))
      .flatMap(({ value }) => [
        step({ op: "set", value, as: "prop" }),
        step({ op: "set", value, as: "attr" }),
      ]),
    // A value none of the options has
    step({ op: "set", value: "later", as: "prop" }),
    // The same options again, and with new labels
    step({ op: "options", suffix: "" }, 2),
    step({ op: "options", suffix: " (2)" }),
  ],
  act(w, { ui }) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    w.state.before =
      snap === undefined
        ? null
        : {
            value: snap.value,
            focused: snap.focused,
            changes: snap.changes,
            picks: snap.picks,
          };
    w.state.user = ui.op === "click" || ui.op === "key";
    w.state.arrow = ui.op === "key" && arrows.includes(ui.key);
    w.state.reset = ui.op === "reset";
    w.state.press = ui.op === "key" && (ui.key === " " || ui.key === "Enter");
    w.state.redraw = ui.op === "options";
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

    // With focus on the chosen option, or none yet, which takes it there
    if (
      w.state.press &&
      matches(before.value) &&
      (before.focused ?? before.value) === before.value
    ) {
      const picks = snap.picks - before.picks;

      assert(
        picks === 1,
        "key-picks-once",
        `${picks} pick events for a key on the chosen ${before.value}`,
      );
    }

    if (w.state.reset) {
      assert(
        snap.value === "day",
        "reset-restores",
        `${snap.value} after the form was reset`,
      );
    }

    if (w.state.redraw) {
      assert(
        snap.focused === before.focused,
        "focus-kept",
        `focus went from ${before.focused} to ${snap.focused} with new options`,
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

    // The one option that matches is checked and sent, and none otherwise
    const chosen = matches(snap.value) ? [snap.value] : [];

    assert(
      snap.checked.join() === chosen.join(),
      "one-checked",
      `checked: ${snap.checked.join(", ") || "none"} with ${snap.value}`,
    );
    assert(
      snap.attr === snap.value,
      "value-agrees",
      `value ${snap.value}, attribute ${snap.attr}`,
    );
    assert(
      !disabled.has(snap.value),
      "never-disabled",
      `${snap.value} is disabled`,
    );
    assert(
      JSON.stringify(snap.submitted) === JSON.stringify(chosen),
      "form-agrees",
      `the form holds ${JSON.stringify(snap.submitted)} with ${snap.value} chosen`,
    );
    assert(
      snap.submittedDisabled.length === 0,
      "disabled-sends-nothing",
      `a disabled fieldset still sends ${JSON.stringify(snap.submittedDisabled)}`,
    );

    const { coarse, more, single, padding, protrudes } = snap.layout;

    assert(
      more && single.length > 1 && single.every((px) => px === 32),
      "single-line-32px",
      `options and pill ${single.join(", ")}px high, More ${more ? "shown" : "hidden"}`,
    );
    assert(
      padding.length > 0 && padding.every((px) => px > 0),
      "wrapped-padding",
      `wrapped options padded ${padding.join(", ")}px`,
    );
    assert(
      coarse && protrudes.every((px) => px <= 0),
      "radio-inside",
      `radios reach ${protrudes.join(", ")}px past wrapped options, coarse ${coarse}`,
    );
  },
});

/** Runs in the page: one segmented control, counting `change` in `data-changes`. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-segmented.js");

  const segmented = document.createElement("gw-segmented");

  segmented.setAttribute("label", "View");
  // Set both ways, and the one set last, the property, is what a form holds
  segmented.setAttribute("name", "before");
  segmented.name = "view";
  segmented.setAttribute("options", JSON.stringify(options));
  segmented.setAttribute("value", "day");
  segmented.dataset.changes = "0";
  segmented.dataset.picks = "0";
  segmented.addEventListener("pick", () => {
    segmented.dataset.picks = String(Number(segmented.dataset.picks) + 1);
  });
  segmented.addEventListener("change", () => {
    segmented.dataset.changes = String(Number(segmented.dataset.changes) + 1);
  });

  const form = document.createElement("form");
  const fieldset = document.createElement("fieldset");

  fieldset.append(segmented);
  form.append(fieldset);
  root.append(form);

  // Two more, measured for their layout: one too narrow for all its options,
  // and one whose labels wrap onto several lines
  const control = (id: string, width: number, labels: readonly string[]) => {
    const box = document.createElement("div");
    const extra = document.createElement("gw-segmented");

    // No theme is loaded here, so the tokens the sizes come from are set, and
    // a page's line height, which gives an inline More room below it
    box.style.cssText = `width: ${width}px; line-height: 1.6; --gw-space-1: 0.25rem;
      --gw-space-3: 0.75rem; --gw-font-size-s: 0.875rem;
      --gw-radius-pill: 999px`;
    extra.id = id;
    extra.setAttribute("label", id);
    extra.setAttribute(
      "options",
      JSON.stringify(labels.map((label) => ({ value: label, label }))),
    );
    extra.setAttribute("value", labels[0] ?? "");
    box.append(extra);
    root.append(box);

    return extra;
  };

  control("overflow", 220, [
    "First",
    "Second",
    "Third",
    "Fourth",
    "Fifth",
  ]).setAttribute("overflow", "");
  control("wrapped", 200, [
    "Everything that has happened this month",
    "Only what still needs an answer from you",
  ]);
}
