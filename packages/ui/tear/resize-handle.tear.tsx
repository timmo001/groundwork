/**
 * A tear model test for `gw-resize-handle` in Chromium, on the start edge
 * of a panel it sizes, as a side panel at the end of a page has it, as tall
 * as the window: dragging it with the mouse (and Esc part way), the arrow
 * keys with and without Shift, Home and End, Wider, Narrower and Reset size
 * from its menu, 0 while the menu's open, a double click, and opening the
 * menu with a click along the bar or with Enter. Its value always stays
 * between its least and most, lands where the step says, matches its
 * separator's `aria-valuenow`, the size the page drew and the size the page
 * kept from `change`, and a drag put back with Esc changes nothing. A
 * press that catches it gliding settles it there with a `change`. A click's
 * menu opens, once the double click's wait is over, beside the bar by the
 * spot clicked, and Enter's by the middle of the bar, inside the window; Esc
 * closes it and focus goes back to the handle.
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
  | { readonly op: "double-click" }
  /** A press that catches the bar gliding, let go with Esc so no menu follows. */
  | { readonly op: "catch" }
  /** A click at `at` of the way down the bar, which opens the menu once the double click's wait is over. */
  | { readonly op: "press"; readonly at: number }
  /** Enter on the focused handle, which opens the menu at once. */
  | { readonly op: "open-key" }
  /** tear's clock moves past the double click's wait. */
  | { readonly op: "wait" }
  /** Esc in the open menu. */
  | { readonly op: "escape" };

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Snap {
  readonly value: number;
  /** The separator's `aria-valuenow`. */
  readonly now: number;
  /** The panel's drawn width. */
  readonly drawn: number;
  /** What the page kept from the last `change`. */
  readonly kept: number;
  readonly changes: number;
  readonly cancels: number;
  readonly dragging: boolean;
  /** The bar's box. */
  readonly bar: Box;
  /** The open menu's box, or `null` while it's closed. */
  readonly menu: Box | null;
  /** Where the last click went down the bar, or `null` after Enter. */
  readonly pressed: number | null;
  /** The window's height. */
  readonly view: number;
  /** Whether the handle has focus. */
  readonly focused: boolean;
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
  /** A click is in, and its menu may still be waiting out the double click. */
  pending: boolean;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (tab, action) => {
    const handle = tab.locator("gw-resize-handle");

    if (action.op === "press") {
      const box = await handle.boundingBox();

      if (box === null) return;

      const y = box.y + box.height * action.at;

      await tab.evaluate((at) => {
        document.body.dataset["pressed"] = String(at);
      }, y);
      await tab.mouse.click(box.x + box.width / 2, y);
    } else if (action.op === "open-key") {
      await tab.evaluate(() => {
        delete document.body.dataset["pressed"];
      });
      await handle.evaluate((element) => element.focus());
      await tab.keyboard.press("Enter");
    } else if (action.op === "escape") {
      await tab.keyboard.press("Escape");
    } else if (action.op === "catch") {
      const box = await handle.boundingBox();

      if (box === null) return;

      // Long enough that the press lands while it's still on its way. tear
      // holds the page's frames while this runs, so it hasn't moved yet
      await tab.evaluate(() => {
        const element = document.querySelector("gw-resize-handle");

        if (element === null) return;

        element.style.setProperty("--gw-motion-fast", "10s");
        element.glideTo(element.value === element.max ? 120 : 480);
        element.style.removeProperty("--gw-motion-fast");
      });
      await tab.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
      await tab.mouse.down();
      await tab.keyboard.press("Escape");
      await tab.mouse.up();
    } else if (action.op === "drag" || action.op === "double-click") {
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
    } else if (action.op === "menu" || action.op === "menu-key") {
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
      const handle = element?.shadowRoot?.querySelector("[part=handle]");

      const surface = element?.shadowRoot
        ?.querySelector("gw-popover")
        ?.shadowRoot?.querySelector("[part=surface]");

      const boxOf = (rect: DOMRect | undefined) =>
        rect === undefined
          ? null
          : {
              left: rect.left,
              top: rect.top,
              right: rect.right,
              bottom: rect.bottom,
            };

      const pressed = document.body.dataset["pressed"];

      return JSON.stringify({
        value: element?.value ?? Number.NaN,
        now: Number(handle?.getAttribute("aria-valuenow")),
        drawn: panel?.getBoundingClientRect().width ?? Number.NaN,
        kept: Number(panel?.getAttribute("data-kept")),
        changes: Number(panel?.getAttribute("data-changes")),
        cancels: Number(panel?.getAttribute("data-cancels")),
        dragging: element?.hasAttribute("dragging") ?? false,
        bar: boxOf(handle?.getBoundingClientRect()),
        menu: boxOf(
          surface?.matches(":popover-open") === true
            ? surface.getBoundingClientRect()
            : undefined,
        ),
        pressed: pressed === undefined ? null : Number(pressed),
        view: window.innerHeight,
        focused:
          element?.shadowRoot?.activeElement?.getAttribute("part") === "handle",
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

    case "double-click": {
      return start;
    }

    // Opening and closing the menu leaves the size alone
    default: {
      return from;
    }
  }
};

/** How far the menu's near edge may sit from its point: the popover's 8px gap, and some. */
const nearby = 16;

/** Where along the bar the menu should open: the spot clicked, or the middle of the bar in view. */
const menuPoint = (snap: Snap) =>
  snap.pressed ??
  (Math.max(snap.bar.top, 0) + Math.min(snap.bar.bottom, snap.view)) / 2;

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
  state: () => ({ prev: null, last: null, pending: false }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap?.menu !== null && snap?.menu !== undefined) {
      return [pick({ op: "escape" })];
    }

    if (w.state.pending) return [pick({ op: "wait" })];

    return [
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
      pick({ op: "catch" }),
      ...[0.1, 0.5, 0.9].map((at) => pick({ op: "press", at })),
      pick({ op: "open-key" }),
    ];
  },
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;
    w.state.pending = ui.op === "press";

    // The click's menu opens once the double click's wait is over
    if (ui.op === "wait") {
      w.env.advance(400);

      return;
    }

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

    if (last.op === "catch") {
      assert(
        snap.changes === prev.changes + 1,
        "catching-settles",
        `${snap.changes - prev.changes} change events from a press that caught it gliding`,
      );

      return;
    }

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

    if (
      (last.op === "press" && snap.menu !== null) ||
      last.op === "wait" ||
      last.op === "open-key"
    ) {
      const menu = snap.menu;

      assert(
        menu !== null,
        "menu-opens",
        `${last.op === "open-key" ? "Enter" : "a click"} left the menu closed`,
      );

      if (menu === null) return;

      const point = menuPoint(snap);

      assert(
        Math.min(Math.abs(menu.top - point), Math.abs(point - menu.bottom)) <=
          nearby,
        "menu-opens-by-the-point",
        `the menu runs ${menu.top} to ${menu.bottom}, not from ${point} on a bar ${snap.bar.top} to ${snap.bar.bottom}`,
      );
      assert(
        menu.left <= snap.bar.right + 1 && menu.right >= snap.bar.left - 1,
        "menu-opens-beside-the-bar",
        `the menu runs ${menu.left} to ${menu.right} across a bar ${snap.bar.left} to ${snap.bar.right}`,
      );
      assert(
        menu.top >= -0.5 && menu.bottom <= snap.view + 0.5,
        "menu-in-the-window",
        `the menu runs ${menu.top} to ${menu.bottom} in a window ${snap.view} tall`,
      );
    }

    if (last.op === "escape") {
      assert(
        snap.menu === null,
        "escape-closes-menu",
        "Esc left the menu open",
      );
      assert(
        snap.focused,
        "focus-returns",
        "focus didn't go back to the handle when the menu closed",
      );
    }
  },
});

/**
 * Runs in the page: a panel at the end of a row as tall as the window,
 * sized by a handle on its start edge, as an app's side panel is. The
 * motion tokens are cut to 1ms, as reduced motion has them, so a step lands
 * and the menu opens at once.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-resize-handle.js");

  document.documentElement.style.setProperty("--gw-motion-fast", "1ms");
  document.documentElement.style.setProperty("--gw-motion-normal", "1ms");

  const row = document.createElement("div");

  row.style.cssText = "display: flex; height: 100vh; width: 900px;";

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
  panel.dataset["changes"] = "0";
  panel.dataset["cancels"] = "0";

  handle.addEventListener("input", () => {
    panel.style.width = `${handle.value}px`;
  });
  handle.addEventListener("change", () => {
    panel.dataset["kept"] = String(handle.value);
    panel.dataset["changes"] = String(Number(panel.dataset["changes"]) + 1);
  });
  handle.addEventListener("cancel", () => {
    panel.dataset["cancels"] = String(Number(panel.dataset["cancels"]) + 1);
  });
  row.append(rest, handle, panel);
  root.append(row);
}
