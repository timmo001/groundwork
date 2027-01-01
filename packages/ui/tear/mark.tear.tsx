/**
 * A tear model test for `gw-mark`'s logo in Chromium: changing it between one
 * that loads, one that fails and none, in any order, and clearing one before it
 * arrives. The letters show unless a logo has loaded, and the box keeps its
 * size. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Logo = "loads" | "fails" | "none" | "cleared";

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Logo;
}

const ui = browser<void, Logo, string>({
  viewport: { width: 400, height: 300 },
  // Waits on the image's own events, as tear holds the page's timers
  act: (page, logo) =>
    page.evaluate(async (next) => {
      const mark = document.querySelector("gw-mark");

      const urls = {
        loads:
          "data:image/svg+xml,<svg xmlns='http://www.w3.org/2000/svg' width='8' height='8'/>",
        fails: "data:image/png,broken",
        none: "",
      };

      mark?.setAttribute("logo", urls[next === "cleared" ? "loads" : next]);
      // The element updates in a microtask
      await Promise.resolve();

      if (next === "cleared") {
        mark?.setAttribute("logo", "");

        // Loaded after the cleared one, so that one has answered by now
        const later = new Image();

        later.src = urls.loads;
        await new Promise((resolve) => later.addEventListener("load", resolve));

        return;
      }

      const box = mark?.shadowRoot?.querySelector(".mark");

      if (!(box instanceof HTMLElement) || box.dataset["logo"] !== "loading") {
        return;
      }

      await new Promise<void>((resolve) => {
        const image = box.querySelector("img");

        image?.addEventListener("load", () => resolve(), { once: true });
        image?.addEventListener("error", () => resolve(), { once: true });
      });
    }, logo),
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (page) =>
    page.evaluate(() => {
      const mark = document.querySelector("gw-mark");
      const letters = mark?.shadowRoot?.querySelector(".letters");
      const box = mark?.getBoundingClientRect();

      return JSON.stringify({
        letters:
          letters instanceof HTMLElement &&
          getComputedStyle(letters).visibility === "visible"
            ? letters.dataset["letters"]
            : null,
        size: `${box?.width}x${box?.height}`,
      });
    }),
});

export default test<Step, { logo: Logo }, { ui: typeof ui }>({
  id: "mark",
  maxSteps: 6,
  hosts: { ui },
  state: () => ({ logo: "none" }),
  choices: (): Choice<Step>[] =>
    (["loads", "fails", "none", "cleared"] as const).map((logo) =>
      choice<Step>({ ui: logo }),
    ),
  act(w, { ui: logo }) {
    w.state.logo = logo;
    w.hosts.ui.send(logo);
  },
  check(w) {
    const json: string | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (json === null) return;

    const snap: { letters: string | null; size: string } = JSON.parse(json);
    const letters = w.state.logo === "loads" ? null : "HA";

    assert(
      snap.letters === letters,
      "letters-until-a-logo-loads",
      `with a logo that ${w.state.logo}, the letters are ${snap.letters}`,
    );
    assert(
      snap.size === "20x20",
      "box-keeps-its-size",
      `with a logo that ${w.state.logo}, the box is ${snap.size}`,
    );
  },
});

/** Runs in the page: one mark. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-mark.js");

  const mark = document.createElement("gw-mark");

  mark.setAttribute("name", "Home Assistant");
  root.append(mark);
}
