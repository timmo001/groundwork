/**
 * The app's page script: Base's fonts, the theme CSS, the components and the
 * app bar's theme picker, kept with `pageTheme`. Then the shell, with the
 * phone's dynamic color as a theme to pick. Everything the demo shows is in
 * `gw-demo-android`. Outside the shell it runs as a plain page.
 */
import "@fontsource-variable/mona-sans";
import "@fontsource-variable/geist-mono";
import "@timmo001/groundwork-tokens/themes.css";
import "@timmo001/groundwork-demo/web.css";
import "@timmo001/groundwork-demo/android.css";
import "./index.css";
import "@timmo001/groundwork-ui";
import "@timmo001/groundwork-demo/android";
import { connectMobile } from "@timmo001/groundwork-mobile/view";
import {
  customThemeId,
  pageTheme,
  themeChoices,
  themeOptions as pickerOptions,
  type ThemeMode,
} from "@timmo001/groundwork-tokens/page";
import { on } from "@timmo001/groundwork-ui";

import mobileConfig from "../mobile.config.ts";
import { themeOptions } from "./theme.ts";

const modes: readonly ThemeMode[] = ["auto", "light", "dark", "darker"];

// The app's own theme first with no heading, then the other core themes
// under Groundwork, then the optional ones by family
const themes = themeChoices({ id: themeOptions.defaultTheme });

const page = pageTheme({ ...themeOptions, themes });
const picker = document.querySelector("gw-theme-picker");
const demo = document.querySelector("gw-demo-android");

if (picker !== null) {
  const render = () => {
    const { mode, theme, only, custom, android } = page.state();
    picker.mode = mode;
    picker.theme = theme;
    picker.scheme = only ?? "";
    // The phone's dynamic color and an imported theme are offered, never
    // the default
    picker.themes = [
      ...pickerOptions(themes),
      ...(android === null
        ? []
        : [{ value: android.id, label: android.name, group: "Phone" }]),
      ...(custom === null
        ? []
        : [{ value: customThemeId, label: custom, group: "Imported" }]),
    ];
  };

  page.subscribe(render);
  render();
  on(picker, "mode", (event) => {
    const mode = modes.find((entry) => entry === event.detail.mode);

    if (mode !== undefined) page.setMode(mode);
  });
  on(picker, "theme", (event) => page.setTheme(event.detail.id));
  on(picker, "reset", () => page.reset());
  on(picker, "import", async (event) => {
    const result = await page.importTheme(event.detail.text);

    picker.status = result.ok ? `Using ${result.name}` : result.error;
  });
}

const mobile = await connectMobile(mobileConfig, {
  onAndroidTheme: (colors) => void page.setAndroidTheme(colors),
  onNotice: (notice) => demo?.notice(notice),
  onMessage: (name, data) => demo?.message(name, data),
});

demo?.connect(mobile);
