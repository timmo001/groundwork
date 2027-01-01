/**
 * A tear model test for `gw-split-layout` in Chromium, as tall as the window
 * or in a bottom `gw-sheet`: picking a row with the mouse, the detail's Back
 * button, Esc, scrolling the list, dragging the handle with the mouse and its
 * arrow keys, Home and End, resizing the window across `below`, `list-alone`,
 * moving the layout into a sheet and out, putting a new layout in its place
 * with the same `storage-key`, as a reload would, the switch and `stacked`,
 * typing in the detail, and `ask-before-back` with its Discard.
 *
 * Whatever happens, one pane shows at a time exactly below `below`, and the
 * other can't be reached; picking a row in a page moves the focus to the
 * detail, and Back or Esc return it to that row with the list scrolled as it
 * was; Esc in a sheet goes back before it closes the sheet; and the list is
 * drawn at the width kept under `storage-key`, held between its least and
 * the detail's least, which a smaller window never changes. Stacked, its
 * height is held the same way and kept apart; only the switch keeps
 * `stacked`; typed text survives everything; and with `ask-before-back`,
 * going back from edits asks first.
 * `mise run test:browser split-layout` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  /** A press on a row of the list, which the app shows in the detail. */
  | { readonly op: "pick"; readonly row: number }
  /** The app's Back button in the detail, calling `back()`. */
  | { readonly op: "back" }
  | { readonly op: "escape" }
  | { readonly op: "scroll"; readonly top: number }
  | { readonly op: "drag"; readonly by: number }
  | { readonly op: "key"; readonly key: string }
  | { readonly op: "viewport"; readonly width: number }
  | { readonly op: "alone"; readonly on: boolean }
  /** Moves the layout into an open bottom sheet, or back to the page. */
  | { readonly op: "sheet"; readonly in: boolean }
  /** A new layout with the same `storage-key` and content, as after a reload. */
  | { readonly op: "reload" }
  /** A person pressing the switch, and the app setting `stacked`. */
  | { readonly op: "switch" }
  | { readonly op: "stacked"; readonly on: boolean }
  /** Text typed in the detail. */
  | { readonly op: "type"; readonly text: string }
  | { readonly op: "ask"; readonly on: boolean }
  /** The question's Discard button. */
  | { readonly op: "discard" };

interface Snap {
  readonly page: string;
  readonly view: number;
  readonly narrow: boolean;
  readonly alone: boolean;
  readonly stacked: boolean;
  /** The list pane's height, the frame's, and the list's furthest scroll. */
  readonly height: number;
  readonly frameHeight: number;
  readonly maxScroll: number;
  readonly keptHeight: number | null;
  readonly keptStacked: boolean | null;
  /** The detail's field, and what was last typed into it. */
  readonly text: string;
  readonly typed: string;
  readonly ask: boolean;
  readonly dirty: boolean;
  readonly asking: boolean;
  readonly listHidden: boolean;
  readonly detailHidden: boolean;
  /** The list pane's scroll and width, and the frame's width. */
  readonly scroll: number;
  readonly list: number;
  readonly frame: number;
  readonly kept: number | null;
  /** What has the focus: an element's id, a part's name or `body`. */
  readonly focus: string;
  readonly inDetail: boolean;
  readonly inSheet: boolean;
  readonly sheetOpen: boolean;
  /** The row last picked and the list's scroll as it was pressed. */
  readonly picked: { readonly row: number; readonly scroll: number } | null;
}

declare global {
  interface Window {
    splitTest?: { picked: Snap["picked"]; typed: string };
  }
}

const page = browser<void, Act, string>({
  viewport: { width: 1400, height: 800 },
  act: async (tab, action) => {
    switch (action.op) {
      case "pick": {
        const row = tab.locator(`#row-${action.row}`);

        // One out of reach, hidden or under a sheet's edge, can't be pressed
        if (await row.isVisible()) await row.click({ timeout: 1000 });

        return;
      }

      case "back": {
        const back = tab.locator("#back");

        if (await back.isVisible()) await back.click({ timeout: 1000 });

        return;
      }

      case "escape": {
        await tab.keyboard.press("Escape");

        return;
      }

      case "scroll": {
        await tab.evaluate((top) => {
          const list = document
            .querySelector("gw-split-layout")
            ?.shadowRoot?.querySelector("[part=list]");

          if (list instanceof HTMLElement && !list.inert) list.scrollTop = top;
        }, action.top);

        return;
      }

      case "drag": {
        const box = await tab
          .locator("gw-split-layout gw-resize-handle")
          .boundingBox();

        if (box === null) return;

        // A quarter along, as the switch covers the middle
        const upright = box.height > box.width;
        const x = box.x + box.width * (upright ? 0.5 : 0.25);
        const y = box.y + box.height * (upright ? 0.25 : 0.5);

        await tab.mouse.move(x, y);
        await tab.mouse.down();
        await tab.mouse.move(
          x + (upright ? action.by : 0),
          y + (upright ? 0 : action.by),
        );
        await tab.mouse.up();

        return;
      }

      case "key": {
        const focused = await tab.evaluate(() => {
          const handle = document
            .querySelector("gw-split-layout")
            ?.shadowRoot?.querySelector("gw-resize-handle");

          if (handle == null || handle.hidden) return false;

          handle.focus();

          return true;
        });

        if (focused) await tab.keyboard.press(action.key);

        return;
      }

      case "switch": {
        const button = tab.locator("gw-split-layout [part=switch]");

        if (await button.isVisible()) await button.click({ timeout: 1000 });

        return;
      }

      case "type": {
        const note = tab.locator("#note");

        if (await note.isVisible()) {
          await note.fill(action.text, { timeout: 1000 });
        }

        return;
      }

      case "discard": {
        const button = tab.locator("gw-split-layout [part=discard-confirm]");

        if (await button.isVisible()) await button.click({ timeout: 1000 });

        return;
      }

      case "stacked":
      case "ask": {
        await tab.evaluate(async (act) => {
          const layout = document.querySelector("gw-split-layout");

          layout?.toggleAttribute(
            act.op === "ask" ? "ask-before-back" : "stacked",
            act.on,
          );
          await layout?.updateComplete;
        }, action);

        return;
      }

      case "viewport": {
        await tab.setViewportSize({ width: action.width, height: 800 });

        return;
      }

      case "alone": {
        await tab.evaluate(async (on) => {
          const layout = document.querySelector("gw-split-layout");

          layout?.toggleAttribute("list-alone", on);
          await layout?.updateComplete;
        }, action.on);

        return;
      }

      case "sheet": {
        await tab.evaluate(async (inside) => {
          const layout = document.querySelector("gw-split-layout");
          const sheet = document.querySelector("gw-sheet");

          if (layout === null || sheet === null) return;

          if (inside) {
            sheet.append(layout);
            sheet.show();
          } else {
            sheet.close();
            document.getElementById("frame")?.append(layout);
          }

          await sheet.updateComplete;
          await layout.updateComplete;
        }, action.in);

        return;
      }

      case "reload": {
        await tab.evaluate(async () => {
          const old = document.querySelector("gw-split-layout");
          const layout = document.createElement("gw-split-layout");

          layout.setAttribute("storage-key", "tear-split-layout");
          layout.setAttribute("no-transition", "");
          layout.setAttribute("switchable", "");

          // Not `stacked`, which comes back from what's kept
          for (const name of ["list-alone", "ask-before-back"]) {
            layout.toggleAttribute(name, old?.hasAttribute(name) ?? false);
          }

          layout.page = old?.page ?? "list";
          layout.append(...(old?.childNodes ?? []));
          old?.replaceWith(layout);

          // A new page knows nothing of what opened the detail
          if (window.splitTest !== undefined) window.splitTest.picked = null;
          await layout.updateComplete;
        });
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const layout = document.querySelector("gw-split-layout");
      const root = layout?.shadowRoot;

      const pane = (part: string) => {
        const found = root?.querySelector(`[part=${part}]`);

        return found instanceof HTMLElement ? found : undefined;
      };

      const list = pane("list");
      const detail = pane("detail");
      let active = document.activeElement;

      while (active?.shadowRoot?.activeElement != null) {
        active = active.shadowRoot.activeElement;
      }

      const kept = localStorage.getItem("tear-split-layout");

      const parsed: {
        readonly list?: {
          readonly width?: number;
          readonly height?: number;
        };
        readonly stacked?: boolean;
      } | null = kept === null ? null : JSON.parse(kept);

      const note = document.getElementById("note");

      return JSON.stringify({
        page: layout?.page ?? "",
        view: window.innerWidth,
        narrow: layout?.hasAttribute("paged") ?? false,
        stacked: layout?.hasAttribute("stacked") ?? false,
        height: list?.offsetHeight ?? 0,
        frameHeight: pane("layout")?.offsetHeight ?? 0,
        maxScroll: (list?.scrollHeight ?? 0) - (list?.clientHeight ?? 0),
        keptHeight: parsed?.list?.height ?? null,
        keptStacked: parsed?.stacked ?? null,
        text: note instanceof HTMLInputElement ? note.value : "",
        typed: window.splitTest?.typed ?? "",
        ask: layout?.hasAttribute("ask-before-back") ?? false,
        dirty: layout?.dirty ?? false,
        asking: detail?.dataset.view === "discard",
        alone: layout?.hasAttribute("list-alone") ?? false,
        listHidden: list?.inert ?? true,
        detailHidden: detail?.inert ?? true,
        scroll: list?.scrollTop ?? 0,
        list: list?.offsetWidth ?? 0,
        frame: pane("layout")?.offsetWidth ?? 0,
        kept: parsed?.list?.width ?? null,
        focus:
          active === null || active === document.body
            ? "body"
            : active.id || active.getAttribute("part") || active.localName,
        inDetail: detail?.matches(":focus-within") ?? false,
        inSheet: layout?.parentElement?.localName === "gw-sheet",
        sheetOpen: document.querySelector("gw-sheet")?.open ?? false,
        picked: window.splitTest?.picked ?? null,
      });
    }),
});

/** The page's snapshot, from the JSON `observe` writes. */
const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? undefined : JSON.parse(json);
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const pick = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

/** Whether going between the panes is going somewhere. */
const paged = (snap: Snap) => snap.narrow || snap.alone;

/** Whether the layout is somewhere a person can reach it. */
const reachable = (snap: Snap) => !snap.inSheet || snap.sheetOpen;

interface State {
  prev: Snap | null;
  last: Act | null;
  /** The list's scroll as it was last seen, which going back should show. */
  seen: number;
}

export default test<Step, State, { ui: typeof page }>({
  id: "split-layout",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null, seen: 0 }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return [pick({ op: "reload" })];

    return [
      ...[0, 7, 30, 55].map((row) => pick({ op: "pick", row }, 2)),
      pick({ op: "back" }, 3),
      pick({ op: "escape" }, 4),
      ...[0, 300, 900].map((top) => pick({ op: "scroll", top })),
      ...[-600, -60, 90, 800].map((by) => pick({ op: "drag", by })),
      ...(snap.stacked
        ? ["ArrowUp", "ArrowDown", "Home", "End"]
        : ["ArrowLeft", "ArrowRight", "Home", "End"]
      ).map((key) => pick({ op: "key", key })),
      pick({ op: "switch" }, 2),
      pick({ op: "stacked", on: !snap.stacked }),
      ...["a draft", "another"].map((text) => pick({ op: "type", text }, 2)),
      pick({ op: "ask", on: !snap.ask }),
      ...(snap.asking ? [pick({ op: "discard" }, 4)] : []),
      ...[1400, 1000, 700, 390].map((width) => pick({ op: "viewport", width })),
      pick({ op: "alone", on: !snap.alone }),
      pick({ op: "sheet", in: !snap.inSheet }, 2),
      pick({ op: "reload" }),
    ];
  },
  act(w, { ui }) {
    const now = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    const { prev, last } = w.state;

    // A pick notes the list before it's hidden, and a moved or new layout
    // starts over. Hidden otherwise, it should stay where it was
    if (now !== null) {
      if (
        now.picked !== null &&
        JSON.stringify(now.picked) !== JSON.stringify(prev?.picked)
      ) {
        w.state.seen = now.picked.scroll;
      }

      if (last?.op === "reload" || last?.op === "sheet" || !now.listHidden) {
        w.state.seen = now.scroll;
      }
    }

    w.state.prev = now;
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { prev, last, seen } = w.state;
    const after = JSON.stringify(last);

    // A closed sheet's layout isn't laid out
    if (!reachable(snap)) return;

    assert(
      snap.narrow === snap.view < 960,
      "narrow-below",
      `narrow=${snap.narrow} at ${snap.view}`,
    );

    const list = snap.narrow && snap.page === "detail";

    const detail = snap.narrow
      ? snap.page === "list"
      : snap.alone && snap.page === "list";

    assert(
      snap.listHidden === list && snap.detailHidden === detail,
      "panes-shown",
      `list hidden=${snap.listHidden}, detail hidden=${snap.detailHidden} at ${JSON.stringify(snap)} after ${after}`,
    );

    if (!snap.narrow && !(snap.alone && snap.page === "list")) {
      // The frame less the line
      const room = (snap.stacked ? snap.frameHeight : snap.frame) - 1;

      const [min, max, detailMin] = snap.stacked
        ? [160, snap.frameHeight, 160]
        : [320, 768, 384];

      const kept = snap.stacked ? snap.keptHeight : snap.kept;
      const fallback = snap.stacked ? snap.frameHeight / 2 : 512;
      const least = Math.min(min, room / 2);
      const most = Math.max(least, Math.min(max, room - detailMin));

      const want = Math.min(
        most,
        Math.min(max, Math.max(min, kept ?? fallback)),
      );

      const drawn = snap.stacked ? snap.height : snap.list;

      assert(
        Math.abs(drawn - want) <= 1,
        "list-size",
        `the list is ${drawn}, not ${want}, at ${JSON.stringify(snap)} after ${after}`,
      );
    }

    assert(
      snap.text === snap.typed,
      "text-survives",
      `the field holds "${snap.text}", not "${snap.typed}", after ${after}`,
    );

    if (prev === null || last === null || !reachable(prev)) return;

    if (
      last.op === "viewport" ||
      last.op === "reload" ||
      last.op === "sheet" ||
      last.op === "alone" ||
      last.op === "stacked" ||
      last.op === "switch"
    ) {
      assert(
        snap.kept === prev.kept &&
          snap.keptHeight === prev.keptHeight &&
          snap.page === prev.page,
        "choice-kept",
        `${prev.kept} ${prev.page} became ${snap.kept} ${snap.page} after ${after}`,
      );
    }

    // Only a person's switch is kept, and a new layout puts it back
    if (last.op === "switch" && snap.stacked !== prev.stacked) {
      assert(
        snap.keptStacked === snap.stacked,
        "switch-kept",
        `kept ${snap.keptStacked} showing ${snap.stacked}`,
      );
    } else {
      assert(
        snap.keptStacked === prev.keptStacked,
        "app-not-kept",
        `kept ${prev.keptStacked} became ${snap.keptStacked} after ${after}`,
      );
    }

    if (last.op === "reload") {
      assert(
        snap.stacked === (prev.keptStacked ?? false),
        "stacked-returns",
        `stacked=${snap.stacked} keeping ${prev.keptStacked}`,
      );
    }

    const held = prev.ask && prev.dirty;

    if (
      (last.op === "back" || last.op === "escape") &&
      held &&
      !prev.asking &&
      paged(prev) &&
      prev.page === "detail" &&
      prev.inDetail
    ) {
      assert(
        snap.asking && snap.page === "detail",
        "asks-before-back",
        `asking=${snap.asking}, page=${snap.page} after ${after}`,
      );
    }

    if (
      last.op === "viewport" &&
      !prev.listHidden &&
      !snap.listHidden &&
      prev.scroll <= 900
    ) {
      assert(
        snap.scroll === prev.scroll,
        "resize-keeps-scroll",
        `the list went from ${prev.scroll} to ${snap.scroll} after ${after}`,
      );
    }

    const goes = paged(snap) && prev.page === "list" && snap.page === "detail";

    if (goes && last.op === "pick") {
      assert(
        snap.focus === "back",
        "focus-into-detail",
        `the focus is on ${snap.focus} after ${after}`,
      );
    }

    const leaves =
      paged(prev) && prev.page === "detail" && snap.page === "list";

    if (
      (last.op === "back" || (last.op === "escape" && prev.inDetail)) &&
      leaves &&
      snap.picked !== null
    ) {
      assert(
        snap.focus === `row-${snap.picked.row}`,
        "focus-returns",
        `the focus is on ${snap.focus}, not row ${snap.picked.row}, after ${after}`,
      );
      // A hidden list comes back as it was; one `list-alone` narrowed, where
      // it was as the row was pressed

      const scroll = Math.min(
        prev.narrow ? seen : snap.picked.scroll,
        snap.maxScroll,
      );

      assert(
        Math.abs(snap.scroll - scroll) <= 1,
        "scroll-returns",
        `the list is at ${snap.scroll}, not ${scroll}, after ${after}`,
      );
    }

    if (last.op === "escape" && prev.inSheet && prev.sheetOpen) {
      if (
        paged(prev) &&
        prev.page === "detail" &&
        prev.inDetail &&
        !held &&
        !prev.asking
      ) {
        assert(
          snap.sheetOpen && snap.page === "list",
          "escape-goes-back",
          `sheet open=${snap.sheetOpen}, page=${snap.page}`,
        );
      }
    }
  },
});

/**
 * Runs in the page: a layout as tall as the window with a long list of rows
 * and a Back button in its detail, kept under a `storage-key`, and a bottom
 * sheet to move it into. The motion tokens are cut to 1ms.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-split-layout.js");
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");

  for (const token of [
    "--gw-motion-fast",
    "--gw-motion-normal",
    "--gw-motion-slow",
    "--gw-motion-fade",
  ]) {
    document.documentElement.style.setProperty(token, "1ms");
  }

  document.body.style.margin = "0";

  // Tear's clock holds a sheet's slide where it starts, where a person would
  // press once it had landed
  const still = document.createElement("style");

  still.textContent = "gw-sheet::part(surface) { transition: none; }";
  document.head.append(still);

  const frame = document.createElement("div");

  frame.id = "frame";
  frame.style.cssText = "height: 100vh;";

  const layout = document.createElement("gw-split-layout");

  layout.setAttribute("storage-key", "tear-split-layout");
  // Tear's clock never finishes a view transition, and a resize then waits on
  // it for good
  layout.setAttribute("no-transition", "");

  const list = document.createElement("div");

  list.slot = "list";
  list.style.paddingBlockStart = "48px";
  window.splitTest = { picked: null, typed: "" };
  layout.setAttribute("switchable", "");

  for (let row = 0; row < 60; row += 1) {
    const button = document.createElement("button");

    button.id = `row-${row}`;
    button.textContent = `Row ${row}`;
    button.style.cssText = "display: block; block-size: 40px;";
    button.addEventListener("click", () => {
      const current = document.querySelector("gw-split-layout");
      const pane = current?.shadowRoot?.querySelector("[part=list]");

      if (current === null || pane == null) return;

      if (window.splitTest !== undefined) {
        window.splitTest.picked = { row, scroll: pane.scrollTop };
      }

      current.page = "detail";
    });
    list.append(button);
  }

  const detail = document.createElement("div");

  detail.slot = "detail";
  // Without a theme the sheet's header has no padding, so its bar's touch
  // target would lie over the first rows of the content
  detail.style.paddingBlockStart = "48px";

  const back = document.createElement("button");

  back.id = "back";
  back.textContent = "Back";
  back.setAttribute("autofocus", "");
  back.addEventListener("click", () =>
    document.querySelector("gw-split-layout")?.back(),
  );

  const text = document.createElement("p");

  text.textContent = "The detail.";
  const note = document.createElement("input");

  note.id = "note";
  note.setAttribute("aria-label", "Note");
  note.addEventListener("input", () => {
    if (window.splitTest !== undefined) window.splitTest.typed = note.value;
  });
  detail.append(back, text, note);
  layout.append(list, detail);
  frame.append(layout);

  const sheet = document.createElement("gw-sheet");

  sheet.setAttribute("side", "bottom");
  sheet.setAttribute("open-at", "largest");
  sheet.setAttribute("heading", "Rows");
  root.append(frame, sheet);
}
