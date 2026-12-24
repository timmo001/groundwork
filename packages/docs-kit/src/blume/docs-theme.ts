/**
 * The theme and mode a Blume docs page is showing, as the theme picker and
 * Blume leave them on `<html>`, for what sits on the page without following
 * it by itself, such as a framed demo.
 *
 * @module
 */
import type { HostMode } from "@timmo001/groundwork-tokens/choices";

const root = document.documentElement;

export const docsTheme = () => {
  const picker = document.querySelector("div[data-gw-theme-picker]");

  const mode: HostMode =
    root.dataset.theme !== "dark"
      ? "light"
      : root.hasAttribute("data-gw-darker")
        ? "darker"
        : "dark";

  return {
    theme:
      root.dataset.gwDocsTheme ??
      (picker instanceof HTMLElement ? picker.dataset.defaultTheme : undefined),
    mode,
  };
};

/**
 * Calls `listener` when the theme or mode may have changed, page swaps
 * included. Call it once per script, as it's never removed.
 */
export const onDocsTheme = (listener: () => void) => {
  new MutationObserver(listener).observe(root, {
    attributes: true,
    attributeFilter: ["data-theme", "data-gw-darker", "data-gw-docs-theme"],
  });

  document.addEventListener("astro:after-swap", listener);
};
