/**
 * A tear model test for the page theme in Chromium: the system's preferred
 * scheme changing under the visitor's chosen mode and theme. Whatever the
 * mix, the page renders the colors of the scheme they add up to, the state
 * says so, a theme with one scheme never shows the other, and the next visit
 * paints what this one shows from its first frame. `mise run test:browser`
 * runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { PageTheme, ThemeMode } from "@timmo001/groundwork-tokens/page";

declare global {
  interface Window {
    /** The page's theme, for the model's actions. */
    gwTheme?: PageTheme;
    /** Opens the next visit, as JSON: what its boot script paints and where `pageTheme` settles. */
    gwVisit?: () => string;
    /** Fires `change` on each media query list whose answer changed. */
    gwMediaChanged?: () => void;
    /** Imports a copy of a bundled theme's document as the visitor's own. */
    gwImport?: (from: string) => Promise<void>;
  }
}

type Act =
  /** The system's scheme, which `auto` follows. */
  | { readonly op: "prefer"; readonly scheme: "light" | "dark" }
  | { readonly op: "mode"; readonly mode: ThemeMode }
  | { readonly op: "theme"; readonly theme: string }
  | { readonly op: "reset" }
  /** The visitor imports their own colors: a copy of a bundled theme's document. */
  | { readonly op: "import"; readonly from: string }
  | { readonly op: "visit" };

/** A surface's rendered color and scheme. */
interface Paint {
  readonly color: string;
  readonly scheme: string;
}

interface Snap {
  readonly prefersDark: boolean;
  readonly state: {
    readonly mode: ThemeMode;
    readonly scheme: "light" | "dark";
    readonly theme: string;
    readonly only: string | null;
  };
  /** `data-gw-theme` and `data-gw-mode` on `<html>`. */
  readonly attrs: {
    readonly theme: string | null;
    readonly mode: string | null;
  };
  /** The page as it renders. */
  readonly live: Paint;
  /** The theme in use rendered in each mode, set outright. */
  readonly refs: Readonly<Record<"light" | "dark" | "darker", Paint>>;
  /** The last visit opened, against the page as it was then. */
  readonly visit: {
    readonly boot: {
      readonly theme: string | null;
      readonly mode: string | null;
    };
    readonly settled: { readonly theme: string; readonly mode: string };
    readonly was: {
      readonly attrs: {
        readonly theme: string | null;
        readonly mode: string | null;
      };
      readonly theme: string;
      readonly mode: string;
    };
  } | null;
}

const page = browser<void, Act, string>({
  viewport: { width: 400, height: 300 },
  act: async (tab, action) => {
    if (action.op === "prefer") {
      await tab.emulateMedia({ colorScheme: action.scheme });
      await tab.evaluate(() => window.gwMediaChanged?.());

      return;
    }

    await tab.evaluate(async (step) => {
      const theme = window.gwTheme;

      if (theme === undefined) return;

      if (step.op === "mode") theme.setMode(step.mode);
      else if (step.op === "theme") theme.setTheme(step.theme);
      else if (step.op === "reset") theme.reset();
      else if (step.op === "import") await window.gwImport?.(step.from);
      else if (step.op === "visit") {
        document.body.dataset["visit"] = window.gwVisit?.() ?? "";
      }
    }, action);
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const html = document.documentElement;
      const state = window.gwTheme?.state();
      const live = document.getElementById("live");
      const ref = document.getElementById("ref");

      const paint = (element: HTMLElement | null) => {
        const style = element === null ? null : getComputedStyle(element);

        return {
          color: style?.backgroundColor ?? "",
          scheme: style?.colorScheme ?? "",
        };
      };

      const refs = Object.fromEntries(
        ["light", "dark", "darker"].map((mode) => {
          ref?.setAttribute("data-gw-theme", state?.theme ?? "");
          ref?.setAttribute("data-gw-mode", mode);

          return [mode, paint(ref)];
        }),
      );

      const visit = document.body.dataset["visit"] ?? "";

      return JSON.stringify({
        prefersDark: matchMedia("(prefers-color-scheme: dark)").matches,
        state: {
          mode: state?.mode,
          scheme: state?.scheme,
          theme: state?.theme,
          only: state?.only ?? null,
        },
        attrs: {
          theme: html.getAttribute("data-gw-theme"),
          mode: html.getAttribute("data-gw-mode"),
        },
        live: paint(live),
        refs,
        visit: visit === "" ? null : JSON.parse(visit),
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

/** Both schemes, light only, dark only, and both again. */
const themes = ["base", "catppuccin-latte", "catppuccin-mocha", "github"];

export default test<Step, null, { ui: typeof page }>({
  id: "page-theme",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    step({ op: "prefer", scheme: "light" }, 2),
    step({ op: "prefer", scheme: "dark" }, 2),
    ...(["auto", "light", "dark", "darker"] as const).map((mode) =>
      step({ op: "mode", mode }, 2),
    ),
    ...themes.map((theme) => step({ op: "theme", theme }, 2)),
    step({ op: "reset" }),
    step({ op: "import", from: "github" }),
    step({ op: "import", from: "catppuccin-latte" }),
    step({ op: "theme", theme: "custom" }),
    step({ op: "visit" }, 2),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { mode, scheme, theme, only } = snap.state;
    const preferred = snap.prefersDark ? "dark" : "light";

    const schemes: Record<ThemeMode, "light" | "dark"> = {
      auto: preferred,
      light: "light",
      dark: "dark",
      darker: "dark",
    };

    const expected = schemes[mode];

    assert(
      scheme === expected,
      "scheme-follows",
      `${mode} with the system ${preferred} says ${scheme}`,
    );
    assert(
      snap.attrs.theme === theme &&
        snap.attrs.mode === (mode === "auto" ? null : mode),
      "attributes-follow",
      `<html> has ${JSON.stringify(snap.attrs)} for ${theme} in ${mode}`,
    );

    if (only !== null) {
      assert(
        mode !== "auto" && scheme === only,
        "one-scheme-holds",
        `${theme}, light or dark only, is in ${mode} (${scheme}) with the system ${preferred}`,
      );
    }

    const ref =
      snap.refs[mode === "darker" && scheme === "dark" ? "darker" : scheme];

    assert(
      snap.live.color === ref.color,
      "renders-scheme",
      `${theme} in ${mode} with the system ${preferred} renders ${snap.live.color}, not ${scheme}'s ${ref.color}`,
    );
    assert(
      snap.live.scheme === scheme,
      "color-scheme-follows",
      `color-scheme is ${snap.live.scheme} for ${scheme}`,
    );

    const visit = snap.visit;

    if (visit !== null) {
      assert(
        visit.boot.theme === visit.was.attrs.theme &&
          visit.boot.mode === visit.was.attrs.mode,
        "next-visit-paints-the-same",
        `the boot script paints ${JSON.stringify(visit.boot)} after a visit showing ${JSON.stringify(visit.was.attrs)}`,
      );
      assert(
        visit.settled.theme === visit.was.theme &&
          visit.settled.mode === visit.was.mode,
        "next-visit-keeps-the-pick",
        `the next visit settles on ${visit.settled.theme} in ${visit.settled.mode} after ${visit.was.theme} in ${visit.was.mode}`,
      );
    }
  },
});

/** Runs in the page: the themes' CSS, a page theme and two surfaces. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  const { default: css } = await import(
    "@timmo001/groundwork-tokens/themes.css",
    { with: { type: "text" } }
  );

  const {
    coreThemeChoices,
    optionalThemeChoices,
    optionalThemeDocuments,
    pageTheme,
    themeBootScript,
  } = await import("@timmo001/groundwork-tokens/page");

  localStorage.clear();

  // Media query lists, with what each last answered: tear holds the page's
  // rendering steps, where the browser fires their `change`, so the model
  // fires it as the browser would when the system's scheme changes
  const lists = new Map<MediaQueryList, boolean>();
  const matchMedia = window.matchMedia.bind(window);

  window.matchMedia = (query) => {
    const list = matchMedia(query);

    lists.set(list, list.matches);

    return list;
  };

  window.gwMediaChanged = () => {
    for (const [list, matched] of lists) {
      if (list.matches === matched) continue;

      lists.set(list, list.matches);
      list.dispatchEvent(
        new MediaQueryListEvent("change", {
          matches: list.matches,
          media: list.media,
        }),
      );
    }
  };

  const style = document.createElement("style");

  style.textContent = `${css}\n#live, #ref { background: var(--gw-color-surface-default); }`;
  document.head.append(style);

  const options = {
    key: "tear:theme",
    defaultTheme: "base",
    themes: [...coreThemeChoices, ...optionalThemeChoices],
  };

  window.gwTheme = pageTheme(options);
  window.gwImport = async (from) => {
    const source = optionalThemeDocuments.find((theme) => theme.id === from);

    if (source === undefined) return;

    await window.gwTheme?.importTheme(
      JSON.stringify({ ...source, name: "Mine" }),
    );
  };

  // The next visit: the boot script on `<html>`, put back after, and a
  // second page theme on a root of its own, so this page's stays the one
  // following the system
  window.gwVisit = () => {
    const html = document.documentElement;
    const state = window.gwTheme?.state();

    const was = {
      attrs: {
        theme: html.getAttribute("data-gw-theme"),
        mode: html.getAttribute("data-gw-mode"),
      },
      theme: state?.theme,
      mode: state?.mode,
    };

    html.removeAttribute("data-gw-theme");
    html.removeAttribute("data-gw-mode");

    const boot = document.createElement("script");

    boot.textContent = themeBootScript(options);
    document.head.append(boot);
    boot.remove();

    const painted = {
      theme: html.getAttribute("data-gw-theme"),
      mode: html.getAttribute("data-gw-mode"),
    };

    for (const [name, value] of Object.entries(was.attrs)) {
      if (value === null) html.removeAttribute(`data-gw-${name}`);
      else html.setAttribute(`data-gw-${name}`, value);
    }

    const next = pageTheme({
      ...options,
      root: document.createElement("div"),
    }).state();

    return JSON.stringify({
      boot: painted,
      settled: { theme: next.theme, mode: next.mode },
      was,
    });
  };

  const live = document.createElement("div");

  live.id = "live";

  const ref = document.createElement("div");

  ref.id = "ref";
  root.append(live, ref);
}
