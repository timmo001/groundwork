/**
 * Unit tests for nested option-tree flattening, lookup and filtered branch
 * geometry used by `gw-option-list` and `gw-select`.
 */
import { describe, expect, test } from "bun:test";
import type { OptionItem } from "./gw-option-list.js";
import {
  buildOptionTree,
  findOption,
  flattenOptions,
  hasOptionChildren,
  valuesBesideMarks,
} from "./option-tree.js";

const tree: readonly OptionItem[] = [
  {
    value: "coord",
    label: "Coordinator",
    group: "Sessions",
    children: [
      {
        value: "w1",
        label: "Map dashboard",
        children: [
          { value: "w1-a", label: "Check API" },
          { value: "w1-b", label: "Check store" },
        ],
      },
      { value: "w2", label: "Build redesign" },
    ],
  },
  {
    value: "standalone",
    label: "Upkeep",
    group: "Projects",
  },
];

describe("option-tree", () => {
  test("detects nested children and flattens depth-first with inherited groups", () => {
    expect(hasOptionChildren(tree)).toBe(true);
    expect(hasOptionChildren([{ value: "a", label: "A" }])).toBe(false);

    const flat = flattenOptions(tree);

    expect(flat.map((item) => [item.value, item.group])).toEqual([
      ["coord", "Sessions"],
      ["w1", "Sessions"],
      ["w1-a", "Sessions"],
      ["w1-b", "Sessions"],
      ["w2", "Sessions"],
      ["standalone", "Projects"],
    ]);
    expect(findOption(tree, "w1-b")?.label).toBe("Check store");
    expect(findOption(tree, "missing")).toBeUndefined();
  });

  test("computes depths, continuation guides and end flags for full tree", () => {
    const rows = buildOptionTree(tree);

    expect(
      rows.map((row) => ({
        value: row.option.value,
        depth: row.depth,
        guides: row.guides,
        end: row.end,
        group: row.group,
      })),
    ).toEqual([
      { value: "coord", depth: 0, guides: [], end: false, group: "Sessions" },
      { value: "w1", depth: 1, guides: [], end: false, group: "Sessions" },
      {
        value: "w1-a",
        depth: 2,
        guides: [true],
        end: false,
        group: "Sessions",
      },
      { value: "w1-b", depth: 2, guides: [true], end: true, group: "Sessions" },
      { value: "w2", depth: 1, guides: [], end: true, group: "Sessions" },
      {
        value: "standalone",
        depth: 0,
        guides: [],
        end: true,
        group: "Projects",
      },
    ]);
  });

  test("keeps ancestor chain on filter and recomputes last-child end connector", () => {
    const rows = buildOptionTree(tree, (option) => option.value === "w1-a");

    expect(
      rows.map((row) => ({
        value: row.option.value,
        depth: row.depth,
        guides: row.guides,
        end: row.end,
      })),
    ).toEqual([
      { value: "coord", depth: 0, guides: [], end: true },
      { value: "w1", depth: 1, guides: [], end: true },
      { value: "w1-a", depth: 2, guides: [false], end: true },
    ]);
  });

  test("keeps a mark's space only beside an option with one, by group at the top and by parent below", () => {
    const values = valuesBesideMarks([
      { value: "pages", label: "Pages", group: "Pages" },
      {
        value: "marked",
        label: "Marked",
        group: "Projects",
        mark: {},
        children: [
          { value: "child", label: "Child" },
          {
            value: "parent",
            label: "Parent",
            children: [
              { value: "grandchild", label: "Grandchild", mark: {} },
              { value: "its-sibling", label: "Its sibling" },
            ],
          },
        ],
      },
      { value: "sibling", label: "Sibling", group: "Projects" },
    ]);

    expect([...values].sort()).toEqual([
      "grandchild",
      "its-sibling",
      "marked",
      "sibling",
    ]);
  });

  test("leaves out folded branches and keeps the connectors over what shows", () => {
    const rows = buildOptionTree(tree, undefined, (option) =>
      ["w1", "w1-a"].includes(option.value),
    );

    expect(
      rows.map((row) => ({
        value: row.option.value,
        end: row.end,
        branch: row.branch,
        branchSiblings: row.branchSiblings,
        folded: row.folded,
      })),
    ).toEqual([
      {
        value: "coord",
        end: false,
        branch: true,
        branchSiblings: true,
        folded: false,
      },
      {
        value: "w1",
        end: false,
        branch: true,
        branchSiblings: true,
        folded: true,
      },
      {
        value: "w2",
        end: true,
        branch: false,
        branchSiblings: true,
        folded: false,
      },
      {
        value: "standalone",
        end: true,
        branch: false,
        branchSiblings: true,
        folded: false,
      },
    ]);
  });
});
