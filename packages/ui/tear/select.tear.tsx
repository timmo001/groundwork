/**
 * A tear model test for `gw-select` in Chromium: opening it with a click,
 * the arrow keys or the app's `open`, moving, picking and closing. Whether
 * the list shows, `aria-expanded` and `open` always agree, the trigger and
 * the form's hidden input always show the chosen value, and picking a new
 * one closes the list. While it shows, typing in its search field never
 * changes its width. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { OptionItem } from "../src/gw-option-list.js";

type Act =
  | { readonly op: "click" }
  | { readonly op: "key"; readonly key: string }
  /** The app sets `open`, as its docs say shows or hides the list. */
  | { readonly op: "open"; readonly open: boolean }
  /** The app swaps `options` and opens the list in the same turn. */
  | {
      readonly op: "swap-open";
      readonly set: "wide" | "short";
      readonly via: "show" | "open";
    };

interface Snap {
  /** Whether the list is on screen. */
  readonly shown: boolean;
  readonly expanded: string | null;
  readonly open: boolean;
  readonly value: string;
  readonly text: string;
  readonly input: string;
  /** The list's width, or 0 while it's hidden. */
  readonly width: number;
}

export const options: OptionItem[] = [
  { value: "kitchen", label: "Kitchen" },
  { value: "hall", label: "Hall" },
  { value: "office", label: "Office" },
  { value: "garage", label: "Garage" },
  // Far wider than the field, so the list grows to it
  {
    value: "loft",
    label: "Reading loft under the eaves of the harbor house",
    mark: { name: "Loft" },
  },
];

export const shortOptions: OptionItem[] = [
  { value: "kitchen", label: "Kitchen" },
  { value: "hall", label: "Hall" },
];

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    if (action.op === "click") {
      // Where a person would press: on the trigger, or on the scrim over it
      // while the list shows
      const box = await tab
        .locator("gw-select .gw-select-trigger")
        .boundingBox();

      if (box !== null) {
        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      }
    } else if (action.op === "key") await tab.keyboard.press(action.key);
    else if (action.op === "open") {
      await tab.evaluate((open) => {
        const select = document.querySelector("gw-select");

        if (select !== null) select.open = open;
      }, action.open);
    } else {
      await tab.evaluate(
        ({ next, via }) => {
          const select = document.querySelector("gw-select");

          if (select === null) return;

          select.options = next;

          if (via === "show") select.show();
          else select.open = true;
        },
        {
          next: action.set === "short" ? shortOptions : options,
          via: action.via,
        },
      );
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const select = document.querySelector("gw-select");

      const popup = select?.querySelector(".gw-select-popup:popover-open");

      return JSON.stringify({
        shown: popup != null,
        width: popup instanceof HTMLElement ? popup.offsetWidth : 0,
        expanded:
          select
            ?.querySelector(".gw-select-trigger")
            ?.getAttribute("aria-expanded") ?? null,
        open: select?.hasAttribute("open") ?? false,
        value: select?.value ?? "",
        text:
          select?.querySelector(".gw-select-trigger")?.textContent?.trim() ??
          "",
        // Its search field is in the list's shadow root, so this is the form's
        input: select?.querySelector("input")?.value ?? "",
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

interface State {
  /** The page just before the last step. */
  before: Snap | null;
  /** The list's width as it opened. */
  width: number;
  /** The widest list seen when opened with the wide options. */
  wideWidth: number;
  /** Which option set the select holds. */
  set: "wide" | "short";
  /** The last action sent. */
  last: Act | null;
}

export default test<Step, State, { ui: typeof page }>({
  id: "select",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({
    before: null,
    width: 0,
    wideWidth: 0,
    set: "wide",
    last: null,
  }),
  choices: (): Choice<Step>[] => [
    step({ op: "click" }, 3),
    ...["ArrowDown", "ArrowUp", "Enter", "Escape", "Tab"].map((key) =>
      step({ op: "key", key }, 2),
    ),
    // Into the search field, narrowing the list
    ...["o", "a", "Backspace"].map((key) => step({ op: "key", key })),
    step({ op: "open", open: true }),
    step({ op: "open", open: false }),
    step({ op: "swap-open", set: "short", via: "show" }),
    step({ op: "swap-open", set: "short", via: "open" }),
    step({ op: "swap-open", set: "wide", via: "show" }),
    step({ op: "swap-open", set: "wide", via: "open" }),
  ],
  act(w, { ui }) {
    const before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;

    w.state.before = before;
    w.state.width = before?.shown ? before.width : 0;

    if (before?.shown && w.state.set === "wide") {
      w.state.wideWidth = Math.max(w.state.wideWidth, before.width);
    }

    w.state.last = ui;

    if (ui.op === "swap-open") w.state.set = ui.set;

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.expanded === String(snap.shown),
      "expanded-matches",
      `aria-expanded is ${snap.expanded} while the list ${snap.shown ? "shows" : "is hidden"}`,
    );
    assert(
      snap.open === snap.shown,
      "open-matches",
      `open is ${snap.open} while the list ${snap.shown ? "shows" : "is hidden"}`,
    );

    const swappedOpen =
      w.state.last?.op === "swap-open" && w.state.before?.shown === true;

    if (swappedOpen) {
      assert(
        !snap.shown || w.state.width === 0 || snap.width >= w.state.width,
        "width-never-shrinks",
        `the list shrank from ${w.state.width}px to ${snap.width}px while open`,
      );
    } else {
      assert(
        !snap.shown || w.state.width === 0 || snap.width === w.state.width,
        "width-holds",
        `the list went from ${w.state.width}px to ${snap.width}px`,
      );
    }

    if (
      w.state.last?.op === "swap-open" &&
      w.state.last.set === "short" &&
      w.state.before?.shown !== true &&
      w.state.wideWidth > 0
    ) {
      assert(
        snap.width < w.state.wideWidth,
        "short-opens-narrow",
        `short list opened at ${snap.width}px after a ${w.state.wideWidth}px wide list`,
      );
    }

    const current = w.state.set === "short" ? shortOptions : options;

    const label =
      current.find((option) => option.value === snap.value)?.label ?? "Choose";

    assert(
      snap.text.includes(label),
      "trigger-shows-value",
      `${snap.text} for ${snap.value}`,
    );
    assert(
      snap.input === snap.value,
      "input-carries-value",
      `${snap.input} for ${snap.value}`,
    );

    const { before } = w.state;

    assert(
      before === null || snap.value === before.value || !snap.shown,
      "picking-closes",
      `the list still shows after picking ${snap.value}`,
    );
  },
});

/** Runs in the page: one select of four rooms, in a form. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-select.js");

  const select = document.createElement("gw-select");

  select.style.width = "12rem";
  select.setAttribute("label", "Room");
  select.setAttribute("name", "room");
  select.setAttribute("search", "always");
  select.setAttribute("options", JSON.stringify(options));

  const form = document.createElement("form");

  form.append(select);
  root.append(form);
}
