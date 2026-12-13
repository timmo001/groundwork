/**
 * A tear model test for `gw-sheet` in Chromium: opening it from a button,
 * then Tab, Shift+Tab, the arrow keys, Space and Esc. While it's open the
 * focus never leaves it, since the page behind isn't inert, and when it
 * closes the focus goes back to the button that opened it. `mise run
 * test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  { readonly op: "open" } | { readonly op: "key"; readonly key: string };

interface Snap {
  readonly open: boolean;
  /** Whether the focus is inside the sheet, through its shadow roots. */
  readonly inside: boolean;
  /** The focused element's id, or its tag where it has none. */
  readonly focus: string;
}

/** Whether the sheet was open before this step, so a close shows in `check`. */
interface State {
  wasOpen: boolean;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (tab, action) => {
    if (action.op === "open") await tab.click("#opener");
    else await tab.keyboard.press(action.key);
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
  state: () => ({ wasOpen: false }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    return [
      ...(snap?.open === true ? [] : [step({ op: "open" }, 3)]),
      ...["Tab", "Shift+Tab"].map((key) => step({ op: "key", key }, 4)),
      ...["ArrowDown", "ArrowUp", "Space", "Escape"].map((key) =>
        step({ op: "key", key }),
      ),
    ];
  },
  act(w, { ui }) {
    w.state.wasOpen =
      snapOf(JSON.stringify(w.snapshots.ui ?? null))?.open ?? false;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    if (snap.open) {
      assert(snap.inside, "focus-stays-inside", `focus left for ${snap.focus}`);
    } else if (w.state.wasOpen) {
      // It only ever opens from its button, so that's where the focus returns
      assert(
        snap.focus === "opener",
        "focus-returns",
        `focus went to ${snap.focus} as it closed`,
      );
    }
  },
});

/** Runs in the page: buttons around a sheet of a field and three radios. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");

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

  // The radios end the sheet, so Tab leaves the group last
  sheet.append(name, ...radios);

  const after = document.createElement("button");

  after.id = "after";
  after.textContent = "After";
  root.append(opener, sheet, after);
}
