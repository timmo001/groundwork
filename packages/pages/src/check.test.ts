/**
 * The check `groundwork-pages check` runs: a page the Inbox would silently
 * break is the failure that matters most, since nothing else catches it
 * before someone opens the page.
 *
 * @module
 */
import { expect, test } from "bun:test";

import { checkPage } from "./check.ts";
import { render } from "./html.ts";
import { table } from "./table.ts";

test("a script from the web is an error, an inline one is fine", () => {
  const blocked = checkPage(
    '<script src="https://cdn.example.com/app.js"></script><p>Hi</p>',
  );

  const inline = checkPage("<script>console.log(1)</script><p>Hi</p>");

  expect(blocked.errors).toHaveLength(1);
  expect(inline.errors).toEqual([]);
});

test("a picture beside the page is a warning, an embedded one is fine", () => {
  const beside = checkPage('<img src="shot.png" alt="A shot" />');
  const embedded = checkPage('<img src="data:image/png;base64,AAAA" alt="" />');

  expect(beside.warnings).toHaveLength(1);
  expect(embedded.warnings).toEqual([]);
});

test("gw-table columns without id and header fail checkPage", () => {
  const bad = checkPage(
    '<gw-table label="Ranks" columns="[{&quot;key&quot;:&quot;tier&quot;,&quot;label&quot;:&quot;Tier&quot;}]" rows="[{&quot;tier&quot;:&quot;1&quot;}]"></gw-table>',
  );

  const valid = checkPage(
    render(
      table({
        label: "Ranks",
        columns: [
          { id: "tier", header: 'Tier & "notes"' },
          { id: "notes", header: "" },
        ],
        rows: [{ tier: "1" }],
      }),
    ),
  );

  expect(bad.errors).toHaveLength(1);
  expect(bad.errors[0]).toMatch(/column 0 needs a non-empty string "id"/u);
  expect(valid.errors).toEqual([]);
});

test("gw-table with invalid JSON columns or rows fails checkPage", () => {
  const bad = checkPage(
    '<gw-table columns="{not json}" rows="not json"></gw-table>',
  );

  expect(bad.errors).toHaveLength(2);
});
