/**
 * A tear model test for `gw-copy` in Chromium with `navigator.clipboard`
 * taken away, as over plain HTTP by a local name, which `localhost` hides.
 * Pressing Copy on the page or inside a modal `gw-dialog` copies the whole
 * value. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Place = "page" | "dialog";

interface Act {
  readonly place: Place;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, { place }) => {
    const paste = tab.locator("#paste");

    // Something else on the clipboard, so an earlier copy can't pass for this
    await paste.fill("stale");
    await paste.selectText();
    await tab.keyboard.press("Control+C");

    await tab.evaluate((open) => {
      const dialog = document.querySelector("gw-dialog");

      if (open) dialog?.show();
    }, place === "dialog");
    // Pressed by keys: a click waits on animation frames, which tear holds
    await tab.locator(`#on-${place} [part=copy]`).focus();
    await tab.keyboard.press("Enter");
    await tab.evaluate(() => document.querySelector("gw-dialog")?.close());

    await paste.fill("");
    await paste.focus();
    await tab.keyboard.press("Control+V");
  },
  observe: (tab) => tab.locator("#paste").inputValue(),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

export default test<Step, { last: Place | null }, { ui: typeof page }>({
  id: "copy",
  maxSteps: 3,
  hosts: { ui: page },
  state: () => ({ last: null }),
  choices: (): Choice<Step>[] => [
    choice<Step>({ ui: { place: "page" } }),
    choice<Step>({ ui: { place: "dialog" } }),
  ],
  act(w, { ui }) {
    w.state.last = ui.place;
    w.hosts.ui.send(ui);
  },
  check(w) {
    // Tear hands a browser host's snapshot over untyped
    const pasted: string | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (w.state.last === null || pasted === null) return;

    assert(
      pasted === `from the ${w.state.last}\nthe whole value ✓`,
      "copies-the-value",
      `pasted ${JSON.stringify(pasted)} from the ${w.state.last}`,
    );
  },
});

/** Runs in the page: no clipboard, a `gw-copy` on it and one in a dialog. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-copy.js");
  await import("@timmo001/groundwork-ui/define/gw-dialog.js");

  Object.defineProperty(navigator, "clipboard", { value: undefined });

  const copyFrom = (place: string) => {
    const copy = document.createElement("gw-copy");

    copy.id = `on-${place}`;
    copy.value = `from the ${place}\nthe whole value ✓`;

    return copy;
  };

  const dialog = document.createElement("gw-dialog");

  dialog.setAttribute("heading", "Code");
  dialog.append(copyFrom("dialog"));

  const paste = document.createElement("textarea");

  paste.id = "paste";
  root.append(copyFrom("page"), dialog, paste);
}
