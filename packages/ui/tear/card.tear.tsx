/**
 * A tear model test for a linked `gw-card` in Chromium: clicking its heading,
 * text, padding, slotted link or slotted button, and tabbing to it. A press
 * anywhere that isn't a control follows the card's one link, a control does
 * only its own thing, and the card draws the link's focus. Covers a card with
 * `href` and a heading, one with `href` alone, one with actions and one with
 * its link in the `heading` slot. `mise run test:browser card` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

const cards = ["titled", "bare", "actions", "slotted"] as const;

type CardId = (typeof cards)[number];

const spots = [
  "heading",
  "text",
  "padding",
  "link",
  "button",
  "action",
  "middle",
  "tab",
] as const;

type Spot = (typeof spots)[number];

interface Act {
  readonly card: CardId;
  readonly spot: Spot;
}

interface Step {
  readonly ui: Act;
}

interface Snap {
  readonly hash: string;
  readonly pressed: string;
  /** The link a Ctrl or Cmd click asked a new tab for. */
  readonly newTab: string;
  readonly ringed: boolean;
}

/** Whether a card has something at that spot to press. */
const has = ({ card, spot }: Act) =>
  (spot !== "heading" || card !== "bare") &&
  (spot !== "action" || card === "actions");

const ui = browser<void, Act, Snap>({
  viewport: { width: 700, height: 900 },
  act: async (page, { card, spot }) => {
    const point = await page.evaluate(
      ([card, spot]) => {
        history.replaceState(null, "", "#none");
        delete document.body.dataset["pressed"];
        delete document.body.dataset["newTab"];

        const active = document.activeElement;

        if (active instanceof HTMLElement) active.blur();

        const host = document.getElementById(card);

        if (!host) return null;

        host.scrollIntoView({ block: "center" });

        if (spot === "tab") {
          document.getElementById(`${card}-before`)?.focus();

          return null;
        }

        if (spot === "padding") {
          const box = host.getBoundingClientRect();

          return { x: box.left + 6, y: box.bottom - 6 };
        }

        const target = {
          heading:
            host.querySelector("[slot=heading]") ??
            host.shadowRoot?.querySelector(".title span"),
          text: host.querySelector("p"),
          middle: host.querySelector("p"),
          link: host.querySelector(`#${card}-a`),
          button: host.querySelector(`#${card}-btn`),
          action: host.querySelector("[slot=actions]"),
        }[spot];

        if (!target) return null;

        const box = target.getBoundingClientRect();

        return { x: box.left + 4, y: box.top + box.height / 2 };
      },
      [card, spot] as const,
    );

    if (spot === "tab") await page.keyboard.press("Tab");
    else if (point) {
      await page.mouse.click(point.x, point.y, {
        button: spot === "middle" ? "middle" : "left",
      });
    }
  },
  observe: (page) =>
    page.evaluate(() => {
      // The card itself for a link in its shadow root, or a slotted link
      const focused = document.activeElement?.closest("gw-card");

      return {
        hash: location.hash,
        pressed: document.body.dataset["pressed"] ?? "",
        newTab: document.body.dataset["newTab"] ?? "",
        ringed:
          focused?.shadowRoot
            ?.querySelector(".card")
            ?.classList.contains("focused") ?? false,
      };
    }),
});

interface Model {
  last: Act | null;
}

export default test<Step, Model, { ui: typeof ui }>({
  id: "card",
  maxSteps: 8,
  hosts: { ui },
  state: () => ({ last: null }),
  choices: (): Choice<Step>[] =>
    cards
      .flatMap((card) => spots.map((spot) => ({ card, spot })))
      .flatMap((act) => (has(act) ? [choice<Step>({ ui: act })] : [])),
  act(w, { ui: action }) {
    w.state.last = action;
    w.hosts.ui.send(action);
  },
  check(w) {
    const snap: Snap | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (w.state.last === null || snap === null) return;

    const { card, spot } = w.state.last;

    const hash =
      spot === "link"
        ? "#inner"
        : ["button", "action", "middle", "tab"].includes(spot)
          ? "#none"
          : `#${card}`;

    const pressed =
      spot === "button"
        ? `${card}-btn`
        : spot === "action"
          ? "actions-action"
          : "";

    assert(
      snap.hash === hash,
      `follows-${card}-${spot}`,
      `went to ${snap.hash}, expected ${hash}`,
    );
    assert(
      snap.pressed === pressed,
      `presses-${card}-${spot}`,
      `pressed ${JSON.stringify(snap.pressed)}, expected ${JSON.stringify(pressed)}`,
    );

    const newTab = spot === "middle" ? `#${card}` : "";

    assert(
      snap.newTab === newTab,
      `new-tab-${card}-${spot}`,
      `asked for ${JSON.stringify(snap.newTab)}, expected ${JSON.stringify(newTab)}`,
    );

    if (spot === "tab") {
      assert(snap.ringed, `rings-${card}`, "the card drew no focus");
    }
  },
});

/** Runs in the page: one linked card of each kind, each after a tab stop. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-card.js");

  const button = (id: string, text: string) => {
    const element = document.createElement("button");

    element.type = "button";
    element.id = id;
    element.textContent = text;
    element.addEventListener("click", () => {
      document.body.dataset["pressed"] = id;
    });

    return element;
  };

  // A middle click beside a link goes on as a Ctrl or Cmd click on it, noted
  // here in place of opening the tab
  root.addEventListener("click", (event) => {
    const link = event
      .composedPath()
      .find((node) => node instanceof HTMLAnchorElement);

    if (link && event.ctrlKey && event.metaKey) {
      document.body.dataset["newTab"] = link.hash;
      event.preventDefault();
    }
  });

  for (const id of ["titled", "bare", "actions", "slotted"]) {
    const card = document.createElement("gw-card");
    const text = document.createElement("p");
    const link = document.createElement("a");

    card.id = id;
    // No theme is on the page, so give the card padding to press
    card.style.setProperty("--gw-card-padding", "24px");
    text.textContent = "Plain words in the card";
    link.id = `${id}-a`;
    link.href = "#inner";
    link.textContent = "Inner link";

    if (id === "slotted") {
      const heading = document.createElement("a");

      heading.slot = "heading";
      heading.href = `#${id}`;
      heading.textContent = "Slotted heading";
      card.append(heading);
    } else {
      card.setAttribute("href", `#${id}`);

      if (id !== "bare") card.setAttribute("heading", "Linked card");
    }

    if (id === "actions") {
      const action = button("actions-action", "Action");

      action.slot = "actions";
      card.append(action);
    }

    card.append(text, link, " ", button(`${id}-btn`, "Inner button"));
    root.append(button(`${id}-before`, "Before"), card);
  }
}
