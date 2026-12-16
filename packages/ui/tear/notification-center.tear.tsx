/**
 * A tear model test for `gw-notification-center` and `gw-toaster` in
 * Chromium: adding cards at either end, dismissing them with their close
 * button or `dismiss()`, Clear all by its button or `clear()`, showing toasts
 * and letting tear's clock move on. A dismissed card never comes back, the
 * center shows exactly the cards the app put in, in its order, with the empty
 * state and Clear all to match, and `dismiss` fires once per card. Each toast
 * stays for its `duration`, in the order they were shown, then leaves for
 * good, which a trial with reduced motion checks. `mise run test:browser`
 * runs it.
 *
 * @module
 */
import { assert, choice, knownBug, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

/** How long each toast shows, in milliseconds, as the toaster's `duration`. */
const duration = 1000;

/** The toaster's fade out after `duration`, its `--gw-motion-slow` fallback. */
const fade = 350;

/** A dismissed card's fold, its `--gw-motion-normal` fallback. */
const fold = 250;

type Act =
  /**
   * The person's reduced motion setting, picked once as a trial starts. With
   * full motion the toasts' opacity and translate fades never finish under
   * tear's clock, likely as Chromium runs them on the compositor, so only a
   * trial with reduced motion sees a toast leave.
   */
  | { readonly op: "motion"; readonly reduce: boolean }
  /** The app puts a card in, last or first; a kept card cancels `dismiss`. */
  | {
      readonly op: "add";
      readonly id: string;
      readonly first: boolean;
      readonly keep: boolean;
    }
  | { readonly op: "close"; readonly id: string }
  | { readonly op: "dismiss"; readonly id: string }
  /** The close button pressed twice, as a double click on it would. */
  | { readonly op: "close-twice"; readonly id: string }
  /** The close button, then Clear all while the card still folds away. */
  | { readonly op: "close-then-clear"; readonly id: string }
  | { readonly op: "clear-button" }
  | { readonly op: "clear" }
  | { readonly op: "toast"; readonly id: string }
  | { readonly op: "wait"; readonly ms: number };

interface Snap {
  /** The cards' ids, in the order the center shows them. */
  readonly cards: readonly string[];
  /** Whether every card is a list item. */
  readonly listItems: boolean;
  readonly listShown: boolean;
  readonly emptyShown: boolean;
  readonly clearShown: boolean;
  /** Each `dismiss` and `clear` the page heard, in order. */
  readonly events: readonly {
    readonly type: string;
    readonly id: string;
    readonly canceled: boolean;
    /** When it fired, by the page's clock. */
    readonly at: number;
  }[];
  /** The toasts' messages, top to bottom. */
  readonly toasts: readonly string[];
  /** When each toast was shown, by the page's clock. */
  readonly shownAt: Readonly<Record<string, number>>;
  readonly now: number;
}

/** What the app did, which the page can't say once a card or toast has gone. */
interface State {
  /** Whether the trial runs with reduced motion, once it's picked. */
  reduce: boolean | null;
  /** The cards the center should show, in order. */
  order: string[];
  keep: string[];
  dismissed: string[];
  /** How many times Clear all was pressed or `clear()` called. */
  clears: number;
  next: number;
  /** Every toast shown, oldest first. */
  toasts: string[];
  /** Toasts seen on screen once and gone since. */
  gone: string[];
  /** Dismissed cards that have folded away and left the page. */
  goneCards: string[];
  /** Dismissed cards pressed again, or cleared, while still folding away. */
  pressedAgain: string[];
  /**
   * Dismissed cards past their fold, and toasts past their `duration` with
   * reduced motion, by the page's time when a snapshot showed them so. The
   * `finish` that removes them lands on a frame after their animation's end,
   * which a `wait` draws, so they're gone once the clock has passed that
   * time.
   */
  dueCards: Record<string, number>;
  dueToasts: Record<string, number>;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 900 },
  act: async (tab, action) => {
    // Clicked by event: cards open out and fold away on the page's
    // animation frames, which tear holds while an action runs, so
    // Playwright's wait for a still target would never end
    const close = (id: string) =>
      tab
        .locator(`gw-notification#${id} [part=dismiss]`)
        .dispatchEvent("click");

    const clear = () =>
      tab.locator("gw-notification-center [part=clear]").dispatchEvent("click");

    switch (action.op) {
      case "motion": {
        await tab.emulateMedia({
          reducedMotion: action.reduce ? "reduce" : "no-preference",
        });
        break;
      }

      case "add":
      case "dismiss":
      case "clear":
      case "toast": {
        await tab.evaluate((step) => {
          const center = document.querySelector("gw-notification-center");

          if (center === null) return;

          if (step.op === "add") {
            const card = document.createElement("gw-notification");

            card.id = step.id;
            card.setAttribute("heading", step.id);
            card.toggleAttribute("data-keep", step.keep);
            card.textContent = `Card ${step.id}`;

            if (step.first) center.prepend(card);
            else center.append(card);
          } else if (step.op === "dismiss") {
            for (const card of center.querySelectorAll("gw-notification")) {
              if (card.id === step.id) card.dismiss();
            }
          } else if (step.op === "clear") {
            center.clear();
          } else {
            const shown = JSON.parse(document.body.dataset.shown ?? "{}");

            shown[step.id] = Date.now();
            document.body.dataset.shown = JSON.stringify(shown);
            document.querySelector("gw-toaster")?.show(step.id);
          }
        }, action);
        break;
      }

      case "close": {
        await close(action.id);
        break;
      }

      case "close-twice": {
        await close(action.id);
        await close(action.id);
        break;
      }

      case "close-then-clear": {
        await close(action.id);
        await clear();
        break;
      }

      case "clear-button": {
        await clear();
        break;
      }

      // Nothing happens, but the turn draws a frame once the clock has
      // moved on, which delivers the `finish` of an animation that ended
      case "wait": {
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const center = document.querySelector("gw-notification-center");
      const root = center?.shadowRoot;
      const cards = [...(center?.querySelectorAll("gw-notification") ?? [])];

      const shown = (element: Element | null | undefined) =>
        element instanceof HTMLElement &&
        !element.hidden &&
        element.closest("[hidden]") === null;

      return JSON.stringify({
        cards: cards.map((card) => card.id),
        listItems: cards.every(
          (card) => card.getAttribute("role") === "listitem",
        ),
        listShown: shown(root?.querySelector("[part=list]")),
        emptyShown: shown(root?.querySelector("slot[name=empty]")),
        clearShown: shown(root?.querySelector("[part=clear]")),
        events: JSON.parse(document.body.dataset.events ?? "[]"),
        toasts: [
          ...(document
            .querySelector("gw-toaster")
            ?.shadowRoot?.querySelectorAll("[part=toast]") ?? []),
        ].map((toast) => toast.textContent ?? ""),
        shownAt: JSON.parse(document.body.dataset.shown ?? "{}"),
        now: Date.now(),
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

/** When the page first let a card's dismiss through, or `undefined`. */
const dismissedAt = (snap: Snap, id: string) =>
  snap.events.find(
    (event) => event.type === "dismiss" && event.id === id && !event.canceled,
  )?.at;

/** The cards on the page that aren't folding away after a dismiss. */
const shownCards = (snap: Snap) =>
  snap.cards.filter((id) => dismissedAt(snap, id) === undefined);

/** The cards a dismiss takes away: all but the kept ones. */
const dismiss = (state: State, ids: readonly string[]) => {
  const leaving = ids.filter((id) => !state.keep.includes(id));

  state.order = state.order.filter((id) => !leaving.includes(id));
  state.dismissed.push(
    ...leaving.filter((id) => !state.dismissed.includes(id)),
  );
};

export default test<Step, State, { ui: typeof page }>({
  id: "notification-center",
  maxSteps: 21,
  hosts: { ui: page },
  state: () => ({
    reduce: null,
    order: ["n1", "n2"],
    keep: [],
    dismissed: [],
    clears: 0,
    next: 3,
    toasts: [],
    gone: [],
    goneCards: [],
    pressedAgain: [],
    dueCards: {},
    dueToasts: {},
  }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const id = `n${w.state.next}`;

    if (w.state.reduce === null) {
      return [
        step({ op: "motion", reduce: false }),
        step({ op: "motion", reduce: true }),
      ];
    }

    const shown = snap === undefined ? [] : shownCards(snap);
    // Clear all over a card still folding away fires its dismiss again, the
    // known bug below, so it's left to `close-then-clear` and kept rare to
    // let most trials run on past it
    const settled = shown.length === (snap?.cards.length ?? 0);

    return [
      step({ op: "add", id, first: false, keep: false }, 9),
      step({ op: "add", id, first: true, keep: false }, 6),
      step({ op: "add", id, first: false, keep: true }, 3),
      ...shown.flatMap((card) => [
        step({ op: "close", id: card }, 6),
        step({ op: "dismiss", id: card }, 3),
      ]),
      ...shown
        .slice(0, 1)
        .flatMap((card) => [
          step({ op: "close-twice", id: card }),
          step({ op: "close-then-clear", id: card }),
        ]),
      ...(settled && snap?.clearShown === true
        ? [step({ op: "clear-button" }, 4)]
        : []),
      ...(settled ? [step({ op: "clear" }, 2)] : []),
      step({ op: "toast", id: `t${w.state.toasts.length + 1}` }, 9),
      step({ op: "wait", ms: 400 }, 6),
      step({ op: "wait", ms: duration + fade + 100 }, 3),
    ];
  },
  act(w, { ui }) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { state } = w;

    // From the last snapshot: what has left since, and what's due to go
    if (snap !== undefined) {
      for (const id of state.toasts) {
        const at = snap.shownAt[id];

        if (at === undefined) continue;

        const shown = snap.toasts.includes(id);

        if (!shown && !state.gone.includes(id)) state.gone.push(id);

        if (
          shown &&
          state.reduce === true &&
          snap.now - at >= duration &&
          state.dueToasts[id] === undefined
        ) {
          state.dueToasts[id] = snap.now;
        }
      }

      for (const id of state.dismissed) {
        if (!snap.cards.includes(id) && !state.goneCards.includes(id)) {
          state.goneCards.push(id);
        }
      }

      for (const id of snap.cards) {
        const at = dismissedAt(snap, id);

        if (
          at !== undefined &&
          snap.now - at >= fold &&
          state.dueCards[id] === undefined
        ) {
          state.dueCards[id] = snap.now;
        }
      }
    }

    switch (ui.op) {
      case "motion": {
        state.reduce = ui.reduce;
        break;
      }

      case "add": {
        state.next += 1;

        if (ui.keep) state.keep.push(ui.id);

        if (ui.first) state.order.unshift(ui.id);
        else state.order.push(ui.id);

        break;
      }

      case "close":
      case "dismiss": {
        dismiss(state, [ui.id]);
        break;
      }

      case "close-twice": {
        dismiss(state, [ui.id]);
        state.pressedAgain.push(ui.id);
        break;
      }

      case "close-then-clear":
      case "clear-button":
      case "clear": {
        // Clear all reaches cards still folding away from an earlier dismiss
        state.pressedAgain.push(
          ...(snap?.cards ?? []).filter((id) => state.dismissed.includes(id)),
          ...(ui.op === "close-then-clear" ? [ui.id] : []),
        );
        dismiss(state, [...state.order]);
        state.clears += 1;
        break;
      }

      case "toast": {
        state.toasts.push(ui.id);
        break;
      }

      case "wait": {
        w.env.advance(ui.ms);
        break;
      }
    }

    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { state } = w;

    if (snap === undefined) return;

    const shown = shownCards(snap);

    const back = snap.cards.filter(
      (id) =>
        state.goneCards.includes(id) ||
        (state.dismissed.includes(id) && shown.includes(id)),
    );

    assert(
      back.length === 0,
      "dismissed-never-return",
      `${back.join(", ")} showed again after being dismissed`,
    );

    const lingering = snap.cards.filter(
      (id) => snap.now > (state.dueCards[id] ?? Infinity),
    );

    assert(
      lingering.length === 0,
      "dismissed-card-leaves",
      `${lingering.join(", ")} still on the page after folding away`,
    );

    assert(
      shown.length === state.order.length,
      "count-matches-items",
      `${shown.length} cards show for ${state.order.length} put in`,
    );
    assert(
      shown.join() === state.order.join(),
      "cards-in-order",
      `[${shown.join(", ")}] for [${state.order.join(", ")}]`,
    );
    assert(snap.listItems, "cards-are-list-items", "a card isn't a list item");

    const empty = snap.cards.length === 0;

    assert(
      snap.emptyShown === empty && snap.listShown === !empty,
      "empty-state-matches",
      `the empty state ${snap.emptyShown ? "shows" : "is hidden"} and the list ${snap.listShown ? "shows" : "is hidden"} with ${snap.cards.length} cards`,
    );
    assert(
      snap.clearShown === !empty,
      "clear-all-matches",
      `Clear all ${snap.clearShown ? "shows" : "is hidden"} with ${snap.cards.length} cards`,
    );

    const dismisses = (id: string) =>
      snap.events.filter((event) => event.type === "dismiss" && event.id === id)
        .length;

    // A card pressed again while it folds away fires dismiss again, as
    // `dismiss()` doesn't know it's already leaving. Reported, not fixed here
    const firedAgain = state.dismissed.filter(
      (id) => dismisses(id) > 1 && state.pressedAgain.includes(id),
    );

    for (const id of state.dismissed) {
      assert(
        dismisses(id) === 1 || firedAgain.includes(id),
        "dismiss-fires-once",
        `${id} fired dismiss ${dismisses(id)} times`,
      );
    }

    const clears = snap.events.filter((event) => event.type === "clear").length;

    assert(
      clears === state.clears,
      "clear-fires-per-press",
      `clear fired ${clears} times for ${state.clears} presses`,
    );

    for (const id of state.toasts) {
      const at = snap.shownAt[id];

      if (at === undefined || snap.now - at >= duration) continue;

      assert(
        snap.toasts.includes(id),
        "toast-stays-for-duration",
        `${id} left at ${snap.now - at} ms`,
      );
    }

    const overdue = snap.toasts.filter(
      (id) => snap.now > (state.dueToasts[id] ?? Infinity),
    );

    assert(
      overdue.length === 0,
      "toast-leaves-after-duration",
      `${overdue.join(", ")} still shows after fading out`,
    );

    const returned = snap.toasts.filter((id) => state.gone.includes(id));

    assert(
      returned.length === 0,
      "gone-toast-stays-gone",
      `${returned.join(", ")} showed again after leaving`,
    );

    const order = state.toasts.filter((id) => snap.toasts.includes(id));

    assert(
      snap.toasts.join() === order.join(),
      "toasts-in-show-order",
      `[${snap.toasts.join(", ")}] for [${order.join(", ")}]`,
    );

    if (firedAgain.length > 0) knownBug("dismiss-fires-while-leaving");
  },
});

/** Runs in the page: a center of two cards, and a toaster. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-notification-center.js");
  await import("@timmo001/groundwork-ui/define/gw-notification.js");
  await import("@timmo001/groundwork-ui/define/gw-toast.js");

  const record = (event: Event) => {
    const target = event.target;

    if (!(target instanceof HTMLElement)) return;

    // A kept card cancels its dismiss, as an app may to keep one
    if (event.type === "dismiss" && target.hasAttribute("data-keep")) {
      event.preventDefault();
    }

    const events = JSON.parse(document.body.dataset.events ?? "[]");

    events.push({
      type: event.type,
      id: target.id,
      canceled: event.defaultPrevented,
      at: Date.now(),
    });
    document.body.dataset.events = JSON.stringify(events);
  };

  document.addEventListener("dismiss", record);
  document.addEventListener("clear", record);

  const center = document.createElement("gw-notification-center");

  for (const id of ["n1", "n2"]) {
    const card = document.createElement("gw-notification");

    card.id = id;
    card.setAttribute("heading", id);
    card.textContent = `Card ${id}`;
    center.append(card);
  }

  const toaster = document.createElement("gw-toaster");

  // Written out, since the build moves this function away from `duration`
  toaster.setAttribute("duration", "1000");
  root.append(center, toaster);
}
