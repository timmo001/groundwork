/**
 * The framed demo at `/embeds/demo/`: Groundwork's demo app with its own
 * theme picker and a second view, following the docs page around it.
 *
 * @module
 */
import "@fontsource-variable/mona-sans";
import "@fontsource-variable/geist-mono";
import "@timmo001/groundwork-tokens/themes.css";
import "@timmo001/groundwork-demo/web.css";
import "./page.css";
import "@timmo001/groundwork-ui";
import "@timmo001/groundwork-demo/web";
import {
  pageTheme,
  themeOptions,
  type ThemeMode,
} from "@timmo001/groundwork-tokens/page";
import { on } from "@timmo001/groundwork-ui";

import { demoTheme } from "./theme.ts";

const modes: readonly ThemeMode[] = ["auto", "light", "dark", "darker"];

const page = pageTheme(demoTheme);
const picker = document.querySelector("gw-theme-picker");

if (picker !== null) {
  const render = () => {
    const { mode, theme, only } = page.state();

    picker.mode = mode;
    picker.theme = theme;
    picker.scheme = only ?? "";
    picker.themes = themeOptions(demoTheme.themes);
  };

  page.subscribe(render);
  render();
  on(picker, "mode", (event) => {
    const mode = modes.find((entry) => entry === event.detail.mode);

    if (mode !== undefined) page.setMode(mode);
  });
  on(picker, "theme", (event) => page.setTheme(event.detail.id));
  on(picker, "reset", () => page.reset());
}

// Views have `#` addresses, which a static site serves without a rewrite
const route = () => {
  const view = location.hash === "#/about" ? "about" : "updates";

  for (const section of document.querySelectorAll("section")) {
    section.hidden = section.dataset.view !== view;
  }

  for (const link of document.querySelectorAll("nav a")) {
    if (link.getAttribute("href") === `#/${view === "about" ? "about" : ""}`) {
      link.setAttribute("aria-current", "page");
    } else {
      link.removeAttribute("aria-current");
    }
  }
};

window.addEventListener("hashchange", route);

route();
