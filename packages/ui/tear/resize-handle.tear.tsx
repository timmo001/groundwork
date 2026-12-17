/**
 * A tear model test for `gw-resize-handle` in Chromium, on the start edge
 * of a panel it sizes, as a side panel at the end of a page has it:
 * dragging it with the mouse (and Esc part way), the arrow keys with and
 * without Shift, Home and End, Wider, Narrower and Reset size from its
 * menu, 0 while the menu's open, and a double click. Its value always
 * stays between its least and most, lands where the step says, matches
 * its separator's `aria-valuenow`, the size the page drew and the size the
 * page kept from `change`, and a drag put back with Esc changes nothing.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "drag"; readonly by: number; readonly escape: boolean }
  | { readonly op: "key"; readonly key: string }
  | {
      readonly op: "menu";
      readonly entry: "increase" | "decrease" | "reset";
    }
  | { readonly op: "menu-key"; readonly key: "j" | "l" | "0" }
  | { readonly op: "double-click" };

interface Snap {
  readonly value: number;
  /** The separator's `aria-valuenow`. */
  readonly now: number;
  /** The panel's drawn width. */
  readonly drawn: number;
  /** What the page kept from the last `change`. */
  readonly kept: number;
  readonly cancels: number;
  readonly dragging: boolean;
}

/** The handle's least, most, starting and default size, and its step. */
const least = 120;
const most = 480;
const start = 240;
const step = 16;

const clamp = (value: number) => Math.min(most, Math.max(least, value));

interface State {
  prev: Snap | null;
  last: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (tab, action) => {
    const handle = tab.locator("gw-resize-handle");

    if (action.op === "drag" || action.op === "double-click") {
      // With the mouse itself, as a person drags, since the handle holds
      // the pointer and reads where it moves
      const box = await handle.boundingBox();

      if (box === null) return;

      const x = box.x + box.width / 2;
      const y = box.y + box.height / 2;

      if (action.op === "double-click") {
        await tab.mouse.dblclick(x, y);

        return;
      }

      await tab.mouse.move(x, y);
      await tab.mouse.down();
      await tab.mouse.move(x + action.by / 2, y);
      await tab.mouse.move(x + action.by, y);

      if (action.escape) await tab.keyboard.press("Escape");

      await tab.mouse.up();
    } else if (action.op === "key") {
      await handle.evaluate((element) => element.focus());
      await tab.keyboard.press(action.key);
    } else {
      // Clicked by event: the menu opens on the page's animation frames,
      // which tear holds while an action runs, so Playwright's wait for a
      // still target would never end
      await tab.evaluate((act) => {
        const element = document.querySelector("gw-resize-handle");

        if (element === null) return;

        element.showMenu();

        const menu = element.shadowRoot?.querySelector("gw-popover");

        if (act.op === "menu") {
          const button = element.shadowRoot?.querySelector(
            `[part~="item-${act.entry}"]`,
          );

          if (button instanceof HTMLElement) button.click();
        } else {
          menu?.dispatchEvent(
            new KeyboardEvent("keydown", { key: act.key, bubbles: true }),
          );
        }

        element.closeMenu();
      }, action);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const element = document.querySelector("gw-resize-handle");
      const panel = document.querySelector("#panel");

      return JSON.stringify({
        value: element?.value ?? Number.NaN,
        now: Number(
          element?.shadowRoot
            ?.querySelector("[role=separator]")
            ?.getAttribute("aria-valuenow"),
        ),
        drawn: panel?.getBoundingClientRect().width ?? Number.NaN,
        kept: Number(panel?.getAttribute("data-kept")),
        cancels: Number(panel?.getAttribute("data-cancels")),
        dragging: element?.hasAttribute("dragging") ?? false,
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

/** Where an action takes the value from `from`, on a handle that grows toward the start. */
const expected = (action: Act, from: number) => {
  switch (action.op) {
    case "drag": {
      // Dragging right moves the panel's start edge right, so it narrows
      return action.escape ? from : clamp(from - action.by);
    }

    case "key": {
      const big = action.key.startsWith("Shift+") ? 4 : 1;

      if (action.key.endsWith("Home")) return least;

      if (action.key.endsWith("End")) return most;

      // The bar moves the way the arrow points, so right narrows it
      return clamp(
        from + (action.key.endsWith("ArrowLeft") ? 1 : -1) * step * big,
      );
    }

    case "menu": {
      if (action.entry === "reset") return start;

      return clamp(from + (action.entry === "increase" ? 2 : -2) * step);
    }

    case "menu-key": {
      if (action.key === "0") return start;

      return clamp(from + (action.key === "j" ? 1 : -1) * step);
    }

    default: {
      return start;
    }
  }
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const pick = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, State, { ui: typeof page }>({
  id: "resize-handle",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null }),
  choices: (): Choice<Step>[] => [
    ...[-400, -60, 30, 250].flatMap((by) => [
      pick({ op: "drag", by, escape: false }, 2),
      pick({ op: "drag", by, escape: true }),
    ]),
    ...[
      "ArrowLeft",
      "ArrowRight",
      "Shift+ArrowLeft",
      "Shift+ArrowRight",
      "Home",
      "End",
    ].map((key) => pick({ op: "key", key })),
    ...(["increase", "decrease", "reset"] as const).map((entry) =>
      pick({ op: "menu", entry }),
    ),
    ...(["j", "l", "0"] as const).map((key) => pick({ op: "menu-key", key })),
    pick({ op: "double-click" }),
  ],
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.value >= least && snap.value <= most,
      "within-limits",
      `${snap.value} outside ${least} to ${most}`,
    );
    assert(
      snap.now === Math.round(snap.value),
      "aria-matches",
      `aria-valuenow ${snap.now} for ${snap.value}`,
    );
    assert(
      Math.abs(snap.drawn - snap.value) < 0.5,
      "drawn-matches",
      `the panel is ${snap.drawn} wide for ${snap.value}`,
    );
    assert(
      snap.kept === snap.value,
      "kept-matches",
      `the page kept ${snap.kept} for ${snap.value}`,
    );
    assert(!snap.dragging, "drag-ends", "still dragging after the release");

    const { prev, last } = w.state;

    if (prev === null || last === null) return;

    const want = expected(last, prev.value);

    assert(
      Math.abs(snap.value - want) < 0.5,
      "lands-where-asked",
      `${JSON.stringify(last)} from ${prev.value} gave ${snap.value}, not ${want}`,
    );

    if (last.op === "drag" && last.escape) {
      assert(
        snap.cancels === prev.cancels + 1,
        "escape-cancels",
        `${snap.cancels - prev.cancels} cancel events from Esc`,
      );
    }
  },
});

/**
 * Runs in the page: a panel at the end of a row, sized by a handle on its
 * start edge, as an app's side panel is. The motion tokens are cut to 1ms,
 * as reduced motion has them, so a step lands at once.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-resize-handle.js");

  document.documentElement.style.setProperty("--gw-motion-fast", "1ms");

  const row = document.createElement("div");

  row.style.cssText = "display: flex; height: 400px; width: 900px;";

  const rest = document.createElement("div");

  rest.style.cssText = "flex: 1; min-width: 0;";

  const handle = document.createElement("gw-resize-handle");

  handle.label = "Resize the panel";
  handle.grow = "start";
  handle.min = 120;
  handle.max = 480;
  handle.value = 240;
  handle.defaultValue = 240;

  const panel = document.createElement("div");

  panel.id = "panel";
  panel.style.cssText = "flex: none; width: 240px;";
  panel.dataset["kept"] = "240";
  panel.dataset["cancels"] = "0";

  handle.addEventListener("input", () => {
    panel.style.width = `${handle.value}px`;
  });
  handle.addEventListener("change", () => {
    panel.dataset["kept"] = String(handle.value);
  });
  handle.addEventListener("cancel", () => {
    panel.dataset["cancels"] = String(Number(panel.dataset["cancels"]) + 1);
  });
  row.append(rest, handle, panel);
  root.append(row);
}
