/**
 * A tear model test for `gw-diff` in Chromium with `@pierre/diffs`. The
 * library isn't loaded until there's a diff to draw, and without it the patch
 * shows as it is. Then, in any order, pressing line numbers reports those
 * lines, comments sit under their last line while others are added, and a
 * field in one keeps the focus when the patch changes.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";

/** A line of the new file: 1 to 6 are all in the diff. */
interface Act {
  readonly kind: "press" | "extend" | "note" | "redraw";
  readonly line: number;
}

interface Seen {
  readonly before: string;
  readonly event: string;
  readonly focused: string;
  readonly notes: readonly string[];
}

const page = browser<void, Act, Seen>({
  viewport: { width: 900, height: 700 },
  act: async (tab, { kind, line }) => {
    if (kind === "redraw") {
      // Types in the first comment's field, then changes a line's text
      await tab.evaluate(() => {
        const diff = document.querySelector("gw-diff");
        const field = diff?.querySelector("[data-gw-note] input");

        if (!diff || !(field instanceof HTMLInputElement)) return;

        field.focus();
        diff.patch = diff.patch.includes("const six = 6;")
          ? diff.patch.replace("const six = 6;", "const six = 60;")
          : diff.patch.replace("const six = 60;", "const six = 6;");
      });
    } else if (kind === "note") {
      await tab.evaluate((at) => {
        const diff = document.querySelector("gw-diff");

        if (!diff || diff.notes.some((note) => note.end === at)) return;

        diff.notes = [
          ...diff.notes,
          {
            id: `n${at}`,
            path: "a.ts",
            side: "new",
            start: Math.max(1, at - 1),
            end: at,
          },
        ];
      }, line);
    } else {
      // The mouse itself: a locator's click waits on the frames tear holds
      const at = await tab.evaluate((wanted) => {
        const number = document
          .querySelector("gw-diff")
          ?.shadowRoot?.querySelector("diffs-container")
          ?.shadowRoot?.querySelector(
            `[data-column-number="${wanted}"]:not([data-line-type="change-deletion"])`,
          );

        const box = number?.getBoundingClientRect();

        return box ? { x: box.x + box.width / 2, y: box.y + 4 } : null;
      }, line);

      if (!at) return;

      if (kind === "extend") await tab.keyboard.down("Shift");

      await tab.mouse.click(at.x, at.y);

      if (kind === "extend") await tab.keyboard.up("Shift");
    }
  },
  observe: (tab) =>
    tab.evaluate(() => {
      const diff = document.querySelector("gw-diff");
      const container = diff?.shadowRoot?.querySelector("diffs-container");

      const rows = Array.from(
        container?.shadowRoot?.querySelectorAll(
          '[data-line]:not([data-line-type="change-deletion"])',
        ) ?? [],
      );

      // Which line each comment's top falls under
      const notes = Array.from(
        diff?.querySelectorAll("[data-gw-note]") ?? [],
        (note) => {
          const { top } = note.getBoundingClientRect();

          const above = rows
            .filter((row) => row.getBoundingClientRect().bottom <= top + 1)
            .at(-1);

          return `${note.getAttribute("data-gw-note")} under ${above?.getAttribute("data-line")}`;
        },
      );

      return {
        before: document.body.dataset.before ?? "",
        event: document.body.dataset.event ?? "",
        focused: document.activeElement?.getAttribute("aria-label") ?? "",
        notes: notes.sort(),
      };
    }),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

interface Model {
  // The line a pick started from and the one it reached
  picked: { start: number; end: number } | null;
  noted: number[];
  // The comment whose field was typed in when the patch last changed
  focused: string | null;
}

const lines = [1, 2, 3, 4, 5, 6];

export default test<Step, Model, { ui: typeof page }>({
  id: "diff",
  maxSteps: 6,
  hosts: { ui: page },
  state: () => ({ picked: null, noted: [], focused: null }),
  choices: (): Choice<Step>[] =>
    (["press", "extend", "note", "redraw"] as const).flatMap((kind) =>
      lines.map((line) => choice<Step>({ ui: { kind, line } })),
    ),
  act(w, { ui }) {
    const { kind, line } = ui;
    const { picked, noted } = w.state;
    const [first] = noted;

    // Anything else may move the focus
    w.state.focused = null;

    if (kind === "redraw") {
      // The new patch lets go of the picked lines
      if (first !== undefined) {
        w.state.focused = `n${first}`;
        w.state.picked = null;
      }
    } else if (kind === "note") {
      if (!noted.includes(line)) noted.push(line);
    } else if (kind === "extend" && picked) {
      // Shift keeps the end of the pick on the far side of the new line
      const { start, end } = picked;
      const keepsStart = start <= end ? line >= start : line <= end;

      w.state.picked = { start: keepsStart ? start : end, end: line };
    } else if (picked?.start === line && picked.end === line) {
      // A second press on the one picked line lets go of it
      w.state.picked = null;
    } else {
      w.state.picked = { start: line, end: line };
    }

    w.hosts.ui.send(ui);
  },
  check(w) {
    // Tear hands a browser host's snapshot over untyped
    const seen: Seen | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (seen === null) return;

    assert(
      seen.before ===
        "loads:0 bare:The diff viewer isn't available, so this is the patch. fail:The diff viewer didn't load, so this is the patch. opened:true",
      "waits-for-a-diff-and-falls-back",
      seen.before,
    );

    const { picked, noted, focused } = w.state;

    assert(
      focused === null || seen.focused === focused,
      "keeps-a-field's-focus",
      `wanted ${focused}, got ${seen.focused || "nothing"}`,
    );

    // Letting go fires nothing, so the last pick stays reported
    if (picked) {
      const from = Math.min(picked.start, picked.end);
      const to = Math.max(picked.start, picked.end);
      const expected = `a.ts new ${from} new ${to}`;

      assert(
        seen.event === expected,
        "reports-the-lines",
        `wanted ${expected}, got ${seen.event}`,
      );
    }

    const expected = noted.map((line) => `n${line} under ${line}`).sort();

    assert(
      JSON.stringify(seen.notes) === JSON.stringify(expected),
      "comments-on-their-lines",
      `wanted ${expected.join()}, got ${seen.notes.join()}`,
    );
  },
});

/** Runs in the page: a diff with no library, a failing one, then the real. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-diff.js");

  const { setDiffsLoader } = await import("@timmo001/groundwork-ui/diffs.js");

  const { on } = await import("@timmo001/groundwork-ui/on.js");

  const patch = [
    "diff --git a/a.ts b/a.ts",
    "--- a/a.ts",
    "+++ b/a.ts",
    "@@ -1,5 +1,6 @@",
    " const one = 1;",
    "-const two = 2;",
    "+const two = 22;",
    " const three = 3;",
    " const four = 4;",
    "+const five = 5;",
    " const six = 6;",
    "",
  ].join("\n");

  const diff = document.createElement("gw-diff");
  root.append(diff);

  // Updates land on a later tick, so this waits for words it hasn't had
  const note = async (...had: string[]) => {
    for (let tries = 0; tries < 100; tries++) {
      const text = diff.shadowRoot?.querySelector(".note")?.textContent;

      if (text && !["No changes.", ...had].includes(text)) return text;

      await new Promise((done) => setTimeout(done, 20));
    }

    return "";
  };

  let loads = 0;

  diff.patch = patch;
  const bare = await note();
  diff.patch = "";

  setDiffsLoader(() => {
    loads++;

    return Promise.reject(new Error("offline"));
  });
  const idle = loads;
  diff.patch = patch;
  const failed = await note(bare);
  diff.patch = "";

  setDiffsLoader(() => import("@pierre/diffs"));
  document.body.dataset.before = `loads:${idle} bare:${bare} fail:${failed}`;

  on(diff, "line-select", (event) => {
    const { path, side, start, endSide, end } = event.detail;

    document.body.dataset.event = `${path} ${side} ${start} ${endSide} ${end}`;
  });

  diff.renderNote = (entry, target) => {
    const field = document.createElement("input");

    field.setAttribute("aria-label", entry.id);
    target.replaceChildren(entry.id, field);
  };

  diff.patch = patch;

  // Asked for before the update that draws it has run
  document.body.dataset.before += ` opened:${await diff.openFile("a.ts")}`;

  for (let tries = 0; tries < 200; tries++) {
    const container = diff.shadowRoot?.querySelector("diffs-container");

    if (container?.shadowRoot?.querySelector("[data-line]")) return;

    await new Promise((done) => setTimeout(done, 20));
  }
}
