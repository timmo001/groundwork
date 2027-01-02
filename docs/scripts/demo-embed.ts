/**
 * Builds the framed demos into `public/embeds/`: `demo/` for the App demos
 * page, `home/` for the home page and `stage/` for the Landing pages page.
 * Like the sample report, the dev, build and test scripts run it first.
 *
 * @module
 */
import { themeBootScript } from "@timmo001/groundwork-tokens/choices";

import { demoTheme } from "../demos/embed/theme.ts";

const demos = [
  { from: "embed", to: "demo", theme: demoTheme },
  {
    from: "home",
    to: "home",
    theme: { ...demoTheme, key: "groundwork-home-demo:theme" },
  },
  // Only its first paint needs the theme, so it shares these choices
  {
    from: "stage",
    to: "stage",
    theme: { ...demoTheme, key: "groundwork-stage-demo:theme" },
  },
];

for (const demo of demos) {
  const from = new URL(`../demos/${demo.from}/`, import.meta.url);
  const to = new URL(`../public/embeds/${demo.to}/`, import.meta.url);

  const built = await Bun.build({
    entrypoints: [new URL("main.ts", from).pathname],
    outdir: to.pathname,
    target: "browser",
    format: "esm",
    splitting: true,
    minify: true,
  });

  if (!built.success) {
    throw new AggregateError(built.logs, "A framed demo didn't build");
  }

  const page = await Bun.file(new URL("index.html", from)).text();

  await Bun.write(
    new URL("index.html", to),
    page.replace(
      "<!-- boot -->",
      () => `<script>${themeBootScript(demo.theme)}</script>`,
    ),
  );

  console.log(`Wrote ${to.pathname}`);
}
