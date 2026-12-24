/**
 * Builds the framed demo into `public/embeds/demo/`, for the App demos page.
 * Like the sample report, the dev, build and test scripts run it first.
 *
 * @module
 */
import { themeBootScript } from "@timmo001/groundwork-tokens/choices";

import { demoTheme } from "../demos/embed/theme.ts";

const from = new URL("../demos/embed/", import.meta.url);
const to = new URL("../public/embeds/demo/", import.meta.url);

const built = await Bun.build({
  entrypoints: [new URL("main.ts", from).pathname],
  outdir: to.pathname,
  target: "browser",
  format: "esm",
  splitting: true,
  minify: true,
});

if (!built.success) {
  throw new AggregateError(built.logs, "The framed demo didn't build");
}

const page = await Bun.file(new URL("index.html", from)).text();

await Bun.write(
  new URL("index.html", to),
  page.replace(
    "<!-- boot -->",
    () => `<script>${themeBootScript(demoTheme)}</script>`,
  ),
);

console.log(`Wrote ${to.pathname}`);
