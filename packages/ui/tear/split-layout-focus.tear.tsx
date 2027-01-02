/**
 * A tear browser suite for `gw-split-layout`'s set cases: Esc from a
 * `list-alone` list with an overlay open, with `before-focus`'s `focusOn()`
 * or with `ask-before-back`, where `focusOn()` leads, which scrollers come
 * back, and `size` set along with `stacked`. Each scenario runs in steps, so
 * frames pass between them.
 * `mise run test:browser split-layout-focus` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { GwSplitLayout } from "../src/gw-split-layout.js";

interface Stage {
  /** What the last `expect` got wrong. */
  failure: string;
  /** `before-focus` events, and unhandled rejections. */
  fired: number;
  unhandled: number;
  resolve: (element: HTMLElement | null) => void;
  make(
    attributes: Readonly<Record<string, string>>,
    list?: readonly HTMLElement[],
    detail?: readonly HTMLElement[],
    prepare?: (layout: GwSplitLayout) => void,
  ): Promise<GwSplitLayout>;
  layout(): GwSplitLayout;
  button(id: string): HTMLButtonElement;
  rows(count: number): HTMLButtonElement[];
  byId(id: string): HTMLElement;
  pane(): Element;
  show(page: "list" | "detail"): Promise<void>;
  back(): Promise<void>;
  /** Names `find` as where focus goes back to. */
  name(find: () => HTMLElement | null | Promise<HTMLElement | null>): void;
  later(): Promise<HTMLElement | null>;
  focused(): string;
  expect(actual: Seen, wanted: Seen): void;
}

/** What a scenario reads off the page, and what it should read. */
type Seen = Readonly<
  Record<
    string,
    string | number | boolean | undefined | (string | number | undefined)[]
  >
>;

declare global {
  interface Window {
    split: Stage;
  }
}

type Step = "Escape" | (() => void | Promise<void>);

const rejecting = (kind: "reject" | "throw"): readonly Step[] => [
  kind === "reject"
    ? async () => {
        const { split } = window;

        await split.make({}, [split.button("row-5")]);
        split.name(() => Promise.reject(new Error("boom")));
        split.byId("row-5").focus();
        await split.show("detail");
        await split.back();
      }
    : async () => {
        const { split } = window;

        await split.make({}, [split.button("row-5")]);
        split.name(() => {
          throw new Error("boom");
        });
        split.byId("row-5").focus();
        await split.show("detail");
        await split.back();
      },
  () => {
    const { split } = window;

    split.expect(
      { unhandled: split.unhandled, focused: split.focused() },
      { unhandled: 0, focused: "row-5" },
    );
  },
];

const scripts = {
  "esc-empty-menu": [
    async () => {
      const menu = document.createElement("gw-menu-button");

      menu.label = "Actions";
      menu.items = [{ value: "off", label: "Off", disabled: true }];
      await window.split.make({ page: "detail" }, [menu]);
      await menu.updateComplete;

      const trigger = menu.shadowRoot?.querySelector("[part=trigger]");

      if (trigger instanceof HTMLElement) {
        trigger.focus();
        trigger.click();
      }
    },
    "Escape",
    () => {
      const menu = document.querySelector("gw-menu-button");
      const open = menu?.shadowRoot?.querySelector(":popover-open") !== null;

      window.split.expect(
        { page: window.split.layout().page, open },
        { page: "detail", open: false },
      );
    },
    "Escape",
    () => {
      window.split.expect(
        { page: window.split.layout().page },
        { page: "list" },
      );
    },
  ],
  "esc-detail-popover": [
    async () => {
      const { split } = window;
      const popover = document.createElement("gw-popover");

      await split.make(
        { page: "detail" },
        [split.button("in-list")],
        [popover],
      );
      await popover.updateComplete;
      popover.show();
    },
    () => window.split.byId("in-list").focus(),
    "Escape",
    () => {
      const popover = document.querySelector("gw-popover");

      window.split.expect(
        { page: window.split.layout().page, open: popover?.open },
        { page: "detail", open: false },
      );
      window.split.byId("in-list").focus();
    },
    "Escape",
    () => {
      window.split.expect(
        { page: window.split.layout().page },
        { page: "list" },
      );
    },
  ],
  "esc-list-stays": [
    async () => {
      const { split } = window;

      await split.make({}, split.rows(40));
      await split.show("detail");
      split.name(() => split.byId("row-0"));
      split.pane().scrollTop = 600;
      split.byId("row-20").focus({ preventScroll: true });
      split.fired = 0;
    },
    "Escape",
    () => {
      const { split } = window;

      split.expect(
        {
          page: split.layout().page,
          fired: split.fired,
          focused: split.focused(),
          scroll: split.pane().scrollTop,
        },
        { page: "list", fired: 0, focused: "row-20", scroll: 600 },
      );
    },
  ],
  "esc-list-asks": [
    async () => {
      const { split } = window;

      const layout = await split.make(
        { page: "detail", "ask-before-back": "" },
        [split.button("in-list")],
      );

      layout.dirty = true;
      split.byId("in-list").focus();
    },
    "Escape",
    () => {
      const keep = window.split
        .layout()
        .shadowRoot?.querySelector("[part=discard-keep]");

      if (keep instanceof HTMLElement) keep.click();
    },
    // Keeping the edits forgets that Esc came from the list
    async () => {
      const { split } = window;

      split.layout().dirty = false;
      await split.back();
      split.expect(
        { page: split.layout().page, fired: split.fired },
        { page: "list", fired: 1 },
      );
    },
  ],
  "focus-on-link": [
    async () => {
      const { split } = window;

      await split.make({ page: "detail" }, split.rows(30));
      split.name(() => split.byId("row-20"));
      await split.back();
      split.expect({ focused: split.focused() }, { focused: "row-20" });
    },
  ],
  "focus-on-unusable": [
    async () => {
      const { split } = window;
      const hidden = split.button("hidden");
      const gone = split.button("gone");
      let target = hidden;
      const focused: string[] = [];

      hidden.hidden = true;
      await split.make({}, [split.button("row-5"), hidden]);
      split.name(() => target);

      for (const next of [hidden, gone]) {
        target = next;
        split.byId("row-5").focus();
        await split.show("detail");
        await split.back();
        focused.push(split.focused());
      }

      split.expect({ focused }, { focused: ["row-5", "row-5"] });
    },
  ],
  "focus-on-later": [
    async () => {
      const { split } = window;

      await split.make({}, [split.button("row-5"), split.button("row-20")]);
      split.name(() => split.later());
      split.byId("row-5").focus();
      await split.show("detail");
      await split.back();

      const held = split.layout().shadowRoot?.activeElement === split.pane();

      split.resolve(split.byId("row-20"));
      await Promise.resolve();
      await Promise.resolve();
      split.expect(
        { held, focused: split.focused() },
        { held: true, focused: "row-20" },
      );
    },
  ],
  "focus-on-moved-away": [
    async () => {
      const { split } = window;
      const outside = split.button("outside");

      await split.make({ page: "detail" }, [split.button("row-20")]);
      split.layout().before(outside);
      split.name(() => split.later());
      await split.back();
      outside.focus();
      split.resolve(split.byId("row-20"));
      await Promise.resolve();
      await Promise.resolve();
      split.expect({ focused: split.focused() }, { focused: "outside" });
    },
  ],
  "focus-on-rejects": rejecting("reject"),
  "focus-on-throws": rejecting("throw"),
  "inner-scroll": [
    async () => {
      const { split } = window;

      // Narrowing clamps the first, whose height follows its width, and
      // rewraps the second
      const scroller = (id: string, content: string) => {
        const element = document.createElement("div");

        element.id = id;
        element.style.cssText = "block-size: 100px; overflow: auto;";
        element.innerHTML = content;

        return element;
      };

      await split.make({ "list-width": "320px" }, [
        scroller("clamped", '<div style="aspect-ratio: 2 / 1"></div>'),
        scroller("wrapped", `<p>${"Some words to wrap. ".repeat(40)}</p>`),
        scroller("log", '<div style="block-size: 1000px"></div>'),
      ]);
      split.byId("clamped").scrollTop = 300;
      split.byId("wrapped").scrollTop = 40;
      split.byId("log").scrollTop = 200;
      await split.show("detail");
    },
    () => {
      window.split.byId("log").scrollTop = 600;
    },
    () => window.split.back(),
    () => {
      const { split } = window;

      split.expect(
        {
          clamped: split.byId("clamped").scrollTop,
          wrapped: split.byId("wrapped").scrollTop,
          log: split.byId("log").scrollTop,
        },
        { clamped: 300, wrapped: 40, log: 600 },
      );
    },
  ],
  "stacked-size": [
    async () => {
      const { split } = window;
      const key = "split-layout-focus";
      const sizes: (number | undefined)[] = [];

      localStorage.setItem(
        key,
        JSON.stringify({ list: { width: 380, height: 260 } }),
      );

      // Unset before the first render, it still takes the kept size
      const layout = await split.make(
        { "storage-key": key },
        [],
        [],
        (made) => {
          made.size = undefined;
        },
      );

      const set = async (stacked: boolean, size?: { size?: number }) => {
        layout.stacked = stacked;

        if (size !== undefined) layout.size = size.size;

        await layout.updateComplete;
        sizes.push(layout.size);
      };

      sizes.push(layout.size);
      await set(true);
      await set(false);
      await set(true, { size: 380 });
      await set(false, { size: undefined });
      await set(true, { size: undefined });
      localStorage.removeItem(key);
      split.expect(
        { sizes },
        { sizes: [380, 260, 380, 380, undefined, undefined] },
      );
    },
  ],
} satisfies Record<string, readonly Step[]>;

const scenarios = new Map<string, readonly Step[]>(Object.entries(scripts));

interface Act {
  readonly scenario: string;
  readonly at: number;
}

const page = browser<void, Act, string>({
  viewport: { width: 1200, height: 800 },
  act: async (tab, { scenario, at }) => {
    const step = scenarios.get(scenario)?.[at];

    if (step === "Escape") await tab.keyboard.press(step);
    else if (step !== undefined) await tab.evaluate(step);
  },
  observe: (tab) => tab.evaluate(() => JSON.stringify(window.split.failure)),
});

interface Step_ {
  readonly ui: Act;
}

interface State {
  done: string[];
  next: Act | null;
}

export default test<Step_, State, { ui: typeof page }>({
  id: "split-layout-focus",
  maxSteps: [...scenarios.values()].flat().length,
  hosts: { ui: page },
  state: () => ({ done: [], next: null }),
  choices: (w): Choice<Step_>[] => {
    const { done, next } = w.state;

    if (next !== null) return [choice<Step_>({ ui: next })];

    return [...scenarios.keys()].flatMap((scenario) =>
      done.includes(scenario)
        ? []
        : [choice<Step_>({ ui: { scenario, at: 0 } })],
    );
  },
  act(w, { ui }) {
    const last = ui.at + 1 >= (scenarios.get(ui.scenario)?.length ?? 0);

    w.state.next = last ? null : { scenario: ui.scenario, at: ui.at + 1 };

    if (last) w.state.done.push(ui.scenario);

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snapshot: string | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    const failure: string =
      snapshot === null ? "" : (JSON.parse(snapshot) ?? "");

    assert(failure === "", "split-layout-focus", failure);
  },
});

/** Runs in the page: what every scenario builds and reads with. */
export async function mount(root: HTMLElement) {
  await import("@timmo001/groundwork-ui/define/gw-split-layout.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");
  await import("@timmo001/groundwork-ui/define/gw-menu-button.js");

  const split: Stage = {
    failure: "",
    fired: 0,
    unhandled: 0,
    resolve: () => undefined,
    async make(attributes, list = [], detail = [], prepare) {
      const layout = document.createElement("gw-split-layout");

      layout.setAttribute("list-alone", "");
      layout.setAttribute("below", "0");
      layout.style.cssText =
        "display: block; inline-size: 1000px; block-size: 300px;";

      for (const [name, value] of Object.entries(attributes)) {
        layout.setAttribute(name, value);
      }

      for (const [slot, content] of [
        ["list", list],
        ["detail", detail],
      ] as const) {
        const pane = document.createElement("div");

        pane.slot = slot;
        pane.append(...content);
        layout.append(pane);
      }

      split.failure = "";
      split.unhandled = 0;
      prepare?.(layout);
      root.replaceChildren(layout);
      await layout.updateComplete;
      layout.addEventListener("before-focus", () => {
        split.fired += 1;
      });
      split.fired = 0;

      return layout;
    },
    layout() {
      const layout = document.querySelector("gw-split-layout");

      if (layout === null) throw new Error("no layout");

      return layout;
    },
    button(id) {
      const button = document.createElement("button");

      button.id = id;
      button.textContent = id;

      return button;
    },
    rows(count) {
      return Array.from({ length: count }, (_, row) => {
        const button = split.button(`row-${row}`);

        button.style.cssText = "display: block; block-size: 40px;";

        return button;
      });
    },
    byId(id) {
      const element = document.querySelector(`#${id}`);

      if (!(element instanceof HTMLElement)) throw new Error(`no ${id}`);

      return element;
    },
    pane() {
      const pane = split.layout().shadowRoot?.querySelector("[part=list]");

      if (pane == null) throw new Error("no list pane");

      return pane;
    },
    async show(shown) {
      split.layout().page = shown;
      await split.layout().updateComplete;
    },
    async back() {
      split.layout().back();
      await split.layout().updateComplete;
    },
    name(find) {
      split.layout().addEventListener("before-focus", (event) => {
        if (event instanceof CustomEvent && event.detail.page === "list") {
          event.detail.focusOn(find);
        }
      });
    },
    later() {
      return new Promise((resolve) => {
        split.resolve = resolve;
      });
    },
    focused() {
      return document.activeElement?.id ?? "";
    },
    expect(actual, wanted) {
      const got = JSON.stringify(actual);
      const want = JSON.stringify(wanted);

      if (got !== want) split.failure = `${got}, not ${want}`;
    },
  };

  window.split = split;
  window.addEventListener("unhandledrejection", () => {
    split.unhandled += 1;
  });
}
