/**
 * What a page inlines: every theme's CSS and the page script, read from the
 * package's generated files, so building a page needs no bundler. Mermaid
 * comes from Mermaid's own browser build, and a page only carries it when
 * one of its diagrams uses it. An app compiled to one binary can call these
 * at build time as a Bun macro:
 *
 * ```ts
 * import { reportAssets } from "@timmo001/groundwork-pages/assets" with { type: "macro" };
 *
 * const assets = await reportAssets();
 * ```
 *
 * @module
 */
import { fileURLToPath } from "node:url";

import type { PageAssets } from "./page.ts";

const generated = (name: string) =>
  Bun.file(new URL(`../generated/${name}`, import.meta.url)).text();

const mermaidBrowserBuild = () =>
  Bun.file(
    fileURLToPath(import.meta.resolve("mermaid/dist/mermaid.min.js")),
  ).text();

/**
 * Reads the theme CSS, the page script and, unless `mermaid` is `false`,
 * Mermaid for pages whose diagrams use it.
 */
export const assets = async (
  options: { readonly mermaid?: boolean | undefined } = {},
): Promise<PageAssets> => {
  const [css, script, mermaid] = await Promise.all([
    generated("themes.css"),
    generated("page.js"),
    options.mermaid === false ? undefined : mermaidBrowserBuild(),
  ]);

  return { css, script, mermaid };
};

/**
 * The page assets without Mermaid, as the report used them: `assets`, kept
 * under its first name for apps that inline them at build time.
 */
export const reportAssets = (): Promise<PageAssets> =>
  assets({ mermaid: false });

/**
 * Bundles the page script from source on every call, rather than reading the
 * generated one, so a dev server shows a change to the elements at once. It
 * needs Bun, the package's source and its dependencies installed.
 */
export const liveAssets = async (): Promise<PageAssets> => {
  // The CLI rather than `Bun.build`, which can't run inside a macro while
  // the bundler waits on it
  const build = Bun.spawnSync([
    process.execPath,
    "build",
    fileURLToPath(import.meta.resolve("./client.ts")),
    "--target=browser",
    "--format=esm",
    "--minify",
    "--external=mermaid",
  ]);

  if (!build.success) {
    throw new Error(
      `The page script didn't build:\n${build.stderr.toString()}`,
    );
  }

  const [css, mermaid] = await Promise.all([
    Bun.file(
      fileURLToPath(
        import.meta.resolve("@timmo001/groundwork-tokens/themes.css"),
      ),
    ).text(),
    mermaidBrowserBuild(),
  ]);

  return { css, script: build.stdout.toString(), mermaid };
};
