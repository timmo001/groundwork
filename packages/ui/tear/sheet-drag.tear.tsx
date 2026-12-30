/**
 * A tear model test for swiping and sizing a bottom sheet in Chromium:
 * fingers drag `gw-sheet`s from their rows, bar, a slider and a
 * `data-swipe-lock` box, quickly and slowly. A swipe past the smallest size
 * closes it, or asks once it's edited, a `gw-dialog` too; a drag that grows
 * it carries on into its content and back; a slider and a locked box are
 * left alone; `resize="none"` has one size; and a side sheet and a popover
 * that isn't a sheet have no bar. The touches are made in the page, so the
 * browser's own scrolling isn't part of it. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Id = "long" | "note" | "fixed" | "side" | "dialog" | "anchored";

type From = "rows" | "bar" | "slider" | "lock";

type Act =
  | { readonly op: "open"; readonly id: Id }
  | { readonly op: "edit" }
  | {
      readonly op: "drag";
      readonly from: From;
      /** How far the finger goes, down positive. */
      readonly by: number;
      /** Let go while moving, rather than after resting. */
      readonly quick: boolean;
      /** Then how far it comes back, before letting go at rest. */
      readonly back?: number;
    };

interface Snap {
  /** The sheet that's open, if one is. */
  readonly id: Id | null;
  readonly asking: boolean;
  readonly height: number;
  readonly scroll: number;
  readonly bar: boolean;
}

/** The snapshot before this step and the step, so a change shows in `check`. */
interface State {
  prev: Snap | null;
  last: Act | null;
  edited: boolean;
}

// The sheet's sizes at this viewport: a quarter, half and 90%
const smallest = 211;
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

        sheets.find((sheet) => sheet.id === action.id)?.show();

        return;
      }

      const sheet = sheets.find((each) =>
        each.shadowRoot?.querySelector(":popover-open, dialog[open]"),
      );

      if (action.op === "edit") {
        sheet
          ?.querySelector("input")
          ?.dispatchEvent(new Event("input", { bubbles: true }));
      } else {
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

          Object.defineProperty(event, "timeStamp", { value: now + after });
          target.dispatchEvent(event);
        };

        send("touchstart", from, 0);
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

      return JSON.stringify({
        id: sheet?.id ?? null,
        asking: surface?.getAttribute("data-view") === "discard",
        height: Math.round(height || 0),
        scroll: Math.round(
          root?.querySelector('[part="body"]')?.scrollTop ?? 0,
        ),
        bar: root?.querySelector('[part="handle"]') !== null,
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
  state: () => ({ prev: null, last: null, edited: false }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    const opens = (
      ["long", "note", "fixed", "side", "dialog", "anchored"] as const
    ).map((id) => step({ op: "open", id }, id === "long" ? 3 : 1));

    if (snap?.id === undefined || snap.id === null || snap.asking) return opens;

    const froms: readonly From[] =
      snap.id === "long" ? ["rows", "bar", "slider", "lock"] : ["rows", "bar"];

    return [
      ...froms.flatMap((from) =>
        [-600, -100, 60, 700].map((by) =>
          step({ op: "drag", from, by, quick: by === 60 || by === -100 }),
        ),
      ),
      // Up into the content and part or all of the way back, in one drag
      ...[100, 500].map((back) =>
        step({ op: "drag", from: "rows", by: -600, quick: false, back }, 3),
      ),
      ...(snap.id === "note" || snap.id === "dialog"
        ? [step({ op: "edit" }, 6)]
        : []),
      ...opens,
    ];
  },
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;

    if (ui.op === "open") w.state.edited = false;

    if (ui.op === "edit") w.state.edited = true;

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { prev, last, edited } = w.state;

    if (snap === undefined) return;

    if (snap.id === "side" || snap.id === "anchored") {
      assert(
        !snap.bar,
        "only-a-bottom-sheet-has-a-bar",
        `${snap.id} got a bar`,
      );

      return;
    }

    if (last?.op !== "drag" || prev === null || prev.id === null) return;

    const was = `${JSON.stringify(last)} from ${JSON.stringify(prev)} left ${JSON.stringify(snap)}`;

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

    // Far enough down to pass the smallest size from anywhere
    if (last.by === 700 && prev.scroll === 0) {
      assert(
        edited ? snap.id === prev.id && snap.asking : snap.id === null,
        "swipe-closes-or-asks",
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
  root.append(dialog, popover);
}
