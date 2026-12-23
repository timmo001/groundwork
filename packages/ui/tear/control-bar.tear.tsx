/**
 * A tear model test for `gw-control-bar` in Chromium: the bar is resized in
 * the kinds of container a page or a header lays it out in, with a player's
 * controls or a header's icon actions. Its layout never folds and unfolds
 * back again once the width stops changing (the fits are logged from the
 * page), and every control can be reached, in view or under More. `mise run
 * test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

/** How the bar's parent lays it out. */
const holders = [
  "block",
  "flex",
  "grid",
  "fit",
  "header",
  "none",
  "host-flex",
] as const;

type Holder = (typeof holders)[number];

/** Which controls the bar holds. */
type Controls = "player" | "actions";

type Act =
  | { readonly op: "width"; readonly width: number }
  | { readonly op: "holder"; readonly holder: Holder }
  | { readonly op: "controls"; readonly controls: Controls };

interface Snap {
  /** Each fit's layout since the last step, as `tight split` and so on. */
  readonly frames: readonly string[];
  /** The labels of controls neither in view nor under More. */
  readonly unreachable: readonly string[];
}

const widths = Array.from({ length: 32 }, (_, index) => 200 + index * 20);

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 600 },
  act: (tab, action) =>
    tab.evaluate((action) => {
      const holder = document
        .querySelector("#wrap")
        ?.shadowRoot?.querySelector("#holder");

      if (!(holder instanceof HTMLElement)) return;

      // Each step's fits from a clean slate
      window.gwControlBarFits = [];

      if (action.op === "width") holder.style.inlineSize = `${action.width}px`;
      else if (action.op === "holder") holder.dataset.holder = action.holder;
      else window.gwControlBarFill?.(action.controls);
    }, action),
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const bar = document
        .querySelector("#wrap")
        ?.shadowRoot?.querySelector("gw-control-bar");

      const box = bar?.getBoundingClientRect();
      const more = bar?.shadowRoot?.querySelector("gw-menu-button");

      const moreShown =
        more instanceof HTMLElement && more.getBoundingClientRect().width > 0;

      const listed = new Set(
        moreShown
          ? [
              ...(more.shadowRoot?.querySelectorAll('[part="item-label"]') ??
                []),
            ].map((item) => item.textContent)
          : [],
      );

      const unreachable = [...(bar?.children ?? [])].flatMap((control) => {
        const rect = control.getBoundingClientRect();
        const label = control.getAttribute("label") ?? "";

        const inView =
          box !== undefined &&
          rect.width > 0 &&
          rect.left >= box.left - 1 &&
          rect.right <= box.right + 1;

        // One wider than the whole bar has nowhere it could fit
        const fitsAlone = box !== undefined && rect.width <= box.width + 1;

        return inView || listed.has(label) || !fitsAlone ? [] : [label];
      });

      const frames = window.gwControlBarFits ?? [];

      return JSON.stringify({ frames, unreachable });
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

export default test<Step, null, { ui: typeof page }>({
  id: "control-bar",
  maxSteps: 10,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    ...widths.map((width) => step({ op: "width", width })),
    ...holders.map((holder) => step({ op: "holder", holder }, 3)),
    step({ op: "controls", controls: "player" }, 3),
    step({ op: "controls", controls: "actions" }, 3),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    // The layouts it went through, each change once: one that comes back
    // means it folded and unfolded again with nothing changed in between
    const passed = snap.frames.filter(
      (layout, index) => layout !== snap.frames[index - 1],
    );

    assert(
      new Set(passed).size === passed.length,
      "layout-settles",
      `the layout flipped: ${passed.map((each) => each || "one row").join(", ")}`,
    );
    assert(
      snap.unreachable.length === 0,
      "every-control-reachable",
      `${snap.unreachable.join(", ")} neither in view nor under More`,
    );
  },
});

/** Runs in the page: a player's bar of nine controls, three that fold. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-control-bar.js");
  await import("@timmo001/groundwork-ui/define/gw-button.js");
  await import("@timmo001/groundwork-ui/define/gw-volume.js");

  // The spacing tokens an app's theme sets, which controls measure in
  const tokens = document.createElement("style");

  tokens.textContent = `:root { ${[1, 2, 3, 4, 5, 6, 8]
    .map((step) => `--gw-space-${step}: ${step * 0.25}rem;`)
    .join(" ")} }`;
  document.head.append(tokens);

  const style = document.createElement("style");

  style.textContent = `
    #holder { inline-size: 800px; }
    #holder[data-holder="flex"] { display: flex; }
    #holder[data-holder="flex"] > gw-control-bar { flex: 1; }
    #holder[data-holder="grid"] { display: grid; grid-template-columns: 1fr; }
    #holder[data-holder="fit"] > gw-control-bar {
      inline-size: fit-content;
      max-inline-size: 100%;
    }
    #holder[data-holder="header"] { display: flex; overflow: clip; }
    #holder[data-holder="header"] > gw-control-bar { flex: 0 1 auto; min-inline-size: 0; }
    #holder[data-holder="none"] { display: flex; overflow: clip; }
    #holder[data-holder="none"] > gw-control-bar { flex: none; margin-inline-start: auto; }
    #title { display: none; flex: 1 1 auto; min-inline-size: 0; overflow: hidden; white-space: nowrap; }
    #holder:is([data-holder="header"], [data-holder="none"], [data-holder="host-flex"]) > #title { display: block; }
    #holder[data-holder="host-flex"] { display: flex; overflow: clip; }
    #holder[data-holder="host-flex"] > gw-control-bar {
      flex: 1 1 0;
      contain: inline-size;
      min-inline-size: 32px;
      --gw-control-bar-gap: 0px;
      --gw-control-bar-group-gap: 4px;
    }
    #holder[data-holder="host-flex"] > gw-control-bar::part(more) {
      --gw-menu-button-scale: 0.8;
    }
  `;

  const holder = document.createElement("div");

  holder.id = "holder";
  holder.dataset.holder = "block";

  const bar = document.createElement("gw-control-bar");

  bar.setAttribute("label", "Player controls");

  // A player's controls, or a header's actions: icons in the end group that
  // all fold, as a chat header's session actions do
  const sets: Record<Controls, [string, string, boolean][]> = {
    player: [
      ["Mute", "start", false],
      ["Captions", "start", true],
      ["Back", "", false],
      ["Play", "", false],
      ["Forward", "", false],
      ["Speed", "end", true],
      ["Download", "end", true],
      ["Pop out", "end", false],
      ["Full screen", "end", false],
    ],
    actions: [
      ["Rename", "end", true],
      ["Open in OpenCode", "end", true],
      ["Bring to front", "end", true],
      ["Archive", "end", true],
    ],
  };

  // MDI's pencil, for the actions' icons
  const icon =
    "M20.71,7.04C21.1,6.65 21.1,6 20.71,5.63L18.37,3.29C18,2.9 17.35,2.9 16.96,3.29L15.12,5.12L18.87,8.87M3,17.25V21H6.75L17.81,9.93L14.06,6.18L3,17.25Z";

  window.gwControlBarFill = (kind) => {
    const buttons: HTMLElement[] = sets[kind].map(([label, slot, overflow]) => {
      const button = document.createElement("gw-button");

      button.setAttribute("label", label);
      button.textContent = label;

      if (slot !== "") button.setAttribute("slot", slot);

      if (overflow) button.setAttribute("data-overflow", "");

      if (kind === "actions") {
        button.setAttribute("icon", icon);
        button.setAttribute("labels", "hide");
        button.setAttribute("size", "small");
        button.setAttribute("appearance", "plain");
      }

      return button;
    });

    // A volume first, as a player's bar has, which shrinks to its button
    if (kind === "player") {
      const volume = document.createElement("gw-volume");

      volume.setAttribute("slot", "start");
      volume.setAttribute("label", "Volume");
      buttons.unshift(volume);
    }

    bar.replaceChildren(...buttons);
  };

  const title = document.createElement("span");

  title.id = "title";
  title.textContent = "A session with a long title that takes the room left";
  holder.append(title, bar);
  window.gwControlBarFill("player");

  // In a shadow root, as an app's own element holds it
  const wrap = document.createElement("div");

  wrap.id = "wrap";
  wrap.attachShadow({ mode: "open" }).append(style, holder);
  root.append(wrap);

  // Logs each fit's layout: a fit clears the three states, tight first, then
  // adds the ones it takes
  const states = CustomStateSet.prototype;

  // oxlint-disable-next-line typescript/unbound-method -- called with each state set as `this`
  const add: Change<CustomStateSet> = states.add;

  // oxlint-disable-next-line typescript/unbound-method -- called with each state set as `this`
  const remove: Change<boolean> = states.delete;

  window.gwControlBarFits = [];
  states.delete = function (this: CustomStateSet, name: string) {
    if (name === "tight") window.gwControlBarFits?.push("");

    return remove.call(this, name);
  };

  states.add = function (this: CustomStateSet, name: string) {
    const fits = window.gwControlBarFits ?? [];

    if (["tight", "split", "compact"].includes(name) && fits.length > 0) {
      fits[fits.length - 1] = `${fits.at(-1) ?? ""} ${name}`.trim();
    }

    return add.call(this, name);
  };
}

/** A state set's `add` or `delete`, called with the set as `this`. */
type Change<Result> = (this: CustomStateSet, name: string) => Result;

declare global {
  interface Window {
    /** Each fit's layout since the last step, as `mount` logs them. */
    gwControlBarFits?: string[];
    /** Fills the bar with a set of controls, as `mount` sets it up. */
    gwControlBarFill?: (kind: Controls) => void;
  }
}
