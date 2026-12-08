/**
 * Tests the Design Tokens resolver document: a context for each theme in each
 * of its modes under one modifier, and a single theme in a single mode as a
 * set, since the format needs two contexts or more for a modifier.
 *
 * @module
 */
import { expect, test } from "bun:test";
import { Schema } from "effect";
import base from "../themes/base.json" with { type: "json" };
import latte from "../themes/catppuccin-latte.json" with { type: "json" };
import { build } from "./build.ts";
import { Theme } from "./schema.ts";

const decode = Schema.decodeUnknownSync(Theme);

const resolver = (documents: readonly unknown[]) => {
  const text = build(
    documents.map((document) => decode(document)),
    {
      targets: ["design-tokens"],
    },
  ).files["themes.resolver.json"];

  if (text === undefined) throw new Error("No themes.resolver.json");

  return JSON.parse(text);
};

test("gives each theme's modes a context, with base's text color in OKLCH", () => {
  const document = resolver([base, latte]);
  const contexts = document.modifiers.theme.contexts;

  expect(document.version).toBe("2025.10");
  expect(Object.keys(contexts)).toEqual([
    "base-light",
    "base-dark",
    "base-darker",
    "catppuccin-latte-light",
  ]);
  expect(document.modifiers.theme.default).toBe("base-light");
  expect(document.resolutionOrder).toEqual([
    { $ref: "#/sets/foundations" },
    { $ref: "#/modifiers/theme" },
  ]);
  expect(contexts["base-dark"][0].color["text-strong"].$value.colorSpace).toBe(
    "oklch",
  );
});

test("a single theme in one mode is a set, not a one-context modifier", () => {
  const document = resolver([latte]);

  expect(document.modifiers).toBeUndefined();
  expect(Object.keys(document.sets)).toEqual(["foundations", "theme"]);
  expect(document.resolutionOrder).toEqual([
    { $ref: "#/sets/foundations" },
    { $ref: "#/sets/theme" },
  ]);
});
