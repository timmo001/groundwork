/**
 * The theme options of the framed demo at `/embeds/demo/`, shared by its
 * boot script and its page.
 *
 * @module
 */
import { themeChoices } from "@timmo001/groundwork-tokens/choices";

export const demoTheme = {
  // Its own keys, since the docs share the site's storage
  key: "groundwork-demo:theme",
  defaultTheme: "base",
  themes: themeChoices({ id: "base" }),
  followHost: true,
};
