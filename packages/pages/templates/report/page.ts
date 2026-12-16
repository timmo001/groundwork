/**
 * A report, from the groundwork-pages report template: the outcome first,
 * the numbers, a summary that points at each part, then the parts, with the
 * long detail folded away. Edit the words and data, then run
 * `groundwork-pages build page.ts`.
 *
 * @module
 */
import { assets } from "@timmo001/groundwork-pages/assets";
import {
  alert,
  backTo,
  expansion,
  facts,
  list,
  page,
  pointsTo,
  section,
  stats,
  table,
} from "@timmo001/groundwork-pages";

const output =
  process.argv[2] ?? new URL("./page.html", import.meta.url).pathname;

const markup = page({
  kind: "report",
  title: "What this report covers",
  description: "One line on what it covers and when it was made.",
  assets: await assets(),
  body: [
    alert(
      { tone: "info", heading: "Outcome", id: "outcome" },
      "The one thing to take away, in plain words.",
    ),
    stats([
      { label: "Checked", value: "12" },
      { label: "Passing", value: "11", tone: "success" },
      { label: "Failing", value: "1", tone: "danger" },
    ]),
    list([
      pointsTo("#failing", "The failing check, and why"),
      pointsTo("#every-check", "Every check"),
    ]),
    section(
      { id: "failing", title: "The failing check" },
      facts([
        { label: "Check", value: "lint" },
        { label: "Why", value: "What went wrong, in a sentence." },
        { label: "Fix", value: "What fixes it." },
      ]),
      backTo("#outcome"),
    ),
    expansion(
      { id: "every-check", heading: "Every check" },
      table({
        label: "Checks",
        columns: [
          { id: "check", header: "Check", wide: true },
          { id: "state", header: "State" },
        ],
        rows: [
          {
            check: "lint",
            state: {
              value: "Failing",
              badges: [{ text: "Failing", tone: "danger" }],
            },
          },
          {
            check: "types",
            state: {
              value: "Passing",
              badges: [{ text: "Passing", tone: "success" }],
            },
          },
          {
            check: "tests",
            state: {
              value: "Passing",
              badges: [{ text: "Passing", tone: "success" }],
            },
          },
        ],
      }),
    ),
  ],
});

await Bun.write(output, markup);

console.log(`Wrote ${output}`);
