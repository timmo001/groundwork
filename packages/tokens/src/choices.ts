/**
 * The built-in themes as choices, the optional themes' documents and the
 * inline script that applies a stored pick before the first paint. It uses
 * no DOM types, so a server or CLI building a page can import it without
 * the DOM lib; `page` re-exports all of it for the browser.
 *
 * @module
 */
import base from "../themes/base.json" with { type: "json" };
import bridge from "../themes/bridge.json" with { type: "json" };
import catppuccinFrappe from "../themes/catppuccin-frappe.json" with { type: "json" };
import catppuccinLatte from "../themes/catppuccin-latte.json" with { type: "json" };
import catppuccinMacchiato from "../themes/catppuccin-macchiato.json" with { type: "json" };
import catppuccinMocha from "../themes/catppuccin-mocha.json" with { type: "json" };
import githubDimmed from "../themes/github-dimmed.json" with { type: "json" };
import githubHighContrast from "../themes/github-high-contrast.json" with { type: "json" };
import github from "../themes/github.json" with { type: "json" };
import glazing from "../themes/glazing.json" with { type: "json" };
import slate from "../themes/slate.json" with { type: "json" };
import snag from "../themes/snag.json" with { type: "json" };
import survey from "../themes/survey.json" with { type: "json" };
import tokyoNightMoon from "../themes/tokyo-night-moon.json" with { type: "json" };
import tokyoNightStorm from "../themes/tokyo-night-storm.json" with { type: "json" };
import tokyoNight from "../themes/tokyo-night.json" with { type: "json" };
import type { Theme } from "./schema.ts";

/** How light the page is: `auto` follows the system. */
export type ThemeMode = "auto" | "light" | "dark" | "darker";

/** Light or dark: the side of a mode a theme has to cover. Darker is dark. */
export type ThemeScheme = "light" | "dark";

/** The theme id a visitor's own theme is solved under. */
export const customThemeId = "custom";

/** The id of the `<style>` holding a custom theme's CSS. */
export const customThemeStyleId = "gw-custom-theme";

/** The theme id the desktop's Omarchy theme is solved under. */
export const omarchyThemeId = "omarchy";

/** The id of the `<style>` holding the Omarchy theme's CSS. */
export const omarchyThemeStyleId = "gw-omarchy-theme";

/** The theme id the phone's dynamic color is solved under. */
export const androidThemeId = "android";

/** The id of the `<style>` holding the Android theme's CSS. */
export const androidThemeStyleId = "gw-android-theme";

/**
 * A theme to offer, by id and name. A `Theme` document is one. `mode` marks
 * a theme with only one scheme, such as Catppuccin Latte: while it's picked,
 * the page stays in that scheme.
 */
export interface ThemeChoice {
  readonly id: string;
  readonly name: string;
  readonly mode?: ThemeScheme | undefined;
  /**
   * The heading a picker lists it under: the palette an optional theme comes
   * from, such as `Catppuccin`. Empty lists it with no heading, as an app's
   * own theme is.
   */
  readonly family?: string | undefined;
}

/** Whether `choice` can show in `scheme`. */
export const themeCovers = (choice: ThemeChoice, scheme: ThemeScheme) =>
  choice.mode === undefined || choice.mode === scheme;

/**
 * Whether `mode` can be used with `choice`: any for a theme with both
 * schemes, and only its own for one with one. Auto could land on the other
 * scheme, so it's left out too.
 */
export const themeAllows = (choice: ThemeChoice, mode: ThemeMode) =>
  choice.mode === undefined ||
  (mode !== "auto" && themeCovers(choice, mode === "light" ? "light" : "dark"));

/** A theme choice as a picker's option. */
export interface ThemeOption {
  value: string;
  label: string;
  group?: string;
  keywords: string[];
}

/**
 * Choices as a picker's options, grouped: a choice's `family`, or `group`
 * for those without one. An empty `group` leaves those ungrouped. Each
 * carries the schemes it covers as search keywords. `themeChoices` gives the
 * choices in the order every picker lists them.
 */
export const themeOptions = (
  choices: readonly ThemeChoice[],
  group = "Groundwork",
) =>
  choices.map(({ id, name, family, mode }) => {
    const option: ThemeOption = {
      value: id,
      label: name,
      // So a search for light or dark finds the themes that have it
      keywords: mode === undefined ? ["light", "dark"] : [mode],
    };

    const heading = family ?? group;

    if (heading !== "") option.group = heading;

    return option;
  });

/** The core themes by id and name, in the order the docs list them. */
export const coreThemeChoices: readonly ThemeChoice[] = [
  base,
  glazing,
  survey,
  slate,
  bridge,
  snag,
].map(({ id, name }) => ({ id, name }));

/**
 * The optional themes' documents, by family and then from light to dark.
 * They're bundled with the module, so an app compiled to one binary has them
 * without reading `node_modules`. Decode one with the `MappedTheme` Schema.
 */
export const optionalThemeDocuments = [
  catppuccinLatte,
  catppuccinFrappe,
  catppuccinMacchiato,
  catppuccinMocha,
  tokyoNight,
  tokyoNightStorm,
  tokyoNightMoon,
  github,
  githubDimmed,
  githubHighContrast,
] as const;

/**
 * The optional themes, mapped from other palettes, by family and then from
 * light to dark. One with a single mode is offered for that scheme alone;
 * one with both, such as GitHub's, for either.
 */
export const optionalThemeChoices: readonly ThemeChoice[] =
  optionalThemeDocuments.map((theme) => ({
    id: theme.id,
    name: theme.name,
    family: theme.family,
    mode:
      "otherPalette" in theme
        ? undefined
        : theme.mode === "light"
          ? "light"
          : "dark",
  }));

/**
 * An app's or site's own theme, for {@link themeChoices}: a Groundwork
 * theme's id, such as `{ id: "bridge" }`, or a choice of the app's own.
 */
export type OwnTheme = Pick<ThemeChoice, "id"> & Partial<ThemeChoice>;

/**
 * Every theme to offer, in the order and groups every Groundwork picker
 * lists them: the app's own theme first, alone with no heading, then
 * Groundwork's core themes under `Groundwork`, then the optional ones under
 * their families. A Groundwork theme given as `own` leaves the group it
 * would be in otherwise. Without one, the core themes come first.
 */
export const themeChoices = (own?: OwnTheme): ThemeChoice[] => {
  const builtIn = [...coreThemeChoices, ...optionalThemeChoices];

  if (own === undefined) return builtIn;

  const choice = builtIn.find(({ id }) => id === own.id) ?? {
    name: own.id,
    ...own,
  };

  return [
    { ...choice, family: "" },
    ...builtIn.filter(({ id }) => id !== own.id),
  ];
};

/** What the page's pick starts on, and where it's kept. */
export interface ThemeBootOptions {
  /** The local storage key prefix, such as `my-site:theme`. */
  readonly key: string;
  /** The theme id to start with. */
  readonly defaultTheme: string;
  /** The mode to start with. Defaults to `auto`. */
  readonly defaultMode?: ThemeMode;
  /**
   * Takes the theme and mode of a same-origin page that embeds or links to
   * this one, from the `gw-theme` and `gw-mode` query parameters and, in
   * `pageTheme`, a `gw-host-theme` message from the parent frame. They're
   * applied over what's stored and not saved. Off by default.
   */
  readonly followHost?: boolean;
  /**
   * The themes the app offers. With `followHost`, the boot script takes only
   * these and `appThemes` from the address.
   */
  readonly themes?: readonly ThemeChoice[];
  /** The app's own theme documents. */
  readonly appThemes?: readonly Theme[];
}

/** The query parameter a host passes its theme's id in. */
export const hostThemeParam = "gw-theme";

/** The query parameter a host passes its mode in. */
export const hostModeParam = "gw-mode";

/** The `type` of the message a host sends when its theme or mode changes. */
export const hostThemeMessage = "gw-host-theme";

/** The modes a host passes on: Auto goes as what it resolves to. */
export type HostMode = Exclude<ThemeMode, "auto">;

export const hostModes: readonly HostMode[] = ["light", "dark", "darker"];

/** The message a host sends a frame it embeds. */
export interface HostThemeMessage {
  readonly type: typeof hostThemeMessage;
  readonly theme?: string | undefined;
  readonly mode?: HostMode | undefined;
}

/** The id of the `<style>` holding an app theme's CSS. */
export const appThemeStyleId = (id: string) => `gw-app-theme-${id}`;

/** The local storage key an app theme's solved CSS is cached under. */
export const appThemeStorageKey = (key: string, id: string) =>
  `${key}:app:${id}`;

/** A theme document as a choice, with the one scheme it covers, if any. */
export const themeChoice = (theme: Theme): ThemeChoice => {
  switch (theme.kind) {
    case "solved":
      return { id: theme.id, name: theme.name };
    case "mapped":
      return {
        id: theme.id,
        name: theme.name,
        family: theme.family,
        mode: theme.otherPalette === undefined ? theme.mode : undefined,
      };
  }
};

/** The local storage keys a pick is kept under. */
export const themeStorageKeys = (key: string) => ({
  mode: `${key}:mode`,
  theme: `${key}:id`,
  document: `${key}:custom`,
  css: `${key}:custom-css`,
  name: `${key}:custom-name`,
  scheme: `${key}:custom-mode`,
});

/** The Omarchy theme's cache, kept apart so a reset doesn't drop it. */
export const omarchyStorageKeys = (key: string) => ({
  css: `${key}:omarchy-css`,
  name: `${key}:omarchy-name`,
  mode: `${key}:omarchy-mode`,
});

/** The Android theme's cache, kept apart so a reset doesn't drop it. */
export const androidStorageKeys = (key: string) => ({
  css: `${key}:android-css`,
  name: `${key}:android-name`,
});

/**
 * An inline script that applies the stored mode, theme and any custom,
 * Omarchy, Android or app theme's cached CSS before the first paint. Takes
 * the same key and defaults as `pageTheme`. Picking a theme stores the mode
 * it needs, so the two stay in step.
 */
export const themeBootScript = (options: ThemeBootOptions) => {
  // Each theme the host may pick, by id, with its one scheme if it has one
  const host =
    options.followHost === true
      ? {
          themes: Object.fromEntries(
            [
              ...(options.themes ?? []),
              ...(options.appThemes ?? []).map(themeChoice),
            ].map((choice) => [choice.id, choice.mode ?? null]),
          ),
          modes: hostModes,
          schemes: {
            [customThemeId]: themeStorageKeys(options.key).scheme,
            [omarchyThemeId]: omarchyStorageKeys(options.key).mode,
          },
        }
      : undefined;

  // The host's theme goes in before the CSS for a pick is looked up, and its
  // mode after, fitted to the theme as `pageTheme` does
  const hostTheme =
    host === undefined
      ? ""
      : `const q=new URLSearchParams(location.search);const u=q.get("${hostThemeParam}");if(u!==null&&Object.hasOwn(c.host.themes,u))t=u;`;

  const hostMode =
    host === undefined
      ? ""
      : `const v=q.get("${hostModeParam}");if(c.host.modes.includes(v))m=v;const w=Object.hasOwn(c.host.themes,t)?c.host.themes[t]:Object.hasOwn(c.host.schemes,t)?g(c.host.schemes[t]):null;if((w==="light"&&m!=="light")||(w==="dark"&&(m==="light"||m==="auto")))m=w;`;

  const config = JSON.stringify({
    keys: themeStorageKeys(options.key),
    theme: options.defaultTheme,
    mode: options.defaultMode ?? "auto",
    custom: customThemeId,
    style: customThemeStyleId,
    // Themes the app's host passes in, each cached under its own keys
    system: {
      [omarchyThemeId]: {
        css: omarchyStorageKeys(options.key).css,
        style: omarchyThemeStyleId,
      },
      [androidThemeId]: {
        css: androidStorageKeys(options.key).css,
        style: androidThemeStyleId,
      },
    },
    app: appThemeStorageKey(options.key, ""),
    appStyle: appThemeStyleId(""),
    host,
  });

  // An imported, Omarchy or Android theme only applies once it's been
  // picked, and falls back to the default when its CSS has gone. Any other
  // pick with cached CSS is an app theme; `pageTheme` solves it when
  // nothing's cached
  return `(()=>{const c=${config};let s;try{s=localStorage}catch{}const g=(k)=>{try{return s?.getItem(k)??null}catch{return null}};const r=document.documentElement;const a=(id,css)=>{const e=document.createElement("style");e.id=id;e.textContent=css;document.head.append(e)};let m=g(c.keys.mode)??c.mode;let t=g(c.keys.theme)??c.theme;${hostTheme}const y=Object.hasOwn(c.system,t)?c.system[t]:null;const o=t===c.custom?g(c.keys.css):y?g(y.css):null;if(t===c.custom||y){if(o)a(t===c.custom?c.style:y.style,o);else{t=c.theme;m=c.mode}}else{const p=g(c.app+t);if(p)a(c.appStyle+t,p)}${hostMode}r.setAttribute("data-gw-theme",t);if(m==="auto")r.removeAttribute("data-gw-mode");else r.setAttribute("data-gw-mode",m)})();`;
};
