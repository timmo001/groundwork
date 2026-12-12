/**
 * Writes the files a page inlines, so building one needs no bundler: the
 * page script (every element, the theme picker and the table script), the
 * elements alone for a html block in an Inbox message, every theme's CSS and
 * the stylesheet that puts the tokens on the Inbox's colors. Mermaid stays
 * out of both scripts (a page inlines Mermaid's own browser build only when
 * a diagram uses it). With --check, compares instead of writing.
 *
 * @module
 */
import { fileURLToPath } from "node:url";

const check = process.argv.includes("--check");

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

const bundle = async (entry: string) => {
  const result = await Bun.build({
    entrypoints: [here(entry)],
    target: "browser",
    format: "esm",
    minify: true,
    external: ["mermaid"],
  });

  const [output] = result.outputs;

  if (!result.success || output === undefined) {
    throw new AggregateError(result.logs, `${entry} didn't build`);
  }

  return output.text();
};

const files = {
  "page.js": await bundle("../src/client.ts"),
  "elements.js": await bundle("../src/elements.ts"),
  "themes.css": await Bun.file(
    fileURLToPath(
      import.meta.resolve("@timmo001/groundwork-tokens/themes.css"),
    ),
  ).text(),
  "inbox.css": await Bun.file(here("../src/hosts/inbox.css")).text(),
};

const stale: string[] = [];

for (const [name, text] of Object.entries(files)) {
  const file = Bun.file(here(`../generated/${name}`));

  if (!check) {
    await Bun.write(file, text);
  } else if (!(await file.exists()) || (await file.text()) !== text) {
    stale.push(name);
  }
}

if (stale.length > 0) {
  console.error(
    `Stale in packages/pages/generated: ${stale.join(", ")}. Run mise run gen.`,
  );
  process.exit(1);
}
