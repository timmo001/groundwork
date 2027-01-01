/**
 * What `<DemoFrame>` and `<DemoStage>` share for a framed demo: the docs'
 * theme and mode going to it, putting a fresh frame in its place, clearing what
 * it stored and opening it full screen.
 *
 * @module
 */
import {
  hostModeParam,
  hostModes,
  hostThemeMessage,
  hostThemeParam,
  type HostThemeMessage,
} from "@timmo001/groundwork-tokens/choices";

import { docsTheme } from "./docs-theme.ts";

type Look = ReturnType<typeof docsTheme>;

// What each frame was last given, so only a change is sent
const given = new WeakMap<
  HTMLIFrameElement,
  { look: string; loaded: boolean }
>();

const themed = (url: string, look: Look) => {
  const next = new URL(url, location.href);

  if (look.theme !== undefined) {
    next.searchParams.set(hostThemeParam, look.theme);
  }

  next.searchParams.set(hostModeParam, look.mode);

  return next.href;
};

/**
 * Puts a fresh frame showing `src` where `old` is, with the docs' theme when
 * the demo `follows` it. A new element each time: it leaves nothing in the
 * page's history, and the old app is gone before `between` runs.
 */
export const mountView = (
  old: HTMLIFrameElement,
  src: string,
  follows: boolean,
  between?: () => void,
) => {
  const view = old.cloneNode();
  const parent = old.parentElement;

  if (!(view instanceof HTMLIFrameElement) || !parent) return;

  old.remove();
  between?.();

  const look = docsTheme();

  delete view.dataset.loaded;
  view.src = follows ? themed(src, look) : src;
  given.set(view, { look: JSON.stringify(look), loaded: false });

  view.addEventListener("load", () => {
    const state = given.get(view);

    if (state === undefined) return;

    state.loaded = true;
    view.dataset.loaded = "";
  });

  parent.prepend(view);

  return view;
};

/**
 * Tells a mounted frame when the docs' theme or mode has changed. One that
 * hasn't loaded shows nothing yet, so `remount` starts it again instead.
 */
export const followView = (view: HTMLIFrameElement, remount: () => void) => {
  const state = given.get(view);

  if (!state) return;

  const look = docsTheme();

  if (state.look === JSON.stringify(look)) return;

  if (!state.loaded) {
    remount();

    return;
  }

  state.look = JSON.stringify(look);
  view.contentWindow?.postMessage(
    { type: hostThemeMessage, ...look } satisfies HostThemeMessage,
    location.origin,
  );
};

/** Where the visitor is in the demo, when the frame can be read. */
const where = (view: HTMLIFrameElement, src: string) => {
  try {
    const href = view.contentWindow?.location.href;

    return href === undefined || href === "about:blank" ? src : href;
  } catch {
    return src;
  }
};

/** The theme the visitor sees: the demo's own pick, or else the page's. */
const seen = (view: HTMLIFrameElement): Look => {
  const data = view.contentDocument?.documentElement.dataset;

  if (data?.gwTheme === undefined) return docsTheme();

  return {
    theme: data.gwTheme,
    mode:
      hostModes.find((mode) => mode === data.gwMode) ??
      (matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light"),
  };
};

/**
 * The address that opens a frame's demo by itself, as the visitor sees it,
 * without the query parameters in `drop`.
 */
export const fullScreenAddress = (
  view: HTMLIFrameElement,
  src: string,
  follows: boolean,
  drop: readonly string[] = [],
) => {
  const address = where(view, src);

  if (drop.length === 0) {
    return follows ? themed(address, seen(view)) : address;
  }

  const url = new URL(address, location.href);

  for (const name of drop) url.searchParams.delete(name);

  return follows ? themed(url.href, seen(view)) : url.href;
};

/**
 * Removes the local and session storage keys starting with `prefix`. The site
 * shares storage with its frames, so nothing goes without one.
 */
export const clearStorage = (prefix: string) => {
  if (prefix === "") return;

  for (const name of ["localStorage", "sessionStorage"] as const) {
    try {
      const storage = window[name];

      for (const key of Object.keys(storage)) {
        if (key.startsWith(prefix)) storage.removeItem(key);
      }
    } catch {
      // Blocked storage holds nothing to remove
    }
  }
};
