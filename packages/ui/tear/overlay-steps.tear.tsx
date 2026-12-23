/**
 * A tear model test for the second step of `gw-popover` and `gw-sheet` in
 * Chromium: opening one from its button, going on with a button in its
 * content and back with Back or a close request (Android's back gesture),
 * the app dropping back to the first step itself, Tab, Shift+Tab, Enter,
 * Space, Esc and a click outside. While it's open the focus is always inside
 * it, one step shows, and Back shows only on the second; Esc and a click
 * outside close it from either step, and a close request steps back first.
 * The first step's option list lines up with the content's padding without
 * passing it, even with the popover's padding at 0, the second keeps its
 * padding, and the footer shows only while its button does.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Overlay = "popover" | "sheet";

type Act =
  | { readonly op: "open"; readonly overlay: Overlay }
  | { readonly op: "next" }
  | { readonly op: "back" }
  | { readonly op: "request" }
  | { readonly op: "drop" }
  | { readonly op: "tight" }
  | { readonly op: "key"; readonly key: string }
  | { readonly op: "outside" };

interface Snap {
  /** The overlay that's open, or "" with none. */
  readonly open: Overlay | "";
  /** Whether the focus is inside it, through its shadow roots. */
  readonly inside: boolean;
  /** The focused element's id, part or tag. */
  readonly focus: string;
  /** The steps of its content that show, such as "1". */
  readonly steps: string;
  /** Whether its Back button shows. */
  readonly back: boolean;
  /** What's wrong with where its list, second step or footer sit, or "". */
  readonly off: string;
}

interface State {
  prev: Snap | null;
  last: Act | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    const quick = { timeout: 1000 };

    // tear's clock holds a step's slide at its start, off to one side of the
    // overlay, so it lands before the next press
    await tab.evaluate(() => {
      for (const overlay of [
        ...document.querySelectorAll("gw-popover"),
        ...document.querySelectorAll("gw-sheet"),
      ]) {
        for (const element of overlay.shadowRoot?.querySelectorAll("*") ?? []) {
          for (const animation of element.getAnimations()) animation.finish();
        }
      }
    });

    switch (action.op) {
      case "open": {
        await tab.click(`#open-${action.overlay}`);
        break;
      }

      case "next": {
        await tab
          .locator("[data-next]:visible")
          .click(quick)
          .catch(() => undefined);
        break;
      }

      case "back": {
        await tab
          .locator("[part=back]:visible")
          .click(quick)
          .catch(() => undefined);
        break;
      }

      case "request": {
        await tab.evaluate(() => {
          window.dispatchEvent(
            new Event("gw-close-request", { cancelable: true }),
          );
        });
        break;
      }

      // The app goes back to the first step itself, without `step()`
      case "drop": {
        await tab.evaluate(() => {
          for (const overlay of [
            ...document.querySelectorAll("gw-popover"),
            ...document.querySelectorAll("gw-sheet"),
          ]) {
            if (!overlay.open) continue;

            overlay.back = false;

            for (const content of overlay.querySelectorAll("[data-step]")) {
              if (content instanceof HTMLElement) {
                content.hidden = content.dataset.step !== "1";
              }
            }
          }
        });
        break;
      }

      case "tight": {
        await tab.evaluate(() => {
          document
            .querySelector("gw-popover")
            ?.style.setProperty("--gw-popover-padding", "0px");
        });
        break;
      }

      case "key": {
        await tab.keyboard.press(action.key);
        break;
      }

      // Below the popover and left of the sheet
      case "outside": {
        await tab.mouse.click(450, 650);
        break;
      }
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const overlay = [
        ...document.querySelectorAll("gw-popover"),
        ...document.querySelectorAll("gw-sheet"),
      ].find((element) => element.open);

      let active: Element | null = document.activeElement;

      while (active?.shadowRoot?.activeElement) {
        active = active.shadowRoot.activeElement;
      }

      // Up through parents and shadow hosts to the overlay, or out of it
      let node: Node | null = active;

      while (node !== null && node !== overlay) {
        node =
          node.parentNode ?? (node instanceof ShadowRoot ? node.host : null);
      }

      const back = overlay?.shadowRoot?.querySelector("[part=back]");
      const body = overlay?.shadowRoot?.querySelector("[part=body]");

      const tight =
        overlay?.style.getPropertyValue("--gw-popover-padding") !== "";

      // Where the content starts inside the body's padding
      const edge = body
        ? body.getBoundingClientRect().left +
          parseFloat(getComputedStyle(body).paddingLeft)
        : 0;

      const off: string[] = [];
      const list = overlay?.querySelector("gw-option-list");

      if (body && list?.checkVisibility()) {
        const box = list.getBoundingClientRect();
        const around = body.getBoundingClientRect();
        const icon = list.shadowRoot?.querySelector(".option svg");

        if (box.left < around.left - 1 || box.right > around.right + 1) {
          off.push("the list reaches past the padding");
        }

        if (
          !tight &&
          icon &&
          Math.abs(icon.getBoundingClientRect().left - edge) > 1
        ) {
          off.push("the rows' icons are off the content's line");
        }
      }

      const second = overlay?.querySelector("div[data-step='2']");

      if (
        !tight &&
        second?.checkVisibility() &&
        Math.abs(second.getBoundingClientRect().left - edge) > 1
      ) {
        off.push("the second step lost its padding");
      }

      const footer = overlay?.shadowRoot?.querySelector("[part=footer]");
      const action = overlay?.querySelector("[slot]");

      if (
        overlay &&
        footer?.checkVisibility() === action?.hasAttribute("hidden")
      ) {
        off.push("the footer doesn't follow its button");
      }

      return JSON.stringify({
        off: off.join(", "),
        open: overlay?.localName.slice(3) ?? "",
        inside: overlay !== undefined && node === overlay,
        focus:
          active?.id || active?.getAttribute("part") || active?.localName || "",
        steps: [...(overlay?.querySelectorAll("div") ?? [])]
          .flatMap((content) =>
            content.checkVisibility() ? [content.dataset.step] : [],
          )
          .join(),
        back: back?.checkVisibility() === true,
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
  id: "overlay-steps",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined || snap.open === "") {
      return [
        step({ op: "open", overlay: "popover" }),
        step({ op: "open", overlay: "sheet" }),
      ];
    }

    return [
      ...(snap.back
        ? [step({ op: "back" }, 3), step({ op: "drop" })]
        : [step({ op: "next" }, 4)]),
      step({ op: "request" }, 2),
      ...(snap.open === "popover" ? [step({ op: "tight" })] : []),
      ...["Tab", "Shift+Tab", "Enter", "Space"].map((key) =>
        step({ op: "key", key }, 2),
      ),
      step({ op: "key", key: "Escape" }),
      step({ op: "outside" }),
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

    if (snap.open !== "") {
      assert(snap.inside, "focus-stays-inside", `focus left for ${snap.focus}`);
      assert(snap.steps === (snap.back ? "2" : "1"), "one-step-shows");
      assert(snap.off === "", "sits-right", snap.off);
    }

    if (prev === null || prev.open === "" || last === null) return;

    const described = `${JSON.stringify(last)} on step ${prev.steps} of the ${prev.open}`;

    if (
      last.op === "outside" ||
      (last.op === "key" && last.key === "Escape") ||
      (last.op === "request" && !prev.back)
    ) {
      assert(snap.open === "", "closes", `${described} left it open`);
    }

    if (last.op === "back" || (last.op === "request" && prev.back)) {
      assert(
        snap.open === prev.open && !snap.back,
        "steps-back",
        `${described} didn't step back`,
      );
    }

    if (last.op === "next") {
      assert(
        snap.open === prev.open && snap.back,
        "steps-forward",
        `${described} didn't step forward`,
      );
    }
  },
});

/**
 * Runs in the page: a popover and a sheet, each opened by its button and
 * holding two steps, the first with a button on to the second.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-popover.js");
  await import("@timmo001/groundwork-ui/define/gw-sheet.js");
  await import("@timmo001/groundwork-ui/define/gw-option-list.js");

  // The spacing tokens an app's theme sets, which the padding is made of
  const tokens = document.createElement("style");

  tokens.textContent = `:root { ${[1, 2, 3, 4]
    .map((step) => `--gw-space-${step}: ${step * 0.25}rem;`)
    .join(" ")} }`;
  document.head.append(tokens);

  const popover = document.createElement("gw-popover");
  const sheet = document.createElement("gw-sheet");

  sheet.setAttribute("wide-side", "end");

  for (const overlay of [popover, sheet]) {
    const name = overlay.localName.slice(3);
    const opener = document.createElement("button");

    opener.id = `open-${name}`;
    opener.textContent = name;
    opener.style.cssText = `position: fixed; left: ${name === "popover" ? 40 : 200}px; top: 40px; width: 120px; height: 32px`;
    opener.addEventListener("click", () => {
      if (overlay.localName === "gw-popover") popover.show(opener);
      else sheet.show();
    });

    overlay.setAttribute("heading", "Ideas");
    // The list and the footer's button belong to the first step only
    overlay.innerHTML = `
      <gw-option-list data-step="1" label="Ideas"></gw-option-list>
      <div data-step="1"><button type="button" data-next>Next</button></div>
      <div data-step="2" hidden>The idea</div>
      <button type="button" data-step="1" slot="${name === "popover" ? "actions" : "footer"}">All</button>
    `;

    const list = overlay.querySelector("gw-option-list");

    if (list !== null) {
      list.options = [
        { value: "a", label: "One", group: "More", icon: "M4,4H20V20H4Z" },
      ];
    }

    const show = (number: string) => {
      for (const content of overlay.querySelectorAll("[data-step]")) {
        if (content instanceof HTMLElement) {
          content.hidden = content.dataset.step !== number;
        }
      }

      overlay.back = number === "2";
    };

    overlay
      .querySelector("[data-next]")
      ?.addEventListener("click", () => void overlay.step(() => show("2")));
    overlay.addEventListener(
      "back",
      () => void overlay.step(() => show("1"), "back"),
    );
    overlay.addEventListener("close", () => show("1"));
    root.append(opener, overlay);
  }
}
