/**
 * Property tests for client keys: a generated key reads back with its
 * prefix, survives a Bearer header, and a changed character is turned away.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import {
  bearer,
  generateKey,
  keyAlphabet,
  parseKey,
  readBearer,
} from "./key.ts";

const name = gen.constantFrom("a", "kestrel", "my-app", "x9");

propTest(
  "a generated key reads back and survives a Bearer header",
  property(name, name, (service, kind) => {
    const key = generateKey({ service, kind });

    expect(parseKey(key), "parse").toMatchObject({ service, kind });
    expect(readBearer(bearer(key)), "bearer").toBe(key);
  }),
);

propTest(
  "a key with one character changed is turned away",
  property(
    name,
    gen.int({ min: 0, max: 48 }),
    gen.int({ min: 1, max: 61 }),
    (service, offset, shift) => {
      const key = generateKey({ service, kind: "key" });
      const at = key.length - 1 - offset;

      const changed =
        keyAlphabet[(keyAlphabet.indexOf(key.charAt(at)) + shift) % 62] ?? "";

      expect(
        parseKey(key.slice(0, at) + changed + key.slice(at + 1)),
        "changed",
      ).toBeUndefined();
    },
  ),
);
