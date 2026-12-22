/**
 * Checks that every registry item brings what its TypeScript files import, in
 * its own files or in what it needs, so an app that takes one can build it.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import registry from "../../../registry.json" with { type: "json" };

const root = join(import.meta.dir, "../../..");

const items = new Map(registry.items.map((item) => [item.name, item]));

/** The files an app has once it takes the item, with everything it needs. */
const filesOf = (name: string, seen = new Set<string>()): string[] => {
  const item = items.get(name);

  if (item === undefined) throw new Error(`No registry item named ${name}`);

  if (seen.has(name)) return [];

  seen.add(name);

  return [
    ...item.files,
    ...(item.needs ?? []).flatMap((need) => filesOf(need, seen)),
  ];
};

/** A relative import or re-export, type-only ones too, which Bun's own import scan leaves out. */
const relativeImport = /^(?:import|export)\b[^;"]*"(\.[^"]+)"/gm;

test("every item brings the files its own import", () => {
  const missing = registry.items.flatMap((item) => {
    const files = new Set(filesOf(item.name));

    return item.files.flatMap((file) =>
      [
        ...readFileSync(join(root, file), "utf8").matchAll(relativeImport),
      ].flatMap(([, path = ""]) => {
        const imported = join(dirname(file), path).replace(/\.js$/, ".ts");

        return files.has(imported)
          ? []
          : [`${item.name}: ${file} imports ${imported}`];
      }),
    );
  });

  expect(missing).toEqual([]);
});
