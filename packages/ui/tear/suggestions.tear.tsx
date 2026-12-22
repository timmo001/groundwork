/**
 * A tear model test for `gw-suggestions` in Chromium: a text box whose app
 * opens a list of commands after a `/`, driven by typing, the keys the list
 * takes and leaves, taps on rows, the field and the page, `show()` and
 * `close()`, options that arrive while it's open and a window that changes
 * height. The focus stays in the field unless a press or Tab takes it
 * elsewhere; Esc keeps the text and stops at the field; Enter and Tab reach
 * the field whenever there's no row to pick; the active row stays in range,
 * marked, in view and announced as the search changes; and the list never
 * covers the field or leaves the window. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { OptionItem } from "../src/gw-option-list.js";

type Act =
  | { readonly op: "type"; readonly text: string }
  | { readonly op: "key"; readonly key: string }
  /** A press on the row with this label. */
  | { readonly op: "row"; readonly label: string }
  | { readonly op: "field" }
  | { readonly op: "outside" }
  | { readonly op: "show" }
  | { readonly op: "close" }
  /** The app sets other commands, as when they arrive late. */
  | { readonly op: "options"; readonly count: number }
  | { readonly op: "height"; readonly height: number };

/** A key the field heard, and whether the list took it. */
interface Heard {
  readonly key: string;
  readonly taken: boolean;
}

interface Snap {
  readonly shown: boolean;
  readonly open: boolean;
  readonly expanded: string | null;
  /** The focused element's `id`, or `body`. */
  readonly focus: string;
  readonly value: string;
  /** How many options match the search. */
  readonly matches: number;
  /** The labels of the rows in view. */
  readonly rows: readonly string[];
  readonly active: string | null;
  /** The active row, where it's drawn. */
  readonly row: {
    readonly label: string;
    readonly marked: boolean;
    readonly inView: boolean;
  } | null;
  readonly announced: string;
  /** Whether the list is clear of the field and inside the window. */
  readonly placed: boolean;
  readonly heard: readonly Heard[];
  /** How many Esc presses got past the field. */
  readonly escaped: number;
  /** Every `select` so far, by value. */
  readonly picks: readonly string[];
}

interface State {
  act: Act | null;
  before: Snap | null;
}

const names = [
  "restart",
  "status",
  "logs",
  "deploy",
  "help",
  "doctor",
  "update",
  "rollback",
  "backup",
  "restore",
  "rename",
  "review",
];

/** Twelve commands, so the list scrolls, with one disabled. */
export const commands: OptionItem[] = names.map((name) => ({
  value: name,
  label: `/${name}`,
  ...(name === "doctor" && { disabled: true }),
}));

const ui = browser<void, Act, string>({
  viewport: { width: 500, height: 700 },
  act: async (page, action) => {
    switch (action.op) {
      case "type": {
        await page.keyboard.type(action.text);
        break;
      }

      case "key": {
        await page.keyboard.press(action.key);
        break;
      }

      // By where it is, since a disabled row is still there to press
      case "row": {
        const box = await page
          .locator("gw-suggestions [part~=option]", { hasText: action.label })
          .boundingBox();

        if (box) {
          await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
        }

        break;
      }

      // At the field's end, so the caret ends up after what's typed
      case "field": {
        const box = await page.locator("#field").boundingBox();

        if (box) {
          await page.mouse.click(box.x + box.width - 4, box.y + box.height - 4);
        }

        break;
      }

      case "outside": {
        await page.mouse.click(490, 10);
        break;
      }

      case "show":
      case "close": {
        await page.evaluate((op) => {
          document.querySelector("gw-suggestions")?.[op]();
        }, action.op);
        break;
      }

      case "options": {
        await page.evaluate(
          (options) => {
            const list = document.querySelector("gw-suggestions");

            if (list) list.options = options;
          },
          commands.slice(0, action.count),
        );
        break;
      }

      case "height": {
        await page.setViewportSize({ width: 500, height: action.height });
        await page.evaluate(
          () =>
            new Promise<void>((resolve) => {
              requestAnimationFrame(() => {
                requestAnimationFrame(() => {
                  resolve();
                });
              });
            }),
        );
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const list = document.querySelector("gw-suggestions");
      const surface = list?.shadowRoot?.querySelector("[part=surface]");
      const options = list?.shadowRoot?.querySelector("gw-option-list");
      const root = options?.shadowRoot;
      const listbox = root?.querySelector("[part=listbox]");
      const field = document.querySelector("textarea");
      const id = listbox?.getAttribute("aria-activedescendant") ?? null;
      const row = id === null ? null : root?.getElementById(id);
      const focus = document.activeElement;
      const shown = surface?.matches(":popover-open") === true;

      const placed = () => {
        if (!surface || !field) return false;

        const box = surface.getBoundingClientRect();
        const at = field.getBoundingClientRect();

        return (
          (box.bottom <= at.top + 1 || box.top >= at.bottom - 1) &&
          box.top >= 0 &&
          box.left >= 0 &&
          box.bottom <= window.innerHeight &&
          box.right <= window.innerWidth
        );
      };

      const inView = (element: Element) => {
        const inner = element.getBoundingClientRect();

        return [listbox, surface].every((frame) => {
          if (!frame) return false;

          const outer = frame.getBoundingClientRect();

          return inner.top >= outer.top - 1 && inner.bottom <= outer.bottom + 1;
        });
      };

      const labelOf = (element: Element) =>
        element.querySelector("[part=label]")?.textContent ?? "";

      const log = document.body.dataset;

      return JSON.stringify({
        shown,
        open: list?.hasAttribute("open") === true,
        expanded: field?.getAttribute("aria-expanded") ?? null,
        focus: focus === null || focus === document.body ? "body" : focus.id,
        value: field?.value ?? "",
        matches: shown ? (options?.filtered.length ?? 0) : 0,
        rows: shown
          ? [...(root?.querySelectorAll("[part~=option]") ?? [])].flatMap(
              (element) => (inView(element) ? [labelOf(element)] : []),
            )
          : [],
        active: list?.active?.label ?? null,
        row:
          shown && row
            ? {
                label: labelOf(row),
                marked: row.hasAttribute("data-active"),
                inView: inView(row),
              }
            : null,
        announced:
          list?.shadowRoot?.querySelector("[role=status]")?.textContent ?? "",
        placed: !shown || placed(),
        heard: JSON.parse(log.heard ?? "[]"),
        escaped: Number(log.escaped ?? 0),
        picks: JSON.parse(log.picks ?? "[]"),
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
  id: "suggestions",
  maxSteps: 16,
  hosts: { ui },
  state: () => ({ act: null, before: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    // Somewhere else: only a press on the field brings the focus back
    if (snap?.focus !== "field") return [step({ op: "field" })];

    return [
      ...["/", "r", "e", "st", "zz", " "].map((text) =>
        step({ op: "type", text }, text === "/" && !snap.shown ? 6 : 1),
      ),
      ...["ArrowDown", "ArrowUp", "Enter", "Escape"].map((key) =>
        step({ op: "key", key }, 2),
      ),
      step({ op: "key", key: "Tab" }),
      step({ op: "key", key: "Backspace" }, 2),
      ...[...new Set([snap.rows[0], snap.rows.at(-1)])].flatMap((label) =>
        label === undefined ? [] : [step({ op: "row", label }, 2)],
      ),
      step({ op: "field" }),
      step({ op: "outside" }),
      step({ op: "show" }),
      step({ op: "close" }),
      step({ op: "options", count: 2 }),
      step({ op: "options", count: 12 }),
      step({ op: "height", height: 700 }),
      step({ op: "height", height: 320 }),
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

    const picked = snap.picks.slice(before.picks.length);
    const rows = before.shown && before.active !== null;

    // Tab with nothing to pick is the browser's, which moves the focus on
    const leaves =
      act.op === "outside" || (act.op === "key" && act.key === "Tab" && !rows);

    if (before.focus === "field" && !leaves) {
      assert(
        snap.focus === "field",
        "focus-stays",
        `${JSON.stringify(act)} moved the focus to ${snap.focus}`,
      );
    }

    if (leaves) {
      assert(
        !snap.shown,
        "leaving-closes",
        `${JSON.stringify(act)} left it open`,
      );
    }

    const picks =
      act.op === "key" && (act.key === "Enter" || act.key === "Tab");

    if (act.op === "key" && act.key !== "Backspace") {
      const heard = snap.heard.at(-1);
      const takes = act.key === "Escape" ? before.shown : rows;

      assert(
        heard?.key === act.key && heard.taken === takes,
        "keys",
        `${act.key} with ${before.shown ? (before.active ?? "no rows") : "it closed"} was ${heard?.taken ? "taken" : "left"}`,
      );
    }

    if (act.op === "key" && act.key === "Escape") {
      assert(!snap.shown, "escape-closes", "Esc left it open");
      assert(
        snap.value === before.value,
        "escape-keeps-text",
        `Esc turned ${before.value} into ${snap.value}`,
      );
      assert(
        snap.escaped - before.escaped === (before.shown ? 0 : 1),
        "escape-stops",
        `Esc ${before.shown ? "got past the field" : "never got past the field"}`,
      );
    }

    const wanted =
      picks && rows ? before.active : act.op === "row" ? act.label : null;

    const option = commands.find((candidate) => candidate.label === wanted);

    const expected =
      option === undefined || option.disabled === true ? [] : [option.value];

    assert(
      JSON.stringify(picked) === JSON.stringify(expected),
      "picks",
      `${JSON.stringify(act)} with ${wanted ?? "nothing"} picked ${JSON.stringify(picked)}`,
    );

    if (expected.length > 0) {
      assert(!snap.shown, "pick-closes", "picking left it open");
      assert(
        snap.value === `/${expected[0]} `,
        "pick-lands",
        `the field holds ${snap.value}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.open === snap.shown,
      "open-matches",
      `open is ${snap.open} while the list ${snap.shown ? "shows" : "is hidden"}`,
    );
    assert(
      snap.expanded === String(snap.shown),
      "expanded-matches",
      `aria-expanded is ${snap.expanded}`,
    );

    if (!snap.shown) {
      assert(
        snap.active === null,
        "closed-inactive",
        `${snap.active} is active`,
      );

      return;
    }

    assert(snap.placed, "placed", "it covers the field or leaves the window");
    assert(
      (snap.active !== null) === snap.matches > 0,
      "active-in-range",
      `${snap.active} is active with ${snap.matches} matches`,
    );

    if (snap.active === null) {
      assert(
        snap.announced === "No matches",
        "announced",
        `it says ${snap.announced}`,
      );

      return;
    }

    assert(
      snap.row?.label === snap.active && snap.row.marked,
      "active-marked",
      `${snap.active} isn't the marked row`,
    );
    assert(
      snap.row.inView,
      "active-visible",
      `${snap.active} is scrolled out of view`,
    );
    assert(
      snap.announced.startsWith(snap.active) &&
        snap.announced.endsWith(`of ${snap.matches}`),
      "announced",
      `it says ${snap.announced} for ${snap.active}`,
    );
  },
});

/**
 * Runs in the page: a text box at the bottom of the window whose app lists
 * commands after a `/`, a button after it for Tab to reach, and a listener
 * around it standing in for a sheet that closes on Esc.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-suggestions.js");

  const around = document.createElement("div");
  const field = document.createElement("textarea");
  const next = document.createElement("button");
  const list = document.createElement("gw-suggestions");
  const heard: { key: string; taken: boolean }[] = [];
  const picks: string[] = [];
  let escaped = 0;

  around.style.cssText =
    "position: fixed; inset: auto 16px 8px; display: grid; gap: 4px";
  field.id = "field";
  field.rows = 2;
  next.id = "next";
  next.textContent = "Next";
  list.setAttribute("for", "field");
  list.options = commands;

  const follow = () => {
    const found = /^\/(\S*)$/.exec(field.value.slice(0, field.selectionStart));

    if (!found) {
      list.close();

      return;
    }

    list.query = found[1] ?? "";
    list.show();
  };

  field.addEventListener("input", follow);
  field.addEventListener("keydown", (event) => {
    if (!["ArrowDown", "ArrowUp", "Enter", "Tab", "Escape"].includes(event.key))
      return;

    heard.push({ key: event.key, taken: event.defaultPrevented });
    document.body.dataset.heard = JSON.stringify(heard);
  });
  around.addEventListener("keydown", (event) => {
    if (event.key !== "Escape") return;

    escaped += 1;
    document.body.dataset.escaped = String(escaped);
  });
  list.addEventListener("select", (event) => {
    if (!(event instanceof CustomEvent)) return;

    picks.push(String(event.detail.value));
    document.body.dataset.picks = JSON.stringify(picks);
    field.value = `/${event.detail.value} `;
  });

  around.append(field, next, list);
  root.append(around);
  field.focus();
}
