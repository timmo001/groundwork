/**
 * A tear model test for `gw-popover` (anchored under its button) and
 * `gw-dialog` in Chromium, which share the discard step: change the form, press Close, and the discard question shows
 * within a time bound. Swapping the view while gliding the height of a
 * popover pinned by anchor positioning once hung Chromium's layout, so an
 * act that doesn't return fails the run. `mise run test:browser discard-hang`
 * runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Tag = "gw-popover" | "gw-dialog";

type Act = {
  readonly on: Tag;
  readonly op: "show" | "type" | "close" | "keep";
};

interface Snap {
  readonly views: readonly { dirty: boolean; asking: boolean }[];
}

/** How long the question may take to show after Close. */
const bound = 2000;

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    const popover = tab.locator(action.on);

    if (action.op === "show") {
      await tab.evaluate((tag) => {
        const element = document.querySelector(tag);
        const anchor = document.querySelector("#anchor");

        if (element === null || anchor === null) return;

        for (const name of ["gw-popover", "gw-dialog"] as const) {
          const other = document.querySelector(name);

          if (other !== null && other !== element) other.close();
        }

        if (tag === "gw-popover") element.show(anchor);
        else element.show();
      }, action.on);
    } else if (action.op === "type") {
      if (await popover.locator("#note").isVisible()) {
        await popover.locator("#note").fill("edited");
      }
    } else if (action.op === "keep") {
      const keep = popover.locator("[part=discard-keep]");

      if (await keep.isVisible()) await keep.click();
    } else {
      const close = popover.locator("[part=close]");

      if (!(await close.isVisible())) return;

      const dirty = await tab.evaluate(
        (tag) => document.querySelector(tag)?.dirty ?? false,
        action.on,
      );

      await close.click({ timeout: bound });

      if (dirty) {
        await popover
          .locator("[part=discard-question]")
          .waitFor({ state: "visible", timeout: bound });
      }
    }
  },
  observe: (tab) =>
    tab.evaluate(() => {
      const views = (["gw-popover", "gw-dialog"] as const).map((tag) => {
        const element = document.querySelector(tag);

        const surface = element?.shadowRoot?.querySelector(
          "[part=surface], [part=dialog]",
        );

        return {
          dirty: element?.dirty ?? false,
          asking:
            surface instanceof HTMLElement &&
            surface.dataset.view === "discard",
        };
      });

      return JSON.stringify({ views });
    }),
});

const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? undefined : JSON.parse(json);
};

interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, Record<string, never>, { ui: typeof page }>({
  id: "discard-hang",
  maxSteps: 10,
  hosts: { ui: page },
  state: () => ({}),
  choices: (): Choice<Step>[] =>
    (["gw-popover", "gw-dialog"] as const).flatMap((on) => [
      step({ on, op: "show" }, 2),
      step({ on, op: "type" }, 3),
      step({ on, op: "close" }, 3),
      step({ on, op: "keep" }),
    ]),
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    for (const view of snap.views) {
      assert(
        !view.asking || view.dirty,
        "asks-only-when-changed",
        "it asked to discard with nothing changed",
      );
    }
  },
});

/** Runs in the page: a popover under a button, with a form that grows on input. */
export async function mount(root: HTMLElement) {
  await import("@timmo001/groundwork-ui/define/gw-popover.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");

  const anchor = document.createElement("button");

  anchor.id = "anchor";
  anchor.textContent = "New session";

  const popover = document.createElement("gw-popover");

  popover.setAttribute("heading", "New session");

  const note = document.createElement("input");

  note.id = "note";

  const more = document.createElement("p");

  more.hidden = true;
  more.textContent = "More options for the machine you picked";
  more.style.height = "6rem";
  note.addEventListener("input", () => {
    more.hidden = false;
  });
  popover.append(note, more);

  const dialog = document.createElement("gw-dialog");

  dialog.setAttribute("heading", "Note");

  const field = document.createElement("input");

  field.id = "note";
  dialog.append(field);
  root.append(anchor, popover, dialog);
}
