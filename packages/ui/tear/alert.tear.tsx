/**
 * A tear model test for `gw-alert`'s `--gw-alert-max-block-size` in Chromium:
 * scrolling a capped alert with the wheel and the keys, capping and uncapping
 * one, and changing the text of one that's at its cap. A capped message that
 * overflows scrolls inside the alert, the body never grows past the cap, and
 * the heading and actions stay where they were while it scrolls; the message
 * has a tab stop only while it overflows a capped body, and an alert with no
 * cap, or a message that fits, has none. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

/**
 * The alerts on the page: capped and long, capped and short, uncapped and
 * long, one that's capped and uncapped, and one of plain text that starts
 * exactly as tall as its cap.
 */
const ids = ["tall", "short", "plain", "toggle", "text"] as const;

type Id = (typeof ids)[number];

type Act =
  | { readonly op: "wheel"; readonly id: Id }
  | { readonly op: "key"; readonly id: Id; readonly key: string }
  | { readonly op: "cap"; readonly capped: boolean }
  | { readonly op: "text"; readonly lines: number };

interface AlertSnap {
  /** The message's `tabindex`, or null. */
  readonly tabindex: string | null;
  readonly capped: boolean;
  /** Whether the message's content is taller than its box. */
  readonly overflows: boolean;
  readonly scrollTop: number;
  /** Whether the message has the focus. */
  readonly focused: boolean;
  /** The body's height, and the cap it computes to in pixels, or null for none. */
  readonly bodyHeight: number;
  readonly cap: number | null;
  /** The heading's top from the alert's, so it shows if it hasn't moved. */
  readonly headingTop: number;
  /** Whether the actions sit inside the alert's box. */
  readonly actionsInside: boolean;
}

type Snap = Readonly<Record<Id, AlertSnap>>;

interface State {
  prev: Snap | null;
  last: Act | null;
  /** Whether the toggled alert is capped. */
  capped: boolean;
}

const ui = browser<void, Act, string>({
  viewport: { width: 900, height: 1000 },
  // The alerts measure in a ResizeObserver, which runs on a frame, and Chromium
  // can drop the two tear draws as the page opens. Tear draws more for as long
  // as this waits, and an observer made after the alerts' runs after them
  start: (page) =>
    page.evaluate(
      () =>
        new Promise<void>((resolve) => {
          const measured = new ResizeObserver(() => {
            measured.disconnect();
            resolve();
          });

          measured.observe(document.body);
        }),
    ),
  act: async (page, action) => {
    if (action.op === "cap") {
      await page.evaluate((capped) => {
        document
          .getElementById("toggle")
          ?.style.setProperty(
            "--gw-alert-max-block-size",
            capped ? "6rem" : "none",
          );
      }, action.capped);

      return;
    }

    if (action.op === "text") {
      await page.evaluate((lines) => {
        const text = document.getElementById("text")?.firstChild;

        // In place, so the slot holds the same node, only taller
        if (text instanceof Text) text.data = "Failed\n".repeat(lines);
      }, action.lines);

      return;
    }

    if (action.op === "wheel") {
      // Chromium's own wheel input waits on frames tear's clock holds
      await page.evaluate((id) => {
        document
          .getElementById(id)
          ?.shadowRoot?.querySelector(".message")
          ?.scrollBy(0, 120);
      }, action.id);

      return;
    }

    const before = await page.evaluate((id) => {
      const message = document
        .getElementById(id)
        ?.shadowRoot?.querySelector(".message");

      if (message instanceof HTMLElement) message.focus();

      return message?.scrollTop ?? 0;
    }, action.id);

    await page.keyboard.press(action.key);
    // A key's scroll is smooth, so it takes a moment to start
    await page
      .waitForFunction(
        ([id, from]) =>
          (document.getElementById(id)?.shadowRoot?.querySelector(".message")
            ?.scrollTop ?? 0) !== from,
        [action.id, before] as const,
        { polling: 50, timeout: 400 },
      )
      .catch(() => undefined);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const snap = (id: string) => {
        const alert = document.getElementById(id);
        const root = alert?.shadowRoot;
        const message = root?.querySelector(".message");
        const body = root?.querySelector(".body");
        const heading = root?.querySelector("strong");
        const actions = alert?.querySelector("[slot=actions]");
        const box = root?.querySelector(".alert")?.getBoundingClientRect();
        const slotted = actions?.getBoundingClientRect();
        const cap = body ? getComputedStyle(body).maxBlockSize : "none";

        return {
          tabindex: message?.getAttribute("tabindex") ?? null,
          capped: message?.hasAttribute("data-capped") ?? false,
          overflows:
            message != null && message.scrollHeight > message.clientHeight + 1,
          scrollTop: message?.scrollTop ?? 0,
          focused: message != null && root?.activeElement === message,
          bodyHeight: body?.getBoundingClientRect().height ?? 0,
          cap: cap === "none" ? null : Number.parseFloat(cap),
          headingTop:
            (heading?.getBoundingClientRect().top ?? 0) - (box?.top ?? 0),
          actionsInside:
            slotted === undefined ||
            box === undefined ||
            (slotted.top >= box.top - 1 && slotted.bottom <= box.bottom + 1),
        };
      };

      return JSON.stringify(
        Object.fromEntries(
          ["tall", "short", "plain", "toggle", "text"].map((id) => [
            id,
            snap(id),
          ]),
        ),
      );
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
  id: "alert",
  maxSteps: 10,
  hosts: { ui },
  state: () => ({ prev: null, last: null, capped: false }),
  choices: (): Choice<Step>[] => [
    ...ids.flatMap((id) => [
      step({ op: "wheel", id }, 2),
      ...["PageDown", "PageUp", "End", "Home", "ArrowDown"].map((key) =>
        step({ op: "key", id, key }),
      ),
    ]),
    step({ op: "cap", capped: true }, 2),
    step({ op: "cap", capped: false }, 2),
    ...[3, 5, 8].map((lines) => step({ op: "text", lines }, 2)),
  ],
  act(w, { ui: action }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = action;

    if (action.op === "cap") w.state.capped = action.capped;

    w.hosts.ui.send(action);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { prev, last } = w.state;

    if (snap === undefined || prev === null || last === null) return;

    if (last.op === "wheel" && last.id === "tall") {
      assert(
        snap.tall.scrollTop > prev.tall.scrollTop || snap.tall.scrollTop > 0,
        "wheel-scrolls-message",
        `the wheel left the capped message at ${snap.tall.scrollTop}`,
      );
    }

    if (last.op === "key" && last.id === "tall") {
      const grows = ["PageDown", "End", "ArrowDown"].includes(last.key);

      assert(
        grows
          ? snap.tall.scrollTop >= prev.tall.scrollTop
          : snap.tall.scrollTop <= prev.tall.scrollTop,
        "keys-scroll-message",
        `${last.key} took the capped message from ${prev.tall.scrollTop} to ${snap.tall.scrollTop}`,
      );

      if (last.key === "End") {
        assert(
          snap.tall.scrollTop > 0,
          "end-scrolls-message",
          "End left the capped, overflowing message at the top",
        );
      }
    }

    if (last.op === "key") {
      // The key reached the message only if it can take the focus
      assert(
        snap[last.id].focused === (snap[last.id].tabindex !== null),
        "focusable-only-while-overflowing",
        `${last.id}'s message ${snap[last.id].focused ? "took" : "refused"} the focus with tabindex ${snap[last.id].tabindex}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { capped } = w.state;

    for (const id of ids) {
      const alert = snap[id];

      const isCapped =
        id === "tall" ||
        id === "short" ||
        id === "text" ||
        (id === "toggle" && capped);

      assert(
        (alert.cap !== null) === isCapped,
        "cap-follows-the-property",
        `${id} computes its cap as ${alert.cap}`,
      );
      assert(
        alert.tabindex === (isCapped && alert.overflows ? "0" : null),
        "tab-stop-only-while-overflowing",
        `${id} has tabindex ${alert.tabindex}, capped ${isCapped}, overflowing ${alert.overflows}`,
      );
      assert(
        alert.actionsInside,
        "actions-stay-in-view",
        `${id}'s actions left the alert`,
      );

      if (alert.cap !== null) {
        assert(
          alert.bodyHeight <= alert.cap + 1,
          "body-stays-in-cap",
          `${id}'s body is ${alert.bodyHeight}px with a cap of ${alert.cap}px`,
        );
      }
    }

    assert(
      snap.tall.overflows && snap.tall.tabindex === "0",
      "capped-long-message-scrolls",
      "the capped, long message doesn't overflow into a scroller",
    );
    assert(
      !snap.short.overflows && !snap.plain.overflows,
      "no-cap-no-scroll",
      "a message that fits, or with no cap, scrolls",
    );

    const { prev } = w.state;

    if (prev !== null) {
      assert(
        snap.tall.headingTop === prev.tall.headingTop,
        "heading-stays-put",
        `the capped alert's heading moved from ${prev.tall.headingTop} to ${snap.tall.headingTop} as the message scrolled`,
      );
    }
  },
});

/** Runs in the page: four alerts with a heading, a message and an action each. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-alert.js");
  await import("@timmo001/groundwork-ui/define/gw-button.js");

  const lines = (count: number) =>
    Array.from({ length: count }, (_, index) => {
      const line = document.createElement("p");

      line.textContent = `Check ${index + 1} failed with its own reason`;

      return line;
    });

  const alert = (id: string, cap: string | null, count: number) => {
    const element = document.createElement("gw-alert");
    const action = document.createElement("gw-button");

    element.id = id;
    element.setAttribute("heading", "Checks failed");
    element.style.margin = "0 0 16px";

    if (cap !== null)
      element.style.setProperty("--gw-alert-max-block-size", cap);

    action.slot = "actions";
    action.textContent = "Retry";
    element.append(...lines(count), action);

    return element;
  };

  const text = document.createElement("gw-alert");

  text.id = "text";
  text.style.whiteSpace = "pre";
  text.append("Failed\n".repeat(5));

  root.append(
    alert("tall", "6rem", 12),
    alert("short", "20rem", 1),
    alert("plain", null, 12),
    alert("toggle", null, 12),
    text,
  );

  // Capped at the height it has, so more text changes neither the body's size
  // nor the message's
  const height = text.shadowRoot
    ?.querySelector(".body")
    ?.getBoundingClientRect().height;

  text.style.setProperty("--gw-alert-max-block-size", `${height}px`);
}
