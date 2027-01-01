/**
 * A tear model test for `gw-choice-group` in Chromium, a single-answer group
 * and a `multiple` one in a form: pressing choices and their pictures, and
 * resetting the form. The checked controls agree with `value` or `values`, the
 * form carries what's picked and can be, pressing a picture opens it and picks
 * nothing, and pressing a disabled choice does nothing.
 * `mise run test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { ChoiceItem } from "../src/gw-choice-group.js";

type Group = "one" | "many";

type Act =
  | {
      readonly op: "press";
      readonly group: Group;
      readonly index: number;
      readonly on: "label" | "picture";
    }
  /** The form around them is reset. */
  | { readonly op: "reset" };

interface Snap {
  readonly checked: Readonly<Record<Group, readonly string[]>>;
  readonly value: Readonly<Record<Group, readonly string[]>>;
  readonly sent: Readonly<Record<Group, readonly string[]>>;
  /** How many `gw-image-open` events have fired. */
  readonly opens: number;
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

const groups = ["one", "many"] as const;

const initial: Snap["value"] = { one: ["lemon"], many: ["plain"] };

const same = (a: readonly string[], b: readonly string[]) =>
  JSON.stringify(a) === JSON.stringify(b);

const page = browser<void, Act, string>({
  viewport: { width: 400, height: 900 },
  act: async (tab, action) => {
    if (action.op === "reset") {
      await tab.evaluate(() => document.querySelector("form")?.reset());

      return;
    }

    // By the pointer, as a person would, disabled ones included
    const at = await tab.evaluate(({ group, index, on }) => {
      const box = document
        .querySelector(`gw-choice-group#${group}`)
        ?.shadowRoot?.querySelectorAll(".choice")
        [index]?.querySelector(on === "label" ? "label" : ".picture")
        ?.getBoundingClientRect();

      return box === undefined
        ? null
        : { x: box.x + box.width / 2, y: box.y + box.height / 2 };
    }, action);

    if (at !== null) await tab.mouse.click(at.x, at.y);
  },
  observe: (tab) =>
    tab.evaluate(() => {
      const form = document.querySelector("form");
      const data = form === null ? new FormData() : new FormData(form);

      const read = (id: string) => {
        const group = document.querySelector("form")?.querySelector(`#${id}`);
        const radios = group?.shadowRoot?.querySelectorAll("input") ?? [];

        const value =
          group?.tagName === "GW-CHOICE-GROUP" && "values" in group
            ? id === "one"
              ? [String("value" in group ? group.value : "")].filter(Boolean)
              : JSON.parse(JSON.stringify(group.values))
            : [];

        return {
          checked: [...radios].flatMap((radio) =>
            radio.checked ? [radio.value] : [],
          ),
          value,
          sent: data.getAll(id).map(String),
        };
      };

      const one = read("one");
      const many = read("many");

      return JSON.stringify({
        checked: { one: one.checked, many: many.checked },
        value: { one: one.value, many: many.value },
        sent: { one: one.sent, many: many.sent },
        opens: Number(form?.dataset.opens ?? 0),
      });
    }),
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

export default test<Step, State, { ui: typeof page }>({
  id: "choice-group",
  maxSteps: 14,
  hosts: { ui: page },
  state: () => ({ before: null, last: null }),
  choices: (): Choice<Step>[] => [
    ...groups.flatMap((group) =>
      items.flatMap((_, index) => [
        step({ op: "press", group, index, on: "label" }, 3),
        step({ op: "press", group, index, on: "picture" }),
      ]),
    ),
    step({ op: "reset" }),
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

    const unmoved = groups.every((group) =>
      same(snap.value[group], before.value[group]),
    );

    const item = items[last.index];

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
        picked === (last.group === "one" || !was),
        "press-picks",
        `${item.value} picked ${picked}, was ${was}`,
      );
    }
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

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

/** Runs in the page: both groups in a form, counting `gw-image-open` on it. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-choice-group.js");

  const picture = {
    src: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 9"/>',
    alt: "A cake",
  };

  const options = [
    { value: "lemon", label: "Lemon", picture },
    { value: "carrot", label: "Carrot", picture },
    {
      value: "plain",
      label: "Plain",
      disabled: true,
      reason: "Sold out",
      picture,
    },
  ];

  const form = document.createElement("form");
  form.dataset.opens = "0";
  form.addEventListener("gw-image-open", () => {
    form.dataset.opens = String(Number(form.dataset.opens) + 1);
  });

  for (const id of ["one", "many"]) {
    const group = document.createElement("gw-choice-group");

    group.id = id;
    group.setAttribute("name", id);
    group.setAttribute("label", id);
    group.setAttribute("options", JSON.stringify(options));
    // Short pictures, so both groups fit the window without scrolling
    group.style.setProperty("--gw-choice-group-picture-ratio", "8 / 1");

    if (id === "one") group.setAttribute("value", "lemon");
    else {
      group.setAttribute("multiple", "");
      group.setAttribute("values", JSON.stringify(["plain"]));
    }

    form.append(group);
  }

  root.append(form);
}
