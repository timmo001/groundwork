/**
 * A tear model test for `gw-expansion` in Chromium: pressing its summary
 * with a click, Enter or Space, pressing a button in `actions`, the app
 * setting `open`, and putting a new panel in its place with the same
 * `storage-key`. `open`, its attribute, the native `<details>`, the
 * summary's expanded state and whether the content shows always agree; a
 * press is kept under `storage-key` and the app's `open` isn't; and a new
 * panel comes back as it was kept. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "press" }
  | { readonly op: "action" }
  | { readonly op: "key"; readonly key: string }
  /** The app sets `open`, which isn't a press, so nothing is kept. */
  | { readonly op: "set"; readonly open: boolean }
  /** A new panel with the same `storage-key`, starting as `open` says. */
  | { readonly op: "remount"; readonly open: boolean };

interface Snap {
  readonly open: boolean;
  readonly attr: boolean;
  readonly details: boolean;
  /** Whether the slotted content is on screen. */
  readonly shown: boolean;
  /** The summary's `expanded` in the accessibility tree, as a string. */
  readonly expanded: string;
  /** What's kept under the panel's `storage-key`, as stored. */
  readonly stored: string | null;
  /** `summary`, the action's or the button's id, or the focused tag. */
  readonly focus: string;
  /** Whether the summary draws the `mark`. */
  readonly marked: boolean;
  /** The summary's name in the accessibility tree. */
  readonly name: string;
}

/** The key the panel keeps whether it's open under. */
export const storageKey = "tear-expansion";

/** The snapshot before this step and what it did, so `check` sees changes. */
interface State {
  prev: Snap | null;
  last: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: async (tab, action) => {
    if (action.op === "press") await tab.click("gw-expansion summary");
    else if (action.op === "action") await tab.click("#action");
    else if (action.op === "key") await tab.keyboard.press(action.key);
    else if (action.op === "set") {
      await tab.evaluate((open) => {
        const expansion = document.querySelector("gw-expansion");

        if (expansion !== null) expansion.open = open;
      }, action.open);
    } else {
      await tab.evaluate((open) => {
        const old = document.querySelector("gw-expansion");
        const expansion = document.createElement("gw-expansion");

        // The same content moves over, as a page drawing it again would
        expansion.append(...(old?.childNodes ?? []));
        expansion.setAttribute("heading", "Backups");
        expansion.setAttribute("mark", "{}");
        expansion.toggleAttribute("open", open);
        expansion.setAttribute("storage-key", "tear-expansion");
        old?.replaceWith(expansion);
      }, action.open);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: async (tab) => {
    const snap = await tab.evaluate(() => {
      const expansion = document.querySelector("gw-expansion");
      let active: Element | null = document.activeElement;

      while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
      }

      return {
        open: expansion?.open ?? false,
        attr: expansion?.hasAttribute("open") ?? false,
        details: expansion?.shadowRoot?.querySelector("details")?.open ?? false,
        shown: document.querySelector("#body")?.checkVisibility() ?? false,
        stored: localStorage.getItem("tear-expansion"),
        focus: active?.id || active?.localName || "",
        marked: expansion?.shadowRoot?.querySelector("summary gw-mark") != null,
      };
    });

    // The summary's expanded state comes from the browser, not an attribute,
    // so it's read from the accessibility tree
    const cdp = await tab.context().newCDPSession(tab);

    const { result } = await cdp.send("Runtime.evaluate", {
      expression:
        "document.querySelector('gw-expansion')?.shadowRoot?.querySelector('summary')",
    });

    const { nodes } = await cdp.send("Accessibility.getPartialAXTree", {
      objectId: result.objectId,
      fetchRelatives: false,
    });

    await cdp.detach();

    const expanded = nodes[0]?.properties?.find(
      (property) => property.name === "expanded",
    )?.value.value;

    const name = String(nodes[0]?.name?.value ?? "");

    return JSON.stringify({ ...snap, expanded: String(expanded), name });
  },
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

/** Whether an action presses the summary itself, as someone would. */
const presses = (action: Act, prev: Snap) =>
  action.op === "press" ||
  (action.op === "key" &&
    prev.focus === "summary" &&
    (action.key === "Enter" || action.key === "Space"));

export default test<Step, State, { ui: typeof page }>({
  id: "expansion",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null }),
  choices: (): Choice<Step>[] => [
    step({ op: "press" }, 3),
    step({ op: "action" }),
    ...["Tab", "Shift+Tab", "Enter", "Space"].map((key) =>
      step({ op: "key", key }, 2),
    ),
    step({ op: "set", open: true }),
    step({ op: "set", open: false }),
    step({ op: "remount", open: true }),
    step({ op: "remount", open: false }),
  ],
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const state = snap.open ? "open" : "shut";

    assert(snap.marked, "mark-drawn", `no mark while ${state}`);
    assert(
      snap.name.split("Backups").length === 2,
      "name-said-once",
      `the summary is named ${snap.name}`,
    );

    assert(snap.attr === snap.open, "open-reflects", `attribute for ${state}`);
    assert(
      snap.details === snap.open,
      "details-matches",
      `<details> is ${snap.details ? "open" : "shut"} while it's ${state}`,
    );
    assert(
      snap.shown === snap.open,
      "content-shown-matches",
      `the content ${snap.shown ? "shows" : "is hidden"} while it's ${state}`,
    );
    assert(
      snap.expanded === String(snap.open),
      "expanded-matches",
      `the summary is expanded=${snap.expanded} while it's ${state}`,
    );

    const { prev, last } = w.state;

    if (prev === null || last === null) return;

    if (last.op === "remount") {
      const kept: boolean | null =
        prev.stored === null ? null : JSON.parse(prev.stored);

      assert(
        snap.open === (kept ?? last.open),
        "remount-restores",
        `${state} after a remount with ${prev.stored} kept, starting ${last.open ? "open" : "shut"}`,
      );
    } else if (last.op === "set") {
      assert(snap.open === last.open, "set-applies", `${state} after set`);
      assert(
        snap.stored === prev.stored,
        "set-not-kept",
        `${prev.stored} became ${snap.stored} from the app's open`,
      );
    } else if (presses(last, prev)) {
      assert(
        snap.open !== prev.open,
        "press-toggles",
        `still ${state} after a press`,
      );
      assert(
        snap.stored === JSON.stringify(snap.open),
        "press-kept",
        `${snap.stored} kept while it's ${state}`,
      );
    } else {
      // The action button, Tab, or a key somewhere other than the summary
      assert(
        snap.open === prev.open && snap.stored === prev.stored,
        "only-summary-toggles",
        `${prev.open ? "open" : "shut"} (${prev.stored}) became ${state} (${snap.stored}) from ${JSON.stringify(last)} on ${prev.focus}`,
      );
    }
  },
});

/** Runs in the page: a button before a shut panel with an action. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-expansion.js");

  const before = document.createElement("button");

  before.id = "before";
  before.textContent = "Before";

  const expansion = document.createElement("gw-expansion");

  expansion.setAttribute("heading", "Backups");
  expansion.setAttribute("mark", "{}");
  expansion.setAttribute("storage-key", storageKey);

  const action = document.createElement("button");

  action.id = "action";
  action.slot = "actions";
  action.textContent = "Back up now";

  const body = document.createElement("p");

  body.id = "body";
  body.textContent = "The last backup finished at 03:12.";
  expansion.append(action, body);
  root.append(before, expansion);
}
