/**
 * A tear model test for `gw-calendar` in Chromium: moving by day, week, month
 * and year with the keys, the month buttons, picking with Enter and changing
 * the locale. A move and its inverse come back to the start day, unless the
 * first move had to stop at `min` or `max` or a month end, where the day
 * clamps; the day with focus never leaves `[min, max]`; the grid is always six
 * whole weeks starting on the locale's first day, with every day of the month
 * shown once; and days outside the range can't be picked. The range spans
 * February 2024, a leap year. `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type {} from "../src/gw-calendar.js";

type Act =
  | { readonly op: "key"; readonly key: string }
  /** A key, then the key that undoes it. */
  | { readonly op: "pair"; readonly key: string; readonly inverse: string }
  | { readonly op: "button"; readonly part: "previous" | "next" }
  | { readonly op: "locale"; readonly locale: string };

interface Snap {
  /** Each day in the grid, in order, with whether it's outside the month and disabled. */
  readonly cells: readonly (readonly [string, boolean, boolean])[];
  readonly rows: readonly number[];
  readonly focus: string | null;
  readonly value: string;
  readonly locale: string;
}

/** A pair's key and the day with focus before it, after its first key and after its second. */
interface PairReply {
  readonly key: string;
  readonly before: string;
  readonly mid: string;
  readonly after: string;
}

const min = "2023-11-15";

const max = "2025-03-10";

/** Each locale's first day of the week, 0 for Sunday. */
const firstDays = new Map([
  ["en-GB", 1],
  ["en-US", 0],
  ["ar-EG", 6],
]);

const day = 86_400_000;

const toTime = (text: string) =>
  Date.UTC(
    Number(text.slice(0, 4)),
    Number(text.slice(5, 7)) - 1,
    Number(text.slice(8, 10)),
  );

const toText = (time: number) => new Date(time).toISOString().slice(0, 10);

const addDays = (text: string, days: number) =>
  toText(toTime(text) + days * day);

const weekday = (text: string) => new Date(toTime(text)).getUTCDay();

const clamp = (text: string) => (text < min ? min : text > max ? max : text);

/** How many days the month `months` on from `text`'s has, and that month as `YYYY-MM`. */
const monthAfter = (text: string, months: number) => {
  const year = Number(text.slice(0, 4));
  const month = Number(text.slice(5, 7)) - 1 + months;
  const last = new Date(Date.UTC(year, month + 1, 0));

  return { days: last.getUTCDate(), month: toText(last.getTime()).slice(0, 7) };
};

/** How far a key moves, in days or months for the Page keys, and the key that undoes it. */
interface Move {
  readonly days?: number;
  readonly months?: number;
  readonly inverse: string;
}

const moves = new Map<string, Move>([
  ["ArrowRight", { days: 1, inverse: "ArrowLeft" }],
  ["ArrowLeft", { days: -1, inverse: "ArrowRight" }],
  ["ArrowDown", { days: 7, inverse: "ArrowUp" }],
  ["ArrowUp", { days: -7, inverse: "ArrowDown" }],
  ["PageDown", { months: 1, inverse: "PageUp" }],
  ["PageUp", { months: -1, inverse: "PageDown" }],
  ["Shift+PageDown", { months: 12, inverse: "Shift+PageUp" }],
  ["Shift+PageUp", { months: -12, inverse: "Shift+PageDown" }],
]);

const page = browser<void, Act, string>({
  viewport: { width: 600, height: 600 },
  act: async (tab, action) => {
    if (action.op === "locale") {
      await tab.evaluate(
        (locale) =>
          document.querySelector("gw-calendar")?.setAttribute("locale", locale),
        action.locale,
      );

      return undefined;
    }

    if (action.op === "button") {
      const box = await tab
        .locator(`gw-calendar [part=${action.part}]`)
        .boundingBox();

      if (box !== null) {
        await tab.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
      }

      return undefined;
    }

    // Keys reach the grid as they would once a person has tabbed into it
    const focused = () =>
      tab.evaluate(() => {
        const calendar = document.querySelector("gw-calendar");
        const active = calendar?.shadowRoot?.activeElement;

        if (
          !(active instanceof HTMLElement) ||
          active.dataset.day === undefined
        ) {
          calendar?.focus();
        }

        const now = calendar?.shadowRoot?.activeElement;

        return now instanceof HTMLElement ? (now.dataset.day ?? "") : "";
      });

    const before = await focused();

    await tab.keyboard.press(action.key);

    if (action.op === "key") return undefined;

    const mid = await focused();

    await tab.keyboard.press(action.inverse);

    return JSON.stringify({
      key: action.key,
      before,
      mid,
      after: await focused(),
    });
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const calendar = document.querySelector("gw-calendar");
      const root = calendar?.shadowRoot;

      const buttons = [
        ...(root?.querySelector("tbody")?.querySelectorAll("button") ?? []),
      ];

      return JSON.stringify({
        cells: buttons.map((button) => [
          button.dataset.day ?? "",
          button.hasAttribute("data-outside"),
          button.getAttribute("aria-disabled") === "true",
        ]),
        rows: [...(root?.querySelectorAll("tbody tr") ?? [])].map(
          (row) => row.children.length,
        ),
        focus:
          buttons.find((button) => button.tabIndex === 0)?.dataset.day ?? null,
        value: calendar?.value ?? "",
        locale: calendar?.getAttribute("locale") ?? "",
      });
    }),
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap => JSON.parse(json);

/**
 * The page's snapshot, or `undefined` before the page has one. Tear hands
 * a browser host's snapshot over untyped, so it comes through JSON once to
 * arrive as the string `observe` wrote.
 */
const snapOf = (snapshot: string): Snap | undefined => {
  const json: string | null = JSON.parse(snapshot);

  return json === null ? undefined : parseSnap(json);
};

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, null, { ui: typeof page }>({
  id: "calendar",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => null,
  choices: (): Choice<Step>[] => [
    ...[...moves].map(([key, { inverse }]) =>
      step({ op: "pair", key, inverse }, 2),
    ),
    ...[...moves.keys(), "Home", "End", "Enter"].map((key) =>
      step({ op: "key", key }),
    ),
    step({ op: "button", part: "previous" }),
    step({ op: "button", part: "next" }),
    ...[...firstDays.keys()].map((locale) => step({ op: "locale", locale })),
  ],
  act(w, { ui }) {
    w.hosts.ui.send(ui);
  },
  reply(_w, _sent, reply) {
    // A pair's reply is the JSON `act` wrote; other actions have none
    const json: string | null = JSON.parse(JSON.stringify(reply ?? null));
    const pair: PairReply | null = json === null ? null : JSON.parse(json);

    if (pair === null) return;

    const { key, before, mid, after } = pair;
    const move = moves.get(key);

    if (move?.days !== undefined) {
      const raw = addDays(before, move.days);

      assert(
        mid === clamp(raw),
        "moves-by-days",
        `${key} took ${before} to ${mid}`,
      );

      if (raw === mid) {
        assert(
          after === before,
          "inverse-returns",
          `${before} to ${mid} to ${after}`,
        );
      }

      return;
    }

    const target = monthAfter(before, move?.months ?? 0);
    const clamped = Number(before.slice(8, 10)) > target.days;
    const raw = `${target.month}-${clamped ? target.days : before.slice(8, 10)}`;

    assert(
      mid === clamp(raw),
      "moves-by-months",
      `${key} took ${before} to ${mid}`,
    );

    if (raw !== mid) return;

    if (clamped) {
      // Back in the start month, on the clamped day
      assert(
        after === `${before.slice(0, 8)}${mid.slice(8, 10)}`,
        "month-end-clamp",
        `${before} to ${mid} to ${after}`,
      );
    } else {
      assert(
        after === before,
        "inverse-returns",
        `${before} to ${mid} to ${after}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    const { cells } = snap;
    const first = cells[0]?.[0] ?? "";

    assert(
      snap.rows.length === 6 && snap.rows.every((count) => count === 7),
      "six-weeks",
      `rows of ${snap.rows.join(", ")}`,
    );
    assert(
      cells.every(([text], index) => text === addDays(first, index)),
      "whole-weeks",
      `the grid skips a day after ${first}`,
    );
    assert(
      weekday(first) === (firstDays.get(snap.locale || "en-GB") ?? 1),
      "locale-first-day",
      `${snap.locale} starts on weekday ${weekday(first)}`,
    );

    const inside = cells.flatMap(([text, outside]) => (outside ? [] : [text]));
    const month = inside[0]?.slice(0, 7) ?? "";
    const { days } = monthAfter(`${month}-01`, 0);

    const whole = inside.every(
      (text, index) =>
        text === `${month}-${String(index + 1).padStart(2, "0")}`,
    );

    assert(
      inside.length === days && whole,
      "month-whole",
      `${inside.length} days of ${month} in the grid, which has ${days}`,
    );
    assert(
      cells.every(
        ([text, , disabled]) => disabled === (text < min || text > max),
      ),
      "disabled-outside",
      "a day's disabled state disagrees with the range",
    );

    if (snap.focus !== null) {
      assert(
        snap.focus >= min && snap.focus <= max,
        "focus-in-range",
        `focus on ${snap.focus}, outside ${min} to ${max}`,
      );
    }

    assert(
      snap.value >= min && snap.value <= max,
      "value-in-range",
      `${snap.value} is outside ${min} to ${max}`,
    );
  },
});

/** Runs in the page: one calendar on the last day of January 2024, in range. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-calendar.js");

  const calendar = document.createElement("gw-calendar");

  calendar.setAttribute("locale", "en-GB");
  calendar.setAttribute("min", "2023-11-15");
  calendar.setAttribute("max", "2025-03-10");
  calendar.setAttribute("value", "2024-01-31");
  root.append(calendar);
}
