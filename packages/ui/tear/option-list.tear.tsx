/**
 * A tear model test for `gw-option-list` in Chromium: typing a search,
 * moving with the keys, folding and unfolding a tree with Left and Right,
 * picking with Enter, resetting it with `wrap` or `no-initial-active` on, and
 * reaching it by Tab with no search field, where it's one stop with a ring.
 * The active option is always a drawn row that says it's active, and Enter
 * picks the one that was showing as active, or nothing when none was. Rows
 * never overlap or spill, also at 200% text, a key that moves leaves the
 * active one wholly in view, and
 * with `no-initial-active` a reset leaves none active. `mise run test` runs
 * it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { OptionItem } from "../src/gw-option-list.js";
import { flattenOptions } from "../src/option-tree.js";

type Act =
  | { readonly op: "type"; readonly text: string }
  | { readonly op: "key"; readonly key: string }
  /** Tabs to it with no search field, out and back, then presses `key`. */
  | { readonly op: "tab"; readonly key: string }
  /** The app swaps in the first `count` options, as async results arriving do. */
  | { readonly op: "options"; readonly count: number }
  /** The person changes their text size, to `percent` of the default. */
  | { readonly op: "text"; readonly percent: number }
  /** The app sets how it behaves, then shows it again. */
  | {
      readonly op: "reset";
      readonly wrap: boolean;
      readonly noInitialActive: boolean;
    };

interface Snap {
  readonly query: string;
  /** What `aria-activedescendant` names, on the field and on the list. */
  readonly fieldActive: string | null;
  readonly listActive: string | null;
  /** The named row, when it's drawn: whether it says it's active, and its label. */
  readonly row: {
    readonly active: boolean;
    readonly label: string;
    /** Whether all of it shows in the list. */
    readonly inView: boolean;
  } | null;
  /** The label of the first drawn row another one covers. */
  readonly overlap: string | null;
  /** Every pick so far, by value. */
  readonly picks: readonly string[];
  /** Where Tab, Tab and Shift+Tab left the focus, the last time it was tried. */
  readonly stops: string | null;
}

/** What showed as active before each step, how many picks there were, and what the step was. */
interface State {
  before: string | null;
  picks: number;
  enter: boolean;
  /** Whether it was a key that moves the active option. */
  moved: boolean;
  /** Whether it was a reset with `no-initial-active`. */
  cleared: boolean;
  /** Whether it was reached by Tab. */
  tabbed: boolean;
}

const movingKeys = new Set([
  "ArrowDown",
  "ArrowUp",
  "PageDown",
  "PageUp",
  "End",
]);

const rooms = ["Kitchen", "Hall", "Office", "Garage", "Garden", "Attic"];

/** Thirty options in groups, some described, some disabled, one pinned and a foldable tree. */
export const options: OptionItem[] = [
  { value: "all", label: "All cameras", pinned: true },
  ...rooms.flatMap((room, index) =>
    ["door", "window", "corner", "ceiling", "floor"]
      .slice(0, index % 2 === 0 ? 5 : 4)
      .map((spot, at) => ({
        value: `${room.toLowerCase()}-${spot}`,
        label:
          at === 0
            ? `${room} ${spot}, with a long name that wraps onto a second line`
            : `${room} ${spot}`,
        group: room,
        ...(index === 1 && { groupMark: {} }),
        ...(at === 1 && { description: `Looks at the ${room.toLowerCase()}` }),
        ...(at === 3 && index === 2 && { disabled: true }),
      })),
  ),
  {
    value: "outside",
    label: "Outside",
    group: "Outside",
    children: [
      { value: "outside-drive", label: "Outside drive" },
      {
        value: "outside-gate",
        label: "Outside gate",
        description: "Looks at the gate",
        children: [{ value: "outside-bell", label: "Outside bell" }],
      },
    ],
  },
];

/** Every option, nested ones too, to look the active one up by its label. */
const everyOption = flattenOptions(options);

const list = browser<void, Act, string>({
  viewport: { width: 480, height: 420 },
  act: async (page, action) => {
    if (action.op === "options") {
      await page.evaluate(
        (shown) =>
          document
            .querySelector("gw-option-list")
            ?.setAttribute("options", JSON.stringify(shown)),
        options.slice(0, action.count),
      );

      return;
    }

    if (action.op === "text") {
      await page.evaluate(async (percent) => {
        document.documentElement.style.fontSize = `${percent}%`;

        // The list hears of it in the next resize observations, and places
        // its rows in a frame tear runs after this returns
        await new Promise<void>((resolve) => {
          const seen = new ResizeObserver(() => {
            seen.disconnect();
            resolve();
          });

          seen.observe(document.body);
        });
      }, action.percent);

      return;
    }

    if (action.op === "reset") {
      await page.evaluate(async ({ wrap, noInitialActive }) => {
        const element = document.querySelector("gw-option-list");

        if (element === null) return;

        element.wrap = wrap;
        element.noInitialActive = noInitialActive;
        await element.updateComplete;
        element.reset();
      }, action);

      return;
    }

    if (action.op === "tab") {
      await page.evaluate(async () => {
        const element = document.querySelector("gw-option-list");

        if (element === null) return;

        element.search = false;
        await element.updateComplete;
        document.querySelector("button")?.focus();
      });

      const stops: string[] = [];

      for (const key of ["Tab", "Tab", "Shift+Tab"]) {
        await page.keyboard.press(key);
        stops.push(
          await page.evaluate(() => {
            const inside =
              document.querySelector("gw-option-list")?.shadowRoot
                ?.activeElement;

            if (!inside) return document.activeElement?.id ?? "";

            const ring = getComputedStyle(inside).outlineStyle !== "none";

            return `${inside.getAttribute("part")}${ring ? " ringed" : ""}`;
          }),
        );
      }

      await page.keyboard.press(action.key);
      await page.evaluate(async (seen) => {
        const element = document.querySelector("gw-option-list");

        if (element === null) return;

        element.setAttribute("data-stops", seen);
        element.search = true;
        await element.updateComplete;
      }, stops.join(", "));

      return;
    }

    await page.locator("gw-option-list input").focus();

    if (action.op === "type") await page.keyboard.type(action.text);
    else await page.keyboard.press(action.key);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const element = document.querySelector("gw-option-list");
      const root = element?.shadowRoot;
      const input = root?.querySelector("input");
      const listbox = root?.querySelector("[part=listbox]");
      const fieldActive = input?.getAttribute("aria-activedescendant") ?? null;

      const row =
        fieldActive === null ? null : root?.getElementById(fieldActive);

      const box = listbox?.getBoundingClientRect();
      const rect = row?.getBoundingClientRect();

      const drawn = [...(root?.querySelectorAll(".row") ?? [])];

      const covered = drawn.find((item, index) => {
        const next = drawn[index + 1];
        const own = item.getBoundingClientRect();

        // What's in a row stays within it, and rows stay clear of each other
        return (
          [...item.children].some((child) => {
            const box = child.getBoundingClientRect();

            return box.top < own.top - 1 || box.bottom > own.bottom + 1;
          }) ||
          (next !== undefined &&
            own.bottom > next.getBoundingClientRect().top + 1)
        );
      });

      return JSON.stringify({
        query: input?.value ?? "",
        fieldActive,
        listActive: listbox?.getAttribute("aria-activedescendant") ?? null,
        row:
          row === null || row === undefined
            ? null
            : {
                active: row.hasAttribute("data-active"),
                label: row.querySelector("[part=label]")?.textContent ?? "",
                inView:
                  box !== undefined &&
                  rect !== undefined &&
                  rect.top >= box.top - 1 &&
                  rect.bottom <= box.bottom + 1,
              },
        overlap: covered?.textContent ?? null,
        picks: JSON.parse(element?.getAttribute("data-picks") ?? "[]"),
        stops: element?.getAttribute("data-stops") ?? null,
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

export default test<Step, State, { ui: typeof list }>({
  id: "option-list",
  maxSteps: 14,
  hosts: { ui: list },
  state: () => ({
    before: null,
    picks: 0,
    enter: false,
    moved: false,
    cleared: false,
    tabbed: false,
  }),
  choices: (): Choice<Step>[] => [
    ...["ka", "g", "o", "door", "out", "z"].map((text) =>
      step({ op: "type", text }),
    ),
    ...[
      "Backspace",
      "ArrowDown",
      "ArrowUp",
      "ArrowLeft",
      "ArrowRight",
      "PageDown",
      "PageUp",
      "End",
      "Enter",
    ].map((key) => step({ op: "key", key }, key === "Enter" ? 2 : 3)),
    ...["ArrowDown", "Home", "End", "Enter"].map((key) =>
      step({ op: "tab", key }),
    ),
    ...[100, 200].map((percent) => step({ op: "text", percent })),
    ...[3, 12, options.length].map((count) => step({ op: "options", count })),
    ...[false, true].flatMap((wrap) =>
      [false, true].map((noInitialActive) =>
        step({ op: "reset", wrap, noInitialActive }),
      ),
    ),
  ],
  act(w, { ui }) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    w.state.before = snap?.row?.label ?? null;
    w.state.picks = snap?.picks.length ?? 0;
    w.state.tabbed = ui.op === "tab";
    w.state.enter = "key" in ui && ui.key === "Enter";
    w.state.moved =
      (ui.op === "key" && movingKeys.has(ui.key)) ||
      (ui.op === "tab" && ui.key !== "Enter");
    w.state.cleared = ui.op === "reset" && ui.noInitialActive;
    w.hosts.ui.send(ui);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      !w.state.tabbed || snap.stops === "listbox ringed, after, listbox ringed",
      "one-tab-stop",
      `Tab, Tab, Shift+Tab went to ${snap.stops}`,
    );

    if (!w.state.enter) return;

    const { picks } = snap;
    const picked = picks.length > w.state.picks ? picks.at(-1) : undefined;

    const active = everyOption.find(
      (option) => option.label === w.state.before,
    );

    // Enter picks the active option, or nothing when it's disabled or none is
    assert(
      picked === undefined
        ? active === undefined || active.disabled === true
        : active?.value === picked,
      "enter-picks-active",
      `Enter picked ${picked ?? "nothing"} while ${w.state.before} showed as active`,
    );
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.fieldActive === snap.listActive,
      "same-active",
      `the field names ${snap.fieldActive} and the list ${snap.listActive}`,
    );

    if (snap.fieldActive !== null) {
      assert(
        snap.row !== null,
        "active-drawn",
        `${snap.fieldActive} isn't drawn`,
      );
      assert(
        snap.row?.active === true,
        "active-marked",
        `${snap.fieldActive} isn't marked active`,
      );
    }

    assert(
      snap.overlap === null,
      "rows-stack",
      `${snap.overlap} is covered by the row after it`,
    );
    assert(
      !w.state.moved || snap.row?.inView !== false,
      "moved-in-view",
      `${snap.row?.label} moved to without all of it in view`,
    );
    assert(
      !w.state.cleared || snap.fieldActive === null,
      "none-after-reset",
      `${snap.row?.label} is active right after a reset`,
    );
  },
});

/**
 * Runs in the page: one searchable list between two buttons, keeping each
 * pick in `data-picks`.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-option-list.js");

  const picks: string[] = [];
  const element = document.createElement("gw-option-list");

  element.setAttribute("search", "");
  element.setAttribute("foldable", "");
  element.setAttribute("focus-search", "always");
  element.setAttribute("options", JSON.stringify(options));
  element.style.height = "400px";
  // Narrow, so the long labels wrap
  element.style.width = "260px";
  // Short enough to keep its height with the search field or without
  element.style.setProperty("--gw-option-list-height", "270px");
  // No theme on this page, and the ring takes its size and color from one
  element.style.setProperty("--gw-focus-width", "2px");
  element.style.setProperty("--gw-color-focus", "blue");
  element.addEventListener("pick", (event) => {
    if (event instanceof CustomEvent) {
      picks.push(String(event.detail.value));
      element.setAttribute("data-picks", JSON.stringify(picks));
    }
  });

  const button = (id: string) => {
    const made = document.createElement("button");

    made.id = id;
    made.textContent = id;

    return made;
  };

  root.append(button("before"), element, button("after"));
}
