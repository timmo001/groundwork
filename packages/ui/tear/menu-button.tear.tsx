/**
 * A tear model test for `gw-menu-button` in Chromium: opening it with a
 * click or Enter, moving with the arrows, Home, End and the page keys,
 * choosing with Enter or a click, and closing with Esc, Tab or a click
 * outside. Whether the menu shows and `aria-expanded` always agree, the
 * focus is always on an enabled item while it shows, or on the menu after a
 * click on a disabled one, with its keys still working, Esc and a click
 * outside put it back on the trigger, a click outside never reaches what's
 * under it, and each choice fires `select` once with the focused item.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { MenuItem } from "../src/menu.js";

type Act =
  | { readonly op: "trigger" }
  | { readonly op: "key"; readonly key: string }
  | { readonly op: "item"; readonly index: number }
  | { readonly op: "outside" };

interface Snap {
  readonly shown: boolean;
  readonly expanded: string | null;
  /** Where the focus is: an item by its index, the trigger as `onTrigger`, or elsewhere. */
  readonly focus: number | null;
  /** Every `select` so far, by value. */
  readonly selects: readonly string[];
  /** Clicks on the button under the spot a click outside lands on. */
  readonly behind: number;
}

/** What the step before saw, for the checks on what a step did. */
interface State {
  act: Act | null;
  before: Snap | null;
}

/** Six items, the first, third and last disabled, so moves skip them at both ends. */
export const items: MenuItem[] = [
  { value: "rename", label: "Rename", disabled: true },
  { value: "duplicate", label: "Duplicate" },
  { value: "move", label: "Move", disabled: true },
  { value: "share", label: "Share" },
  { value: "archive", label: "Archive", separator: true },
  { value: "delete", label: "Delete", danger: true, disabled: true },
];

const enabled = items.flatMap((item, index) =>
  item.disabled === true ? [] : [index],
);

const firstEnabled = enabled[0];
const lastEnabled = enabled.at(-1);

/** What `focus` holds while the trigger has the focus. */
const onTrigger = -1;

/** What `focus` holds while the menu itself has the focus, after a click on a disabled item. */
const onMenu = -2;

/** Where a click outside lands, on the button under it. */
const outside = { x: 700, y: 600 };

const ui = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (page, action) => {
    switch (action.op) {
      case "trigger": {
        await page.locator("gw-menu-button [part=trigger]").click();
        break;
      }

      case "key": {
        await page.keyboard.press(action.key);
        break;
      }

      case "item": {
        await page
          .locator("gw-menu-button [part=item]")
          .nth(action.index)
          .click({ force: true, timeout: 1000 })
          .catch(() => undefined);
        break;
      }

      case "outside": {
        await page.mouse.click(outside.x, outside.y);
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const element = document.querySelector("gw-menu-button");
      const root = element?.shadowRoot;
      const trigger = root?.querySelector("[part=trigger]");
      const buttons = [...(root?.querySelectorAll("[part=item]") ?? [])];

      const active =
        document.activeElement === element ? root?.activeElement : null;

      const focus =
        active === trigger && active !== undefined
          ? -1
          : active?.getAttribute("part") === "menu"
            ? -2
            : active instanceof HTMLButtonElement && buttons.includes(active)
              ? buttons.indexOf(active)
              : null;

      return JSON.stringify({
        shown: root?.querySelector("[part=menu]:popover-open") != null,
        expanded: trigger?.getAttribute("aria-expanded") ?? null,
        focus,
        selects: JSON.parse(document.body.dataset.selects ?? "[]"),
        behind: Number(document.body.dataset.behind ?? "0"),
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

export default test<Step, State, { ui: typeof ui }>({
  id: "menu-button",
  maxSteps: 14,
  hosts: { ui },
  state: () => ({ act: null, before: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap?.shown === true) {
      return [
        ...["ArrowDown", "ArrowUp", "Home", "End", "PageDown", "PageUp"].map(
          (key) => step({ op: "key", key }, 2),
        ),
        ...["Enter", "Escape", "Tab"].map((key) => step({ op: "key", key })),
        // Each enabled item, and one disabled
        ...[...enabled, 0].map((index) => step({ op: "item", index })),
        step({ op: "outside" }, 2),
      ];
    }

    return [
      step({ op: "trigger" }, 4),
      ...["Enter", "ArrowDown", "Escape", "Tab"].map((key) =>
        step({ op: "key", key }),
      ),
      step({ op: "outside" }),
    ];
  },
  act(w, { ui: action }) {
    w.state.act = action;
    w.state.before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.hosts.ui.send(action);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { act, before } = w.state;

    if (snap === undefined || act === null || before === null) return;

    const picked = snap.selects.slice(before.selects.length);
    const key = act.op === "key" ? act.key : null;

    if (!before.shown) {
      assert(
        picked.length === 0,
        "no-select-while-closed",
        `${JSON.stringify(act)} fired select with the menu closed`,
      );
    }

    if (before.shown && (key === "Escape" || act.op === "outside")) {
      assert(
        !snap.shown,
        "dismiss-closes",
        `${JSON.stringify(act)} left it open`,
      );
      assert(
        snap.focus === onTrigger,
        "focus-returns",
        `${JSON.stringify(act)} left the focus on ${snap.focus}`,
      );
    }

    if (before.shown && act.op === "outside") {
      assert(
        snap.behind === before.behind,
        "outside-presses-nothing",
        "the click outside reached the button under it",
      );
    }

    if (before.shown && key === "Tab") {
      assert(!snap.shown, "tab-closes", "Tab left it open");
    }

    if (before.shown && key === "Home") {
      assert(
        snap.focus === firstEnabled,
        "home-first",
        `Home went to ${snap.focus}`,
      );
    }

    if (before.shown && key === "End") {
      assert(
        snap.focus === lastEnabled,
        "end-last",
        `End went to ${snap.focus}`,
      );
    }

    // One select per choice, for the item chosen, and the menu closes
    const chosen = !before.shown
      ? undefined
      : key === "Enter" && before.focus !== null && before.focus >= 0
        ? before.focus
        : act.op === "item" && items[act.index]?.disabled !== true
          ? act.index
          : undefined;

    if (before.shown && (key === "Enter" || act.op === "item")) {
      const value = chosen === undefined ? undefined : items[chosen]?.value;

      assert(
        JSON.stringify(picked) ===
          JSON.stringify(value === undefined ? [] : [value]),
        "one-select-per-pick",
        `${JSON.stringify(act)} with ${before.focus} focused fired ${JSON.stringify(picked)}`,
      );

      if (value !== undefined) {
        assert(!snap.shown, "pick-closes", "choosing an item left it open");
        assert(
          snap.focus === onTrigger,
          "pick-focus-returns",
          `the focus went to ${snap.focus} after a choice`,
        );
      }
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.expanded === String(snap.shown),
      "expanded-matches",
      `aria-expanded is ${snap.expanded} while the menu ${snap.shown ? "shows" : "is hidden"}`,
    );

    if (snap.shown) {
      const { act, before } = w.state;

      // A click on a disabled item leaves the focus on the menu itself, where
      // its keys still work: the next arrow has to land on an item
      const onDisabled =
        act?.op === "item" && items[act.index]?.disabled === true;

      const pressedNothing =
        before?.focus === onMenu && act?.op === "key" && act.key === "Enter";

      assert(
        snap.focus !== null &&
          (enabled.includes(snap.focus) ||
            (snap.focus === onMenu && (onDisabled || pressedNothing))),
        "focus-on-enabled-item",
        `the open menu's focus is on ${snap.focus}`,
      );
    }
  },
});

/** Runs in the page: a menu button, and a button where a click outside lands. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-menu-button.js");

  const selects: string[] = [];
  const menu = document.createElement("gw-menu-button");
  const behind = document.createElement("button");
  let pressed = 0;

  menu.setAttribute("label", "Actions");
  menu.setAttribute("items", JSON.stringify(items));
  menu.style.cssText = "position: fixed; left: 40px; top: 40px";
  menu.addEventListener("select", (event) => {
    if (event instanceof CustomEvent) {
      selects.push(String(event.detail.value));
      document.body.dataset.selects = JSON.stringify(selects);
    }
  });

  behind.textContent = "Behind";
  behind.style.cssText =
    "position: fixed; left: 600px; top: 560px; width: 200px; height: 80px";
  behind.addEventListener("click", () => {
    pressed += 1;
    document.body.dataset.behind = String(pressed);
  });

  root.append(menu, behind);
}
