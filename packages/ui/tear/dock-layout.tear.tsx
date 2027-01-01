/**
 * A tear model test for `gw-dock-layout` in Chromium, with a start and an
 * end pane around a main area, as tall as the window: dragging each pane's
 * handle with the mouse (far enough to snap it shut), its arrow keys, Home
 * and End, a double click, showing and hiding a pane from a button in the
 * main area, from a close button inside it, from its shortcut, from its
 * `*-collapsed` attribute and with `resetWidth()`, Esc in a sheet, focusing
 * into a pane, typing into a pane's field, a `close` from something in a
 * pane, resizing the window across both breakpoints and below the room both
 * panes need, keeping both panes docked at every size with `*-below="0"`,
 * pressing inside a handle's menu
 * and letting go elsewhere, switching to right-to-left, opening each pane's
 * sheet from its own side or the bottom with `*-sheet-side`, and putting a
 * new layout in its place with the same `storage-key`, as a reload would.
 *
 * Whatever happens, each pane is a sheet exactly below its breakpoint, and
 * an open one comes from the edge its `*-sheet-side` says; the
 * panes are drawn at the widths kept under `storage-key`, squeezed end
 * first so the main area keeps `main-min`, and a pane squeezed to nothing
 * leaves the frame with its handle; a handle's separator never says its
 * least is over its most; what's kept is the width someone chose, which a
 * smaller window never changes; only a drag narrowing a pane snaps it
 * shut; a hidden pane holds no focus, its handle included, and focus
 * leaving one never drops to the page; what's in a pane stays the same
 * element with what was typed in it; and at most one sheet is open.
 * `mise run test:browser dock-layout` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Side = "start" | "end";

/** What a side's `*-sheet-side` says. */
type From = "edge" | "auto" | "bottom";

const froms: readonly From[] = ["edge", "auto", "bottom"];

const sides: readonly Side[] = ["start", "end"];

type Act =
  | { readonly op: "drag"; readonly side: Side; readonly by: number }
  | { readonly op: "key"; readonly side: Side; readonly key: string }
  | { readonly op: "double-click"; readonly side: Side }
  /** The app's own button in the main area, calling `toggle()`. */
  | { readonly op: "button"; readonly side: Side }
  /** A close button inside the pane, calling `close()`. */
  | { readonly op: "close"; readonly side: Side }
  | { readonly op: "shortcut"; readonly side: Side }
  | { readonly op: "attribute"; readonly side: Side; readonly on: boolean }
  | { readonly op: "reset"; readonly side: Side }
  /** Focuses a button inside the pane. */
  | { readonly op: "focus"; readonly side: Side }
  /** Types a letter into the pane's field, shown or not. */
  | { readonly op: "type"; readonly side: Side }
  /** Something in the pane fires `close`, as a `gw-dialog` there would. */
  | { readonly op: "content-close"; readonly side: Side }
  | { readonly op: "escape" }
  | { readonly op: "viewport"; readonly width: number; readonly height: number }
  | { readonly op: "direction"; readonly rtl: boolean }
  | { readonly op: "motion"; readonly reduce: boolean }
  /** Sets both `*-below` to `0`, so the panes stay docked at every size, or back. */
  | { readonly op: "breakpoints"; readonly always: boolean }
  /** Sets a side's `*-sheet-side`, open or not. */
  | { readonly op: "sheet-side"; readonly side: Side; readonly from: From }
  /**
   * Opens a handle's menu, presses inside it, then lets go over the main
   * area, which is no drag.
   */
  | { readonly op: "menu"; readonly side: Side }
  /** A new layout with the same `storage-key` and content, as after a reload. */
  | { readonly op: "remount" };

interface PaneSnap {
  readonly narrow: boolean;
  /** The `*-open` attribute. */
  readonly open: boolean;
  readonly collapsed: boolean;
  readonly sheetOpen: boolean;
  /** Its `*-sheet-side`. */
  readonly from: From;
  /** The edge its sheet was last placed at. */
  readonly sheetEdge: string | null;
  /** Whether the docked pane is in the frame, not `hidden`. */
  readonly docked: boolean;
  /** The width it's drawn at, from the frame. */
  readonly drawn: number;
  /** The docked pane's box, while it's docked. */
  readonly left: number;
  readonly right: number;
  /** Whether its handle is in the frame, not `hidden`. */
  readonly handleShown: boolean;
  /** Its handle's separator's `aria-valuemin` and `aria-valuemax`. */
  readonly valueMin: number | null;
  readonly valueMax: number | null;
  /** Its field's text, and whether it's still the element first put in. */
  readonly text: string;
  readonly same: boolean;
  /** Whether it's set to slide. */
  readonly sliding: boolean;
}

/** A transition running on the main area just after a toggle. */
interface Glide {
  readonly property: string;
  readonly duration: number;
}

interface Kept {
  readonly width?: number;
  readonly collapsed?: boolean;
}

interface Snap {
  readonly start: PaneSnap;
  readonly end: PaneSnap;
  readonly view: { readonly width: number; readonly height: number };
  readonly rtl: boolean;
  /** Whether both `*-below` are `0`, so neither pane becomes a sheet. */
  readonly always: boolean;
  /** The frame's and the main area's widths. */
  readonly frame: number;
  readonly main: number;
  readonly kept: { readonly start?: Kept; readonly end?: Kept } | null;
  /** What has focus: an element's id, `main`, `start-sheet`, `body`... */
  readonly focus: string;
  /** The side whose pane or sheet holds the focus. */
  readonly focusSide: Side | null;
  readonly lastResize: {
    readonly side: Side;
    readonly width: number;
    readonly reset: boolean;
  } | null;
  readonly resizes: number;
  /** How many `close` events the page has heard. */
  readonly closes: number;
  /** The main area's transitions just after the last toggle. */
  readonly glides: readonly Glide[];
  /** Whether the frame is set to glide the main area. */
  readonly gliding: boolean;
  readonly reduced: boolean;
}

/** The layout's widths at the root's 16px: defaults, least widths and the main area's room. */
const widths = { start: 256, end: 384 } as const;
const least = { start: 192, end: 288 } as const;
const mainMin = 576;

/** The step an arrow key moves a handle. */
const step = 16;

/** The same fit as the layout's: the end yields first, then the start. */
const fit = (room: number, wanted: Record<Side, number>) => {
  let over = wanted.start + wanted.end - Math.max(0, room);
  let { start, end } = wanted;

  const cut = (width: number, floor: number) => {
    const by = Math.max(0, Math.min(over, width - floor));

    over -= by;

    return width - by;
  };

  end = cut(end, least.end);
  start = cut(start, least.start);
  end = cut(end, 0);
  start = cut(start, 0);

  return { start, end };
};

/** Whether a side's pane is a sheet in a window this size. */
const narrowAt = (side: Side, view: Snap["view"], always: boolean) =>
  !always && (view.height < 500 || view.width < (side === "start" ? 600 : 960));

const other = (side: Side): Side => (side === "start" ? "end" : "start");

/** Whether a pane shows: docked and not hidden, or as an open sheet. */
const showing = (pane: PaneSnap) =>
  pane.narrow ? pane.sheetOpen : !pane.collapsed;

/** Whether a pane is in sight: in the frame, or as an open sheet. */
const inSight = (pane: PaneSnap) =>
  pane.narrow ? pane.sheetOpen : pane.docked;

/** Whether a pane takes a drag or keys: docked, shown and wide enough to grab. */
const grabbable = (pane: PaneSnap) =>
  pane.docked && !pane.collapsed && pane.drawn >= 24;

/** Which way a handle's value goes as it moves right: its `grow` and the page's direction. */
const signOf = (side: Side, rtl: boolean) =>
  (side === "start" ? 1 : -1) * (rtl ? -1 : 1);

/** The most a side's handle goes: the room the main area and the other pane leave. */
const mostOf = (snap: Snap, side: Side) =>
  Math.max(0, snap.frame - mainMin - snap[other(side)].drawn);

interface State {
  prev: Snap | null;
  last: Act | null;
  /** What's been typed into each pane's field. */
  typed: Record<Side, string>;
}

/** What the page notes for `observe`, on `window.dockTest`. */
interface Noted {
  /** Each pane's field as first put in, to tell it's still the same element. */
  readonly firsts: Readonly<Record<string, Element>>;
  resizes: number;
  closes: number;
  lastResize: Snap["lastResize"];
  glides: readonly Glide[];
}

declare global {
  interface Window {
    dockTest?: Noted;
  }
}

/**
 * Where a side's handle is, once any glide has landed: tear's clock holds
 * a glide at its start, where a person would have seen it land before
 * reaching for the handle.
 */
const handleBox = (side: Side) => {
  const root = document.querySelector("gw-dock-layout")?.shadowRoot;

  for (const animation of root?.getAnimations() ?? []) {
    if (animation instanceof CSSTransition) animation.finish();
  }

  const rect = root
    ?.querySelector(`[part="${side}-handle"]`)
    ?.getBoundingClientRect();

  return rect === undefined
    ? null
    : { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
};

const page = browser<void, Act, string>({
  viewport: { width: 1400, height: 800 },
  act: async (tab, action) => {
    switch (action.op) {
      case "drag":
      case "double-click": {
        // With the mouse itself, as a person drags, since the handle holds
        // the pointer and reads where it moves
        const at = await tab.evaluate(handleBox, action.side);

        if (at === null) return;

        if (action.op === "double-click") {
          await tab.mouse.dblclick(at.x, at.y);

          return;
        }

        await tab.mouse.move(at.x, at.y);
        await tab.mouse.down();
        await tab.mouse.move(at.x + action.by / 2, at.y);
        await tab.mouse.move(at.x + action.by, at.y);
        await tab.mouse.up();

        return;
      }

      case "key": {
        await tab.evaluate((side) => {
          const handle = document
            .querySelector("gw-dock-layout")
            ?.shadowRoot?.querySelector(`[part="${side}-handle"]`);

          if (handle instanceof HTMLElement) handle.focus();
        }, action.side);
        await tab.keyboard.press(action.key);

        return;
      }

      case "button":
      case "close":
      case "attribute": {
        // In the page, so the main area's transitions are read the moment
        // the change lands, before tear's clock moves on
        await tab.evaluate(async (act) => {
          const layout = document.querySelector("gw-dock-layout");
          const main = layout?.shadowRoot?.querySelector("[part=main]");

          if (layout === null || !(main instanceof HTMLElement)) return;

          if (act.op === "button")
            document.getElementById(`toggle-${act.side}`)?.click();
          else if (act.op === "close")
            document.getElementById(`${act.side}-close`)?.click();
          else layout.toggleAttribute(`${act.side}-collapsed`, act.on);

          await layout.updateComplete;

          // Reading them flushes style, which starts any transition
          const glides = main
            .getAnimations()
            .filter((animation) => animation instanceof CSSTransition)
            .map((animation) => ({
              property: animation.transitionProperty,
              duration: Number(animation.effect?.getTiming().duration ?? 0),
            }));

          if (window.dockTest !== undefined) window.dockTest.glides = glides;
        }, action);

        return;
      }

      case "shortcut": {
        await tab.keyboard.press(action.side === "start" ? "[" : "]");

        return;
      }

      case "reset": {
        await tab.evaluate(
          (side) => document.querySelector("gw-dock-layout")?.resetWidth(side),
          action.side,
        );

        return;
      }

      case "focus": {
        await tab.evaluate(
          (side) => document.getElementById(`${side}-focus`)?.focus(),
          action.side,
        );

        return;
      }

      case "type": {
        await tab.evaluate((side) => {
          const field = document.getElementById(`${side}-input`);

          if (field instanceof HTMLInputElement) field.value += "a";
        }, action.side);

        return;
      }

      case "content-close": {
        await tab.evaluate((side) => {
          document
            .getElementById(`${side}-input`)
            ?.dispatchEvent(
              new Event("close", { bubbles: true, composed: true }),
            );
        }, action.side);

        return;
      }

      case "escape": {
        await tab.keyboard.press("Escape");

        return;
      }

      case "viewport": {
        await tab.setViewportSize({
          width: action.width,
          height: action.height,
        });

        return;
      }

      case "direction": {
        await tab.evaluate((rtl) => {
          document.documentElement.dir = rtl ? "rtl" : "ltr";
        }, action.rtl);

        return;
      }

      case "motion": {
        await tab.emulateMedia({
          reducedMotion: action.reduce ? "reduce" : "no-preference",
        });

        return;
      }

      case "breakpoints": {
        await tab.evaluate(async (always) => {
          const layout = document.querySelector("gw-dock-layout");

          for (const name of ["start-below", "end-below"]) {
            if (always) layout?.setAttribute(name, "0");
            else layout?.removeAttribute(name);
          }

          await layout?.updateComplete;
        }, action.always);

        return;
      }

      case "sheet-side": {
        await tab.evaluate(async (act) => {
          const layout = document.querySelector("gw-dock-layout");

          layout?.setAttribute(`${act.side}-sheet-side`, act.from);
          await layout?.updateComplete;

          // The sheet's own update places it
          for (const sheet of layout?.shadowRoot?.querySelectorAll(
            "gw-sheet",
          ) ?? []) {
            await sheet.updateComplete;
          }
        }, action);

        return;
      }

      case "menu": {
        const item = await tab.evaluate(async (side) => {
          const handle = [
            ...(document
              .querySelector("gw-dock-layout")
              ?.shadowRoot?.querySelectorAll("gw-resize-handle") ?? []),
          ].find((each) => each.getAttribute("part") === `${side}-handle`);

          if (handle === undefined) return null;

          handle.showMenu();
          await handle.updateComplete;

          const rect = handle.shadowRoot
            ?.querySelector('[part~="item-reset"]')
            ?.getBoundingClientRect();

          return rect === undefined || rect.width === 0
            ? null
            : { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 };
        }, action.side);

        if (item !== null) {
          await tab.mouse.move(item.x, item.y);
          await tab.mouse.down();
          // Esc while pressed closes the menu and its scrim, so the
          // release lands outside the handle altogether
          await tab.keyboard.press("Escape");

          // Let go over the main area, away from the menu
          const away = await tab.evaluate(() => {
            const rect = document
              .querySelector("gw-dock-layout")
              ?.shadowRoot?.querySelector("[part=main]")
              ?.getBoundingClientRect();

            return rect === undefined
              ? null
              : { x: rect.x + rect.width / 2, y: rect.y + rect.height - 4 };
          });

          if (away !== null) await tab.mouse.move(away.x, away.y);

          await tab.mouse.up();
        }

        await tab.evaluate(() => {
          for (const handle of document
            .querySelector("gw-dock-layout")
            ?.shadowRoot?.querySelectorAll("gw-resize-handle") ?? []) {
            handle.closeMenu();
          }
        });

        return;
      }

      case "remount": {
        await tab.evaluate(() => {
          const old = document.querySelector("gw-dock-layout");
          const layout = document.createElement("gw-dock-layout");

          for (const name of [
            "storage-key",
            "start-shortcut",
            "end-shortcut",
            "start-below",
            "end-below",
            "start-sheet-side",
            "end-sheet-side",
          ]) {
            const value = old?.getAttribute(name);

            if (value != null) layout.setAttribute(name, value);
          }

          // The same content moves over, as a page drawing it again would
          layout.append(...(old?.childNodes ?? []));
          old?.replaceWith(layout);
        });
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const layout = document.querySelector("gw-dock-layout");
      const root = layout?.shadowRoot;
      const frame = root?.querySelector("[part=layout]");
      const style = frame instanceof HTMLElement ? frame.style : undefined;

      const noted = window.dockTest;

      const firsts: Readonly<Record<string, Element | undefined>> =
        noted?.firsts ?? {};

      const paneOf = (side: "start" | "end") => {
        const aside = root?.querySelector(`[part=${side}]`);
        const field = document.getElementById(`${side}-input`);
        // Its place in the frame, leaving out a slide's translate
        const left = aside instanceof HTMLElement ? aside.offsetLeft : 0;
        const width = aside instanceof HTMLElement ? aside.offsetWidth : 0;
        const handle = root?.querySelector(`[part=${side}-handle]`);
        const separator = handle?.shadowRoot?.querySelector("[role=separator]");

        const surface = root
          ?.querySelector(`[part=${side}-sheet]`)
          ?.shadowRoot?.querySelector("[part=surface]");

        const from = layout?.getAttribute(`${side}-sheet-side`) ?? "edge";

        const bound = (name: string) => {
          const value = separator?.getAttribute(name);

          return value == null ? null : Number(value);
        };

        return {
          narrow: layout?.hasAttribute(`${side}-narrow`) ?? false,
          open: layout?.hasAttribute(`${side}-open`) ?? false,
          collapsed: layout?.hasAttribute(`${side}-collapsed`) ?? false,
          sheetOpen:
            root
              ?.querySelector(`[part=${side}-sheet]`)
              ?.shadowRoot?.querySelector(":popover-open") != null,
          from,
          sheetEdge: surface?.getAttribute("data-side") ?? null,
          docked: aside instanceof HTMLElement && !aside.hidden,
          drawn: Number.parseFloat(
            style?.getPropertyValue(`--${side}-size`) || "0",
          ),
          left,
          right: left + width,
          handleShown: handle instanceof HTMLElement && !handle.hidden,
          valueMin: bound("aria-valuemin"),
          valueMax: bound("aria-valuemax"),
          text: field instanceof HTMLInputElement ? field.value : "",
          same: field !== null && field === firsts[side],
          sliding: aside?.classList.contains("slide") ?? false,
        };
      };

      // The focus, down through shadow roots, named by where it is
      let focus = "body";
      let focusSide: "start" | "end" | null = null;
      const active = document.activeElement;

      if (active === layout) {
        const inner = root?.activeElement;
        const part = inner?.getAttribute("part") ?? "";

        focus = part === "main" ? "main" : part || "layout";

        // A pane's sheet or its handle
        if (part.startsWith("start-")) focusSide = "start";
        else if (part.startsWith("end-")) focusSide = "end";
      } else if (active !== null && active !== document.body) {
        focus = active.id || active.localName;

        const slot = active.closest("[slot]")?.getAttribute("slot");

        focusSide = slot === "start" || slot === "end" ? slot : null;
      }

      const stored = localStorage.getItem("tear-dock-layout");
      const main = root?.querySelector("[part=main]")?.getBoundingClientRect();

      return JSON.stringify({
        start: paneOf("start"),
        end: paneOf("end"),
        view: { width: window.innerWidth, height: window.innerHeight },
        rtl: document.documentElement.dir === "rtl",
        always:
          layout?.getAttribute("start-below") === "0" &&
          layout.getAttribute("end-below") === "0",
        frame: frame?.getBoundingClientRect().width ?? 0,
        main: main?.width ?? 0,
        kept: stored === null ? null : JSON.parse(stored),
        focus,
        focusSide,
        lastResize: noted?.lastResize ?? null,
        resizes: noted?.resizes ?? 0,
        closes: noted?.closes ?? 0,
        glides: noted?.glides ?? [],
        gliding: frame?.classList.contains("glide") ?? false,
        reduced: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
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

/** The width a pane should be drawn at, from what's kept, before it's fit. */
const wantedOf = (snap: Snap, side: Side) => {
  const pane = snap[side];

  if (pane.narrow || pane.collapsed) return 0;

  return Math.max(least[side], snap.kept?.[side]?.width ?? widths[side]);
};

/**
 * The width a drag or keys settle a pane at from the last snapshot, or
 * `"shut"` when a drag snaps it shut.
 */
const settled = (action: Act, prev: Snap): number | "shut" | undefined => {
  if (action.op !== "drag" && action.op !== "key") return undefined;

  const { side } = action;
  const from = prev[side].drawn;
  const most = mostOf(prev, side);
  const sign = signOf(side, prev.rtl);

  if (action.op === "drag") {
    const raw = Math.min(most, Math.max(0, from + action.by * sign));

    // Only a drag narrowing it under half its least width snaps it shut
    return raw < least[side] / 2 && raw < from
      ? "shut"
      : Math.max(least[side], raw);
  }

  const clampTo = (value: number) =>
    Math.min(most, Math.max(least[side], value));

  const value =
    action.key === "Home"
      ? least[side]
      : action.key === "End"
        ? most
        : clampTo(from + (action.key === "ArrowLeft" ? -1 : 1) * sign * step);

  return Math.max(least[side], value);
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const pick = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

const views = [
  { width: 1400, height: 800 },
  { width: 1000, height: 800 },
  { width: 900, height: 800 },
  // Docked at every size, these squeeze the end pane under half its
  // least width, then the start, then both to nothing
  { width: 800, height: 800 },
  { width: 700, height: 800 },
  { width: 650, height: 800 },
  { width: 500, height: 800 },
  { width: 375, height: 800 },
  { width: 1400, height: 450 },
] as const;

export default test<Step, State, { ui: typeof page }>({
  id: "dock-layout",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null, typed: { start: "", end: "" } }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return [pick({ op: "remount" })];

    const sheet = snap.start.sheetOpen || snap.end.sheetOpen;

    const perSide = sides.flatMap((side): Choice<Step>[] => {
      const pane = snap[side];
      const shown = showing(pane);

      return [
        pick({ op: "type", side }),
        pick({ op: "content-close", side }),
        pick({ op: "shortcut", side }),
        pick({ op: "attribute", side, on: !pane.collapsed }),
        pick({ op: "reset", side }),
        ...(sheet ? [] : [pick({ op: "button", side }, 2)]),
        ...(shown && (!sheet || pane.sheetOpen)
          ? [pick({ op: "focus", side }), pick({ op: "close", side })]
          : []),
        ...(grabbable(pane) && !sheet
          ? [
              ...[-400, -150, -60, 40, 200].map((by) =>
                pick({ op: "drag", side, by }, 2),
              ),
              ...["ArrowLeft", "ArrowRight", "Home", "End"].map((key) =>
                pick({ op: "key", side, key }),
              ),
              pick({ op: "double-click", side }),
              pick({ op: "menu", side }),
            ]
          : []),
      ];
    });

    return [
      ...perSide,
      ...(sheet ? [pick({ op: "escape" }, 2)] : []),
      ...views.map((view) => pick({ op: "viewport", ...view })),
      ...sides.flatMap((side) =>
        froms.flatMap((from) =>
          from === snap[side].from
            ? []
            : [pick({ op: "sheet-side", side, from })],
        ),
      ),
      pick({ op: "direction", rtl: !snap.rtl }),
      pick({ op: "motion", reduce: !snap.reduced }),
      pick({ op: "breakpoints", always: !snap.always }, 2),
      pick({ op: "remount" }),
    ];
  },
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;

    if (ui.op === "type") w.state.typed[ui.side] += "a";

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const sheets = sides.filter((side) => snap[side].sheetOpen);

    assert(sheets.length <= 1, "one-sheet", `${sheets.join(" and ")} open`);

    for (const side of sides) {
      const pane = snap[side];

      assert(
        pane.narrow === narrowAt(side, snap.view, snap.always),
        "narrow-below-breakpoint",
        `${side} narrow=${pane.narrow} at ${snap.view.width}x${snap.view.height}, always docked=${snap.always}`,
      );
      assert(
        !pane.sheetOpen || pane.narrow,
        "sheet-only-narrow",
        `${side}'s sheet is open while it's docked`,
      );

      // `auto` is the bottom where popups are, under 600px wide or 500px tall
      const edge =
        pane.from === "bottom" ||
        (pane.from === "auto" &&
          (snap.view.width < 600 || snap.view.height < 500))
          ? "bottom"
          : side;

      assert(
        !pane.sheetOpen || pane.sheetEdge === edge,
        "sheet-from-edge",
        `${side}'s sheet is at ${pane.sheetEdge}, not ${edge}, with sheet-side ${pane.from} at ${snap.view.width}x${snap.view.height}`,
      );
      assert(
        pane.open === showing(pane),
        "open-reflects",
        `${side}-open=${pane.open} while ${JSON.stringify(pane)}`,
      );
      // In the frame only with room to be drawn: squeezed to nothing, it
      // leaves, rather than lying over the main area
      assert(
        pane.docked === (!pane.narrow && !pane.collapsed && pane.drawn > 0),
        "docked-matches",
        `${side} docked=${pane.docked} while narrow=${pane.narrow} collapsed=${pane.collapsed} drawn=${pane.drawn}`,
      );
      assert(
        pane.handleShown === pane.docked,
        "handle-with-pane",
        `${side}'s handle shown=${pane.handleShown} while its pane docked=${pane.docked}`,
      );

      if (pane.handleShown) {
        // Never min > max, and no press left holding it at 0
        const most = mostOf(snap, side);

        assert(
          pane.valueMin !== null &&
            pane.valueMax !== null &&
            pane.valueMin <= pane.valueMax &&
            Math.abs(pane.valueMin - Math.min(least[side], most)) <= 1 &&
            Math.abs(pane.valueMax - most) <= 1,
          "separator-bounds",
          `${side}'s separator runs ${pane.valueMin} to ${pane.valueMax}, not ${Math.min(least[side], most)} to ${most}`,
        );
      }

      assert(
        (snap.kept?.[side]?.collapsed ?? false) === pane.collapsed,
        "collapsed-kept",
        `${side} collapsed=${pane.collapsed} but kept ${JSON.stringify(snap.kept?.[side])}`,
      );
      assert(
        pane.same && pane.text === w.state.typed[side],
        "content-stays",
        `${side}'s field is ${pane.same ? "the same" : "a new one"} with "${pane.text}", not "${w.state.typed[side]}"`,
      );

      if (!inSight(pane)) {
        assert(
          snap.focusSide !== side,
          "hidden-holds-no-focus",
          `focus is on ${snap.focus} in the hidden ${side} pane`,
        );
      }

      if (pane.docked) {
        // The start pane sits at the inline start: the left, or the right
        // in right-to-left, as wide as it's drawn
        const atLeft = (side === "start") !== snap.rtl;

        assert(
          (atLeft
            ? Math.abs(pane.left) < 0.5
            : Math.abs(pane.right - snap.frame) < 0.5) &&
            Math.abs(pane.right - pane.left - pane.drawn) < 1,
          "pane-on-its-edge",
          `${side} runs ${pane.left} to ${pane.right}, drawn ${pane.drawn}, in a frame ${snap.frame} wide, rtl=${snap.rtl}`,
        );
      }
    }

    const want = fit(snap.frame - mainMin, {
      start: wantedOf(snap, "start"),
      end: wantedOf(snap, "end"),
    });

    for (const side of sides) {
      assert(
        Math.abs(snap[side].drawn - want[side]) < 1,
        "drawn-fits",
        `${side} drawn at ${snap[side].drawn}, not ${want[side]}, in a frame ${snap.frame} wide keeping ${JSON.stringify(snap.kept)}`,
      );
    }

    assert(
      snap.main >= Math.min(mainMin, snap.frame) - 0.5,
      "main-keeps-room",
      `the main area is ${snap.main} wide in a frame ${snap.frame} wide`,
    );

    const { prev, last } = w.state;

    if (prev === null || last === null) return;

    if (last.op === "viewport" || last.op === "direction") {
      assert(
        JSON.stringify(snap.kept) === JSON.stringify(prev.kept),
        "window-keeps-choice",
        `${JSON.stringify(prev.kept)} became ${JSON.stringify(snap.kept)} from ${JSON.stringify(last)}`,
      );
    }

    // A docked pane focus was in, its handle too, now hidden, squeezed out
    // or a sheet: focus went somewhere, not the page. A sheet hands focus
    // back itself
    for (const side of sides) {
      if (
        prev.focusSide === side &&
        !prev[side].narrow &&
        last.op !== "remount" &&
        !snap[side].docked
      ) {
        assert(
          snap.focus !== "body",
          "focus-moves-out",
          `focus dropped to the page as ${side} hid after ${JSON.stringify(last)}`,
        );
      }
    }

    const done = settled(last, prev);

    if (done !== undefined && (last.op === "drag" || last.op === "key")) {
      const { side } = last;
      const kept = snap.kept?.[side]?.width;

      if (done === "shut") {
        assert(
          snap[side].collapsed,
          "drag-snaps-shut",
          `${side} still shows after ${JSON.stringify(last)} from ${prev[side].drawn}`,
        );
        assert(
          kept === prev.kept?.[side]?.width,
          "snap-keeps-width",
          `${side}'s kept width went from ${prev.kept?.[side]?.width} to ${kept}`,
        );
      } else {
        assert(
          kept !== undefined && Math.abs(kept - done) < 1,
          "keeps-chosen",
          `${JSON.stringify(last)} from ${prev[side].drawn} kept ${kept}, not ${done}`,
        );
        assert(
          snap.lastResize?.side === side &&
            !snap.lastResize.reset &&
            Math.abs(snap.lastResize.width - done) < 1,
          "resize-says",
          `resize said ${JSON.stringify(snap.lastResize)} for ${done}`,
        );
      }
    }

    if (
      last.op === "double-click" ||
      (last.op === "reset" && snap.resizes > prev.resizes)
    ) {
      assert(
        snap.kept?.[last.side]?.width === undefined &&
          snap.lastResize?.side === last.side &&
          snap.lastResize.reset,
        "reset-forgets",
        `${last.side} kept ${JSON.stringify(snap.kept?.[last.side])} after a reset, which said ${JSON.stringify(snap.lastResize)}`,
      );
    }

    const toggled =
      last.op === "button" ||
      last.op === "close" ||
      // A shortcut's key belongs to an open sheet while focus is in it
      (last.op === "shortcut" &&
        (prev.focusSide === null || !prev[prev.focusSide].narrow));

    if (toggled) {
      const was = showing(prev[last.side]);

      assert(
        showing(snap[last.side]) === (last.op === "close" ? false : !was),
        "toggles",
        `${JSON.stringify(last)} left ${last.side} ${showing(snap[last.side]) ? "showing" : "hidden"}`,
      );
    }

    if (last.op === "attribute") {
      assert(
        snap[last.side].collapsed === last.on,
        "attribute-applies",
        `${last.side}-collapsed=${snap[last.side].collapsed} after setting ${last.on}`,
      );
    }

    // A sheet's own close is the layout's `toggle`; the content's is the page's
    assert(
      snap.closes === prev.closes + (last.op === "content-close" ? 1 : 0),
      "content-close-heard",
      `the page heard ${snap.closes - prev.closes} close events after ${JSON.stringify(last)}`,
    );

    if (last.op === "escape") {
      assert(
        sheets.length === 0,
        "escape-closes",
        `${sheets.join()} still open`,
      );
    }

    // The main area glides with a docked pane someone shows or hides: a
    // transition over time, not a jump in one frame. Never under reduced
    // motion, during a drag, or as the window resizes
    if (
      last.op === "button" ||
      last.op === "close" ||
      last.op === "attribute"
    ) {
      // Against what showed before, since tear's clock holds a glide at
      // its start, and reversing one there has nowhere to go
      const moved =
        !snap.start.narrow &&
        !snap.end.narrow &&
        Math.abs(
          prev.main - (snap.frame - snap.start.drawn - snap.end.drawn),
        ) >= 1;

      const glides = snap.glides.filter(
        (glide) =>
          /^(inset-inline-(start|end)|left|right)$/.test(glide.property) &&
          glide.duration > 0,
      );

      if (snap.reduced) {
        assert(
          snap.glides.length === 0 && !snap[last.side].sliding,
          "reduced-motion-still",
          `under reduced motion: ${JSON.stringify(snap.glides)}, ${last.side} sliding ${snap[last.side].sliding}`,
        );
      } else if (moved) {
        assert(
          glides.length > 0,
          "main-glides",
          `${JSON.stringify(last)} moved a pane from ${prev.start.drawn}/${prev.end.drawn} to ${snap.start.drawn}/${snap.end.drawn} with transitions ${JSON.stringify(snap.glides)}`,
        );
      }
    }

    // The window's width changing, or a pane crossing its breakpoint. A
    // glide carries on through a change of height alone, which moves
    // nothing it moves
    const resized =
      last.op === "viewport" &&
      (prev.view.width !== snap.view.width ||
        sides.some((side) => prev[side].narrow !== snap[side].narrow));

    if (last.op === "drag" || resized) {
      assert(
        !snap.gliding,
        "no-glide-unasked",
        `the main area is set to glide after ${JSON.stringify(last)}`,
      );
    }
  },
});

/**
 * Runs in the page: a layout as tall as the window with a field and two
 * buttons in each pane, and a button for each pane in the main area, kept
 * under a `storage-key`. The motion tokens are cut to 1ms, so the handles'
 * steps and the panes' slides land at once.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-dock-layout.js");

  for (const token of [
    "--gw-motion-fast",
    "--gw-motion-normal",
    "--gw-motion-slow",
  ]) {
    document.documentElement.style.setProperty(token, "1ms");
  }

  // The page has no theme loaded, and a transition naming an easing token
  // that isn't set is dropped whole
  document.documentElement.style.setProperty("--gw-motion-easing", "ease");

  document.body.style.margin = "0";
  root.style.cssText = "height: 100vh;";

  const layout = document.createElement("gw-dock-layout");

  layout.setAttribute("storage-key", "tear-dock-layout");
  layout.setAttribute("start-shortcut", "[");
  layout.setAttribute("end-shortcut", "]");

  const firsts: Record<string, Element> = {};

  for (const side of ["start", "end"] as const) {
    const pane = document.createElement("div");

    pane.slot = side;

    const focus = document.createElement("button");

    focus.id = `${side}-focus`;
    focus.textContent = "Item";

    const close = document.createElement("button");

    close.id = `${side}-close`;
    close.textContent = "Close";
    // Whichever layout is on the page, as a remount replaces this one
    close.addEventListener("click", () =>
      document.querySelector("gw-dock-layout")?.close(side),
    );

    const field = document.createElement("input");

    field.id = `${side}-input`;
    firsts[side] = field;
    pane.append(focus, close, field);
    layout.append(pane);
  }

  const main = document.createElement("div");

  for (const side of ["start", "end"] as const) {
    const toggle = document.createElement("button");

    toggle.id = `toggle-${side}`;
    toggle.textContent = side;
    toggle.addEventListener("click", () =>
      document.querySelector("gw-dock-layout")?.toggle(side),
    );
    main.append(toggle);
  }

  layout.append(main);

  const noted: Noted = {
    firsts,
    resizes: 0,
    closes: 0,
    lastResize: null,
    glides: [],
  };

  window.dockTest = noted;
  document.addEventListener("close", () => {
    noted.closes += 1;
  });
  // On the document, since a remount puts a new layout in this one's place
  document.addEventListener("resize", (event) => {
    if (!(event instanceof CustomEvent)) return;

    const detail: unknown = event.detail;

    if (
      !(detail instanceof Object) ||
      !("side" in detail && "width" in detail && "reset" in detail)
    ) {
      return;
    }

    const { side, width, reset } = detail;

    if (
      (side !== "start" && side !== "end") ||
      !Number.isFinite(width) ||
      (reset !== true && reset !== false)
    ) {
      return;
    }

    noted.lastResize = { side, width: Number(width), reset };
    noted.resizes += 1;
  });
  root.append(layout);
}
