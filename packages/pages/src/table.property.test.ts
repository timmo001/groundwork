/**
 * Property tests for `table`: two tables with different labels get their
 * own Filters sheet, so one table's button never opens the other's.
 *
 * @module
 */
import { expect } from "bun:test";
import { assume, gen, property } from "@anomaly/tear/pbt";
import { propTest } from "@anomaly/tear/pbt/bun";
import { render } from "./html.ts";
import { table } from "./table.ts";

const label = gen.stringOf(gen.constantFrom("a", "b", "!", "?", "é", "問"), {
  minLength: 1,
  maxLength: 3,
});

const sheetOf = (name: string) =>
  /<gw-sheet[^>]*\bid="([^"]*)"/u.exec(
    render(
      table({
        label: name,
        columns: [{ id: "name", header: "Name" }],
        rows: [],
        filters: [{ id: "state", label: "State", options: [] }],
      }),
    ),
  )?.[1];

propTest(
  "tables with different labels get different sheets",
  property(label, label, (first, second) => {
    assume(first !== second);

    expect(sheetOf(first), `${first} and ${second}`).not.toBe(sheetOf(second));
  }),
);
