/**
 * A tear model test for `gw-nav-list`'s status, menus and ⋮ in Chromium:
 * opening a row's menu with a right-click, the ContextMenu key, Shift+F10 and
 * the ⋮, by pointer and by Enter, then moving through it, choosing, closing
 * it with Esc or a click outside, and pressing a row's link. Every link's
 * accessible name holds its status label once; a row with a menu opens it, a
 * row without one keeps the browser's own; the ⋮ never follows the link or
 * fires `pick`; choosing fires `menu-select` or `menu-check` with the row's
 * `value` and the item's, for a link row and a button row alike, with the
 * list's `items` set again on each check as the docs say; and the
 * focus goes back to the row's link when the menu closes. `mise run
 * test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { NavItem } from "../src/gw-nav-list.js";

const menu = [
  { value: "rename", label: "Rename" },
  { value: "flag", label: "Flag", checkbox: true, checked: false },
  { value: "archive", label: "Archive", separator: true, danger: true },
] as const;

/** A link row, a button row, and a link row with no menu. */
const items: NavItem[] = [
  {
    label: "Fix the sheet",
    href: "#sheet",
    value: "sheet",
    status: { tone: "success", label: "Running", pulse: true },
    detail: "Reading the focus trap",
    meta: "2m",
    menu,
  },
  {
    label: "Deploy the docs",
    value: "deploy",
    status: { tone: "danger", label: "Failed" },
    meta: "1h",
    menu,
  },
  { label: "Release", href: "#release", value: "release" },
];

const keys = items.map((item) => item.value ?? item.label);

/** The row with no menu. */
const plain = "release";

type Act =
  | { readonly op: "right-click"; readonly key: string }
  | { readonly op: "menu-key"; readonly key: string; readonly press: string }
  | { readonly op: "more"; readonly key: string }
  | { readonly op: "more-enter"; readonly key: string }
  | { readonly op: "link"; readonly key: string }
  | { readonly op: "press"; readonly key: string }
  | { readonly op: "outside" };

interface Snap {
  readonly open: boolean;
  /** The row the open menu is for. */
  readonly target: string | null;
  /** The rows marked `data-menu-open`. */
  readonly marked: readonly string[];
  /** The kind of control with the focus, and its row: `link`, `more`, `menu` or `page`. */
  readonly focus: { readonly kind: string; readonly key: string };
  /** The value of the menu item with the focus. */
  readonly itemFocus: string | null;
  /** The `pick` events so far, by row. */
  readonly picks: readonly string[];
  readonly hash: string;
  readonly selects: readonly { value: string; item: string }[];
  readonly checks: readonly { value: string; item: string; checked: boolean }[];
  /** The accessible names of the list's links and buttons. */
  readonly names: readonly string[];
}

interface State {
  prev: Snap | null;
  last: Act | null;
}

const ui = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (page, action) => {
    const link = (key: string) =>
      page.locator(`gw-nav-list .link[data-key="${key}"]`);

    const more = (key: string) =>
      page.locator(`gw-nav-list .more[data-key="${key}"]`);

    switch (action.op) {
      case "right-click": {
        await link(action.key).click({ button: "right" });
        break;
      }

      case "menu-key": {
        await link(action.key).focus();
        await page.keyboard.press(action.press);
        break;
      }

      case "more": {
        await more(action.key).click();
        break;
      }

      case "more-enter": {
        await more(action.key).focus();
        await page.keyboard.press("Enter");
        break;
      }

      case "link": {
        await link(action.key).click();
        break;
      }

      case "press": {
        await page.keyboard.press(action.key);
        break;
      }

      case "outside": {
        await page.mouse.click(700, 400);
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: async (page) => {
    const aria = await page.locator("gw-nav-list").ariaSnapshot();

    const names = [...aria.matchAll(/- (?:link|button) "([^"]*)"/g)].map(
      (found) => found[1] ?? "",
    );

    const snap = await page.evaluate(() => {
      const list = document.querySelector("gw-nav-list");
      const root = list?.shadowRoot;
      const context = root?.querySelector("gw-context-menu");
      const surface = context?.shadowRoot?.querySelector("[part=menu]");
      const open = surface?.matches(":popover-open") === true;
      const active = root?.activeElement;
      const inMenu = active?.localName === "gw-context-menu";
      const item = context?.shadowRoot?.activeElement;

      const kind =
        active === null || active === undefined
          ? "page"
          : inMenu
            ? "menu"
            : active.classList.contains("more")
              ? "more"
              : "link";

      return {
        open,
        target: open
          ? (context?.target?.getAttribute("data-menu") ?? null)
          : null,
        marked: [...(root?.querySelectorAll("[data-menu-open]") ?? [])].map(
          (row) => row.getAttribute("data-menu") ?? "",
        ),
        focus: {
          kind,
          key: kind === "page" ? "" : (active?.getAttribute("data-key") ?? ""),
        },
        itemFocus: item instanceof HTMLButtonElement ? item.value : null,
        picks: JSON.parse(document.body.dataset["picks"] ?? "[]"),
        hash: location.hash,
        selects: JSON.parse(document.body.dataset["selects"] ?? "[]"),
        checks: JSON.parse(document.body.dataset["checks"] ?? "[]"),
      };
    });

    return JSON.stringify({ ...snap, names });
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

export default test<Step, State, { ui: typeof ui }>({
  id: "nav-list-rows",
  maxSteps: 12,
  hosts: { ui },
  state: () => ({ prev: null, last: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap?.open === true) {
      return [
        ...["ArrowDown", "ArrowUp", "End", "Enter", "Escape"].map((key) =>
          step(
            { op: "press", key },
            key === "ArrowDown" || key === "Enter" ? 3 : 2,
          ),
        ),
        step({ op: "outside" }),
      ];
    }

    return keys.flatMap((key) => [
      step({ op: "right-click", key }, 2),
      ...["ContextMenu", "Shift+F10"].map((press) =>
        step({ op: "menu-key", key, press }, 2),
      ),
      ...(key === plain
        ? []
        : [step({ op: "more", key }, 2), step({ op: "more-enter", key })]),
      step({ op: "link", key }),
    ]);
  },
  act(w, { ui: action }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = action;
    w.hosts.ui.send(action);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { prev, last } = w.state;

    if (snap === undefined || prev === null || last === null) return;

    if (!prev.open) {
      if (
        last.op === "right-click" ||
        last.op === "menu-key" ||
        last.op === "more" ||
        last.op === "more-enter"
      ) {
        if (last.key === plain) {
          assert(
            !snap.open,
            "no-menu-stays-native",
            `${last.op} on ${last.key} opened a menu`,
          );
        } else {
          assert(
            snap.open && snap.target === last.key,
            "opens-for-row",
            `${last.op} on ${last.key} left the menu ${snap.open ? `open for ${snap.target}` : "closed"}`,
          );
        }
      }

      // Only pressing a row's link picks it; its menu never does
      const pressed = last.op === "link" ? 1 : 0;

      assert(
        snap.picks.length === prev.picks.length + pressed,
        "menu-opening-never-picks",
        `${last.op} on ${"key" in last ? last.key : ""} took picks from ${prev.picks.length} to ${snap.picks.length}`,
      );

      if (last.op !== "link") {
        assert(
          snap.hash === prev.hash,
          "menu-opening-never-follows",
          `${last.op} changed the address from "${prev.hash}" to "${snap.hash}"`,
        );
      }

      return;
    }

    const target = prev.target ?? "";

    if (
      last.op === "outside" ||
      (last.op === "press" && last.key === "Escape")
    ) {
      assert(!snap.open, "dismiss-closes", `${last.op} left the menu open`);
      assert(
        snap.focus.kind === "link" && snap.focus.key === target,
        "focus-returns-to-link",
        `${last.op} left the focus on ${snap.focus.kind} ${snap.focus.key}, not ${target}'s link`,
      );
    }

    if (
      last.op === "press" &&
      last.key === "Enter" &&
      prev.itemFocus !== null
    ) {
      const flag = prev.itemFocus === "flag";

      if (flag) {
        // Each choice flips what the list was last given for that row
        const before =
          prev.checks.filter((check) => check.value === target).at(-1)
            ?.checked ?? false;

        assert(
          snap.open && snap.checks.length === prev.checks.length + 1,
          "check-keeps-open",
          "choosing a checkbox item didn't fire menu-check and stay open",
        );
        assert(
          JSON.stringify(snap.checks.at(-1)) ===
            JSON.stringify({ value: target, item: "flag", checked: !before }),
          "check-detail",
          `menu-check carried ${JSON.stringify(snap.checks.at(-1))} for ${target}`,
        );

        return;
      }

      assert(
        !snap.open && snap.selects.length === prev.selects.length + 1,
        "choosing-selects",
        "choosing an item didn't fire menu-select and close the menu",
      );
      assert(
        JSON.stringify(snap.selects.at(-1)) ===
          JSON.stringify({ value: target, item: prev.itemFocus }),
        "select-detail",
        `menu-select carried ${JSON.stringify(snap.selects.at(-1))}, not ${target} and ${prev.itemFocus}`,
      );
      assert(
        snap.focus.kind === "link" && snap.focus.key === target,
        "focus-returns-to-link",
        `choosing left the focus on ${snap.focus.kind} ${snap.focus.key}, not ${target}'s link`,
      );
      assert(
        snap.picks.length === prev.picks.length,
        "choosing-never-picks",
        "choosing a menu item fired pick",
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    for (const item of items) {
      const status = item.status;

      if (status === undefined) continue;

      const names = snap.names.filter((name) => name.startsWith(item.label));

      assert(
        names.length === 1 && names[0]?.split(status.label).length === 2,
        "name-has-status-once",
        `${item.label}'s link is named ${JSON.stringify(names)}, not once with ${status.label}`,
      );
    }

    if (!snap.open) {
      assert(
        snap.marked.length === 0,
        "unmarked-when-closed",
        `rows ${snap.marked.join(", ")} still say their menu is open`,
      );

      return;
    }

    assert(
      snap.target !== null && snap.target !== plain,
      "only-rows-with-menus-open",
      `a menu is open for ${snap.target}`,
    );
    assert(
      snap.marked.length === 1 && snap.marked[0] === snap.target,
      "marks-its-row",
      `${snap.target}'s menu is open, and rows ${snap.marked.join(", ")} say so`,
    );
    assert(
      snap.focus.kind === "menu",
      "focus-in-menu",
      "the open menu has no focus",
    );
  },
});

/** Runs in the page: the list, counting `pick` and recording the menu's events. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-nav-list.js");

  const record = (name: string, event: Event) => {
    if (!(event instanceof CustomEvent)) return;

    const kept: unknown[] = JSON.parse(document.body.dataset[name] ?? "[]");

    kept.push(name === "picks" ? event.detail.value : event.detail);
    document.body.dataset[name] = JSON.stringify(kept);
  };

  document.addEventListener("pick", (event) => {
    record("picks", event);
  });
  document.addEventListener("menu-select", (event) => {
    record("selects", event);
  });
  const list = document.createElement("gw-nav-list");

  // The documented flow: the menu stays open, and the page sets `items`
  // again with the new state, which draws the list anew under it
  let current: NavItem[] = items;

  document.addEventListener("menu-check", (event) => {
    record("checks", event);

    if (!(event instanceof CustomEvent)) return;

    current = current.map((item) =>
      (item.value ?? item.label) === event.detail.value
        ? {
            ...item,
            menu: item.menu?.map((entry) =>
              entry.value === event.detail.item
                ? { ...entry, checked: event.detail.checked }
                : entry,
            ),
          }
        : item,
    );
    list.items = current;
  });

  list.setAttribute("label", "Sessions");
  list.setAttribute("items", JSON.stringify(items));
  list.style.maxWidth = "18rem";
  root.append(list);
}
