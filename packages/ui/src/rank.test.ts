/**
 * Tests the ranked search every option list uses: abbreviations, words in
 * any order, keywords, weights, pinned options, group order, and how recent
 * picks raise a score.
 *
 * @module
 */
/// <reference types="bun" />
import { expect, test } from "bun:test";
import type { OptionItem } from "./gw-option-list.js";
import { frecency, pickHalfLife, rankOptions, recordPick } from "./rank.js";

const labels = (options: readonly OptionItem[], query: string) =>
  rankOptions(options, query).map(({ option }) => option.label);

test("an abbreviation ranks the option it starts better", () => {
  expect(
    labels(
      [
        { value: "help", label: "Show help" },
        { value: "shepherd", label: "Shepherd" },
      ],
      "shp",
    ),
  ).toEqual(["Shepherd", "Show help"]);
});

test("every word has to match, in any order, keywords included", () => {
  const options: readonly OptionItem[] = [
    {
      value: "attention",
      label: "Attention",
      keywords: ["pull requests and issues in watched repositories"],
    },
    { value: "repos", label: "Repositories", keywords: ["tracked, watched"] },
    { value: "runs", label: "Runs", keywords: ["job runs"] },
  ];

  expect(labels(options, "watched repositories")).toEqual([
    "Repositories",
    "Attention",
  ]);
  expect(labels(options, "repositories watched")).toEqual([
    "Repositories",
    "Attention",
  ]);
});

test("a weight lifts a slightly looser match over a cleaner one", () => {
  const options: readonly OptionItem[] = [
    { value: "a", label: "Releases" },
    { value: "b", label: "Upkeep releases", weight: 1.6 },
  ];

  expect(labels(options, "rel")).toEqual(["Upkeep releases", "Releases"]);
});

test("pinned options come first, whatever the search", () => {
  const options: readonly OptionItem[] = [
    { value: "jobs", label: "Jobs" },
    { value: "link", label: "Open on GitHub", pinned: true },
  ];

  expect(labels(options, "https://github.com/a/b/pull/1")).toEqual([
    "Open on GitHub",
  ]);
  expect(labels(options, "jobs")).toEqual(["Open on GitHub", "Jobs"]);
});

test("groups follow their best match and stay together", () => {
  const options: readonly OptionItem[] = [
    { value: "1", label: "Run report", group: "Runs" },
    { value: "2", label: "Release", group: "Pages" },
    { value: "3", label: "Rerun", group: "Runs" },
  ];

  expect(rankOptions(options, "re").map(({ option }) => option.value)).toEqual([
    "2",
    "3",
    "1",
  ]);
});

test("an empty search keeps every option in its order", () => {
  expect(
    labels(
      [
        { value: "b", label: "B", weight: 2 },
        { value: "a", label: "A" },
      ],
      " ",
    ),
  ).toEqual(["B", "A"]);
});

test("recent picks raise a score up to half again, halving every half-life", () => {
  const now = 1_000_000_000_000;

  expect(frecency([], now)).toBe(1);
  expect(frecency([now, now, now, now], now)).toBe(1.5);
  expect(frecency([now], now)).toBeCloseTo(1 + 0.5 / 3);
  expect(frecency([now - pickHalfLife], now)).toBeCloseTo(1 + 0.25 / 3);
});

test("the history keeps each value's last picks", () => {
  let history = {};

  for (let at = 1; at <= 12; at += 1) history = recordPick(history, "a", at);

  expect(recordPick(history, "b", 13)).toEqual({
    b: [13],
    a: [3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
  });
});
