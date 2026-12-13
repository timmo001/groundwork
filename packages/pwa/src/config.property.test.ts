/**
 * Property tests for `isHashed`: a name a person gave a file, such as
 * `hero-image-2x.webp`, is never taken for a built one with a content hash,
 * which would be cached for a year, while Bun's and Vite's hashed names are.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { isHashed } from "./config.ts";

const word = gen.constantFrom("hero", "image", "logo", "photo", "icon", "dark");

/** What people put after a name: a size, a version or a number. */
const suffix = gen.constantFrom("2x", "3x", "v2", "01", "512", "dark");

const extension = gen.constantFrom("png", "webp", "js", "css");

propTest(
  "a name a person gave isn't hashed",
  property(
    gen.array(word, { minLength: 1, maxLength: 3 }),
    suffix,
    extension,
    (words, end, ext) => {
      const name = `${[...words, end].join("-")}.${ext}`;

      expect(isHashed(name), name).toBe(false);
    },
  ),
);

/** Bun's hash: eight lowercase letters and digits, here with a digit. */
const bunHash = gen
  .tuple(
    gen.stringOf(gen.constantFrom("a", "e", "h", "k", "p", "r", "w", "z"), {
      minLength: 7,
      maxLength: 7,
    }),
    gen.constantFrom("0", "2", "5", "9"),
  )
  .map(
    ([letters, digit]) => `${letters.slice(0, 3)}${digit}${letters.slice(3)}`,
  );

/** Vite's hash: eight base64url characters, here with a capital. */
const viteHash = gen
  .tuple(
    gen.stringOf(gen.constantFrom("a", "c", "X", "Z", "0", "9", "_", "-"), {
      minLength: 7,
      maxLength: 7,
    }),
    gen.constantFrom("A", "D", "Q", "U"),
  )
  .map(([rest, capital]) => `${capital}${rest}`);

propTest(
  "a built name with a hash is hashed",
  property(word, gen.oneOf(bunHash, viteHash), extension, (stem, hash, ext) => {
    const name = `${stem}-${hash}.${ext}`;

    expect(isHashed(name), name).toBe(true);
  }),
);
