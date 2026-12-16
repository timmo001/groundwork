/**
 * Property tests for label resolution: whatever sets a repository takes, it
 * gets each label once (names compared without case), always gets every
 * every-repo label, and the close-color check doesn't depend on label order.
 *
 * @module
 */
import { expect } from "bun:test";
import { gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { distance } from "@timmo001/groundwork-tokens";
import { check, labelsFor, type Manifest } from "./resolve.ts";
import type { Label, LabelSet, Repo } from "./schema.ts";

const color = gen
  .int(0, 0xffffff)
  .map((value) => value.toString(16).padStart(6, "0"));

/** A few names in mixed case, so repeats across sets are common. */
const name = gen.constantFrom("bug", "Bug", "docs", "DOCS", "ci", "ui", "api");

const label = gen.tuple(name, color).map(([text, hex]): Label => ({
  name: text,
  description: "A label",
  color: hex,
}));

const labels = gen.array(label, { maxLength: 4 });

const setIds = ["every-a", "every-b", "kind-a", "kind-b", "opt-a", "opt-b"];

const manifest = gen
  .tuple(
    gen.tuple(...setIds.map(() => labels)),
    gen.array(gen.constantFrom("kind-a", "kind-b"), { maxLength: 2 }),
    gen.array(gen.constantFrom("opt-a", "opt-b", "kind-b"), { maxLength: 2 }),
    labels,
  )
  .map(([setLabels, kindSets, optIns, areas]) => {
    const sets: LabelSet[] = setIds.map((id, index) => ({
      id,
      name: id,
      scope: id.startsWith("every")
        ? "every"
        : id.startsWith("kind")
          ? "kind"
          : "opt-in",
      labels: setLabels[index] ?? [],
    }));

    const repo: Repo = {
      repo: "owner/name",
      kind: "personal",
      sets: optIns,
      areas,
    };

    const value: Manifest = {
      kinds: [
        {
          id: "personal",
          name: "Personal",
          description: "",
          issues: "",
          labels: kindSets,
        },
      ],
      sets,
      repos: [repo],
    };

    return { manifest: value, repo };
  });

propTest(
  "a repository gets each label once, names compared without case",
  property(manifest, ({ manifest, repo }) => {
    const names = labelsFor(manifest, repo).map((item) =>
      item.name.toLowerCase(),
    );

    expect(new Set(names).size).toBe(names.length);
  }),
);

propTest(
  "a repository always gets every every-repo label",
  property(manifest, ({ manifest, repo }) => {
    const names = new Set(
      labelsFor(manifest, repo).map((item) => item.name.toLowerCase()),
    );

    for (const set of manifest.sets.filter((item) => item.scope === "every")) {
      for (const item of set.labels) {
        expect(names.has(item.name.toLowerCase()), item.name).toBe(true);
      }
    }
  }),
);

propTest(
  "color distance is symmetric",
  property(color, color, (a, b) => {
    expect(distance(`#${a}`, `#${b}`)).toBeCloseTo(
      distance(`#${b}`, `#${a}`),
      12,
    );
  }),
);

propTest(
  "the close-color check finds the same pairs in either order",
  property(color, color, (a, b) => {
    const repoWith = (areas: Label[]): Manifest => ({
      kinds: [],
      sets: [],
      repos: [{ repo: "owner/name", kind: "personal", areas }],
    });

    const first = { name: "one", description: "Related to one", color: a };
    const second = { name: "two", description: "Related to two", color: b };

    expect(check(repoWith([first, second])).length).toBe(
      check(repoWith([second, first])).length,
    );
  }),
);
