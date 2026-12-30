/**
 * A tear model test for `before-close` on `gw-sheet`, `gw-popover` and
 * `gw-dialog` in Chromium, as bottom sheets. Each step builds a fresh one,
 * opens it and closes it one way, with a listener that leaves it, refuses,
 * marks it dirty or marks it clean, with that way turned off, or with the
 * discard question already showing. Every way a person closes it sends one
 * event with its reason, a refusal leaves it as it was, down to the height a
 * swipe started from, and `close()` and Discard send none.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Tag = "gw-sheet" | "gw-popover" | "gw-dialog";

type Way =
  | "button"
  | "toggle"
  | "outside"
  | "escape"
  | "escapes"
  | "shell"
  | "watcher"
  | "swipe"
  | "action"
  | "close"
  | "discard";

type Mode = "allow" | "refuse" | "mark" | "clear" | "held" | "step" | "asking";

interface Act {
  readonly tag: Tag;
  readonly way: Way;
  readonly mode: Mode;
}

// A step goes to the page in parts, with tear running frames between them
const phases = ["open", "ready", "close"] as const;

type Sent = Act & { readonly phase: (typeof phases)[number] };

interface Snap {
  readonly open: boolean;
  readonly asking: boolean;
  /** `reason:returnValue` of each `before-close`. */
  readonly sent: readonly string[];
  /** Ones that reached the document, or could. */
  readonly leaked: number;
  /** `returnValue` of each `close`. */
  readonly closed: readonly string[];
  readonly backs: number;
  readonly returnValue: string;
  /** The surface's height before the way, and after. */
  readonly from: number;
  readonly to: number;
}

interface State {
  last: Act | null;
}

/** What the page keeps of the step's element. */
interface Watched {
  readonly subject: HTMLElementTagNameMap[Tag];
  readonly sent: string[];
  leaked: number;
  readonly closed: string[];
  backs: number;
  from: number;
}

declare global {
  interface Window {
    watched?: Watched;
  }
}

const page = browser<void, Sent, string>({
  viewport: { width: 400, height: 700 },
  act: async (tab, { tag, way, mode, phase }) => {
    if (phase === "open") {
      // So a sheet rests at once, rather than settling on tear's held clock
      await tab.emulateMedia({ reducedMotion: "reduce" });
      await tab.evaluate(
        (step) => {
          document.querySelector("#subject")?.remove();

          const subject = document.createElement(step.tag);
          const content = document.createElement("div");

          subject.id = "subject";
          subject.setAttribute("heading", "Note");
          content.style.height = "1000px";
          content.textContent = "Text";
          subject.append(content);

          if (step.tag === "gw-sheet") {
            subject.setAttribute("ask-before-close", "");
          } else {
            const save = document.createElement("button");

            save.slot = "actions";
            save.setAttribute("value", "save");
            save.textContent = "Save";
            subject.append(save);
          }

          if (step.mode === "held") {
            subject.setAttribute(
              step.way === "outside"
                ? "no-outside-close"
                : step.way === "swipe"
                  ? "no-swipe-close"
                  : "no-back-close",
              "",
            );
          }

          if (step.mode === "step") subject.setAttribute("back", "");

          const watched: Watched = {
            subject,
            sent: [],
            leaked: 0,
            closed: [],
            backs: 0,
            from: 0,
          };

          window.watched = watched;
          subject.addEventListener("before-close", (event) => {
            if (!(event instanceof CustomEvent)) return;

            watched.sent.push(
              `${event.detail.reason}:${event.detail.returnValue ?? "none"}`,
            );

            if (event.bubbles || event.composed || !event.cancelable) {
              watched.leaked += 1;
            }

            if (step.mode === "refuse") event.preventDefault();

            if (step.mode === "mark") subject.dirty = true;

            if (step.mode === "clear") subject.dirty = false;
          });
          subject.addEventListener("close", () => {
            watched.closed.push(
              "returnValue" in subject ? subject.returnValue : "",
            );
          });
          subject.addEventListener("back", () => {
            watched.backs += 1;
          });
          document.body.append(subject);
          subject.show();
        },
        { tag, way, mode },
      );

      return;
    }

    if (phase === "ready") {
      await tab.evaluate(
        (step) => {
          const subject = window.watched?.subject;

          if (subject === undefined) return;

          if (step.mode === "clear" || step.mode === "asking") {
            subject.dirty = true;
          }

          if ("returnValue" in subject) subject.returnValue = "before";
        },
        { mode },
      );

      if (mode === "asking") await tab.click("#subject [part=close]");

      return;
    }

    await tab.evaluate(() => {
      const watched = window.watched;

      if (watched === undefined) return;

      // What asking sent isn't what's being tried
      watched.sent.length = 0;
      watched.from =
        watched.subject.shadowRoot
          ?.querySelector("dialog, [part=surface]")
          ?.getBoundingClientRect().height ?? 0;
    });

    if (way === "button") await tab.click("#subject [part=close]");
    else if (way === "action") await tab.click("#subject [value=save]");
    else if (way === "discard") {
      await tab.click("#subject [part=discard-confirm]");
    } else if (way === "outside") await tab.mouse.click(5, 5);
    else if (way === "escape") await tab.keyboard.press("Escape");
    else if (way === "escapes") {
      await tab.keyboard.press("Escape");
      await tab.keyboard.press("Escape");
    } else if (way === "watcher") {
      // A press lets the next close request be refused, and with the focus
      // outside it, Esc is only the browser's close request, as Back is
      await tab.keyboard.press("Shift");
      await tab.evaluate(() => {
        let active: Element | null = document.activeElement;

        while (active?.shadowRoot?.activeElement) {
          active = active.shadowRoot.activeElement;
        }

        if (active instanceof HTMLElement) active.blur();
      });
      await tab.keyboard.press("Escape");
    } else if (way === "swipe") {
      const bar = await tab
        .locator("#subject [data-sheet-handle]")
        .boundingBox();

      if (bar !== null) {
        const x = bar.x + bar.width / 2;
        const y = bar.y + bar.height / 2;

        await tab.mouse.move(x, y);
        await tab.mouse.down();
        await tab.mouse.move(x, y + 300, { steps: 6 });
        await tab.mouse.up();
      }
    } else {
      await tab.evaluate((call) => {
        const subject = window.watched?.subject;

        if (subject === undefined) return;

        if (call === "shell") {
          window.dispatchEvent(
            new Event("gw-close-request", { cancelable: true }),
          );
        } else if (call === "toggle" && "toggle" in subject) {
          subject.toggle();
        } else {
          subject.close();
        }
      }, way);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      if (window.watched === undefined) return "null";

      const { subject, ...log } = window.watched;

      const surface = subject.shadowRoot?.querySelector(
        "dialog, [part=surface]",
      );

      const open = surface?.matches(":popover-open, [open]") ?? false;

      return JSON.stringify({
        ...log,
        to: surface?.getBoundingClientRect().height ?? 0,
        open,
        // A closed one keeps the question's view until it next opens
        asking:
          open &&
          surface instanceof HTMLElement &&
          surface.dataset.view === "discard",
        returnValue: "returnValue" in subject ? subject.returnValue : "",
      });
    }),
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap | null => JSON.parse(json);

/**
 * The page's snapshot, or `null` before the page has one. Tear hands a
 * browser host's snapshot over untyped, so it comes through JSON once to
 * arrive as the string `observe` wrote.
 */
const snapOf = (snapshot: string): Snap | null => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? null : parseSnap(json);
};

/** What each way is called in `before-close`; the rest send none. */
const reasons: Partial<Record<Way, string>> = {
  button: "button",
  toggle: "button",
  outside: "outside",
  escape: "back",
  escapes: "back",
  shell: "back",
  watcher: "back",
  swipe: "swipe",
  action: "action",
};

const backs: readonly Way[] = ["escape", "shell", "watcher"];

const ways = (tag: Tag): readonly Way[] => [
  "button",
  "outside",
  "escape",
  "escapes",
  "shell",
  "watcher",
  "swipe",
  "close",
  ...(tag === "gw-dialog" ? [] : ["toggle" as const]),
  ...(tag === "gw-sheet" ? [] : ["action" as const]),
];

/** The ways each mode can be tried. */
const suits = (tag: Tag, mode: Mode): readonly Way[] => {
  const all = ways(tag);

  if (mode === "held") {
    return ["outside", "swipe", ...backs];
  }

  if (mode === "step") return tag === "gw-dialog" ? [] : ["shell", "watcher"];

  // The question hides the close button, the actions and the bar
  if (mode === "asking") {
    return [
      ...all.filter(
        (way) =>
          way !== "button" &&
          way !== "action" &&
          way !== "swipe" &&
          way !== "escapes",
      ),
      "discard",
    ];
  }

  // A second Esc on a question, or on nothing, is another case
  if (mode === "mark" || mode === "clear" || mode === "allow") {
    return all.filter((way) => way !== "escapes");
  }

  return all;
};

const cases = (["gw-sheet", "gw-popover", "gw-dialog"] as const).flatMap(
  (tag) =>
    (
      ["allow", "refuse", "mark", "clear", "held", "step", "asking"] as const
    ).flatMap((mode) => suits(tag, mode).map((way) => ({ tag, way, mode }))),
);

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Sent;
}

export default test<Step, State, { ui: typeof page }>({
  id: "before-close",
  maxSteps: 8,
  hosts: { ui: page },
  state: () => ({ last: null }),
  choices: (): Choice<Step>[] =>
    cases.map((act) => choice<Step>({ ui: { ...act, phase: "open" } })),
  act(w, { ui }) {
    w.state.last = ui;

    for (const phase of phases) {
      // Past the 400ms after a drag in which a sheet swallows clicks, as
      // tear's clock starts at 0
      w.env.advance(500);
      w.hosts.ui.send({ ...ui, phase });
    }

    w.env.advance(500);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const act = w.state.last;

    if (snap === null || act === null) return;

    const { tag, way, mode } = act;
    const said = `${tag} ${way} ${mode}: ${JSON.stringify(snap)}`;
    const reason = reasons[way];

    const quiet =
      reason === undefined ||
      mode === "held" ||
      mode === "step" ||
      mode === "asking";

    const value = tag === "gw-sheet" ? "none" : way === "action" ? "save" : "";
    const event = `${reason}:${value}`;

    const sent = quiet ? [] : way === "escapes" ? [event, event] : [event];

    assert(snap.sent.join() === sent.join(), "sends", said);
    assert(snap.leaked === 0, "stays-on-the-element", said);
    assert(snap.backs === (mode === "step" ? 1 : 0), "steps-back", said);

    // A popup with edits has nothing for a press outside to do, and nor has
    // Back on a popover
    const ignored =
      (way === "outside" && tag !== "gw-sheet") ||
      (tag === "gw-popover" && (way === "shell" || way === "watcher"));

    let expected: "open" | "asking" | "closed" = "closed";

    if (way === "close" || way === "discard") expected = "closed";
    else if (mode === "refuse" || mode === "held" || mode === "step") {
      expected = "open";
    } else if (mode === "asking") {
      expected = way === "outside" && tag !== "gw-sheet" ? "asking" : "open";
    } else if (mode === "mark" && way !== "action") {
      expected = ignored ? "open" : "asking";
    }

    assert(snap.open === (expected !== "closed"), "open", said);
    assert(snap.asking === (expected === "asking"), "asking", said);
    assert(
      snap.closed.length === (expected === "closed" ? 1 : 0),
      "closes-once",
      said,
    );

    if (tag !== "gw-sheet") {
      const returned =
        expected !== "closed" ? "before" : way === "action" ? "save" : "";

      assert(snap.returnValue === returned, "return-value", said);
    }

    if (way === "swipe" && mode === "refuse") {
      assert(Math.abs(snap.to - snap.from) < 2, "rests-where-it-was", said);
    }
  },
});

/** Runs in the page: each step adds the element it tries. */
export async function mount() {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");
}
