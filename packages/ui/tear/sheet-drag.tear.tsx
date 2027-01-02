/**
 * A tear model test for swiping and sizing a bottom sheet in Chromium:
 * fingers drag `gw-sheet`s from their rows, bar, a slider and a
 * `data-swipe-lock` box, quickly and slowly. A swipe past the smallest size
 * closes it, or asks once it's edited, a `gw-dialog` too; a drag that grows
 * it carries on into its content and back; a slider and a locked box are
 * left alone; `resize="none"` has one size; and a side sheet and a popover
 * that isn't a sheet have no bar. With `open-at="largest"` a sheet opens at
 * its largest, with half still a size, and one that opened short takes its
 * largest as content arrives. Changing `open-at` moves an open sheet that's
 * still where it opened, and no other. A swipe a stalled page hears little of
 * still counts whole, and a still finger never swipes. The touches are made in
 * the page, so the browser's own scrolling isn't part of it.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Id =
  | "long"
  | "note"
  | "fixed"
  | "side"
  | "dialog"
  | "anchored"
  | "tall"
  | "late"
  | "scrolled"
  | "popover";

type From = "rows" | "bar" | "slider" | "lock";

type Act =
  | { readonly op: "open"; readonly id: Id }
  | { readonly op: "edit" }
  /** Rows arrive in the sheet that opened short. */
  | { readonly op: "fill" }
  /** Scrolls the inner scroller to a middle offset or its very end. */
  | { readonly op: "scroll"; readonly to: "mid" | "end" }
  /** Toggles `back` on the open sheet or popover, triggering a re-measure. */
  | { readonly op: "back" }
  /** `open-at` changes while it's open, with rows arriving in the same tick. */
  | {
      readonly op: "open-at";
      readonly value: "half" | "largest";
      readonly fill?: boolean;
    }
  | {
      readonly op: "drag";
      readonly from: From;
      /** How far the finger goes, down positive. */
      readonly by: number;
      /** Let go while moving, rather than after resting. */
      readonly quick: boolean;
      /** Then how far it comes back, before letting go at rest. */
      readonly back?: number;
      /** The touches a stalled page hears, rather than five even moves. */
      readonly stall?: Stall;
    };

/**
 * One move late in the swipe; early moves then the lift, far off after a long
 * gap; only the lift, of a finger or a mouse; a flick that rests before
 * lifting; and a still finger whose `clientY` jumps as a keyboard scrolls the
 * visual viewport.
 */
type Stall =
  "one-move" | "early-moves" | "lift" | "mouse-lift" | "rested" | "jump";

interface Snap {
  /** The sheet that's open, if one is. */
  readonly id: Id | null;
  readonly asking: boolean;
  readonly height: number;
  readonly scroll: number;
  readonly innerTop: number;
  readonly innerLeft: number;
  readonly bar: boolean;
  /** Whether the last lift was kept from the browser, which may make it a tap. */
  readonly held: boolean;
}

/** The snapshot before this step and the step, so a change shows in `check`. */
interface State {
  prev: Snap | null;
  last: Act | null;
  edited: boolean;
  /** The size the open sheet opens at, as `open-at` has it now. */
  opens: number;
  /** Whether a drag has left it at that size, or none has moved it. */
  following: boolean;
}

// The sheet's sizes at this viewport: a quarter, half and 90%
const smallest = 211;
const half = 422;
const largest = 760;

const page = browser<void, Act, string>({
  viewport: { width: 390, height: 844 },
  act: async (tab, action) => {
    await tab.evaluate((action) => {
      const sheets = [
        ...document.querySelectorAll("gw-sheet"),
        ...document.querySelectorAll("gw-dialog"),
        ...document.querySelectorAll("gw-popover"),
      ];

      if (action.op === "open") {
        for (const sheet of sheets) sheet.close();

        for (const row of document.querySelectorAll("[data-late]")) {
          row.remove();
        }

        // Back to what each started with
        document.getElementById("long")?.removeAttribute("open-at");

        for (const id of ["tall", "late"]) {
          document.getElementById(id)?.setAttribute("open-at", "largest");
        }

        for (const id of ["scrolled", "popover"]) {
          document.getElementById(id)?.removeAttribute("back");
        }

        sheets.find((sheet) => sheet.id === action.id)?.show();

        return;
      }

      const sheet = sheets.find((each) =>
        each.shadowRoot?.querySelector(":popover-open, dialog[open]"),
      );

      if (action.op === "open-at") {
        sheet?.setAttribute("open-at", action.value);
      }

      if (action.op === "fill" || (action.op === "open-at" && action.fill)) {
        for (let i = 1; i <= 40; i++) {
          const row = document.createElement("div");

          row.dataset.late = "";
          row.textContent = `Late row ${i}`;
          row.style.cssText = "flex: none; height: 48px";
          sheet?.append(row);
        }
      } else if (action.op === "scroll") {
        const scroller = sheet?.querySelector("[data-scroller]");

        if (scroller instanceof HTMLElement) {
          scroller.scrollTo({
            top: action.to === "end" ? scroller.scrollHeight : 48,
            left: action.to === "end" ? scroller.scrollWidth : 30,
            behavior: "instant",
          });
        }
      } else if (action.op === "back") {
        sheet?.toggleAttribute("back");
      } else if (action.op === "edit") {
        sheet
          ?.querySelector("input")
          ?.dispatchEvent(new Event("input", { bubbles: true }));
      } else if (action.op === "drag") {
        const target =
          action.from === "bar"
            ? sheet?.shadowRoot?.querySelector('[part="header"]')
            : sheet?.querySelector(`[data-from="${action.from}"]`);

        if (!target) return;

        const x = 100;
        const from = action.by > 0 ? 300 : 700;
        // Past the slack, where it starts following
        const began = from + Math.sign(action.by) * 10;
        const now = performance.now();

        // With its own time, since tear holds the clock while this runs
        const at = (event: Event, after: number) => {
          Object.defineProperty(event, "timeStamp", { value: now + after });
          target.dispatchEvent(event);
        };

        const send = (type: string, y: number, after: number) => {
          const touch = new Touch({
            identifier: 1,
            target,
            clientX: x,
            clientY: y,
          });

          const event = new TouchEvent(type, {
            bubbles: true,
            composed: true,
            cancelable: true,
            touches: type === "touchend" ? [] : [touch],
            changedTouches: [touch],
          });

          at(event, after);
          document.body.toggleAttribute("data-held", event.defaultPrevented);
        };

        const click = (type: string, y: number, after: number) =>
          at(
            new PointerEvent(type, {
              bubbles: true,
              composed: true,
              cancelable: true,
              pointerId: 1,
              pointerType: "mouse",
              button: 0,
              buttons: type === "pointerdown" ? 1 : 0,
              clientX: x,
              clientY: y,
            }),
            after,
          );

        if (action.stall === "mouse-lift") {
          click("pointerdown", from, 0);
          click("pointerup", from + action.by, 230);

          return;
        }

        send("touchstart", from, 0);

        if (action.stall === "one-move") {
          send("touchmove", from + 400, 120);
          send("touchend", from + action.by, 230);
        } else if (action.stall === "early-moves") {
          send("touchmove", from + 20, 16);
          send("touchmove", from + 100, 60);
          send("touchend", from + action.by, 230);
        } else if (action.stall === "lift") {
          send("touchend", from + action.by, 230);
        } else if (action.stall === "rested") {
          send("touchmove", from + 10, 4);
          send("touchmove", from + action.by - 2, 20);
          // Two pixels off, and soon enough that the whole flick looks quick
          send("touchend", from + action.by, 150);
        } else if (action.stall === "jump") {
          const view = window.visualViewport;

          Object.defineProperty(view, "offsetTop", {
            configurable: true,
            get: () => 175,
          });
          send("touchmove", from + 175, 60);
          send("touchend", from + 175, 120);
          Reflect.deleteProperty(view ?? {}, "offsetTop");
        } else {
          send("touchmove", began, 16);

          for (let i = 1; i <= 4; i++) {
            send("touchmove", began + (action.by * i) / 4, 16 + 16 * i);
          }

          const end = began + action.by + (action.back ?? 0);

          if (action.back !== undefined) {
            send("touchmove", end, 96);
          }

          // A finger that rested before lifting has no speed
          send("touchend", end, action.quick ? 90 : 300);
        }
      }
    }, action);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      // The open one's surface, a dialog's being its own part
      const sheet = [
        ...document.querySelectorAll("gw-sheet, gw-dialog, gw-popover"),
      ].find((each) =>
        each.shadowRoot?.querySelector(":popover-open, dialog[open]"),
      );

      const root = sheet?.shadowRoot;
      const surface = root?.querySelector('[part="surface"], [part="dialog"]');

      // The size it's resting at or heading to
      const height =
        surface instanceof HTMLElement
          ? Number.parseFloat(surface.style.height)
          : 0;

      const scroller = sheet?.querySelector("[data-scroller]");

      return JSON.stringify({
        id: sheet?.id ?? null,
        asking: surface?.getAttribute("data-view") === "discard",
        height: Math.round(height || 0),
        scroll: Math.round(
          root?.querySelector('[part="body"]')?.scrollTop ?? 0,
        ),
        innerTop: Math.round(scroller?.scrollTop ?? 0),
        innerLeft: Math.round(scroller?.scrollLeft ?? 0),
        bar: root?.querySelector('[part="handle"]') !== null,
        held: document.body.hasAttribute("data-held"),
      });
    }),
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap => JSON.parse(json);

/** The page's snapshot, or `undefined` before the page has one. */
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

export default test<Step, State, { ui: typeof page }>({
  id: "sheet-drag",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({
    prev: null,
    last: null,
    edited: false,
    opens: half,
    following: true,
  }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    const opens = (
      [
        "long",
        "note",
        "fixed",
        "side",
        "dialog",
        "anchored",
        "tall",
        "late",
        "scrolled",
        "popover",
      ] as const
    ).map((id) => step({ op: "open", id }, id === "long" ? 3 : 1));

    if (snap?.id === undefined || snap.id === null || snap.asking) return opens;

    if (snap.id === "scrolled" || snap.id === "popover") {
      return [
        step({ op: "scroll", to: "mid" }, 6),
        step({ op: "scroll", to: "end" }, 6),
        step({ op: "back" }, 8),
        ...opens,
      ];
    }

    // A small drag that springs back, then the rows
    if (snap.id === "late") {
      return [
        step({ op: "drag", from: "bar", by: 20, quick: false }, 6),
        step({ op: "fill" }, 6),
        step({ op: "open-at", value: "half", fill: true }, 6),
        ...opens,
      ];
    }

    const froms: readonly From[] =
      snap.id === "long" ? ["rows", "bar", "slider", "lock"] : ["rows", "bar"];

    return [
      ...(snap.id === "long" || snap.id === "tall"
        ? (["half", "largest"] as const).map((value) =>
            step({ op: "open-at", value }, 4),
          )
        : []),
      // From its largest, down to half
      ...(snap.id === "tall"
        ? [step({ op: "drag", from: "bar", by: 330, quick: false }, 12)]
        : []),
      ...froms.flatMap((from) =>
        [-600, -100, 60, 700].map((by) =>
          step({ op: "drag", from, by, quick: by === 60 || by === -100 }),
        ),
      ),
      // Up into the content and part or all of the way back, in one drag
      ...[100, 500].map((back) =>
        step({ op: "drag", from: "rows", by: -600, quick: false, back }, 3),
      ),
      ...(["bar", "rows"] as const).flatMap((from) =>
        (["one-move", "early-moves", "lift"] as const).map((stall) =>
          step({ op: "drag", from, by: 700, quick: false, stall }),
        ),
      ),
      ...(["bar", "rows"] as const).map((from) =>
        step({ op: "drag", from, by: 0, quick: false, stall: "jump" }),
      ),
      step({
        op: "drag",
        from: "bar",
        by: 700,
        quick: false,
        stall: "mouse-lift",
      }),
      step(
        { op: "drag", from: "bar", by: 91, quick: false, stall: "rested" },
        3,
      ),
      step(
        {
          op: "drag",
          from: "bar",
          by: 259,
          quick: false,
          stall: "early-moves",
        },
        3,
      ),
      ...(snap.id === "note" || snap.id === "dialog"
        ? [step({ op: "edit" }, 6)]
        : []),
      ...opens,
    ];
  },
  act(w, { ui }) {
    const now = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;

    // A drag that moved it decides whether it's still where it opened
    if (w.state.last?.op === "drag" && now?.height !== w.state.prev?.height) {
      w.state.following = now?.height === w.state.opens;
    }

    w.state.prev = now;
    w.state.last = ui;

    if (ui.op === "open") {
      w.state.edited = false;
      w.state.opens = ui.id === "tall" || ui.id === "late" ? largest : half;
      w.state.following = true;
    }

    if (ui.op === "open-at") {
      w.state.opens = ui.value === "half" ? half : largest;
    }

    if (ui.op === "edit") w.state.edited = true;

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { prev, last, edited } = w.state;

    if (snap === undefined) return;

    if (last?.op === "back" && prev !== null && prev.id === snap.id) {
      assert(
        snap.innerTop === prev.innerTop && snap.innerLeft === prev.innerLeft,
        "inner-scroll-kept",
        `${snap.id} jumped from (${prev.innerTop}, ${prev.innerLeft}) to (${snap.innerTop}, ${snap.innerLeft})`,
      );
    }

    if (snap.id === "side" || snap.id === "anchored") {
      assert(
        !snap.bar,
        "only-a-bottom-sheet-has-a-bar",
        `${snap.id} got a bar`,
      );

      return;
    }

    if (last?.op === "open" && last.id === "tall") {
      assert(
        snap.height === largest,
        "open-at-largest-opens-at-its-largest",
        `opened at ${snap.height}`,
      );
    }

    if (last?.op === "open-at" && prev !== null) {
      const { following, opens } = w.state;

      assert(
        snap.height === (following ? opens : prev.height),
        "open-at-moves-a-sheet-left-where-it-opened",
        `${JSON.stringify(last)} from ${JSON.stringify(prev)} left ${JSON.stringify(snap)}`,
      );
    }

    if (last?.op === "fill" && snap.id === "late") {
      assert(
        snap.height === w.state.opens,
        "late-content-takes-it-to-its-opening-size",
        `${JSON.stringify(prev)} left ${JSON.stringify(snap)}`,
      );
    }

    if (last?.op !== "drag" || prev === null || prev.id === null) return;

    const was = `${JSON.stringify(last)} from ${JSON.stringify(prev)} left ${JSON.stringify(snap)}`;

    if (prev.id === "tall" && prev.height === largest && last.by === 330) {
      assert(snap.height === half, "half-is-still-a-size", was);
    }

    if (last.from === "slider" || last.from === "lock") {
      assert(
        snap.id === prev.id &&
          snap.height === prev.height &&
          snap.scroll === prev.scroll,
        "left-alone",
        was,
      );

      return;
    }

    if (last.stall === "jump") {
      assert(
        snap.id === prev.id &&
          snap.height === prev.height &&
          snap.scroll === prev.scroll,
        "a-still-finger-never-swipes",
        was,
      );
      assert(!snap.held, "a-still-finger-still-taps", was);

      return;
    }

    // From half, 90px is nearer it than a quarter, unless it counts as quick
    if (last.stall === "rested" && prev.id === "long" && prev.height === 422) {
      assert(
        snap.id === prev.id && snap.height === prev.height,
        "a-rest-before-the-lift-isnt-quick",
        was,
      );

      return;
    }

    // From half, 40px below the smallest closes it only as a quick swipe
    if (last.by === 259 && prev.id === "long" && prev.height === 422) {
      assert(snap.id === null, "a-far-lift-after-a-gap-is-quick", was);

      return;
    }

    // Far enough down to pass the smallest size from anywhere
    if (last.by === 700 && prev.scroll === 0) {
      assert(
        edited ? snap.id === prev.id && snap.asking : snap.id === null,
        "swipe-closes-or-asks",
        was,
      );
      assert(
        snap.held || last.stall === "mouse-lift",
        "a-swipe-never-taps-underneath",
        was,
      );

      return;
    }

    if (snap.id === null) return;

    if (prev.id === "fixed" && !snap.asking) {
      assert(snap.height === prev.height, "resize-none-has-one-size", was);
    }

    if (prev.id !== "long") return;

    // At its largest, scrolling on is the browser's own, which these touches
    // can't set off
    if (last.by === -600 && prev.height < largest) {
      // Only a drag on the content runs on into it
      if (last.back === undefined) {
        assert(
          snap.height === largest &&
            (last.from !== "rows" || snap.scroll > prev.scroll),
          "drag-grows-then-scrolls",
          was,
        );
      } else if (prev.height === 422 && prev.scroll === 0) {
        // It grows 338 then scrolls the rest, and comes back the same way
        assert(
          last.back === 100
            ? snap.height === largest && snap.scroll > 0 && snap.scroll < 262
            : snap.height < largest && snap.scroll === 0,
          "drag-hands-back",
          was,
        );
      }
    }

    assert(
      snap.height >= smallest && snap.height <= largest,
      "stays-within-its-sizes",
      was,
    );
  },
});

/** Runs in the page: a long sheet, one that asks, one of one size and a side one. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");

  const box = (from: string, text: string) => {
    const element = document.createElement("div");

    element.dataset.from = from;
    element.textContent = text;
    element.style.cssText = "flex: none; height: 48px";

    return element;
  };

  const rows = () =>
    Array.from({ length: 40 }, (_, i) => box("rows", `Row ${i + 1}`));

  const make = (id: string, ...content: Node[]) => {
    const sheet = document.createElement("gw-sheet");

    sheet.id = id;
    sheet.setAttribute("heading", id);
    sheet.append(...content);
    root.append(sheet);

    return sheet;
  };

  const slider = document.createElement("input");

  slider.type = "range";
  slider.dataset.from = "slider";

  const lock = box("lock", "Locked");

  lock.setAttribute("data-swipe-lock", "");

  make("long", slider, lock, ...rows());

  const field = document.createElement("input");

  make("note", field, ...rows()).setAttribute("ask-before-close", "");
  make("fixed", ...rows()).setAttribute("resize", "none");
  make("side", ...rows()).setAttribute("side", "start");
  make("tall", ...rows()).setAttribute("open-at", "largest");
  // Short until its rows arrive
  make("late", box("rows", "Loading")).setAttribute("open-at", "largest");

  // A dialog asks once edited with nothing set, and a popover kept beside
  // the button or in the middle has no bar
  const dialog = document.createElement("gw-dialog");

  dialog.id = "dialog";
  dialog.setAttribute("heading", "dialog");
  dialog.append(document.createElement("input"), ...rows());

  const popover = document.createElement("gw-popover");

  popover.id = "anchored";
  popover.setAttribute("heading", "anchored");
  popover.setAttribute("sheet-below", "0");
  popover.setAttribute("sheet-below-height", "0");
  popover.append(...rows());

  // A wrapper with its own open shadow root and slot, so the popover tests
  // finding a scroller through nested slots as well
  if (!customElements.get("gw-test-slot")) {
    customElements.define(
      "gw-test-slot",
      class extends HTMLElement {
        constructor() {
          super();
          this.attachShadow({ mode: "open" }).append(
            document.createElement("slot"),
          );
        }
      },
    );
  }

  const scrollerColumn = () => {
    const column = document.createElement("div");

    column.style.cssText =
      "display: flex; flex-direction: column; block-size: var(--gw-sheet-body-height, 300px)";

    const scroller = document.createElement("div");

    scroller.dataset.scroller = "";
    scroller.style.cssText =
      "flex: 1; min-height: 0; overflow: auto; scroll-behavior: smooth";

    for (let i = 1; i <= 14; i++) {
      const p = document.createElement("p");

      p.textContent = `Paragraph ${i} with enough horizontal text to scroll sideways as well as down inside the sheet`;
      p.style.cssText = "width: 600px; margin: 12px 0";
      scroller.append(p);
    }

    column.append(scroller);

    return column;
  };

  const scrolled = make("scrolled", scrollerColumn());

  scrolled.style.setProperty("--gw-adaptive-sheet-height", "90dvh");

  const popoverSheet = document.createElement("gw-popover");

  popoverSheet.id = "popover";
  popoverSheet.setAttribute("heading", "popover");
  popoverSheet.style.setProperty("--gw-adaptive-sheet-height", "90dvh");

  const wrapper = document.createElement("gw-test-slot");

  wrapper.append(scrollerColumn());
  popoverSheet.append(wrapper);

  root.append(dialog, popover, popoverSheet);
}
