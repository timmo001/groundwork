/**
 * A tear model test for `gw-date-picker` in Chromium: opening it with a
 * click, the arrow keys or the app's `open`, moving through the calendar by
 * day, week and month, picking and closing. Whether the calendar shows,
 * `aria-expanded` and `open` always agree, the form's hidden input carries
 * the value, a picked day is never outside `min` and `max`, and picking a new
 * one closes the calendar. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "click" }
  | { readonly op: "key"; readonly key: string }
  /** The app sets `open`, as its docs say shows or hides the calendar. */
  | { readonly op: "open"; readonly open: boolean };

interface Snap {
  /** Whether the calendar is on screen. */
  readonly shown: boolean;
  readonly expanded: string | null;
  readonly open: boolean;
  readonly value: string;
  readonly input: string;
}

const min = "2026-12-05";

const max = "2027-01-20";

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 800 },
  act: async (tab, action) => {
    if (action.op === "click") {
      // Where a person would press: on the trigger, or on the scrim over it
      // while the calendar shows
      const box = await tab
        .locator("gw-date-picker .gw-date-picker-trigger")
        .boundingBox();

      if (box !== null) {
        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      }
    } else if (action.op === "key") await tab.keyboard.press(action.key);
    else {
      await tab.evaluate((open) => {
        const picker = document.querySelector("gw-date-picker");

        if (picker !== null) picker.open = open;
      }, action.open);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const picker = document.querySelector("gw-date-picker");

      return JSON.stringify({
        shown: picker?.querySelector("[popover]:popover-open") != null,
        expanded:
          picker
            ?.querySelector(".gw-date-picker-trigger")
            ?.getAttribute("aria-expanded") ?? null,
        open: picker?.hasAttribute("open") ?? false,
        value: picker?.value ?? "",
        input: picker?.querySelector("input")?.value ?? "",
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
}

export default test<Step, State, { ui: typeof page }>({
  id: "date-picker",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ before: null }),
  choices: (): Choice<Step>[] => [
    step({ op: "click" }, 2),
    ...["ArrowDown", "ArrowRight", "ArrowUp", "PageDown", "PageUp"].map((key) =>
      step({ op: "key", key }, 3),
    ),
    ...["Enter", "Escape", "Tab", "End", "Home"].map((key) =>
      step({ op: "key", key }),
    ),
    step({ op: "open", open: true }),
    step({ op: "open", open: false }),
  ],
  act(w, { ui }) {
    w.state.before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.expanded === String(snap.shown),
      "expanded-matches",
      `aria-expanded is ${snap.expanded} while the calendar ${snap.shown ? "shows" : "is hidden"}`,
    );
    assert(
      snap.open === snap.shown,
      "open-matches",
      `open is ${snap.open} while the calendar ${snap.shown ? "shows" : "is hidden"}`,
    );
    assert(
      snap.input === snap.value,
      "input-carries-value",
      `${snap.input} for ${snap.value}`,
    );
    assert(
      snap.value >= min && snap.value <= max,
      "value-in-range",
      `${snap.value} is outside ${min} to ${max}`,
    );

    const { before } = w.state;

    assert(
      before === null || snap.value === before.value || !snap.shown,
      "picking-closes",
      `the calendar still shows after picking ${snap.value}`,
    );
  },
});

/** Runs in the page: one date picker with a range, in a form. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-date-picker.js");

  const picker = document.createElement("gw-date-picker");

  picker.setAttribute("label", "Day");
  picker.setAttribute("name", "day");
  picker.setAttribute("min", "2026-12-05");
  picker.setAttribute("max", "2027-01-20");
  picker.setAttribute("value", "2026-12-13");

  const form = document.createElement("form");

  form.append(picker);
  root.append(form);
}
