/**
 * Keeps elements marked `data-page-theme` on the theme and mode picked in the
 * header, so Groundwork components outside a demo frame follow the page.
 *
 * @module
 */
import {
  docsTheme,
  onDocsTheme,
} from "../../packages/docs-kit/src/blume/docs-theme.ts";

const follow = () => {
  const { theme = "base", mode } = docsTheme();

  for (const element of document.querySelectorAll("[data-page-theme]")) {
    if (!(element instanceof HTMLElement)) continue;

    element.dataset.gwTheme = theme;
    element.dataset.gwMode = mode;
  }
};

onDocsTheme(follow);

follow();
