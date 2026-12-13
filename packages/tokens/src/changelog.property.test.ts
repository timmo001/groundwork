/**
 * Property tests for `compareVersions`: it sorts releases, so it has to be a
 * consistent order for any versions, prereleases included.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { compareVersions } from "./changelog.ts";

// Few choices, so equal numbers and mixed identifiers come up often
const identifier = gen.constantFrom("9", "10", "1a", "rc");

// The release numbers order plainly, so the prerelease is what varies
const version = gen
  .array(identifier, { minLength: 0, maxLength: 2 })
  .map((pre) => (pre.length === 0 ? "1.0.0" : `1.0.0-${pre.join(".")}`));

propTest(
  "compareVersions is antisymmetric",
  property(version, version, (a, b) => {
    expect(Math.sign(compareVersions(a, b)) + 0).toBe(
      -Math.sign(compareVersions(b, a)) + 0,
    );
  }),
);

propTest(
  "compareVersions is transitive",
  property(version, version, version, (a, b, c) => {
    if (compareVersions(a, b) <= 0 && compareVersions(b, c) <= 0) {
      expect(compareVersions(a, c)).toBeLessThanOrEqual(0);
    }
  }),
);
