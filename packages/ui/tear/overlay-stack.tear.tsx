/**
 * A tear model test for stacked overlays in Chromium: `gw-sheet`,
 * `gw-popover`, `gw-dialog`, `gw-menu-button`'s menu, `gw-app-bar`'s nav and
 * More menus and `gw-sortable`'s menu of moves, opened from inside each other
 * up to four deep, by pointer and by key. Esc, Back (the browser's close
 * request and the Android shell's `gw-close-request`), a tap outside and a
 * pick in a menu each close only the top one and give the focus back to what
 * opened it. Only sheets, popovers and dialogs send `close`, and with all
 * closed nothing waits on a Back. Esc never throws away a changed dialog's
 * edits. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, knownBug, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type By = "key" | "pointer";

/** A tap at a spot clear of every layer, or on an opener beneath the top one. */
type Tap = "clear" | "beneath";

type Act =
  | { readonly op: "open"; readonly layer: string; readonly by: By }
  | {
      readonly op: "pick";
      /** The menu that's open, and what's picked in it. */
      readonly menu: string;
      readonly item: string;
      readonly by: By;
    }
  | { readonly op: "escape"; readonly times: number }
  | { readonly op: "watcher" }
  | { readonly op: "shell" }
  | {
      readonly op: "outside";
      /** The top layer, or "" with none. */
      readonly top: string;
      readonly at: Tap;
    }
  // A tap's click that lands on the top layer's scrim, its press elsewhere,
  // as one on something that moved does
  | { readonly op: "stray"; readonly top: string }
  | { readonly op: "edit"; readonly layer: string }
  | { readonly op: "discard"; readonly layer: string };

interface Snap {
  /** The layers that are open, sorted. */
  readonly open: readonly string[];
  /** Where the focus is, through shadow roots. */
  readonly focus: string;
  /** Where each layer's opener is, in the same form as `focus`. */
  readonly openers: Readonly<Record<string, string>>;
  /** The layers that sent `close` in this step. */
  readonly closes: readonly string[];
  /** Whether an overlay took the step's `gw-close-request`. */
  readonly taken: boolean;
  /** `CloseWatcher`s still waiting for a Back. */
  readonly watching: number;
  /** The moves the sortable menu offers. */
  readonly moves: readonly string[];
  /** The changed dialog's field, and whether it asks about discarding. */
  readonly value: string;
  readonly asking: boolean;
  /** What the step couldn't press, or "". */
  readonly missed: string;
}

interface State {
  /** The layers that should be open, the top one last. */
  stack: readonly string[];
  /** The dialog with changes, or "". */
  dirty: string;
  asking: boolean;
  /** The layer the last step should have closed, and how, or "". */
  closed: string;
  way: Act["op"] | "";
  /** Whether a `gw-close-request` had a layer to take it. */
  takes: boolean;
}

interface Lab {
  readonly observe: () => string;
  /** What opens `layer`, or the menu button its item is in. */
  readonly opener: (layer: string) => Element | null;
  /** Notes where `layer`'s opener is, and clears the step's records. */
  readonly note: (layer: string) => void;
  readonly item: (menu: string, item: string) => Element | null;
  readonly field: (layer: string) => Element | null;
  readonly discard: (layer: string) => Element | null;
  readonly point: (top: string, at: Tap) => { x: number; y: number } | null;
  readonly stray: (top: string) => void;
  readonly settle: () => void;
  readonly blur: () => void;
  readonly request: () => void;
  missed: string;
}

declare global {
  interface Window {
    lab?: Lab;
  }
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    // Real time, so long enough for a busy machine
    const quick = { timeout: 5000 };

    await tab.emulateMedia({ reducedMotion: "reduce" });
    // tear's clock holds animations at their start, so each lands first
    await tab.evaluate(() => window.lab?.settle());

    const miss = (what: string) =>
      tab.evaluate((said) => {
        if (window.lab !== undefined) window.lab.missed = said;
      }, what);

    const find = async (kind: "opener" | "field" | "discard", layer: string) =>
      (
        await tab.evaluateHandle(
          ([name, key]) => window.lab?.[name](key) ?? null,
          [kind, layer] as const,
        )
      ).asElement();

    const press = async (found: ReturnType<typeof find>, by: By) => {
      const handle = await found;

      if (handle === null) {
        await miss(`no target for ${JSON.stringify(action)}`);

        return;
      }

      try {
        if (by === "pointer") {
          await handle.click(quick);
        } else {
          await handle.focus();
          await tab.keyboard.press("Enter");
        }
      } catch (error) {
        await miss(String(error).slice(0, 600));
      }
    };

    switch (action.op) {
      case "open": {
        await tab.evaluate((layer) => window.lab?.note(layer), action.layer);
        await press(find("opener", action.layer), action.by);
        break;
      }

      case "pick": {
        // What an item opens gives the focus back to the menu's button
        await tab.evaluate(
          ([menu, item]) => window.lab?.note(`${menu}/${item}`),
          [action.menu, action.item] as const,
        );
        await press(
          tab
            .evaluateHandle(
              ([menu, item]) => window.lab?.item(menu, item) ?? null,
              [action.menu, action.item] as const,
            )
            .then((handle) => handle.asElement()),
          action.by,
        );
        break;
      }

      case "escape": {
        await tab.evaluate(() => window.lab?.note(""));

        // With no `evaluate` between them, which Chromium counts as a press
        for (let time = 0; time < action.times; time += 1) {
          await tab.keyboard.press("Escape");
        }

        break;
      }

      // With the focus outside, Esc is only the browser's close request, as
      // Back is. Shift first, a press, so Chromium keeps each watcher apart
      case "watcher": {
        await tab.evaluate(() => window.lab?.note(""));
        await tab.keyboard.press("Shift");
        await tab.evaluate(() => window.lab?.blur());
        await tab.keyboard.press("Escape");
        break;
      }

      case "shell": {
        await tab.evaluate(() => window.lab?.note(""));
        await tab.evaluate(() => window.lab?.request());
        break;
      }

      case "outside": {
        await tab.evaluate(() => window.lab?.note(""));

        const point = await tab.evaluate(
          ([top, at]) => window.lab?.point(top, at) ?? null,
          [action.top, action.at] as const,
        );

        // By mouse only: a touch sent to this host never comes back
        if (point === null) await miss(`no spot outside ${action.top}`);
        else await tab.mouse.click(point.x, point.y);

        break;
      }

      case "stray": {
        await tab.evaluate(() => window.lab?.note(""));
        await tab.evaluate((top) => window.lab?.stray(top), action.top);
        break;
      }

      case "edit": {
        await tab.evaluate(() => window.lab?.note(""));
        await press(find("field", action.layer), "pointer");
        await tab.keyboard.press("x");
        break;
      }

      case "discard": {
        await tab.evaluate(() => window.lab?.note(""));
        await press(find("discard", action.layer), "pointer");
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) => tab.evaluate(() => window.lab?.observe() ?? ""),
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

  return json ? parseSnap(json) : undefined;
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

// A layer is named by the path of openers to it, such as
// `page/sheet/menu/popover`, which ends in what it is
const kindOf = (layer: string) => layer.split(/[/:]/).at(-1) ?? "";

const sends = (layer: string) =>
  ["sheet", "popover", "dialog"].includes(kindOf(layer));

const isSort = (layer: string) => /\/sort:[^/]+$/.test(layer);

const deepest = 4;

/** What can be opened with `top` on top, or "" for none. */
const openersIn = (top: string): readonly string[] => {
  const here = top === "" ? "page" : top;

  if (top === "" || sends(top)) {
    return [
      "sheet",
      "popover",
      "dialog",
      "menu",
      "sort:a",
      "sort:c",
      "bar:nav",
      "bar:more",
      "bar/popover",
      "bar/dialog",
    ].map((opener) => `${here}/${opener}`);
  }

  // The bar's buttons can still be pressed beside its open nav menu
  if (top.endsWith(":nav")) {
    const bar = top.slice(0, -":nav".length);

    return [`${bar}:more`, `${bar}/popover`, `${bar}/dialog`];
  }

  return [];
};

/** What's in the menu `top`, and whether each closes it. */
const itemsIn = (top: string, moves: readonly string[]) => {
  if (kindOf(top) === "menu") return ["sheet", "popover", "dialog", "none"];

  if (top.endsWith(":more")) return ["sheet", "popover"];

  if (top.endsWith(":nav")) return ["link"];

  return isSort(top) ? moves : [];
};

export default test<Step, State, { ui: typeof page }>({
  id: "overlay-stack",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({
    stack: [],
    dirty: "",
    asking: false,
    closed: "",
    way: "",
    takes: false,
  }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { stack, dirty, asking } = w.state;
    const top = stack.at(-1) ?? "";

    // A changed dialog takes only Esc, until it's discarded
    if (dirty !== "") {
      return [
        step({ op: "escape", times: 1 }, 2),
        step({ op: "escape", times: 2 }, 2),
        step({ op: "escape", times: 3 }),
        ...(asking ? [step({ op: "discard", layer: dirty })] : []),
      ];
    }

    const opens =
      stack.length < deepest
        ? openersIn(top).filter((layer) => !stack.includes(layer))
        : [];

    // A change in a field, or a move in a list, marks every popover and
    // dialog around it changed
    const around = stack
      .slice(0, -1)
      .some((layer) => /popover$|dialog$/.test(layer));

    const items = isSort(top) && around ? [] : itemsIn(top, snap?.moves ?? []);

    // Back isn't offered over the app bar's nav menu, which doesn't take it
    const back = !top.endsWith(":nav");

    // The nav menu is weighted up, as it takes a few steps to get anything over
    const weight = (layer: string) =>
      layer.endsWith(":nav") || top.endsWith(":nav") ? 5 : sends(layer) ? 3 : 2;

    return [
      // Weighted so the stack grows more often than it empties
      ...opens.flatMap((layer) => [
        step({ op: "open", layer, by: "pointer" }, weight(layer)),
        step({ op: "open", layer, by: "key" }, weight(layer) - 1),
      ]),
      ...items.flatMap((item) => [
        step({ op: "pick", menu: top, item, by: "pointer" }, 3),
        step({ op: "pick", menu: top, item, by: "key" }, 2),
      ]),
      step({ op: "escape", times: 1 }, 5),
      ...(back ? [step({ op: "watcher" }, 4), step({ op: "shell" }, 4)] : []),
      step({ op: "outside", top, at: "clear" }, 3),
      step({ op: "outside", top, at: "beneath" }, 4),
      ...(top !== "" && !top.endsWith(":nav")
        ? [step({ op: "stray", top }, 2)]
        : []),
      // Only with no popover or dialog around it to be marked changed too
      ...(kindOf(top) === "dialog" && !around
        ? [step({ op: "edit", layer: top }, 6)]
        : []),
    ];
  },
  act(w, { ui }) {
    const { stack } = w.state;
    const top = stack.at(-1) ?? "";

    const close = () => {
      w.state.closed = top;
      w.state.stack = stack.slice(0, -1);
    };

    w.state.closed = "";
    w.state.way = ui.op;
    w.state.takes = top !== "";

    switch (ui.op) {
      case "open": {
        w.state.stack = [...stack, ui.layer];
        break;
      }

      case "pick": {
        // Move up and Move down keep the menu open, to press again
        if (ui.item === "move-up" || ui.item === "move-down") break;

        close();

        if (["sheet", "popover", "dialog"].includes(ui.item)) {
          w.state.stack = [...w.state.stack, `${ui.menu}/${ui.item}`];
        }

        break;
      }

      case "escape": {
        if (top !== "" && top === w.state.dirty) {
          // Asks, and asked again goes back to editing
          w.state.asking = w.state.asking !== (ui.times % 2 === 1);
        } else if (top !== "") {
          close();
        }

        break;
      }

      case "watcher":
      case "shell":
      case "outside": {
        if (top !== "") close();

        break;
      }

      case "edit": {
        w.state.dirty = ui.layer;
        break;
      }

      case "discard": {
        w.state.dirty = "";
        w.state.asking = false;
        close();
        break;
      }
    }

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { stack, closed, way, dirty, asking, takes } = w.state;
    const top = stack.at(-1) ?? "";
    const said = `${way} should leave [${stack.join(", ")}] open`;

    // Held until the fix is agreed: over the app bar's nav menu, a tap outside
    // an overlay around it, and Esc with the focus lost to the page, close two
    const nav = stack.find((layer) => layer.endsWith(":nav"));

    if (
      way === "outside" &&
      closed.endsWith(":nav") &&
      stack.some((layer) => !snap.open.includes(layer))
    ) {
      knownBug("nav-tap-closes-two", { issue: "overlay-stack-1" });
    }

    if (way === "watcher" && nav !== undefined && !snap.open.includes(nav)) {
      knownBug("nav-esc-closes-two", { issue: "overlay-stack-2" });
    }

    assert(snap.missed === "", "pressed", snap.missed);
    assert(
      snap.open.join() === [...stack].sort().join(),
      "only-the-top-closes",
      `${said}, not [${snap.open.join(", ")}]`,
    );

    // A menu's item that opens something closes the menu, which sends none
    const closes = closed !== "" && sends(closed) ? [closed] : [];

    assert(
      snap.closes.join() === closes.join(),
      "close-stays-its-own",
      `${said}, and send close from [${closes.join(", ")}], not [${snap.closes.join(", ")}]`,
    );

    // A menu's `select` listener opens a sheet or dialog while the focus is
    // still on the item, which has gone by the time it closes
    if (
      (way === "escape" ||
        way === "watcher" ||
        way === "shell" ||
        way === "outside" ||
        way === "discard") &&
      /\/menu\/(sheet|dialog)$/.test(closed) &&
      snap.focus === "body"
    ) {
      knownBug("menu-select-loses-focus", { issue: "overlay-stack-3" });
    }

    // The docs promise the nav menu's button the focus only after Esc, and
    // what a menu's item opens holds it instead of the menu's button
    if (
      closed !== "" &&
      !(closed.endsWith(":nav") && way !== "escape") &&
      !top.startsWith(`${closed}/`)
    ) {
      assert(
        snap.focus === snap.openers[closed],
        "focus-goes-back",
        `${said} and focus ${snap.openers[closed]}, not ${snap.focus}`,
      );
    }

    if (way === "shell") {
      assert(snap.taken === takes, "shell-back-taken", said);
    }

    if (stack.length === 0) {
      assert(
        snap.watching === 0,
        "no-watcher-left",
        `${snap.watching} still waiting`,
      );
    }

    if (dirty !== "") {
      assert(
        snap.value === "x",
        "changes-kept",
        `the field is "${snap.value}"`,
      );
      assert(snap.asking === asking, "asks-first", said);

      if (!asking && way === "escape") {
        assert(
          snap.focus === `${dirty}#field`,
          "focus-back-to-field",
          `focus on ${snap.focus}`,
        );
      }
    }
  },
});

/**
 * Runs in the page: a column of openers, and each sheet, popover or dialog
 * made on its first open, inside the one it's opened from, with the same.
 */
export async function mount(root: HTMLElement) {
  // Counts the watchers left waiting, before anything takes the constructor
  const watching = new Set<EventTarget>();
  const Watcher = window.CloseWatcher;

  if (Watcher !== undefined) {
    // A function rather than a subclass, since `new` returns what it returns
    const counted = function () {
      const watcher = new Watcher();
      const destroy = watcher.destroy.bind(watcher);

      watching.add(watcher);
      watcher.addEventListener("close", () => watching.delete(watcher));
      watcher.destroy = () => {
        watching.delete(watcher);
        destroy();
      };

      return watcher;
    };

    Object.defineProperty(window, "CloseWatcher", { value: counted });
  }

  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");
  await import("@timmo001/groundwork-ui/define/gw-menu-button.js");
  await import("@timmo001/groundwork-ui/define/gw-app-bar.js");
  await import("@timmo001/groundwork-ui/define/gw-sortable.js");

  const tokens = document.createElement("style");

  tokens.textContent = `:root { ${[1, 2, 3, 4]
    .map((step) => `--gw-space-${step}: ${step * 0.25}rem;`)
    .join(" ")} }`;
  document.head.append(tokens);

  const openers: Record<string, string> = {};
  let closes: string[] = [];
  let taken = false;

  const deepActive = () => {
    let active: Element | null = document.activeElement;

    while (active?.shadowRoot?.activeElement) {
      active = active.shadowRoot.activeElement;
    }

    return active;
  };

  /** An element's parent, or the host of the shadow root it tops. */
  const above = (node: Node) =>
    node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);

  // The nearest named element around one, and the parts on the way to it
  const where = (element: Element | null) => {
    const parts: string[] = [];
    const root = element?.getRootNode();

    // A gw-button's own button is the gw-button
    const start =
      root instanceof ShadowRoot && root.host.localName === "gw-button"
        ? root.host
        : element;

    for (let node: Node | null = start; node; node = above(node)) {
      if (!(node instanceof HTMLElement)) continue;

      if (node.dataset.key !== undefined) {
        return [node.dataset.key, ...parts].join(" ");
      }

      const part = node.getAttribute("part");

      if (part === "handle") parts.unshift(node.textContent?.trim() ?? "");

      if (part !== null) parts.unshift(part);
    }

    return element?.localName ?? "";
  };

  const keyed = (key: string) => {
    const found = document.querySelector(`[data-key="${key}"]`);

    return found instanceof HTMLElement ? found : null;
  };

  const inShadow = (host: Element | null | undefined, selector: string) =>
    host?.shadowRoot?.querySelector(selector) ?? null;

  const moreOf = (bar: Element | null) => inShadow(bar, "[part=more]");

  /** What of `layer` is in the page's light DOM, if it has been made. */
  const hostOf = (layer: string) =>
    keyed(
      layer.endsWith(":nav") || layer.endsWith(":more")
        ? layer.slice(0, layer.lastIndexOf(":"))
        : layer.replace(/:[^/]+$/, ""),
    );

  // A press on a button in `container` opens a sheet, popover or dialog
  const button = (layer: string, text: string, open: () => void) => {
    const made = document.createElement("button");

    made.type = "button";
    made.dataset.key = `open:${layer}`;
    made.textContent = text;
    made.addEventListener("click", open);

    return made;
  };

  const show = (
    layer: string,
    parent: HTMLElement,
    anchor: Element,
    slot = "",
  ) => {
    const kind = layer.split("/").at(-1) ?? "";
    let overlay = keyed(layer);

    if (overlay === null) {
      overlay = document.createElement(`gw-${kind}`);
      overlay.dataset.key = layer;
      overlay.slot = slot;
      overlay.setAttribute("heading", kind);

      if (kind === "sheet") overlay.setAttribute("wide-side", "end");

      if (kind === "dialog") {
        const field = document.createElement("input");

        field.ariaLabel = "Name";
        field.dataset.key = `${layer}#field`;
        overlay.append(field);
      }

      fill(overlay, layer);
      parent.append(overlay);
    }

    // Only a popover takes an anchor, and the rest ignore it
    if ("show" in overlay && overlay.show instanceof Function)
      overlay.show(anchor);
  };

  function fill(container: HTMLElement, key: string) {
    for (const kind of ["sheet", "popover", "dialog"]) {
      const layer = `${key}/${kind}`;

      container.append(
        button(layer, kind, () => {
          const opener = keyed(`open:${layer}`);

          if (opener !== null) show(layer, container, opener);
        }),
      );
    }

    const menu = document.createElement("gw-menu-button");

    menu.dataset.key = `${key}/menu`;
    menu.label = "Menu";
    menu.items = ["sheet", "popover", "dialog", "none"].map((value) => ({
      value,
      label: value,
    }));
    menu.addEventListener("select", (event) => {
      // Not one from a menu further in
      if (event.target !== menu || !(event instanceof CustomEvent)) return;

      const value = String(event.detail.value);

      if (value !== "none") {
        show(`${key}/menu/${value}`, container, menu);
      }
    });

    const sortable = document.createElement("gw-sortable");

    sortable.dataset.key = `${key}/sort`;
    sortable.label = "Order";
    sortable.items = ["a", "b", "c"].map((value) => ({
      value,
      label: value,
    }));

    const bar = document.createElement("gw-app-bar");

    bar.dataset.key = `${key}/bar`;
    bar.setAttribute("menu-below", "2000");

    const link = document.createElement("a");

    link.href = "#one";
    link.textContent = "One";
    bar.append(link);

    for (const kind of ["popover", "dialog"]) {
      const layer = `${key}/bar/${kind}`;

      // In the bar, so a press in it isn't one outside the bar
      const action = button(layer, kind.slice(0, 1), () => {
        show(layer, bar, action, "end");
      });

      action.slot = "actions";
      bar.append(action);
    }

    for (const kind of ["sheet", "popover"]) {
      const layer = `${key}/bar:more/${kind}`;

      const folded = button(layer, kind, () => {
        const more = moreOf(bar);

        if (more !== null) show(layer, bar, more, "end");
      });

      folded.slot = "actions";
      folded.setAttribute("data-overflow", "");
      // Too wide to ever fit, so it's always in More
      folded.style.cssText = "flex: none; width: 800px";
      bar.append(folded);
    }

    container.append(menu, sortable, bar);
  }

  const surfaceOpen = (element: Element | null) =>
    element?.matches(":popover-open") === true;

  const openLayers = () =>
    [...document.querySelectorAll("[data-key]")].flatMap((element) => {
      const key = element.getAttribute("data-key") ?? "";

      switch (element.localName) {
        case "gw-sheet":
        case "gw-popover":
        case "gw-dialog": {
          return "open" in element && element.open === true ? [key] : [];
        }

        case "gw-menu-button": {
          return surfaceOpen(inShadow(element, "#menu")) ? [key] : [];
        }

        case "gw-sortable": {
          const moves = inShadow(element, "gw-popover");

          return moves !== null && "open" in moves && moves.open === true
            ? [`${key}:${moves.getAttribute("heading")}`]
            : [];
        }

        case "gw-app-bar": {
          return [
            ...("menuOpen" in element && element.menuOpen === true
              ? [`${key}:nav`]
              : []),
            ...(surfaceOpen(inShadow(moreOf(element), "#menu"))
              ? [`${key}:more`]
              : []),
          ];
        }

        default: {
          return [];
        }
      }
    });

  const opener = (layer: string): Element | null => {
    const host = hostOf(layer);

    if (layer.endsWith(":nav")) return inShadow(host, "[part=menu]");

    if (layer.endsWith(":more")) {
      return inShadow(moreOf(host), "[popovertarget]");
    }

    const sort = /:([^/:]+)$/.exec(layer);

    if (sort !== null && layer.includes("/sort:")) {
      return (
        [...(host?.shadowRoot?.querySelectorAll("[part=handle]") ?? [])].find(
          (handle) => handle.textContent?.trim() === `Move ${sort[1]}`,
        ) ?? null
      );
    }

    if (layer.endsWith("/menu")) return inShadow(host, "[popovertarget]");

    const from = /^(.*(?:\/menu|:more))\/[a-z]+$/.exec(layer);

    // Opened by a menu's item, so the menu's button is what opened it
    if (from?.[1] !== undefined) return opener(from[1]);

    return keyed(`open:${layer}`);
  };

  const scrim = (element: Element) =>
    element.getAttribute("part") === "scrim" ||
    element.classList.contains("gw-scrim");

  /** What a press at a point lands on, through shadow roots. */
  const hit = (x: number, y: number) => {
    let found = document.elementFromPoint(x, y);

    for (;;) {
      const inner = found?.shadowRoot?.elementFromPoint(x, y);

      if (!inner || inner === found) return found;

      found = inner;
    }
  };

  /** The element that shows `layer`. */
  const elementOf = (layer: string): Element | null => {
    const host = hostOf(layer);

    if (layer.endsWith(":more")) return moreOf(host);

    return isSortKey(layer) ? inShadow(host, "gw-popover") : host;
  };

  /** Whether a press at a point is outside the layer `top`. */
  const outside = (top: string, x: number, y: number) => {
    const found = hit(x, y);

    if (found === null) return false;

    // Its own scrim, or for a dialog its backdrop, or else not of it at all
    const layer = elementOf(top);

    if (found instanceof HTMLDialogElement) {
      const box = found.getBoundingClientRect();

      return x < box.left || x > box.right || y < box.top || y > box.bottom;
    }

    for (let node: Node | null = found; node; node = above(node)) {
      if (node === layer) return scrim(found);
    }

    return true;
  };

  const isSortKey = (key: string) => /\/sort:[^/]+$/.test(key);

  const spots = [5, 150, 300, 450, 600, 750, 890].flatMap((x) =>
    [690, 400, 200, 100, 5].map((y) => ({ x, y })),
  );

  const point = (top: string, at: Tap) => {
    // With nothing open, a spot with nothing on it
    if (top === "") return { x: 890, y: 690 };

    const beneath =
      at === "beneath"
        ? [...document.querySelectorAll("[data-key^='open:']")].flatMap(
            (element) => {
              const box = element.getBoundingClientRect();

              return box.width > 0
                ? [{ x: box.x + box.width / 2, y: box.y + box.height / 2 }]
                : [];
            },
          )
        : [];

    return (
      [...beneath, ...spots].find(({ x, y }) => outside(top, x, y)) ?? null
    );
  };

  const item = (menu: string, name: string) => {
    const host = hostOf(menu);

    if (menu.endsWith(":nav")) return host?.querySelector(":scope > a") ?? null;

    if (isSortKey(menu)) return inShadow(host, `[part~=${name}]`);

    const button = menu.endsWith(":more") ? moreOf(host) : host;

    return (
      [...(button?.shadowRoot?.querySelectorAll("#menu button") ?? [])].find(
        (entry) => entry.textContent?.trim() === name,
      ) ?? null
    );
  };

  const settle = (within: Document | ShadowRoot = document) => {
    for (const element of within.querySelectorAll("*")) {
      for (const animation of element.getAnimations()) {
        // A loading ring spins for ever
        if (animation.effect?.getComputedTiming().endTime !== Infinity) {
          animation.finish();
        }
      }

      if (element.shadowRoot) settle(element.shadowRoot);
    }
  };

  const lab: Lab = {
    missed: "",
    opener,
    item,
    point,
    settle: () => settle(),
    stray: (top) => {
      inShadow(
        elementOf(top),
        top.endsWith("/dialog") ? "dialog" : ".gw-scrim",
      )?.dispatchEvent(new MouseEvent("click", { detail: 1 }));
    },
    note: (layer) => {
      closes = [];
      taken = false;
      lab.missed = "";

      if (layer !== "") openers[layer] = where(opener(layer));
    },
    field: (layer) => keyed(`${layer}#field`),
    discard: (layer) => inShadow(keyed(layer), "[part=discard-confirm]"),
    blur: () => {
      const active = deepActive();

      if (active instanceof HTMLElement) active.blur();
    },
    request: () => {
      taken = !window.dispatchEvent(
        new Event("gw-close-request", { cancelable: true }),
      );
    },
    observe: () => {
      const sortMenu = [...document.querySelectorAll("gw-sortable")]
        .map((element) => inShadow(element, "gw-popover"))
        .find(
          (moves) => moves !== null && "open" in moves && moves.open === true,
        );

      const edited = [...document.querySelectorAll("input")].find(
        (field) => field.value !== "",
      );

      return JSON.stringify({
        open: openLayers().sort(),
        focus: where(deepActive()),
        openers,
        closes,
        taken,
        watching: watching.size,
        moves: [...(sortMenu?.querySelectorAll("button") ?? [])].flatMap(
          (button) => {
            const part = button.getAttribute("part") ?? "";

            return part.startsWith("move-") && !button.disabled ? [part] : [];
          },
        ),
        value: edited?.value ?? "",
        asking:
          edited !== undefined &&
          inShadow(edited.closest("gw-dialog"), "[data-view=discard]") !== null,
        missed: lab.missed,
      });
    },
  };

  window.lab = lab;

  // Bubbling, as an app around the layers would hear them
  document.addEventListener("close", (event) => {
    if (!(event.target instanceof HTMLElement)) return;

    closes.push(where(event.target));
  });

  root.dataset.key = "page";
  // A width of its own, for each bar to fold its actions against
  root.style.cssText = "width: 600px; margin-inline-start: 100px";
  fill(root, "page");
}
