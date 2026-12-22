/**
 * A tear model test for `gw-context-menu` in Chromium: opening it with a
 * right-click, the ContextMenu key and Shift+F10, a long press and a row's
 * ⋮, and closing it with Esc, Tab, a click outside or a choice. A touch goes
 * down, may move or be held while tear's clock moves on, and lifts, each in
 * a step of its own. The menu opens only for a row that has one, always for
 * the row the action was on, inside the window with the focus in it; a held
 * press opens it and never clicks the row too, a tap clicks and never opens
 * it, and a press that moves, that something scrolls under, or that a drag
 * handle has taken never opens it, nor does a menu key in a popover inside a
 * row. The app can also take the menu
 * off the page while it's open, which leaves nothing behind that would take
 * the next Esc or back gesture, and a second menu around the first is only
 * asked for a row that has none of its own. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser, type Page } from "@anomaly/tear-browser";

/** Rows 0 to 7; row 5 has no menu, so the browser keeps its own. */
const rows = [0, 1, 2, 3, 4, 5, 6, 7];
const noMenu = 5;

/** The row with a drag handle, and the one with a popover. */
const handleRow = 1;
const popoverRow = 6;

/** Where along a row a pointer lands, as a share of its width, so some land by the right edge. */
const spots = [0.1, 0.5, 0.97];

type Act =
  | { readonly op: "right-click"; readonly row: number; readonly spot: number }
  | { readonly op: "key"; readonly row: number; readonly key: string }
  | { readonly op: "trigger"; readonly row: number }
  | { readonly op: "down"; readonly row: number; readonly spot: number }
  /** A finger down on a row's drag handle, which the browser asks a menu for. */
  | { readonly op: "down-handle"; readonly row: number }
  | { readonly op: "move" }
  /** What's under the finger scrolls while it's down. */
  | { readonly op: "scroll" }
  | { readonly op: "up" }
  /** The finger stays down while tear's clock moves on, past the long press. */
  | { readonly op: "hold" }
  /** A menu key in a popover open inside a row. */
  | { readonly op: "popover-key"; readonly row: number; readonly key: string }
  | { readonly op: "press"; readonly key: string }
  | { readonly op: "outside" }
  /** The app takes the menu off the page, then puts it back. */
  | { readonly op: "remove" };

interface Box {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
}

interface Snap {
  readonly open: boolean;
  /** The row the open menu says it's for, by its index. */
  readonly target: number | null;
  /** The rows marked `data-menu-open`. */
  readonly marked: readonly number[];
  /** The menu's box while it's open. */
  readonly box: Box | null;
  readonly width: number;
  readonly height: number;
  /** Whether the focus is on one of the menu's items. */
  readonly focusInMenu: boolean;
  /** Each row's clicks, by index. */
  readonly clicks: readonly number[];
  /** The values chosen so far, as `row:value`. */
  readonly chosen: readonly string[];
  /** How often the menu around it was asked to open. */
  readonly outerAsks: number;
  /** The `CloseWatcher`s still waiting for an Esc or a back gesture. */
  readonly watchers: number;
}

/** The touch that's down, if any, and what the step before saw. */
interface State {
  /** The row a touch is down on, and whether it has moved. */
  touch: {
    row: number;
    moved: boolean;
    /** Whether it stayed down past the long press before it moved. */
    held: boolean;
    openedBefore: boolean;
    /** Whether the row under it scrolled before the long press was up. */
    scrolled: boolean;
    handle: boolean;
  } | null;
  act: Act | null;
  wasOpen: boolean;
  /** The row the open menu was for before this step. */
  targetBefore: number | null;
  clicks: readonly number[];
  chosen: number;
  /** The row the last action on one was on. */
  row: number | null;
  outerAsks: number;
}

const rowPoint = async (page: Page, row: number, spot: number) => {
  const box = await page.locator(`#row-${row}`).boundingBox();

  if (box === null) throw new Error(`row ${row} isn't drawn`);

  return { x: box.x + box.width * spot, y: box.y + box.height / 2 };
};

/**
 * A touch, as the events a browser sends for one: Chromium's own touch input
 * waits on frames that tear's clock holds during a step, so the page gets
 * the pointer events, and the click a lift sends, made in place. The press
 * stays on the element it went down on, as a touch's implicit capture keeps
 * it.
 */
const touch = (
  page: Page,
  type: "down" | "move" | "up",
  point?: { readonly x: number; readonly y: number },
) =>
  page.evaluate(
    ({ type, point }) => {
      const send = (name: string, target: Element, x: number, y: number) =>
        target.dispatchEvent(
          new PointerEvent(name, {
            bubbles: true,
            composed: true,
            cancelable: true,
            pointerId: 2,
            pointerType: "touch",
            isPrimary: true,
            clientX: x,
            clientY: y,
          }),
        );

      if (type === "down" && point !== undefined) {
        const target = document.elementFromPoint(point.x, point.y);

        if (target === null) return;

        // Kept on the element and the page between steps
        target.setAttribute("data-touched", "");
        document.body.dataset.touch = JSON.stringify(point);
        send("pointerdown", target, point.x, point.y);

        return;
      }

      const target = document.querySelector("[data-touched]");

      const at: { x: number; y: number } = JSON.parse(
        document.body.dataset.touch ?? "{}",
      );

      if (target === null) return;

      target.removeAttribute("data-touched");

      if (type === "move") {
        for (const step of [8, 20, 40]) {
          send("pointermove", target, at.x, at.y + step);
        }

        // Moving that far starts a scroll, which takes the touch from the page
        send("pointercancel", target, at.x, at.y + 40);

        return;
      }

      send("pointerup", target, at.x, at.y);
      target.dispatchEvent(
        new MouseEvent("click", {
          bubbles: true,
          composed: true,
          cancelable: true,
          clientX: at.x,
          clientY: at.y,
        }),
      );
    },
    { type, point },
  );

const ui = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (page, action) => {
    switch (action.op) {
      case "right-click": {
        const { x, y } = await rowPoint(page, action.row, action.spot);

        await page.mouse.click(x, y, { button: "right" });
        break;
      }

      case "key": {
        await page.locator(`#row-${action.row}`).focus();
        await page.keyboard.press(action.key);
        break;
      }

      case "trigger": {
        await page.locator(`#row-${action.row} [data-menu-trigger]`).click();
        break;
      }

      case "down": {
        await touch(
          page,
          "down",
          await rowPoint(page, action.row, action.spot),
        );
        break;
      }

      case "down-handle": {
        const box = await page
          .locator(`#row-${action.row} [data-handle]`)
          .boundingBox();

        if (box === null) throw new Error(`row ${action.row} has no handle`);

        const point = {
          x: box.x + box.width / 2,
          y: box.y + box.height / 2,
        };

        await touch(page, "down", point);
        // As a touch screen does once a finger has held still
        await page.evaluate(({ x, y }) => {
          document.querySelector("[data-touched]")?.dispatchEvent(
            new MouseEvent("contextmenu", {
              bubbles: true,
              composed: true,
              cancelable: true,
              clientX: x,
              clientY: y,
            }),
          );
        }, point);
        break;
      }

      // Down the page, as a scroll or a drag would start
      case "move": {
        await touch(page, "move");
        break;
      }

      // Made in place, since a real one waits on a frame, as touches do
      case "scroll": {
        await page.evaluate(() => {
          document.querySelector("ul")?.dispatchEvent(new Event("scroll"));
        });
        break;
      }

      case "popover-key": {
        await page.evaluate(() => {
          const popover = document.querySelector("#peek");

          if (popover instanceof HTMLElement) popover.showPopover();

          popover?.querySelector("button")?.focus();
        });
        await page.keyboard.press(action.key);
        await page.evaluate(() => {
          const popover = document.querySelector("#peek");

          if (popover instanceof HTMLElement) popover.hidePopover();
        });
        break;
      }

      case "up": {
        await touch(page, "up");
        break;
      }

      case "hold": {
        break;
      }

      case "press": {
        await page.keyboard.press(action.key);
        break;
      }

      case "outside": {
        await page.mouse.click(450, 40);
        break;
      }

      case "remove": {
        await page.evaluate(() => {
          const menu = document.querySelector("#menu");
          const parent = menu?.parentElement;

          menu?.remove();

          if (menu) parent?.append(menu);
        });
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      // The inner one: the one around it comes first in the page
      const menu = document.querySelectorAll("gw-context-menu")[1];
      const surface = menu?.shadowRoot?.querySelector("[part=menu]");
      const open = surface?.matches(":popover-open") === true;
      const rect = open ? surface?.getBoundingClientRect() : undefined;
      const target = open ? menu?.target : undefined;

      return JSON.stringify({
        open,
        target:
          target === undefined
            ? null
            : Number(target.getAttribute("data-index")),
        marked: [...document.querySelectorAll("li[data-menu-open]")].map(
          (row) => Number(row.getAttribute("data-index")),
        ),
        box:
          rect === undefined
            ? null
            : {
                left: rect.left,
                top: rect.top,
                right: rect.right,
                bottom: rect.bottom,
              },
        width: window.innerWidth,
        height: window.innerHeight,
        focusInMenu:
          menu?.shadowRoot?.activeElement?.getAttribute("part") === "item",
        clicks: JSON.parse(document.body.dataset.clicks ?? "[]"),
        chosen: JSON.parse(document.body.dataset.chosen ?? "[]"),
        outerAsks: Number(document.body.dataset.outerAsks ?? 0),
        watchers: Number(document.body.dataset.watchers ?? 0),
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

const sameClicks = (now: readonly number[], before: readonly number[]) =>
  now.every((count, at) => count === (before[at] ?? 0));

export default test<Step, State, { ui: typeof ui }>({
  id: "context-menu",
  maxSteps: 12,
  hosts: { ui },
  state: () => ({
    touch: null,
    act: null,
    wasOpen: false,
    targetBefore: null,
    clicks: [],
    chosen: 0,
    row: null,
    outerAsks: 0,
  }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    // A finger that's down moves or lifts before anything else happens
    if (w.state.touch !== null) {
      const { moved, held, scrolled } = w.state.touch;

      return [
        step({ op: "up" }, 3),
        ...(moved ? [] : [step({ op: "move" }), step({ op: "hold" }, 3)]),
        ...(moved || held || scrolled ? [] : [step({ op: "scroll" })]),
      ];
    }

    if (snap?.open === true) {
      return [
        ...["ArrowDown", "ArrowUp", "End", "Enter", "Escape", "Tab"].map(
          (key) => step({ op: "press", key }, key === "ArrowDown" ? 3 : 2),
        ),
        step({ op: "outside" }, 2),
        step({ op: "remove" }),
      ];
    }

    return [
      step({ op: "down-handle", row: handleRow }, 3),
      ...["ContextMenu", "Shift+F10"].map((key) =>
        step({ op: "popover-key", row: popoverRow, key }),
      ),
      ...rows.flatMap((row) => [
        ...spots.map((spot) => step({ op: "right-click", row, spot })),
        ...["ContextMenu", "Shift+F10"].map((key) =>
          step({ op: "key", row, key }),
        ),
        ...spots.map((spot) => step({ op: "down", row, spot })),
        ...(row === noMenu ? [] : [step({ op: "trigger", row })]),
      ]),
    ];
  },
  act(w, { ui: action }) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    w.state.act = action;
    w.state.wasOpen = snap?.open ?? false;
    w.state.targetBefore = snap?.target ?? null;
    w.state.clicks = snap?.clicks ?? [];
    w.state.chosen = snap?.chosen.length ?? 0;
    w.state.outerAsks = snap?.outerAsks ?? 0;

    if ("row" in action) w.state.row = action.row;

    if (action.op === "down" || action.op === "down-handle") {
      w.state.touch = {
        row: action.row,
        moved: false,
        held: false,
        openedBefore: false,
        scrolled: false,
        handle: action.op === "down-handle",
      };
    } else if (action.op === "move" && w.state.touch !== null) {
      w.state.touch.moved = true;
      w.state.touch.openedBefore = snap?.open ?? false;
    } else if (action.op === "scroll" && w.state.touch !== null) {
      w.state.touch.scrolled = true;
    } else if (action.op === "hold" && w.state.touch !== null) {
      w.state.touch.held = true;
    }

    if (action.op === "hold") {
      w.env.advance(400);

      return;
    }

    w.hosts.ui.send(action);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { act, wasOpen } = w.state;

    if (snap === undefined || act === null) return;

    if (
      !wasOpen &&
      (act.op === "right-click" || act.op === "key" || act.op === "trigger")
    ) {
      if (act.row === noMenu) {
        assert(
          !snap.open,
          "no-menu-stays-native",
          `row ${act.row} opened a menu`,
        );
      } else {
        assert(
          snap.open && snap.target === act.row,
          "opens-for-row",
          `${act.op} on row ${act.row} left the menu ${snap.open ? `open for ${snap.target}` : "closed"}`,
        );
      }
    }

    if (act.op === "popover-key") {
      assert(
        !snap.open,
        "popup-keeps-its-menu-key",
        `${act.key} in an open popover opened the row's menu`,
      );
    }

    if (w.state.touch?.handle === true) {
      assert(
        !snap.open,
        "handle-keeps-its-press",
        "a press a drag handle took opened the menu",
      );
    }

    // Up to the lift, which is a tap, and a tap on a ⋮ opens the menu
    if (w.state.touch?.scrolled === true && act.op !== "up") {
      assert(
        !snap.open,
        "scroll-cancels",
        "a long press opened the menu after a scroll",
      );
    }

    if (act.op === "move") {
      assert(
        snap.open === wasOpen,
        "moving-never-opens",
        "a finger moving changed whether the menu shows",
      );
    }

    if (act.op === "up" && w.state.touch !== null) {
      const { row, moved, held, openedBefore, scrolled, handle } =
        w.state.touch;

      w.state.touch = null;

      if (held && !moved && !scrolled && !handle) {
        assert(
          row === noMenu ? !snap.open : snap.open,
          "held-opens",
          `a press held on row ${row} left the menu ${snap.open ? "open" : "closed"}`,
        );
      }

      // The press lasted long enough, before the finger moved
      const longPressed = moved ? openedBefore : snap.open;

      if (longPressed) {
        assert(
          row !== noMenu && snap.target === row,
          "long-press-opens-for-row",
          `a long press on row ${row} opened the menu for ${snap.target}`,
        );
        assert(
          sameClicks(snap.clicks, w.state.clicks),
          "long-press-no-click",
          `the long press on row ${row} clicked a row as it lifted`,
        );
      } else if (!moved) {
        assert(
          (snap.clicks[row] ?? 0) > (w.state.clicks[row] ?? 0),
          "tap-clicks",
          `a tap on row ${row} didn't click it`,
        );
      }
    }

    if (wasOpen && act.op === "press" && act.key === "Escape") {
      assert(!snap.open, "escape-closes", "Esc left the menu open");
    }

    if (act.op === "remove") {
      assert(!snap.open, "removed-closes", "the menu came back open");
    }

    if (wasOpen && act.op === "outside") {
      assert(
        !snap.open,
        "outside-closes",
        "a click outside left the menu open",
      );
      assert(
        sameClicks(snap.clicks, w.state.clicks),
        "outside-presses-nothing",
        "the click outside reached a row",
      );
    }

    if (wasOpen && act.op === "press" && act.key === "Enter") {
      assert(
        !snap.open && snap.chosen.length === w.state.chosen + 1,
        "enter-chooses",
        "Enter didn't choose an item and close the menu",
      );
      assert(
        snap.chosen.at(-1)?.startsWith(`${w.state.targetBefore}:`) === true,
        "chosen-for-target",
        `chose ${snap.chosen.at(-1)} with the menu for row ${w.state.targetBefore}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      w.state.row === noMenu || snap.outerAsks === w.state.outerAsks,
      "inner-menu-only",
      `the menu around it was asked to open for row ${w.state.row} too`,
    );

    if (!snap.open) {
      assert(
        snap.watchers === 0,
        "leaves-no-watcher",
        "the closed menu would still take the next Esc or back gesture",
      );
      assert(
        snap.marked.length === 0,
        "unmarked-when-closed",
        `rows ${snap.marked.join(", ")} still say their menu is open`,
      );

      return;
    }

    assert(
      snap.target !== noMenu,
      "no-menu-stays-native",
      `row ${noMenu}'s menu opened`,
    );
    assert(
      snap.marked.length === 1 && snap.marked[0] === snap.target,
      "marks-its-target",
      `row ${snap.target}'s menu is open, and rows ${snap.marked.join(", ")} say so`,
    );
    assert(snap.focusInMenu, "focus-in-menu", "the open menu has no focus");

    const { box } = snap;

    assert(
      box !== null &&
        box.left >= 0 &&
        box.top >= 0 &&
        box.right <= snap.width &&
        box.bottom <= snap.height,
      "on-screen",
      `the menu at ${JSON.stringify(box)} leaves the ${snap.width}x${snap.height} window`,
    );
  },
});

/**
 * Runs in the page: eight rows in a context menu inside another, counting
 * clicks, choices and open `CloseWatcher`s.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-context-menu.js");

  const clicks = Array.from({ length: 8 }, () => 0);
  const chosen: string[] = [];
  const menu = document.createElement("gw-context-menu");
  const outer = document.createElement("gw-context-menu");
  const Watcher = window.CloseWatcher;

  if (Watcher !== undefined) {
    const live = new Set<EventTarget>();

    const count = () => {
      document.body.dataset.watchers = String(live.size);
    };

    // A function rather than a subclass, since `new` returns what it returns
    const counted = function () {
      const watcher = new Watcher();
      const destroy = watcher.destroy.bind(watcher);

      const drop = () => {
        live.delete(watcher);
        count();
      };

      live.add(watcher);
      count();
      watcher.addEventListener("close", drop);
      watcher.destroy = () => {
        destroy();
        drop();
      };

      return watcher;
    };

    Object.defineProperty(window, "CloseWatcher", { value: counted });
  }

  const list = document.createElement("ul");

  menu.id = "menu";
  menu.setAttribute("targets", "li");
  menu.setAttribute("long-press", "300");
  outer.setAttribute("long-press", "300");
  list.style.cssText =
    "margin: 120px 0 0; padding: 0; list-style: none; font: 16px sans-serif";

  for (const index of clicks.keys()) {
    const row = document.createElement("li");

    row.id = `row-${index}`;
    row.dataset.index = String(index);
    row.tabIndex = 0;
    row.style.cssText =
      "display: flex; align-items: center; justify-content: space-between; height: 56px; padding: 0 12px";
    row.textContent = `Session ${index}`;
    row.addEventListener("click", () => {
      clicks[index] = (clicks[index] ?? 0) + 1;
      document.body.dataset.clicks = JSON.stringify(clicks);
    });

    if (index !== 5) {
      const more = document.createElement("button");

      more.type = "button";
      more.textContent = "⋮";
      more.setAttribute("aria-label", "More actions");
      more.setAttribute("data-menu-trigger", "");
      row.append(more);
    }

    if (index === 1) {
      const handle = document.createElement("span");

      handle.textContent = "≡";
      handle.setAttribute("data-handle", "");
      handle.style.touchAction = "none";
      handle.addEventListener("pointerdown", (event) => {
        event.preventDefault();
      });
      row.prepend(handle);
    }

    if (index === 6) {
      const popover = document.createElement("div");
      const inside = document.createElement("button");

      popover.id = "peek";
      popover.popover = "manual";
      inside.type = "button";
      inside.textContent = "Peek";
      popover.append(inside);
      row.append(popover);
    }

    list.append(row);
  }

  // It has nothing to show, so being asked is all there is to see
  outer.addEventListener("open", (event) => {
    if (event.target !== outer) return;

    event.preventDefault();
    document.body.dataset.outerAsks = String(
      Number(document.body.dataset.outerAsks ?? 0) + 1,
    );
  });

  menu.addEventListener("open", (event) => {
    const target: unknown =
      event instanceof CustomEvent ? event.detail.target : null;

    const index =
      target instanceof Element ? target.getAttribute("data-index") : null;

    if (index === "5") {
      event.preventDefault();

      return;
    }

    menu.label = `Actions for session ${index}`;
    menu.items = [
      { value: "rename", label: "Rename" },
      { value: "move", label: "Move to another machine" },
      ...(index === "2"
        ? []
        : [{ value: "pin", label: "Pin", disabled: index === "3" }]),
      { value: "archive", label: "Archive", separator: true, danger: true },
    ];
  });

  menu.addEventListener("select", (event) => {
    if (!(event instanceof CustomEvent)) return;

    const target: unknown = event.detail.target;

    const index =
      target instanceof Element ? target.getAttribute("data-index") : "?";

    chosen.push(`${index}:${String(event.detail.value)}`);
    document.body.dataset.chosen = JSON.stringify(chosen);
  });

  document.body.dataset.clicks = JSON.stringify(clicks);
  menu.append(list);
  outer.append(menu);
  root.append(outer);
}
