/**
 * Every docs route, for the specs that run once per page. They come in a
 * fixed scrambled order rather than sorted: Playwright's `--shard` cuts the
 * list into runs of neighbors, and neighboring pages cost alike (the component
 * pages are many times slower to audit than the principles), so a sorted list
 * would hand a few shards all the slow ones.
 *
 * @module
 */
import { globSync } from "node:fs";
import { join } from "node:path";

const content = join(import.meta.dirname, "../src/content/docs");

/** FNV-1a, so the order depends on the route alone and not on its neighbors. */
const hash = (text: string) => {
  let value = 2166136261;

  for (let index = 0; index < text.length; index += 1) {
    value = Math.imul(value ^ text.charCodeAt(index), 16777619) >>> 0;
  }

  return value;
};

export const routes = globSync("**/*.{md,mdx}", { cwd: content })
  .map(
    (file) => `/${file}`.replace(/\.mdx?$/, "").replace(/\/?index$/, "") || "/",
  )
  .toSorted((a, b) => hash(a) - hash(b) || a.localeCompare(b));
