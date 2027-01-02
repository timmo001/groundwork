/**
 * A tear model test for `gw-command-menu` in Chromium: Ctrl+K from the page,
 * from a plain field and from an editor that takes Ctrl+K for itself, then
 * typing, moving, picking with Enter, and closing with Esc, Ctrl+K or a
 * click outside. Ctrl+K toggles it, but never when the field it was pressed
 * in has handled it; whether it shows and `open` agree; typing more never
 * shows more rows; the active row is always drawn, marked and scrolled into
 * view; Enter fires `pick` once, for the active row; and closing puts the
 * focus back where it was. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { OptionItem } from "../src/gw-option-list.js";

/** Where Ctrl+K is pressed: the page, a plain field, or an editor that keeps Ctrl+K. */
type From = "page" | "plain" | "editor";

type Act =
  | { readonly op: "shortcut"; readonly from: From }
  /** Ctrl+K again, with the menu open. */
  | { readonly op: "toggle" }
  | { readonly op: "type"; readonly text: string }
  | { readonly op: "key"; readonly key: string }
  | { readonly op: "outside" };

interface Snap {
  readonly shown: boolean;
  readonly open: boolean;
  /** The focused element's `id` in the page, or `body`. */
  readonly focus: string;
  readonly query: string;
  /** How many options the list draws. */
  readonly rows: number;
  /** The active row's label, whether it's marked active, and whether it's in the list's view. */
  readonly active: {
    readonly label: string;
    readonly marked: boolean;
    readonly inView: boolean;
  } | null;
  /** Whether `aria-activedescendant` names a row that isn't drawn. */
  readonly missing: boolean;
  /** Every `pick` so far, by value. */
  readonly picks: readonly string[];
  /** What the button with an icon and a mark draws before its label. */
  readonly lead: readonly ("icon" | "mark")[];
}

interface State {
  act: Act | null;
  before: Snap | null;
  /** Where the focus was as the menu opened. */
  opener: string | null;
}

const rooms = ["Kitchen", "Hall", "Office", "Garage", "Garden", "Attic"];

/** Twenty-four commands in groups, so the list scrolls, with one disabled. */
export const options: OptionItem[] = rooms.flatMap((room) =>
  ["lights", "heating", "camera", "blinds"].map((thing, at) => ({
    value: `${room.toLowerCase()}-${thing}`,
    label: `${room} ${thing}`,
    group: room,
    ...(room === "Office" && at === 2 && { disabled: true }),
  })),
);

const ui = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (page, action) => {
    switch (action.op) {
      case "shortcut": {
        if (action.from === "page") {
          await page.evaluate(() => {
            if (document.activeElement instanceof HTMLElement) {
              document.activeElement.blur();
            }
          });
        } else {
          await page.locator(`#${action.from}`).focus();
        }

        await page.keyboard.press("Control+k");
        break;
      }

      case "toggle": {
        await page.keyboard.press("Control+k");
        break;
      }

      case "type": {
        await page.keyboard.type(action.text);
        break;
      }

      case "key": {
        await page.keyboard.press(action.key);
        break;
      }

      // On the backdrop, below the menu near the top of the page
      case "outside": {
        await page.mouse.click(20, 690);
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const menu = document.querySelector("gw-command-menu");
      const dialog = menu?.shadowRoot?.querySelector("dialog");
      const list = menu?.shadowRoot?.querySelector("gw-option-list");
      const root = list?.shadowRoot;
      const input = root?.querySelector("input");
      const listbox = root?.querySelector("[part=listbox]");
      const id = input?.getAttribute("aria-activedescendant") ?? null;
      const row = id === null ? null : root?.getElementById(id);
      const active = document.activeElement;

      const button = document.querySelector("gw-command-button")?.shadowRoot;

      const icon = button
        ?.querySelector("gw-button")
        ?.shadowRoot?.querySelector("svg.icon");

      const lead = [
        ...(icon && getComputedStyle(icon).display !== "none" ? ["icon"] : []),
        ...(button?.querySelector("gw-mark") ? ["mark"] : []),
      ];

      const inView = (element: Element, box: Element) => {
        const inner = element.getBoundingClientRect();
        const outer = box.getBoundingClientRect();

        return inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
      };

      return JSON.stringify({
        shown: dialog?.open === true,
        open: menu?.hasAttribute("open") === true,
        focus: active === null || active === document.body ? "body" : active.id,
        query: input?.value ?? "",
        rows: root?.querySelectorAll("[part~=option]").length ?? 0,
        active:
          row === null ||
          row === undefined ||
          listbox === null ||
          listbox === undefined
            ? null
            : {
                label: row.querySelector("[part=label]")?.textContent ?? "",
                marked: row.hasAttribute("data-active"),
                inView: inView(row, listbox),
              },
        missing: id !== null && (row === null || row === undefined),
        picks: JSON.parse(document.body.dataset.picks ?? "[]"),
        lead,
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
  id: "command-menu",
  maxSteps: 14,
  hosts: { ui },
  state: () => ({ act: null, before: null, opener: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap?.shown !== true) {
      return [
        step({ op: "shortcut", from: "page" }, 2),
        step({ op: "shortcut", from: "plain" }),
        step({ op: "shortcut", from: "editor" }),
      ];
    }

    return [
      ...["ga", "o", "ki", "lights", "z"].map((text) =>
        step({ op: "type", text }),
      ),
      ...["ArrowDown", "ArrowUp", "PageDown", "End", "Home"].map((key) =>
        step({ op: "key", key }, 2),
      ),
      step({ op: "key", key: "Backspace" }),
      step({ op: "key", key: "Enter" }, 2),
      step({ op: "key", key: "Escape" }),
      step({ op: "toggle" }),
      step({ op: "outside" }),
    ];
  },
  act(w, { ui: action }) {
    const before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;

    w.state.act = action;
    w.state.before = before;

    if (action.op === "shortcut") {
      w.state.opener = action.from === "page" ? "body" : action.from;
    }

    w.hosts.ui.send(action);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { act, before } = w.state;

    if (snap === undefined || act === null || before === null) return;

    const picked = snap.picks.slice(before.picks.length);

    if (act.op === "shortcut") {
      assert(
        snap.shown === (act.from !== "editor"),
        "shortcut-opens",
        `Ctrl+K from the ${act.from} left the menu ${snap.shown ? "open" : "closed"}`,
      );
    }

    // Esc in the search field clears a search first, as a search field does
    const clears =
      act.op === "key" && act.key === "Escape" && before.query !== "";

    if (before.shown && clears) {
      assert(
        snap.shown && snap.query === "",
        "escape-clears-search",
        `Esc on ${before.query} left it ${snap.shown ? `searching ${snap.query}` : "closed"}`,
      );
    }

    if (
      before.shown &&
      !clears &&
      (act.op === "toggle" ||
        act.op === "outside" ||
        (act.op === "key" && act.key === "Escape"))
    ) {
      assert(!snap.shown, "closes", `${JSON.stringify(act)} left it open`);
    }

    if (before.shown && !snap.shown) {
      assert(
        snap.focus === w.state.opener,
        "focus-returns",
        `it closed with the focus on ${snap.focus}, opened from ${w.state.opener}`,
      );
    }

    if (act.op === "type" && before.shown && snap.shown) {
      assert(
        snap.rows <= before.rows,
        "search-narrows",
        `typing ${act.text} after ${before.query} showed ${snap.rows} rows, up from ${before.rows}`,
      );
    }

    if (act.op === "key" && act.key === "Enter" && before.shown) {
      const option = options.find(
        (candidate) => candidate.label === before.active?.label,
      );

      const expected =
        option === undefined || option.disabled === true ? [] : [option.value];

      assert(
        JSON.stringify(picked) === JSON.stringify(expected),
        "enter-picks-active",
        `Enter with ${before.active?.label ?? "nothing"} active picked ${JSON.stringify(picked)}`,
      );

      if (expected.length > 0) {
        assert(!snap.shown, "pick-closes", "picking left it open");
      }
    } else {
      assert(
        picked.length === 0,
        "pick-only-on-enter",
        `${JSON.stringify(act)} picked ${JSON.stringify(picked)}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.lead.join() === "mark",
      "one-lead",
      `the button draws ${snap.lead.join(" and ") || "nothing"} before its label`,
    );

    assert(
      snap.open === snap.shown,
      "open-matches",
      `open is ${snap.open} while the menu ${snap.shown ? "shows" : "is hidden"}`,
    );

    if (!snap.shown) return;

    assert(!snap.missing, "active-drawn", "the active row isn't drawn");

    if (snap.active !== null) {
      assert(
        snap.active.marked,
        "active-marked",
        `${snap.active.label} isn't marked active`,
      );
      assert(
        snap.active.inView,
        "active-visible",
        `${snap.active.label} is scrolled out of view`,
      );
    }
  },
});

/**
 * Runs in the page: a command menu, a plain field, and an editor that takes
 * Ctrl+K for itself, as one inserting a link does.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-command-menu.js");
  await import("@timmo001/groundwork-ui/define/gw-command-button.js");

  const picks: string[] = [];
  const menu = document.createElement("gw-command-menu");
  const button = document.createElement("gw-command-button");
  const plain = document.createElement("input");
  const editor = document.createElement("textarea");

  // Both set, so the mark takes the icon's place
  button.icon = "M4 4H20V20H4Z";
  button.mark = { icon: "M4 4H20V20H4Z" };

  plain.id = "plain";
  editor.id = "editor";
  editor.addEventListener("keydown", (event) => {
    if (event.ctrlKey && event.key.toLowerCase() === "k")
      event.preventDefault();
  });

  menu.setAttribute("focus-search", "always");
  menu.setAttribute("options", JSON.stringify(options));
  menu.addEventListener("pick", (event) => {
    if (event instanceof CustomEvent) {
      picks.push(String(event.detail.value));
      document.body.dataset.picks = JSON.stringify(picks);
    }
  });

  root.append(plain, editor, menu, button);
}
