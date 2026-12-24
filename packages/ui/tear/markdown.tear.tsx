/**
 * A tear model test for `gw-markdown`'s layout in Chromium, at a phone's
 * width and narrower: a numbered list's marker stays in its room, a wide
 * table scrolls rather than breaking words, with a tab stop only while it
 * does, and nothing is left below text that ends in a quote or a loose list.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

interface Act {
  readonly width: number;
}

interface Case {
  /** Room before a numbered list, and what its last marker takes. */
  readonly room: number;
  readonly marker: number;
  readonly broken: number;
  readonly scrolls: boolean;
  /** Whether the table has a tab stop. */
  readonly stop: boolean;
  /** Task checkboxes with no name. */
  readonly unnamed: number;
  /** Space under the last block, inside `gw-markdown`. */
  readonly below: number;
}

type Cases = Record<string, Case>;

const page = browser<void, Act, Cases>({
  viewport: { width: 700, height: 900 },
  act: (tab, { width }) =>
    tab.evaluate((width) => {
      document.body.style.width = `${width}px`;
    }, width),
  observe: (tab) =>
    tab.evaluate(() =>
      Object.fromEntries(
        [...document.querySelectorAll("gw-markdown")].map((markdown) => {
          const content = markdown.shadowRoot?.querySelector(".content");
          const last = content?.lastElementChild;
          const list = content?.querySelector("ol");
          const table = content?.querySelector("table");
          let marker = 0;
          let broken = 0;

          if (content && list) {
            const probe = document.createElement("span");

            probe.textContent = `${list.start + list.children.length - 1}. `;
            probe.style.whiteSpace = "pre";
            content.append(probe);
            marker = probe.getBoundingClientRect().width;
            probe.remove();
          }

          for (const cell of table?.querySelectorAll("th, td") ?? []) {
            const range = document.createRange();

            for (const word of cell.textContent?.matchAll(/\S+/g) ?? []) {
              range.setStart(cell.childNodes[0] ?? cell, word.index);
              range.setEnd(
                cell.childNodes[0] ?? cell,
                word.index + word[0].length,
              );

              if (range.getClientRects().length > 1) broken += 1;
            }
          }

          return [
            markdown.id,
            {
              room: list
                ? Number.parseFloat(getComputedStyle(list).paddingLeft)
                : 0,
              marker,
              broken,
              scrolls: table ? table.scrollWidth > table.clientWidth : false,
              stop: table?.getAttribute("tabindex") === "0",
              unnamed:
                content?.querySelectorAll("input:not([aria-label])").length ??
                0,
              below:
                markdown.getBoundingClientRect().bottom -
                (last?.getBoundingClientRect().bottom ?? 0),
            },
          ];
        }),
      ),
    ),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

export default test<Step, { asked: boolean }, { ui: typeof page }>({
  id: "markdown",
  maxSteps: 2,
  hosts: { ui: page },
  state: () => ({ asked: false }),
  choices: (): Choice<Step>[] => [
    choice<Step>({ ui: { width: 320 } }),
    choice<Step>({ ui: { width: 390 } }),
  ],
  act(w, { ui }) {
    w.state.asked = true;
    w.hosts.ui.send(ui);
  },
  check(w) {
    // Tear hands a browser host's snapshot over untyped
    const cases: Cases | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (!w.state.asked || cases === null) return;

    // How far a single digit hangs out, which some fonts make it do: a
    // longer number hangs no further. A pixel over, as fonts round
    const nine = cases.nine;
    const spare = nine ? Math.max(0, nine.marker - nine.room) + 1 : 0;

    for (const [name, found] of Object.entries(cases)) {
      const seen = `${name}: ${JSON.stringify(found)}`;

      assert(found.marker - found.room <= spare, "marker-fits", seen);
      assert(found.broken === 0, "words-whole", seen);
      assert(Math.abs(found.below) < 0.5, "nothing-below", seen);
      assert(found.stop === found.scrolls, "tab-stop-while-scrolling", seen);
      assert(found.unnamed === 0, "task-named", seen);
    }

    assert(
      cases.table?.scrolls === true,
      "table-scrolls",
      "no sideways scroll",
    );
  },
});

/** Runs in the page: one `gw-markdown` for each layout. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-markdown.js");

  root.style.cssText = `font: 16px sans-serif; --gw-font-sans: sans-serif; --gw-border-width: 1px; ${[
    1, 2, 3, 4, 5,
  ]
    .map((step) => `--gw-space-${step}: ${step * 0.25}rem;`)
    .join(" ")}`;

  const items = (from: number, count: number) =>
    Array.from(
      { length: count },
      (_, index) => `${from + index}. Item ${from + index}`,
    ).join("\n");

  const row = (cell: string) => `|${` ${cell} |`.repeat(8)}`;

  const cases = {
    nine: items(1, 9),
    twelve: items(1, 12),
    starts: items(98, 5),
    table: [row("Column words"), row("---"), row("Column words")].join("\n"),
    fits: "| A | B |\n| - | - |\n| 1 | 2 |",
    quote: "Before\n\n> A quote",
    loose: "- One\n\n- Two",
    tasks: "- [ ] One\n\n- [x] Two",
  };

  for (const [id, content] of Object.entries(cases)) {
    const markdown = document.createElement("gw-markdown");

    markdown.id = id;
    markdown.content = content;
    root.append(markdown);
  }
}
