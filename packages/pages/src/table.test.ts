/**
 * Unit tests for `table` column validation: a `{ key, label }` typo in a
 * script must fail loudly when the page builds rather than render blank cells.
 *
 * @module
 */
import { expect, test } from "bun:test";

import { table, tableColumnProblems } from "./table.ts";

test("rejects columns missing id or header", () => {
  const problems = tableColumnProblems(
    [{ key: "tier", label: "Tier" }],
    'table "Opportunities"',
  );

  expect(problems).toHaveLength(1);
  expect(problems[0]).toMatch(
    /column 0 needs a non-empty string "id" and a string "header" \(got keys: key, label\)/u,
  );

  // `JSON.parse` returns `any`-less runtime data as an untyped Bun script passes
  const untyped: Parameters<typeof table>[0] = JSON.parse(
    JSON.stringify({
      label: "Opportunities",
      columns: [{ key: "tier", label: "Tier" }],
      rows: [{ tier: "1" }],
    }),
  );

  expect(() => table(untyped)).toThrow(
    /column 0 needs a non-empty string "id" and a string "header"/u,
  );
});

test("rejects duplicate column ids", () => {
  expect(() =>
    table({
      label: "Duplicate",
      columns: [
        { id: "name", header: "Name" },
        { id: "name", header: "Again" },
      ],
      rows: [],
    }),
  ).toThrow(/duplicate column id "name"/u);
});

test("accepts an empty string header and empty rows", () => {
  const markup = table({
    label: "Files",
    columns: [
      { id: "path", header: "File" },
      { id: "notes", header: "" },
    ],
    rows: [],
  });

  expect(markup.value).toContain("<gw-table");
});
