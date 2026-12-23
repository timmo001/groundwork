/**
 * A tear model test for `gw-toaster`, `toast()` and `dismissToast()` in
 * Chromium: showing toasts with and without keys and tones, showing a key
 * again, dismissing, hiding and showing the page, taking the toaster out and
 * putting it back, and letting tear's clock move on. A toast stays while it
 * has time left, which only passes while the page is shown and the toaster
 * in it, and leaves after. Showing a key that's still up updates that toast
 * where it is, at most three are up with those already leaving removed
 * first, and each message is announced once, by the one status region. `mise
 * run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

/** The toaster's `duration`, in milliseconds. */
const duration = 1000;

/** The shortest a `warning` or `danger` toast shows without its own duration. */
const caution = 6000;

/** The toaster's default `max`. */
const max = 3;

type Act =
  /**
   * The person's reduced motion setting, picked once as a trial starts. With
   * full motion a fade never finishes under tear's clock, so a leaving toast
   * stays up to be updated or removed for a new one.
   */
  | { readonly op: "motion"; readonly reduce: boolean }
  | {
      readonly op: "toast";
      readonly id: string;
      readonly key?: string;
      readonly tone?: "warning" | "danger" | "info";
      readonly duration?: number;
    }
  | { readonly op: "dismiss"; readonly key?: string }
  | { readonly op: "hidden"; readonly hidden: boolean }
  | { readonly op: "attached"; readonly attached: boolean }
  | { readonly op: "wait"; readonly ms: number };

interface Snap {
  /** The toasts, top to bottom, and whether each is fading out. */
  readonly toasts: readonly {
    readonly id: string;
    readonly leaving: boolean;
  }[];
  /** Every message the status region has had, in order. */
  readonly announced: readonly string[];
  readonly regions: number;
  readonly listHidden: boolean;
  /** Toasters that are children of the body, and toasts in a nested one. */
  readonly pageToasters: number;
  readonly nested: number;
  readonly now: number;
}

interface Toast {
  id: string;
  key: string;
  /** The time it had left when last seen. */
  left: number;
  dismissed: boolean;
  leaving: boolean;
}

/** What the app did, which the page can't say. */
interface State {
  reduce: boolean | null;
  hidden: boolean;
  attached: boolean;
  /** The toasts that should be up, oldest first. */
  toasts: Toast[];
  shown: string[];
  /** When the page was last seen, by its clock. */
  seenAt: number | null;
  /** Whether the last step let time pass, which also draws a frame. */
  waited: boolean;
  /** Leaving toasts with reduced motion, by when they were first seen so. */
  due: Record<string, number>;
  next: number;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    if (action.op === "motion") {
      await tab.emulateMedia({
        reducedMotion: action.reduce ? "reduce" : "no-preference",
      });

      return;
    }

    // Nothing happens, but the turn draws a frame once the clock has moved on
    if (action.op === "wait") return;

    await tab.evaluate((step) => {
      document.dispatchEvent(new CustomEvent("test-step", { detail: step }));
    }, action);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      document.dispatchEvent(new CustomEvent("test-observe"));

      return document.body.dataset.snap ?? "null";
    }),
});

/**
 * The page's snapshot, or `undefined` before the page has one. Tear hands a
 * browser host's snapshot over untyped, so it comes through JSON once to
 * arrive as the string `observe` wrote.
 */
const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  if (json === null) return undefined;

  const snap: Snap | null = JSON.parse(json);

  return snap ?? undefined;
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

/** The time a toast has left by this snapshot. */
const leftAt = (
  state: {
    readonly hidden: boolean;
    readonly attached: boolean;
    readonly seenAt: number | null;
  },
  snap: Snap,
  toast: { readonly left: number; readonly leaving: boolean },
) => {
  const running = !state.hidden && state.attached && !toast.leaving;

  return running && state.seenAt !== null
    ? toast.left - (snap.now - state.seenAt)
    : toast.left;
};

export default test<Step, State, { ui: typeof page }>({
  id: "toast",
  maxSteps: 24,
  hosts: { ui: page },
  state: () => ({
    reduce: null,
    hidden: false,
    attached: true,
    // The one `mount` shows, which makes the page's toaster, before its
    // `duration` is set
    toasts: [
      {
        id: "m0",
        key: "seed",
        left: 5000,
        dismissed: false,
        leaving: false,
      },
    ],
    shown: ["m0"],
    seenAt: null,
    waited: false,
    due: {},
    next: 1,
  }),
  choices: (w): Choice<Step>[] => {
    const { state } = w;
    const id = `m${state.next}`;

    if (state.reduce === null) {
      return [
        step({ op: "motion", reduce: false }),
        step({ op: "motion", reduce: true }),
      ];
    }

    return [
      // `toast()` would add a second toaster while this one is out
      ...(state.attached
        ? [
            step({ op: "toast", id }, 8),
            step({ op: "toast", id, tone: "warning" }, 2),
            step({ op: "toast", id, key: "a" }, 5),
            step({ op: "toast", id, key: "a", tone: "info" }, 2),
            step({ op: "toast", id, key: "b", tone: "danger" }, 2),
            step({ op: "toast", id, key: "b", duration: 2500 }, 2),
            step({ op: "dismiss", key: "a" }, 2),
            step({ op: "dismiss" }, 1),
          ]
        : []),
      step({ op: "wait", ms: 400 }, 8),
      step({ op: "wait", ms: 1630 }, 4),
      step({ op: "wait", ms: 6370 }, 2),
      step({ op: "hidden", hidden: !state.hidden }, state.hidden ? 5 : 2),
      step(
        { op: "attached", attached: !state.attached },
        state.attached ? 1 : 8,
      ),
    ];
  },
  act(w, { ui }) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { state } = w;

    // From the last snapshot: the time gone, and what has left or is leaving
    if (snap !== undefined) {
      state.toasts = state.toasts.flatMap((toast) => {
        const seen = snap.toasts.find((shown) => shown.id === toast.id);

        if (seen === undefined) return [];

        if (seen.leaving && state.reduce === true) {
          state.due[toast.id] ??= snap.now;
        } else {
          delete state.due[toast.id];
        }

        return [
          { ...toast, left: leftAt(state, snap, toast), leaving: seen.leaving },
        ];
      });
      state.seenAt = snap.now;
    }

    state.waited = ui.op === "wait";

    switch (ui.op) {
      case "motion": {
        state.reduce = ui.reduce;
        break;
      }

      case "toast": {
        const key = ui.key ?? ui.id;

        const usual =
          ui.tone === "warning" || ui.tone === "danger" ? caution : duration;

        const left = ui.duration ?? usual;
        const next = { key, id: ui.id, left, dismissed: false, leaving: false };
        const up = state.toasts.findIndex((toast) => toast.key === key);

        if (up === -1) {
          if (state.toasts.length >= max) {
            const leaving = state.toasts.filter((toast) => toast.leaving);
            const from = leaving.length > 0 ? leaving : state.toasts;

            // The one shown or updated longest ago goes
            const oldest = state.shown.find((id) =>
              from.some((toast) => toast.id === id),
            );

            state.toasts = state.toasts.filter((toast) => toast.id !== oldest);
          }

          state.toasts.push(next);
        } else {
          state.toasts[up] = next;
        }

        state.shown.push(ui.id);
        state.next += 1;
        break;
      }

      case "dismiss": {
        const named = (toast: Toast) =>
          ui.key === undefined || toast.key === ui.key;

        // With the page hidden there's no fade to wait for, though one
        // already running carries on
        state.toasts = state.toasts.flatMap((toast) => {
          if (!named(toast)) return [toast];

          if (state.hidden && !toast.leaving) return [];

          return [{ ...toast, dismissed: true }];
        });
        break;
      }

      case "hidden": {
        state.hidden = ui.hidden;
        break;
      }

      case "attached": {
        state.attached = ui.attached;

        // A fade can't finish out of the page, so those leaving go at once
        if (!ui.attached) {
          state.toasts = state.toasts.filter(
            (toast) => !toast.leaving && !toast.dismissed,
          );
        }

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

    const up = snap.toasts.map((toast) => toast.id);

    const expected = state.toasts
      .map((toast) => toast.id)
      .filter((id) => up.includes(id));

    assert(up.length <= max, "stack-is-capped", `${up.length} toasts are up`);
    assert(
      up.join() === expected.join(),
      "toasts-as-shown",
      `[${up.join(", ")}] for [${expected.join(", ")}]`,
    );

    for (const toast of state.toasts) {
      const seen = snap.toasts.find((shown) => shown.id === toast.id);
      const left = leftAt(state, snap, toast);
      const going = seen === undefined || seen.leaving;

      if (!toast.dismissed && !toast.leaving && left > 100) {
        assert(
          !going,
          "toast-stays-its-time",
          `${toast.id} is going with ${left} ms left`,
        );
      }

      if (toast.dismissed || left < -100) {
        assert(
          going,
          "toast-leaves-after-its-time",
          `${toast.id} is still up, ${-left} ms over`,
        );
      }
    }

    // The fade's `finish` lands on a frame, which only a wait draws
    const lingering = state.waited
      ? snap.toasts.filter(
          (toast) => snap.now > (state.due[toast.id] ?? Infinity),
        )
      : [];

    assert(
      lingering.length === 0,
      "faded-toast-is-removed",
      `${lingering.map((toast) => toast.id).join(", ")} still on the page`,
    );

    assert(
      new Set(snap.announced).size === snap.announced.length,
      "announced-once",
      `[${snap.announced.join(", ")}]`,
    );
    assert(
      snap.announced.every((id) => state.shown.includes(id)),
      "announces-only-messages",
      `[${snap.announced.join(", ")}]`,
    );

    if (state.waited && state.attached) {
      const unsaid = snap.toasts.filter(
        (toast) => !toast.leaving && !snap.announced.includes(toast.id),
      );

      assert(
        unsaid.length === 0,
        "every-toast-is-announced",
        `${unsaid.map((toast) => toast.id).join(", ")} never announced`,
      );
    }

    assert(snap.regions === 1, "one-status-region", `${snap.regions} regions`);
    assert(snap.listHidden, "list-is-hidden", "screen readers reach the list");
    assert(
      snap.pageToasters === (state.attached ? 1 : 0),
      "one-page-toaster",
      `${snap.pageToasters} toasters on the body`,
    );
    assert(
      snap.nested === 0,
      "nested-toaster-untouched",
      `${snap.nested} toasts in a toaster below the body`,
    );
  },
});

/** Runs in the page: a nested toaster, and the one `toast()` adds. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  const { dismissToast, toast } =
    await import("@timmo001/groundwork-ui/gw-toast.js");

  // One below the body, which `toast()` leaves alone
  const wrapper = document.createElement("div");
  const nested = document.createElement("gw-toaster");

  wrapper.append(nested);
  root.append(wrapper);

  // Written out, since the build moves this function away from the constants
  toast("m0", { key: "seed" });

  const toaster = document.body.querySelector(":scope > gw-toaster");
  const shadow = toaster?.shadowRoot;
  const region = shadow?.querySelector("[role=status]");
  const announced: string[] = [];
  let hidden = false;

  if (!toaster || !shadow || !region) return;

  toaster.setAttribute("duration", "1000");

  new MutationObserver(() => {
    const text = region.textContent ?? "";

    if (text !== "") announced.push(...text.split(" "));
  }).observe(region, { childList: true, subtree: true });

  Object.defineProperty(document, "hidden", {
    configurable: true,
    get: () => hidden,
  });

  document.addEventListener("test-step", (event) => {
    if (!(event instanceof CustomEvent)) return;

    const action = event.detail;

    if (action.op === "toast") {
      toast(action.id, {
        key: action.key,
        tone: action.tone,
        duration: action.duration,
      });
    } else if (action.op === "dismiss") {
      dismissToast(action.key);
    } else if (action.op === "hidden") {
      hidden = action.hidden;
      document.dispatchEvent(new Event("visibilitychange"));
    } else if (action.attached) {
      document.body.append(toaster);
    } else {
      toaster.remove();
    }
  });

  document.addEventListener("test-observe", () => {
    document.body.dataset.snap = JSON.stringify({
      toasts: [...shadow.querySelectorAll("[part=toast]")].map((element) => ({
        id: element.textContent ?? "",
        // Only the fade out holds its last frame
        leaving: element
          .getAnimations()
          .some(
            (animation) => animation.effect?.getTiming().fill === "forwards",
          ),
      })),
      announced,
      regions: shadow.querySelectorAll("[role=status], [aria-live]").length,
      listHidden:
        shadow.querySelector(".list")?.getAttribute("aria-hidden") === "true",
      pageToasters: document.body.querySelectorAll(":scope > gw-toaster")
        .length,
      nested: nested.shadowRoot?.querySelectorAll("[part=toast]").length ?? 0,
      now: Date.now(),
    });
  });
}
