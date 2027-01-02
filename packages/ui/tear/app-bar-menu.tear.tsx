/**
 * Headless browser model test of what an app bar's folded menu does to the
 * buttons in its nav, as the bar folds, the menu opens and nav items come and
 * go. A link wraps there, in a wrapper too, and a button inside an overlay
 * keeps the look it has anywhere else. `mise run test:browser app-bar-menu`.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

type Act =
  | { readonly op: "fold"; readonly folded: boolean }
  | { readonly op: "menu" }
  // Adds a nav item, or takes the last one added away
  | { readonly op: "add"; readonly kind: "direct" | "wrapped" | "shadow" }
  | { readonly op: "remove" };

interface Snap {
  /** Buttons inside an overlay that don't look as one outside the bar does. */
  readonly changed: readonly string[];
  /** Links that wrap when the bar isn't folded, or don't when it is. */
  readonly links: readonly string[];
}

const page = browser<void, Act, string>({
  viewport: { width: 400, height: 600 },
  act: (tab, action) =>
    tab.evaluate(
      (action) => window.gwAppBarMenuAct?.(JSON.stringify(action)),
      action,
    ),
  observe: (tab) => tab.evaluate(() => window.gwAppBarMenuSnap?.() ?? ""),
});

const parseSnap = (json: string): Snap => JSON.parse(json);

const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  // Empty before the page is ready
  return json ? parseSnap(json) : undefined;
};

interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, null, { ui: typeof page }>({
  id: "app-bar-menu",
  maxSteps: 10,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    step({ op: "fold", folded: true }, 3),
    step({ op: "fold", folded: false }),
    step({ op: "menu" }, 2),
    step({ op: "add", kind: "direct" }),
    step({ op: "add", kind: "wrapped" }),
    step({ op: "add", kind: "shadow" }),
    step({ op: "remove" }),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.changed.length === 0,
      "nested-keeps-its-look",
      snap.changed.join(", "),
    );
    assert(snap.links.length === 0, "links-wrap", snap.links.join(", "));
  },
});

/** Runs in the page: a header whose nav holds links and popovers. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-app-bar.js");
  await import("@timmo001/groundwork-ui/define/gw-button.js");
  await import("@timmo001/groundwork-ui/define/gw-popover.js");

  const holder = document.createElement("div");
  const host = document.createElement("div");
  const shadow = host.attachShadow({ mode: "open" });

  // One bar in the document and one in a shadow root
  const bar = (kind: string) => `<gw-app-bar menu-below="2000">
    <strong slot="brand">${kind}</strong>
    <gw-button href="#" data-link>Direct link</gw-button>
    <div><gw-button href="#" data-link>Wrapped link</gw-button></div>
    <gw-popover><gw-button data-nested>In a popover</gw-button></gw-popover>
    <div><gw-popover><gw-button data-nested>In a wrapped popover</gw-button></gw-popover></div>
  </gw-app-bar>`;

  holder.innerHTML = `${bar("Document")}<gw-button id="reference">Reference</gw-button>`;
  shadow.innerHTML = bar("Shadow");
  root.append(holder, host);

  const first = holder.querySelector("gw-app-bar");
  const second = shadow.querySelector("gw-app-bar");
  const reference = holder.querySelector("#reference");

  if (first === null || second === null || reference === null) return;

  const bars = [first, second];
  const added: HTMLElement[] = [];

  window.gwAppBarMenuAct = (json: string) => {
    const action: Act = JSON.parse(json);

    if (action.op === "fold") {
      for (const each of bars) each.menuBelow = action.folded ? 2000 : 0;
    } else if (action.op === "menu") {
      for (const each of bars) each.toggleMenu();
    } else if (action.op === "add") {
      const item = document.createElement("div");

      item.innerHTML =
        action.kind === "direct"
          ? `<gw-popover><gw-button data-nested>Added</gw-button></gw-popover>`
          : `<a href="#">Added link</a><gw-button href="#" data-link>Added button link</gw-button><gw-popover><gw-button data-nested>Added in a popover</gw-button></gw-popover>`;

      const child = item.firstElementChild;
      const nav = action.kind === "shadow" ? second : first;

      const node =
        action.kind === "direct" && child instanceof HTMLElement ? child : item;

      nav.append(node);
      added.push(node);
    } else {
      added.pop()?.remove();
    }
  };

  const look = (button: Element) => {
    const inner = button.shadowRoot?.querySelector("button, a");

    if (!inner) return "";

    const style = getComputedStyle(inner);

    return [
      style.whiteSpace,
      style.lineHeight,
      style.paddingTop,
      style.overflowWrap,
    ].join(" ");
  };

  window.gwAppBarMenuSnap = () => {
    const expected = look(reference);

    if (expected === "" || bars.some((each) => !each.shadowRoot)) return null;

    const changed: string[] = [];
    const links: string[] = [];

    for (const each of bars) {
      for (const button of each.querySelectorAll("[data-nested]")) {
        if (look(button) !== expected) {
          changed.push(`${button.textContent}: ${look(button)}`);
        }
      }

      for (const button of each.querySelectorAll("[data-link]")) {
        if (look(button).startsWith("normal") !== each.collapsed) {
          links.push(`${button.textContent}: ${look(button)}`);
        }
      }
    }

    return JSON.stringify({ changed, links } satisfies Snap);
  };
}

declare global {
  interface Window {
    gwAppBarMenuAct?: (action: string) => void;
    gwAppBarMenuSnap?: () => string | null;
  }
}
