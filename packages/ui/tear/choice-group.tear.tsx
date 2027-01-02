/**
 * A tear model test for `gw-choice-group` in Chromium, a single-answer group, a
 * `multiple` one and one with its pictures folded at a touch screen's target
 * size, in a form: pressing choices, their pictures and the foot of a label
 * above a folded picture's button, resetting the form and setting new options
 * under the focus. The checked controls agree with `value` or `values`, the
 * form carries what's picked and can be, pressing a picture opens it and picks
 * nothing, pressing a disabled choice does nothing, the foot of a label picks
 * and shows no picture, and the focus stays on the same part of the same
 * choice, or goes to the nearest one that can be picked. Arrow keys cross the
 * line between two groups with one answer, and a name's parts stay text. On a
 * narrow screen with 200% text, a recommended choice's words stay beside its
 * control.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { ChoiceItem } from "../src/gw-choice-group.js";

type Group = "one" | "many" | "folded";

/** What has the focus as the options change. */
type Part = "input" | "picture" | "summary" | "outside";

type Act =
  | {
      readonly op: "press";
      readonly group: Group;
      readonly index: number;
      /** `foot` is the label's last pixels, over a folded picture's button. */
      readonly on: "label" | "picture" | "foot";
    }
  /** The form around them is reset. */
  | { readonly op: "reset" }
  /** An arrow key on a single answer's radio, across the line. */
  | {
      readonly op: "arrow";
      readonly group: Exclude<Group, "many">;
      readonly index: number;
      readonly key: "ArrowDown" | "ArrowUp";
    }
  /** New options, without the focused choice with `drop`, then as they were. */
  | {
      readonly op: "options";
      readonly group: Group;
      readonly index: number;
      readonly part: Part;
      readonly drop: boolean;
    };

interface Snap {
  readonly checked: Readonly<Record<Group, readonly string[]>>;
  readonly value: Readonly<Record<Group, readonly string[]>>;
  readonly sent: Readonly<Record<Group, readonly string[]>>;
  /** How many `gw-image-open` events have fired. */
  readonly opens: number;
  /** How many folded pictures are shown. */
  readonly shown: number;
  /** Where the focus was once the last new options were in. */
  readonly focus: string;
  /** How many radios and checkboxes go by the first choice's whole name. */
  readonly named: number;
  /** How many elements the parts of that name turned into, other than code. */
  readonly parsed: number;
  /** The choices whose words left their control's side at 200% text. */
  readonly dropped: string;
}

interface State {
  before: Snap | null;
  last: Act | null;
}

// The last of each can't be picked, and one of `many` starts picked anyway,
// as an app can set it, so it shows checked and is never sent
const items: ChoiceItem[] = [
  { value: "lemon", label: "Lemon" },
  { value: "carrot", label: "Carrot" },
  { value: "plain", label: "Plain", disabled: true, reason: "Sold out" },
];

const groups = ["one", "many", "folded"] as const;

// The first choice's name, which holds what would be markup if it were parsed
const firstLabel = [
  "Reach <b>",
  { code: "`~/repos`" },
  "</b> in ",
  { code: "<b>sam</b>" },
] as const;

const firstName = "Reach <b>`~/repos`</b> in <b>sam</b>";

const initial: Snap["value"] = {
  one: ["lemon"],
  many: ["plain"],
  folded: ["lemon"],
};

/** The nearest choice that can be picked once the one at that index goes. */
const nearest = ["carrot", "lemon", "carrot"];

const same = (a: readonly string[], b: readonly string[]) =>
  JSON.stringify(a) === JSON.stringify(b);

const page = browser<void, Act, string>({
  viewport: { width: 400, height: 1600 },
  act: async (tab, action) => {
    if (action.op === "reset") {
      await tab.evaluate(() => document.querySelector("form")?.reset());

      return;
    }

    if (action.op === "arrow") {
      await tab.evaluate(({ group, index }) => {
        document
          .querySelector(`gw-choice-group#${group}`)
          ?.shadowRoot?.querySelectorAll("input")
          [index]?.focus();
      }, action);
      await tab.keyboard.press(action.key);

      return;
    }

    if (action.op === "options") {
      await tab.evaluate(async ({ group, index, part, drop }) => {
        const element = document.querySelector(`gw-choice-group#${group}`);
        const form = document.querySelector("form");
        const outside = document.querySelector("button");

        if (!element || !form || !("options" in element)) return;

        const root = element.shadowRoot;
        // It redraws in a microtask, ahead of this one
        const updated = () => new Promise<void>((done) => queueMicrotask(done));
        const options: unknown[] = JSON.parse(JSON.stringify(element.options));

        if (part === "outside") outside?.focus();
        else {
          const target = root
            ?.querySelectorAll(".choice")
            [index]?.querySelector(
              part === "picture" ? "button.picture" : part,
            );

          if (target instanceof HTMLElement) target.focus();
        }

        element.options = drop
          ? options.filter((_, at) => at !== index)
          : [...options];
        await updated();

        const active = root?.activeElement;

        form.dataset.focus = active
          ? `${active.localName}:${active.closest(".choice")?.querySelector("input")?.value}`
          : (document.activeElement?.localName ?? "");

        element.options = options;
        await updated();
      }, action);

      return;
    }

    // By the pointer, as a person would, disabled ones included
    const at = await tab.evaluate(({ group, index, on }) => {
      const card = document
        .querySelector(`gw-choice-group#${group}`)
        ?.shadowRoot?.querySelectorAll(".choice")[index];

      const box = card
        ?.querySelector(on === "picture" ? ".picture" : "label")
        ?.getBoundingClientRect();

      if (box === undefined) return null;

      const toggle = card?.querySelector("summary")?.getBoundingClientRect();

      return on === "foot" && toggle !== undefined
        ? { x: toggle.x + toggle.width / 2, y: box.bottom - 2 }
        : { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }, action);

    if (at !== null) await tab.mouse.click(at.x, at.y);
  },
  observe: async (tab) => {
    // Once a page: a 390px screen with 200% text, in a card's padding, and back
    if ((await tab.locator("form[data-dropped]").count()) === 0) {
      await tab.setViewportSize({ width: 390, height: 1600 });
      await tab.evaluate(() => {
        const page = document.documentElement;
        const form = document.querySelector("form");

        if (form === null) return;

        page.style.fontSize = "32px";
        // The theme's spacing, which the labels are laid out by
        form.style.cssText =
          "padding-inline: 2rem; --gw-space-1: 0.25rem; --gw-space-2: 0.5rem; --gw-space-3: 0.75rem";

        form.dataset.dropped = [...form.children]
          .flatMap((group) =>
            [...(group.shadowRoot?.querySelectorAll(".choice") ?? [])].flatMap(
              (card) => {
                const input = card.querySelector("input");
                const words = card.querySelector(".text");

                if (input === null || words === null) return [];

                return words.getBoundingClientRect().top <
                  input.getBoundingClientRect().bottom
                  ? []
                  : [`${group.id}:${input.value}`];
              },
            ),
          )
          .join();

        page.style.fontSize = "";
        form.style.cssText = "";
      });
      await tab.setViewportSize({ width: 400, height: 1600 });
    }

    const named = await tab
      .getByRole("radio", { name: firstName, exact: true })
      .or(tab.getByRole("checkbox", { name: firstName, exact: true }))
      .count();

    return tab.evaluate((named) => {
      const form = document.querySelector("form");
      const data = form === null ? new FormData() : new FormData(form);

      const read = (id: string) => {
        const group = document.querySelector("form")?.querySelector(`#${id}`);
        const radios = group?.shadowRoot?.querySelectorAll("input") ?? [];

        const value =
          group?.tagName === "GW-CHOICE-GROUP" && "values" in group
            ? id === "many"
              ? JSON.parse(JSON.stringify(group.values))
              : [String("value" in group ? group.value : "")].filter(Boolean)
            : [];

        return {
          checked: [...radios].flatMap((radio) =>
            radio.checked ? [radio.value] : [],
          ),
          value,
          sent: data.getAll(id).map(String),
          parsed: group?.shadowRoot?.querySelectorAll("b").length ?? 0,
        };
      };

      const one = read("one");
      const many = read("many");
      const folded = read("folded");

      return JSON.stringify({
        checked: {
          one: one.checked,
          many: many.checked,
          folded: folded.checked,
        },
        value: { one: one.value, many: many.value, folded: folded.value },
        sent: { one: one.sent, many: many.sent, folded: folded.sent },
        opens: Number(form?.dataset.opens ?? 0),
        shown:
          form?.querySelector("#folded")?.shadowRoot?.querySelectorAll("[open]")
            .length ?? 0,
        focus: form?.dataset.focus ?? "",
        named,
        parsed: one.parsed + many.parsed + folded.parsed,
        dropped: form?.dataset.dropped ?? "",
      });
    }, named);
  },
});

/** The page's snapshot, from the JSON `observe` writes. */
const parseSnap = (json: string): Snap => JSON.parse(json);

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

// A disabled choice's control can't be focused, and a folded picture can't be
// until it's shown
const parts = (group: Group, index: number): readonly Part[] => [
  ...(items[index]?.disabled === true ? [] : ["input" as const]),
  group === "folded" ? "summary" : "picture",
  "outside",
];

export default test<Step, State, { ui: typeof page }>({
  id: "choice-group",
  maxSteps: 20,
  hosts: { ui: page },
  state: () => ({ before: null, last: null }),
  choices: (): Choice<Step>[] => [
    ...groups.flatMap((group) =>
      items.flatMap((_, index) => [
        step({ op: "press", group, index, on: "label" }, 15),
        step(
          {
            op: "press",
            group,
            index,
            on: group === "folded" ? "foot" : "picture",
          },
          group === "folded" ? 15 : 5,
        ),
        ...parts(group, index).flatMap((part) =>
          [false, true].map((drop) =>
            step({ op: "options", group, index, part, drop }),
          ),
        ),
      ]),
    ),
    step({ op: "reset" }, 5),
    // The two that can be picked, one each side of the line
    ...(["one", "folded"] as const).flatMap((group) =>
      [0, 1].flatMap((index) =>
        (["ArrowDown", "ArrowUp"] as const).map((key) =>
          step({ op: "arrow", group, index, key }, 5),
        ),
      ),
    ),
  ],
  act(w, { ui }) {
    w.state.before =
      snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? w.state.before;
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  reply(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));
    const { before, last } = w.state;

    if (snap === undefined || before === null || last === null) return;

    if (last.op === "reset") {
      assert(
        groups.every((group) => same(snap.value[group], initial[group])),
        "reset-restores",
        `${JSON.stringify(snap.value)} after the form was reset`,
      );

      return;
    }

    if (last.op === "arrow") {
      const other = items[1 - last.index]?.value;

      assert(
        same(snap.value[last.group], [String(other)]),
        "arrow-crosses",
        `${snap.value[last.group].join()} after ${last.key}, not ${other}`,
      );

      return;
    }

    const unmoved = groups.every((group) =>
      same(snap.value[group], before.value[group]),
    );

    const item = items[last.index];

    if (last.op === "options") {
      const focus =
        last.part === "outside"
          ? "button"
          : last.drop
            ? `input:${nearest[last.index]}`
            : `${last.part === "picture" ? "button" : last.part}:${item?.value}`;

      assert(
        snap.focus === focus,
        "focus-stays",
        `${snap.focus} after new options, not ${focus}`,
      );
      assert(unmoved, "options-never-pick", `new options moved a choice`);

      return;
    }

    if (last.on === "foot") {
      assert(
        snap.shown === before.shown,
        "foot-never-shows",
        `pressing the foot of a label showed or hid a picture`,
      );
    }

    if (last.on === "picture") {
      assert(unmoved, "picture-never-picks", `pressing it moved a choice`);
      assert(
        snap.opens === before.opens + 1,
        "picture-opens",
        `${snap.opens - before.opens} gw-image-open events`,
      );
    } else if (item?.disabled === true) {
      assert(unmoved, "disabled-never-picks", `a disabled choice moved`);
    } else if (item !== undefined) {
      const picked = snap.value[last.group].includes(item.value);
      const was = before.value[last.group].includes(item.value);

      assert(
        picked === (last.group !== "many" || !was),
        "press-picks",
        `${item.value} picked ${picked}, was ${was}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    assert(
      snap.named === groups.length,
      "named-by-its-words",
      `${snap.named} controls go by ${firstName}`,
    );
    assert(snap.parsed === 0, "parts-are-text", `${snap.parsed} <b> elements`);
    assert(
      snap.dropped === "",
      "words-beside-control",
      `${snap.dropped} dropped under the control at 200% text`,
    );

    for (const group of groups) {
      const values = snap.value[group];

      assert(
        same([...snap.checked[group]].sort(), [...values].sort()),
        "value-agrees",
        `${group}: checked ${snap.checked[group].join()}, value ${values.join()}`,
      );
      assert(
        same(
          snap.sent[group],
          values.filter((value) => value !== "plain"),
        ),
        "form-agrees",
        `${group}: sends ${snap.sent[group].join()} with ${values.join()} picked`,
      );
    }
  },
});

/**
 * Runs in the page: the groups in a form, counting `gw-image-open` on it, with
 * a button outside them.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-choice-group.js");

  const picture = {
    src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"/>',
    alt: "A cake",
  };

  const options = [
    { value: "lemon", label: firstLabel, picture, recommended: true },
    // A line and a heading between the first and the rest
    { value: "carrot", label: "Carrot", group: "Further", picture },
    {
      value: "plain",
      label: "Plain",
      disabled: true,
      reason: "Sold out",
      group: "Further",
      picture,
    },
  ];

  const form = document.createElement("form");
  form.dataset.opens = "0";
  form.addEventListener("gw-image-open", () => {
    form.dataset.opens = String(Number(form.dataset.opens) + 1);
  });

  for (const id of ["one", "many", "folded"]) {
    const group = document.createElement("gw-choice-group");

    group.id = id;
    group.setAttribute("name", id);
    group.setAttribute("label", id);
    group.setAttribute("options", JSON.stringify(options));
    // Short pictures, so the groups fit the window without scrolling
    group.style.setProperty("--gw-choice-group-picture-ratio", "8 / 1");

    if (id === "many") {
      group.setAttribute("multiple", "");
      group.setAttribute("values", JSON.stringify(["plain"]));
    } else group.setAttribute("value", "lemon");

    if (id === "folded") {
      group.setAttribute("picture-inside-below", "1000");
      // No theme is loaded, so the spacing it would set, and a touch screen's
      // target size
      group.style.setProperty("--gw-space-2", "0.5rem");
      group.style.setProperty("--gw-space-3", "0.75rem");
      group.style.setProperty("--gw-target-min", "2.75rem");
    }

    form.append(group);
  }

  const outside = document.createElement("button");

  outside.type = "button";
  outside.textContent = "Outside";
  root.append(form, outside);
}
