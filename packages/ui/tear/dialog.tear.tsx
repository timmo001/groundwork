/**
 * A tear model test for `gw-dialog` in Chromium: opening it with `show()`
 * or the app's `open`, typing, Esc, Save, Discard and closing from the app.
 * However it opens, it opens clean, showing its content rather than the
 * discard question, and `open` agrees with whether it shows. Esc, however
 * often, never closes it with changes unsaved. A popover closing or a file
 * picker dismissed inside it leaves it open. `mise run test:browser` runs
 * it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "show" }
  | { readonly op: "open"; readonly open: boolean }
  | { readonly op: "type" }
  | { readonly op: "key"; readonly key: string }
  /** Esc three times in a row, when the browser stops letting a page cancel. */
  | { readonly op: "escapes" }
  | { readonly op: "save" }
  | { readonly op: "discard" }
  /** Opens and closes a popover inside it, or dismisses a file picker. */
  | { readonly op: "inside"; readonly what: "popover" | "file" };

interface Snap {
  readonly shown: boolean;
  readonly open: boolean;
  readonly dirty: boolean;
  /** Whether it shows the discard question in place of its content. */
  readonly asking: boolean;
}

/** Whether it showed, and had changes, before this step, and the step. */
interface State {
  wasShown: boolean;
  wasDirty: boolean;
  last: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    if (action.op === "type") {
      if (await tab.locator("gw-dialog #note").isVisible()) {
        await tab.locator("gw-dialog #note").fill("edited");
      }
    } else if (action.op === "key") await tab.keyboard.press(action.key);
    else if (action.op === "escapes") {
      for (let press = 0; press < 3; press++) {
        await tab.keyboard.press("Escape");
      }
    } else if (action.op === "save") {
      if (await tab.locator("gw-dialog #save").isVisible()) {
        await tab.locator("gw-dialog #save").click();
      }
    } else if (action.op === "discard") {
      // The dialog's own: the popover inside it has one too
      const discard = tab
        .getByRole("dialog", { name: "Note" })
        .locator("[part=discard-confirm]")
        .first();

      if (await discard.isVisible()) await discard.click();
    } else if (action.op === "inside") {
      await tab.evaluate((what) => {
        const popover = document.querySelector("gw-popover");

        // The events alone: a file picker can't open in a test
        if (what === "file") {
          document
            .querySelector("#file")
            ?.dispatchEvent(new Event("cancel", { bubbles: true }));
        } else if (popover?.checkVisibility() === true) {
          popover.show();
          popover.close();
        }
      }, action.what);
    } else {
      await tab.evaluate((step) => {
        const dialog = document.querySelector("gw-dialog");

        if (dialog === null) return;

        if (step.op === "show") dialog.show();
        else if (step.op === "open") dialog.open = step.open;
      }, action);
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const dialog = document.querySelector("gw-dialog");
      const surface = dialog?.shadowRoot?.querySelector("dialog");

      return JSON.stringify({
        shown: surface?.open ?? false,
        open: dialog?.hasAttribute("open") ?? false,
        dirty: dialog?.dirty ?? false,
        asking: surface?.dataset.view === "discard",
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
  id: "dialog",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ wasShown: false, wasDirty: false, last: null }),
  choices: (): Choice<Step>[] => [
    step({ op: "show" }, 2),
    step({ op: "open", open: true }, 2),
    step({ op: "open", open: false }),
    step({ op: "type" }, 3),
    step({ op: "key", key: "Escape" }, 2),
    step({ op: "escapes" }, 2),
    step({ op: "save" }, 2),
    step({ op: "discard" }),
    step({ op: "inside", what: "popover" }),
    step({ op: "inside", what: "file" }),
  ],
  act(w, { ui }) {
    const before = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    w.state.last = ui;
    w.state.wasShown = before?.shown ?? false;
    w.state.wasDirty = before?.dirty ?? false;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.open === snap.shown,
      "open-matches",
      `open is ${snap.open} while it ${snap.shown ? "shows" : "is hidden"}`,
    );

    const escaped =
      w.state.last?.op === "escapes" ||
      (w.state.last?.op === "key" && w.state.last.key === "Escape");

    if (escaped && w.state.wasShown && w.state.wasDirty) {
      assert(
        snap.shown && snap.dirty,
        "escape-keeps-changes",
        `Esc ${snap.shown ? "cleared its changes" : "closed it"} with changes unsaved`,
      );
    }

    if (w.state.last?.op === "inside" && w.state.wasShown) {
      assert(
        snap.shown,
        "inside-stays-inside",
        `a ${w.state.last.what} closing inside it closed it too`,
      );
    }

    if (snap.shown && !w.state.wasShown) {
      assert(!snap.dirty, "opens-clean", "it opened already changed");
      assert(
        !snap.asking,
        "opens-on-content",
        "it opened on the discard question",
      );
    }
  },
});

/** Runs in the page: a dialog with a field, a popover, a file field and a Save button. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");

  const dialog = document.createElement("gw-dialog");

  dialog.setAttribute("heading", "Note");

  const note = document.createElement("input");

  note.id = "note";

  const save = document.createElement("button");

  save.id = "save";
  save.slot = "actions";
  save.value = "save";
  save.setAttribute("value", "save");
  save.textContent = "Save";

  const popover = document.createElement("gw-popover");

  popover.setAttribute("heading", "Help");
  popover.textContent = "What a note is for";

  const file = document.createElement("input");

  file.id = "file";
  file.type = "file";
  dialog.append(note, file, popover, save);
  root.append(dialog);
}
