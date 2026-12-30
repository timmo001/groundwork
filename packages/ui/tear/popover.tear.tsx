/**
 * A tear model test for `gw-popover` in Chromium: opening it from its
 * button, typing in its field, Tab and Shift+Tab through a form with a radio
 * group and skipped controls, and from something inside it that Tab doesn't
 * stop on, Esc, a click outside, the close button, and
 * Keep editing or Discard once it asks. The focus never leaves it while it
 * shows and goes back to the button as it closes; a clean one closes at
 * once, one with edits asks first and a click outside leaves it be; a click
 * outside never reaches what's under it; `close` fires once per close; and
 * too tall for both sides of its button, it opens on the one with more room.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "trigger" }
  /** The app opens it in the middle, with no button to go back to. */
  | { readonly op: "center" }
  | { readonly op: "type" }
  | { readonly op: "key"; readonly key: string }
  | { readonly op: "outside" }
  /** Tabs from something inside that isn't a Tab stop, after every stop. */
  | { readonly op: "loose"; readonly key: string }
  | { readonly op: "part"; readonly part: string }
  | { readonly op: "action"; readonly value: string }
  /**
   * Opens it too tall for either side from its button moved to `top`, notes
   * the side it took, and closes it again.
   */
  | { readonly op: "tall"; readonly top: number };

interface Snap {
  readonly shown: boolean;
  readonly dirty: boolean;
  /** Whether it shows the discard question in place of its content. */
  readonly asking: boolean;
  readonly focusInside: boolean;
  readonly focusOnTrigger: boolean;
  /** The part of its own that has the focus, such as `close`. */
  readonly focusPart: string | null;
  /** How many times `close` has fired, and the last `returnValue`. */
  readonly closes: number;
  readonly returnValue: string;
  /** Clicks on the button under the spot a click outside lands on. */
  readonly behind: number;
  /** The side of its button it last took when too tall for both. */
  readonly side: string | null;
}

interface State {
  act: Act | null;
  before: Snap | null;
  /** Whether it was opened from its button rather than in the middle. */
  anchored: boolean;
}

/** Where a click outside lands, on the button under it. */
const outside = { x: 700, y: 600 };

const ui = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (page, action) => {
    const quick = { timeout: 1000 };

    switch (action.op) {
      case "tall": {
        await page.evaluate(async (top) => {
          const trigger = document.getElementById("trigger");
          const popover = document.querySelector("gw-popover");
          const surface = popover?.shadowRoot?.querySelector("[part=surface]");

          if (trigger === null || popover === null || !surface) return;

          const filler = document.createElement("div");
          const home = trigger.style.top;

          filler.style.height = "2000px";
          popover.dataset.measuring = "";
          popover.append(filler);
          trigger.style.top = `${top}px`;
          popover.show(trigger);
          // Reading the offset lays it out, so the side is taken. Its scale
          // grows from the edge it opens from, so its box wouldn't do
          document.body.dataset.side =
            surface instanceof HTMLElement &&
            surface.offsetTop >= trigger.getBoundingClientRect().bottom
              ? "under"
              : "over";

          const closed = new Promise((done) =>
            popover.addEventListener("close", done, { once: true }),
          );

          popover.close();
          await closed;
          filler.remove();
          trigger.style.top = home;
          delete popover.dataset.measuring;
        }, action.top);
        break;
      }

      case "trigger": {
        await page.mouse.click(60, 56);
        break;
      }

      case "center": {
        await page.evaluate(() => document.querySelector("gw-popover")?.show());
        break;
      }

      case "type": {
        await page
          .locator("#name")
          .focus(quick)
          .catch(() => undefined);
        await page.keyboard.type("x");
        break;
      }

      case "key": {
        await page.keyboard.press(action.key);
        break;
      }

      case "loose": {
        await page
          .locator("#loose [part=listbox]")
          .focus(quick)
          .catch(() => undefined);
        await page.keyboard.press(action.key);
        break;
      }

      case "outside": {
        await page.mouse.click(outside.x, outside.y);
        break;
      }

      case "part": {
        await page
          .locator(`gw-popover [part=${action.part}]`)
          .click(quick)
          .catch(() => undefined);
        break;
      }

      case "action": {
        await page
          .locator(`gw-popover [value=${action.value}]`)
          .click(quick)
          .catch(() => undefined);
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const popover = document.querySelector("gw-popover");
      const surface = popover?.shadowRoot?.querySelector("[part=surface]");
      const active = document.activeElement;

      return JSON.stringify({
        shown: surface?.matches(":popover-open") === true,
        dirty: popover?.dirty === true,
        asking:
          surface instanceof HTMLElement && surface.dataset.view === "discard",
        focusInside: active !== null && popover?.contains(active) === true,
        focusOnTrigger: active?.id === "trigger",
        focusPart:
          popover?.shadowRoot?.activeElement?.getAttribute("part") ?? null,
        closes: Number(document.body.dataset.closes ?? "0"),
        returnValue: popover?.returnValue ?? "",
        behind: Number(document.body.dataset.behind ?? "0"),
        side: document.body.dataset.side ?? null,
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

export default test<Step, State, { ui: typeof ui }>({
  id: "popover",
  maxSteps: 14,
  hosts: { ui },
  state: () => ({ act: null, before: null, anchored: false }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap?.shown !== true) {
      return [
        step({ op: "trigger" }, 2),
        step({ op: "center" }),
        // The window is 700 tall
        step({ op: "tall", top: 40 }),
        step({ op: "tall", top: 600 }),
      ];
    }

    if (snap.asking) {
      return [
        step({ op: "part", part: "discard-keep" }),
        step({ op: "part", part: "discard-confirm" }),
        ...["Escape", "Tab", "Shift+Tab"].map((key) =>
          step({ op: "key", key }),
        ),
        step({ op: "outside" }),
      ];
    }

    return [
      step({ op: "type" }, 2),
      ...["Tab", "Shift+Tab"].map((key) => step({ op: "key", key }, 3)),
      ...["Tab", "Shift+Tab"].map((key) => step({ op: "loose", key }, 2)),
      step({ op: "key", key: "Escape" }, 2),
      step({ op: "outside" }, 2),
      step({ op: "trigger" }),
      step({ op: "part", part: "close" }),
      step({ op: "action", value: "cancel" }),
      step({ op: "action", value: "save" }),
    ];
  },
  act(w, { ui: action }) {
    const before = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;

    w.state.act = action;
    w.state.before = before;

    if (before?.shown !== true) w.state.anchored = action.op === "trigger";

    w.hosts.ui.send(action);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { act, before } = w.state;

    if (snap === undefined || act === null || before === null) return;

    const closed = before.shown && !snap.shown;
    const key = act.op === "key" ? act.key : null;

    assert(
      snap.closes - before.closes === (closed ? 1 : 0),
      "one-close-per-close",
      `${JSON.stringify(act)} fired close ${snap.closes - before.closes} times`,
    );

    if (act.op === "tall") {
      const roomier = act.top < 350 ? "under" : "over";

      assert(
        snap.side === roomier,
        "tall-takes-roomier-side",
        `from a button at ${act.top}px it opened ${snap.side}`,
      );
    }

    if (closed && w.state.anchored) {
      assert(
        snap.focusOnTrigger,
        "focus-returns",
        `${JSON.stringify(act)} closed it without the focus going back to its button`,
      );
    }

    if (before.shown && act.op === "outside") {
      assert(
        snap.behind === before.behind,
        "outside-presses-nothing",
        "the click outside reached the button under it",
      );
    }

    if (!before.shown) {
      assert(
        !snap.shown || (!snap.asking && !snap.dirty),
        "opens-clean",
        "it opened on the discard question or with edits",
      );

      return;
    }

    // A dismissal: Esc, the close button, a click outside or on its button
    const dismissal =
      key === "Escape" ||
      act.op === "outside" ||
      act.op === "trigger" ||
      (act.op === "part" && act.part === "close");

    if (before.asking) {
      if (
        key === "Escape" ||
        (act.op === "part" && act.part === "discard-keep")
      ) {
        assert(
          snap.shown && !snap.asking,
          "keep-returns",
          `${JSON.stringify(act)} on the question left it ${snap.shown ? "asking" : "closed"}`,
        );
      }

      if (act.op === "part" && act.part === "discard-confirm") {
        assert(!snap.shown, "discard-closes", "Discard left it open");
      }

      return;
    }

    if (dismissal && !before.dirty) {
      assert(
        !snap.shown,
        "clean-closes",
        `${JSON.stringify(act)} left a clean popover open`,
      );
    }

    if (dismissal && before.dirty) {
      assert(
        snap.shown,
        "dirty-stays",
        `${JSON.stringify(act)} closed it with edits and no question`,
      );

      if (key === "Escape" || (act.op === "part" && act.part === "close")) {
        assert(
          snap.asking,
          "dirty-asks",
          `${JSON.stringify(act)} didn't ask first`,
        );
      }
    }

    // Nothing follows it, so Tab from it wraps to the first stop
    if (act.op === "loose" && act.key === "Tab") {
      assert(
        snap.focusPart === "close",
        "loose-tab-wraps",
        `Tab from after the last stop went to ${snap.focusPart ?? "something other than the close button"}`,
      );
    }

    if (act.op === "action" && (act.value === "cancel" || before.dirty)) {
      assert(
        !snap.shown && snap.returnValue === act.value,
        "action-closes-with-value",
        `${act.value} left it ${snap.shown ? "open" : `closed with ${snap.returnValue}`}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    if (snap.shown) {
      assert(
        snap.focusInside,
        "focus-stays-inside",
        "the focus left the open popover",
      );
    }
  },
});

/**
 * Runs in the page: a button that toggles a popover holding a field, a
 * radio group, a disabled and a hidden button, Cancel and Save, then a list
 * driven from outside, whose listbox takes the focus but isn't a Tab stop, and a
 * button where a click outside lands.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-option-list.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");

  const trigger = document.createElement("button");
  const popover = document.createElement("gw-popover");
  const behind = document.createElement("button");
  let closes = 0;
  let pressed = 0;

  trigger.id = "trigger";
  trigger.textContent = "Rename";
  trigger.style.cssText =
    "position: fixed; left: 40px; top: 40px; width: 120px; height: 32px";
  trigger.addEventListener("click", () => popover.toggle(trigger));

  popover.setAttribute("heading", "Rename");
  popover.innerHTML = `
    <label>Name <input id="name"></label>
    <fieldset>
      <label><input type="radio" name="kind" value="a" checked> A</label>
      <label><input type="radio" name="kind" value="b"> B</label>
      <label><input type="radio" name="kind" value="c"> C</label>
    </fieldset>
    <button type="button" disabled>Disabled</button>
    <button type="button" hidden>Hidden</button>
    <a href="#help">Help</a>
    <button slot="actions" value="cancel">Cancel</button>
    <button slot="actions" value="save" data-needs-changes disabled>Save</button>
    <gw-option-list slot="actions" id="loose" focus-search="none" label="Recent"
      options='[{"value":"a","label":"Draft"}]'></gw-option-list>
  `;
  popover.addEventListener("close", () => {
    // Opened only to see which side it takes
    if (popover.dataset.measuring !== undefined) return;

    closes += 1;
    document.body.dataset.closes = String(closes);
  });

  behind.textContent = "Behind";
  behind.style.cssText =
    "position: fixed; left: 600px; top: 560px; width: 200px; height: 80px";
  behind.addEventListener("click", () => {
    pressed += 1;
    document.body.dataset.behind = String(pressed);
  });

  root.append(trigger, popover, behind);
}
