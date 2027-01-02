/**
 * A tear model test for `gw-app-bar`'s folding in Chromium: the bar is
 * resized, its text grows, an action is hidden, the numbers that order the
 * folding change, and the app's own menu comes and goes. Nothing is clipped,
 * no more is folded than needed, the actions fold in order and are listed as
 * written, every marked action is in exactly one place, the bar settles, and a
 * popover opened from a folded action gives the focus back to the menu's
 * button. `mise run
 * test:browser app-bar` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "width"; readonly width: number }
  | { readonly op: "text"; readonly size: number }
  | { readonly op: "menu"; readonly own: boolean }
  // Gives the title a least width, then takes it away, which changes the
  // brand's least width and nothing of the width it asks for
  | { readonly op: "title" }
  | { readonly op: "hide"; readonly hidden: boolean }
  | { readonly op: "order"; readonly numbers: readonly string[] }
  | { readonly op: "choose" }
  | { readonly op: "close" };

interface Snap {
  /** Each set of folded actions since the last step, one a fit. */
  readonly frames: readonly string[];
  /** Controls past the bar or over their neighbor. */
  readonly clipped: readonly string[];
  /** Whether there was room for one more action than shows. */
  readonly spare: boolean;
  /** Marked actions in neither place, or in both. */
  readonly misplaced: readonly string[];
  /** Folded actions out of the fold order, or listed out of the written one. */
  readonly misordered: readonly string[];
  /** Where the focus went as a popover opened from the menu closed. */
  readonly returned: string;
  /** Errors, such as a `ResizeObserver` loop. */
  readonly errors: readonly string[];
}

const widths = Array.from({ length: 33 }, (_, index) => 260 + index * 20);

// What each action's data-overflow holds: none, numbers, equal numbers and
// what doesn't count as one
const numbers = [
  ["", "", ""],
  ["2", "1", ""],
  ["", "1", ""],
  ["1", "1", "2"],
  ["0", "x", "1.5"],
];

const page = browser<void, Act, string>({
  viewport: { width: 1000, height: 600 },
  act: (tab, action) =>
    tab.evaluate(
      (action) => window.gwAppBarAct?.(JSON.stringify(action)),
      action,
    ),
  observe: (tab) => tab.evaluate(() => window.gwAppBarSnap?.() ?? ""),
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap => JSON.parse(json);

const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  // Empty before the page is ready
  return json ? parseSnap(json) : undefined;
};

interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, null, { ui: typeof page }>({
  id: "app-bar",
  maxSteps: 12,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    ...widths.map((width) => step({ op: "width", width })),
    step({ op: "text", size: 100 }, 3),
    step({ op: "text", size: 130 }, 3),
    step({ op: "menu", own: true }, 3),
    step({ op: "menu", own: false }, 3),
    step({ op: "title" }, 6),
    step({ op: "hide", hidden: true }, 2),
    step({ op: "hide", hidden: false }, 2),
    ...numbers.map((each) => step({ op: "order", numbers: each }, 2)),
    step({ op: "choose" }, 8),
    step({ op: "close" }, 8),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const passed = snap.frames.filter(
      (folded, index) => folded !== snap.frames[index - 1],
    );

    assert(
      new Set(passed).size === passed.length,
      "settles",
      `what folded flipped: ${passed.map((each) => each || "none").join(", ")}`,
    );
    assert(
      snap.clipped.length === 0,
      "nothing-clipped",
      snap.clipped.join(", "),
    );
    assert(!snap.spare, "folds-no-more-than-needed", "there's room for more");
    assert(
      snap.misplaced.length === 0,
      "in-one-place",
      snap.misplaced.join(", "),
    );
    assert(
      snap.misordered.length === 0,
      "folds-in-order",
      snap.misordered.join(", "),
    );
    assert(
      snap.returned === "" || snap.returned === "menu",
      "focus-comes-back",
      `the focus went to ${snap.returned}`,
    );
    assert(snap.errors.length === 0, "no-errors", snap.errors.join(", "));
  },
});

/** Runs in the page: a chat's header, with its own menu in the brand. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-app-bar.js");
  await import("@timmo001/groundwork-ui/define/gw-button.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");

  // The spacing an app's theme sets, and a touch screen's hit areas
  const style = document.createElement("style");

  style.textContent = `:root { ${[1, 2, 3, 4, 5, 6, 8]
    .map((step) => `--gw-space-${step}: ${step * 0.25}rem;`)
    .join(" ")} --gw-target-min: 2.75rem; }
    #holder { inline-size: 700px; }
    #title { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    #start { display: flex; align-items: center; min-width: 0; }`;
  document.head.append(style);

  const errors: string[] = [];

  addEventListener("error", (event) => errors.push(event.message));

  // MDI's pencil, for the icons
  const icon =
    "M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z";

  const holder = document.createElement("div");

  holder.id = "holder";
  holder.innerHTML = `<gw-app-bar>
    <div slot="brand" id="start">
      <gw-button labels="hide" appearance="plain" label="Back" icon="${icon}">Back</gw-button>
      <span id="title">A chat with a long title</span>
      <gw-menu-button labels="hide" appearance="plain" label="Chat" icon="${icon}"></gw-menu-button>
    </div>
    <gw-button slot="actions" data-overflow appearance="plain" label="Just ask" icon="${icon}">Just ask</gw-button>
    <gw-button slot="actions" data-overflow labels="hide" appearance="plain" label="Theme" icon="${icon}">Theme</gw-button>
    <gw-button slot="actions" data-overflow labels="hide" appearance="plain" label="Sign out" icon="${icon}">Sign out</gw-button>
    <gw-button slot="end" labels="hide" appearance="plain" label="Panel" icon="${icon}">Panel</gw-button>
  </gw-app-bar>
  <gw-popover heading="Opened"><p>From an action.</p></gw-popover>`;
  root.append(holder);

  const bar = holder.querySelector("gw-app-bar");
  const chat = holder.querySelector("gw-menu-button");
  const popover = holder.querySelector("gw-popover");

  if (bar === null || chat === null || popover === null) return;

  const marked = [...bar.querySelectorAll("gw-button")].filter((control) =>
    control.hasAttribute("data-overflow"),
  );

  for (const control of marked) {
    control.addEventListener("click", () => popover.show(control));
  }

  bar.overflowMenu = chat;

  let frames: string[] = [];
  // Whether the last step closed a popover opened from the menu, and the
  // action it was opened for
  let closed = false;
  let chosen: (typeof marked)[number] | undefined;

  const folded = () =>
    marked.filter((control) => control.hasAttribute("data-gw-folded"));

  /** The actions that show or fold, the first to fold first. */
  const order = () => {
    const place = (control: Element) => {
      const value = control.getAttribute("data-overflow") ?? "";

      return /^[1-9]\d*$/.test(value) ? Number(value) : Number.MAX_SAFE_INTEGER;
    };

    return marked
      .filter((control) => !control.hidden)
      .reverse()
      .sort((a, b) => place(a) - place(b));
  };

  // Its records come once a fit is done with the attributes, before it paints
  new MutationObserver(() => {
    frames.push(
      folded()
        .map((control) => control.getAttribute("label"))
        .join("+"),
    );
  }).observe(bar, { subtree: true, attributeFilter: ["data-gw-folded"] });

  const more = () =>
    bar.shadowRoot?.querySelector("gw-menu-button") ?? undefined;

  const holding = () => (bar.overflowMenu === chat ? chat : more());

  const trigger = () => {
    const found = holding()?.shadowRoot?.querySelector(".trigger");

    return found instanceof HTMLElement ? found : undefined;
  };

  window.gwAppBarAct = (json: string) => {
    const action: Act = JSON.parse(json);

    frames = [];
    closed = false;

    if (action.op === "width") holder.style.inlineSize = `${action.width}px`;
    else if (action.op === "text") {
      document.documentElement.style.fontSize = `${action.size}%`;
    } else if (action.op === "menu") {
      bar.overflowMenu = action.own ? null : chat;
      chat.hidden = action.own;
    } else if (action.op === "title") {
      const title = holder.querySelector("span");

      if (title !== null) {
        title.style.minWidth = "6rem";
        bar.fit();
        title.style.minWidth = "";
      }
    } else if (action.op === "hide") {
      const theme = marked[1];

      if (theme !== undefined) theme.hidden = action.hidden;
    } else if (action.op === "order") {
      for (const [index, control] of marked.entries()) {
        control.setAttribute("data-overflow", action.numbers[index] ?? "");
      }
    } else if (action.op === "close") {
      closed = popover.open;
      popover.close();
    } else if (folded().length > 0 && !popover.open) {
      chosen = folded().find((control) => !control.hidden);
      trigger()?.click();
      const item = holding()?.shadowRoot?.querySelector('[part="item"]');

      if (item instanceof HTMLElement) item.click();
    }
  };

  /**
   * Where the focus is: `menu` when it's where it belongs, the menu's button,
   * or the action's own once it has unfolded.
   */
  const focused = () => {
    let active = document.activeElement;

    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement;
    }

    const belongs =
      chosen === undefined || folded().includes(chosen)
        ? trigger()
        : chosen.shadowRoot?.querySelector("button");

    return active === belongs ? "menu" : (active?.localName ?? "nowhere");
  };

  window.gwAppBarSnap = () => {
    const box = holder.getBoundingClientRect();
    const own = more();
    const title = holder.querySelector("#title");
    const actions = bar.shadowRoot?.querySelector(".actions");

    if (own === undefined || !title || !actions) return null;

    const out = folded();

    const shown = [
      ...holder.querySelectorAll(
        "#start > :not(#title), gw-app-bar > [slot]:not(#start)",
      ),
      own,
    ]
      .flatMap((control) => {
        const rect = (
          control.shadowRoot?.querySelector("button") ?? control
        ).getBoundingClientRect();

        return rect.width === 0 || out.some((each) => each === control)
          ? []
          : [
              {
                name: control.getAttribute("label") ?? control.localName,
                slot: control === own ? "more" : control.slot,
                rect,
              },
            ];
      })
      .sort((a, b) => a.rect.left - b.rect.left);

    // Too narrow for even the controls that never fold
    const full = out.length === marked.length && box.width < 360;

    const clipped = full
      ? []
      : shown.flatMap(({ name, rect }, index) => {
          const next = shown[index + 1];

          return rect.left < box.left - 1 ||
            rect.right > box.right + 1 ||
            (next !== undefined && next.rect.left < rect.right - 1)
            ? [name]
            : [];
        });

    // The room the row could still give: the title's, and what's before the
    // first action
    const first = shown.find(
      ({ slot }) => slot === "actions" || slot === "more" || slot === "end",
    );

    const room =
      title.getBoundingClientRect().width +
      (first === undefined
        ? 0
        : first.rect.left - actions.getBoundingClientRect().left);

    // The folded action that would come back first
    const due = order().filter((control) => out.includes(control));
    const next = due.at(-1)?.getBoundingClientRect().width ?? 0;
    const gap = Number.parseFloat(getComputedStyle(actions).columnGap) || 0;

    const freed =
      out.length === 1 && !own.hidden
        ? own.getBoundingClientRect().width + gap
        : 0;

    const listed = [
      ...(holding()?.shadowRoot?.querySelectorAll('[part="item-label"]') ?? []),
    ].map((item) => item.textContent);

    const misplaced = marked.flatMap((control) => {
      const label = control.getAttribute("label") ?? "";

      const places =
        Number(!out.includes(control)) + Number(listed.includes(label));

      return places === (control.hidden ? Number(!out.includes(control)) : 1)
        ? []
        : [label];
    });

    const written = marked.flatMap((control) =>
      due.includes(control) ? [control.getAttribute("label")] : [],
    );

    const misordered = [
      ...(order()
        .slice(0, due.length)
        .every((control) => due.includes(control))
        ? []
        : [`folded ${written.join("+")}`]),
      ...(written.join() === listed.join()
        ? []
        : [`listed ${listed.join("+")}`]),
    ];

    return JSON.stringify({
      frames,
      clipped,
      spare: out.length > 0 && room > next + gap - freed + 1.5,
      misplaced,
      misordered,
      returned: closed ? focused() : "",
      errors,
    } satisfies Snap);
  };
}

declare global {
  interface Window {
    gwAppBarAct?: (action: string) => void;
    gwAppBarSnap?: () => string | null;
  }
}
