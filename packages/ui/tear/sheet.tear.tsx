/**
 * A tear model test for `gw-sheet` in Chromium: opening it from a button,
 * pressing a `gw-expansion` inside it, opening a `gw-dialog` inside it, then
 * Tab, Shift+Tab, the arrow keys, Space and Esc, and Esc in the same task as
 * `show()`. While it's open the focus never leaves it, since the page behind
 * isn't inert; only Esc closes it, never the expansion's own `toggle`; Esc
 * closes the dialog inside it on its own; Esc straight after `show()` closes
 * it; and when it closes the focus goes back to where it was.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "open" }
  | { readonly op: "expand" }
  | { readonly op: "ask" }
  | { readonly op: "open-escape" }
  | { readonly op: "key"; readonly key: string };

interface Snap {
  readonly open: boolean;
  /** Whether the dialog inside it is open. */
  readonly asking: boolean;
  /** Whether the focus is inside the sheet, through its shadow roots. */
  readonly inside: boolean;
  /** The focused element's id, or its tag where it has none. */
  readonly focus: string;
}

/** The snapshot before this step and the step, so a close shows in `check`. */
interface State {
  prev: Snap | null;
  last: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (tab, action) => {
    if (action.op === "open") await tab.click("#opener");
    else if (action.op === "expand") await tab.click("gw-expansion summary");
    else if (action.op === "ask") await tab.click("#ask");
    else if (action.op === "key") await tab.keyboard.press(action.key);
    // No key press from the test arrives before the sheet's `toggle`, so the
    // page opens it and sends Esc to what has the focus in the same task
    else {
      await tab.evaluate(() => {
        document.querySelector("gw-sheet")?.show();

        let active: Element | null = document.activeElement;

        while (active?.shadowRoot?.activeElement) {
          active = active.shadowRoot.activeElement;
        }

        active?.dispatchEvent(
          new KeyboardEvent("keydown", {
            key: "Escape",
            bubbles: true,
            composed: true,
            cancelable: true,
          }),
        );
      });
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const sheet = document.querySelector("gw-sheet");
      let active: Element | null = document.activeElement;

      while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
      }

      // Up through parents and shadow hosts to the sheet, or out of it
      let node: Node | null = active;

      while (node !== null && node !== sheet) {
        node =
          node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
      }

      return JSON.stringify({
        open: sheet?.shadowRoot?.querySelector(":popover-open") !== null,
        asking:
          sheet?.querySelector("gw-dialog")?.shadowRoot?.querySelector("dialog")
            ?.open ?? false,
        inside: node === sheet,
        focus: active?.id || active?.localName || "",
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

export default test<Step, State, { ui: typeof page }>({
  id: "sheet-focus",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    // The dialog is modal, so Esc is all there is while it's open
    if (snap?.asking === true) return [step({ op: "key", key: "Escape" })];

    return [
      ...(snap?.open === true
        ? [step({ op: "expand" }, 3), step({ op: "ask" }, 2)]
        : [step({ op: "open" }, 3), step({ op: "open-escape" }, 2)]),
      ...["Tab", "Shift+Tab"].map((key) => step({ op: "key", key }, 4)),
      ...["ArrowDown", "ArrowUp", "Space", "Escape"].map((key) =>
        step({ op: "key", key }),
      ),
    ];
  },
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { prev, last } = w.state;

    if (snap === undefined) return;

    if (last?.op === "open-escape") {
      assert(
        !snap.open,
        "escape-straight-after-opening",
        `Esc in the same task as show() left it open, with ${snap.focus} focused`,
      );
      assert(
        prev === null || snap.focus === prev.focus,
        "focus-returns",
        `focus went from ${prev?.focus} to ${snap.focus}`,
      );
    }

    if (prev?.asking === true) {
      assert(
        snap.open && !snap.asking,
        "escape-closes-innermost",
        `Esc left the sheet ${snap.open ? "open" : "closed"} and its dialog ${snap.asking ? "open" : "closed"}`,
      );
    }

    if (snap.open) {
      assert(snap.inside, "focus-stays-inside", `focus left for ${snap.focus}`);
    } else if (prev?.open === true) {
      // Pressing the expansion inside fires its own `toggle`, which isn't
      // the sheet's
      const expanded =
        last?.op === "expand" ||
        (last?.op === "key" &&
          last.key === "Space" &&
          prev.focus === "summary");

      assert(
        !expanded,
        "expansion-keeps-it-open",
        `it closed on ${JSON.stringify(last)} with ${prev.focus} focused`,
      );

      // It only ever opens from its button, so that's where the focus returns
      assert(
        snap.focus === "opener",
        "focus-returns",
        `focus went to ${snap.focus} as it closed`,
      );
    }
  },
});

/** Runs in the page: buttons around a sheet of a button for a dialog, a field, an expansion and three radios. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");
  await import("@timmo001/groundwork-ui/define/gw-expansion.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");

  const opener = document.createElement("button");

  opener.id = "opener";
  opener.textContent = "Filters";

  const sheet = document.createElement("gw-sheet");

  sheet.setAttribute("heading", "Filters");
  opener.addEventListener("click", () => sheet.toggle());

  const name = document.createElement("input");

  name.id = "name";

  const radios = ["small", "medium", "large"].map((size) => {
    const radio = document.createElement("input");

    radio.type = "radio";
    radio.name = "size";
    radio.id = size;

    return radio;
  });

  const expansion = document.createElement("gw-expansion");

  expansion.setAttribute("heading", "More");
  expansion.append("Hidden until it opens");

  const ask = document.createElement("button");
  const dialog = document.createElement("gw-dialog");

  ask.id = "ask";
  ask.textContent = "Save as";
  dialog.setAttribute("heading", "Save as");
  ask.addEventListener("click", () => dialog.show());

  // The radios end the sheet, so Tab leaves the group last
  sheet.append(ask, dialog, name, expansion, ...radios);

  const after = document.createElement("button");

  after.id = "after";
  after.textContent = "After";
  root.append(opener, sheet, after);
}
