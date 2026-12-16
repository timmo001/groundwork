/**
 * A tear model test for `gw-nav-list` in Chromium: pressing links and
 * chevrons, the arrow keys, Home, End, Enter, Space and Tab, and putting a
 * new list in its place with the same `storage-key`, as a page drawn again
 * would. Each row's chevron says through `aria-expanded` whether its
 * children show, a row opens as its docs say (what someone folded or opened
 * and kept, else `open` or holding `current`), only the current link has
 * `aria-current`, and the keys move between the rows that show. `mise run
 * test:browser` runs it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import type { NavItem } from "../src/gw-nav-list.js";

/** Links with an `href`, which the page routes to, and Tools' buttons. */
export const items: NavItem[] = [
  { label: "All pages", href: "#all", value: "all", count: 35 },
  {
    label: "Sources",
    heading: true,
    children: [
      {
        label: "Saved",
        href: "#saved",
        value: "saved",
        open: true,
        children: [
          { label: "Articles", href: "#articles", value: "articles" },
          { label: "Videos", href: "#videos", value: "videos" },
        ],
      },
      {
        label: "Specs",
        href: "#specs",
        value: "specs",
        children: [
          { label: "Alpha", href: "#alpha", value: "alpha" },
          {
            label: "WCAG 2.2",
            href: "#wcag",
            value: "wcag",
            children: [
              { label: "Summary", href: "#summary", value: "summary" },
            ],
          },
        ],
      },
    ],
  },
  {
    label: "Tools",
    value: "tools",
    children: [{ label: "Alchemy", value: "alchemy" }],
  },
];

/** The key the list keeps its folded and opened rows under. */
export const storageKey = "tear-nav-list";

/** The page the list starts on. */
export const start = "wcag";

type Act =
  | { readonly op: "link"; readonly key: string }
  | { readonly op: "toggle"; readonly key: string }
  | { readonly op: "key"; readonly key: string }
  /** A new list with the same items, `current` and `storage-key`. */
  | { readonly op: "remount" };

interface Link {
  readonly key: string;
  readonly visible: boolean;
  readonly ariaCurrent: string | null;
  /** Whether its row has the `current` part. */
  readonly partCurrent: boolean;
}

interface Toggle {
  readonly key: string;
  readonly expanded: string | null;
  /** Whether the list it names in `aria-controls` is hidden, or null when there's none. */
  readonly controlsHidden: boolean | null;
}

interface Snap {
  readonly current: string;
  readonly links: readonly Link[];
  readonly toggles: readonly Toggle[];
  /** What's kept under `storage-key`, by row. */
  readonly stored: Readonly<Record<string, boolean>>;
  /** `link` or `toggle` with its row's key in the list, else `page` and the focused id or tag. */
  readonly focus: { readonly kind: string; readonly key: string };
  /** The `toggle` events so far, newest last. */
  readonly toggled: readonly {
    readonly value: string;
    readonly open: boolean;
  }[];
}

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, action) => {
    if (action.op === "link") {
      await tab.click(`gw-nav-list .link[data-key="${action.key}"]`);
    } else if (action.op === "toggle") {
      await tab.click(`gw-nav-list .toggle[data-key="${action.key}"]`);
    } else if (action.op === "key") await tab.keyboard.press(action.key);
    else {
      await tab.evaluate(() => {
        const old = document.querySelector("gw-nav-list");
        const list = document.createElement("gw-nav-list");

        for (const name of ["label", "items", "current", "storage-key"]) {
          const value = old?.getAttribute(name);

          if (value != null) list.setAttribute(name, value);
        }

        old?.replaceWith(list);
      });
    }
  },
  // As JSON, since a browser host's snapshot reaches the test untyped
  observe: (tab) =>
    tab.evaluate(() => {
      const list = document.querySelector("gw-nav-list");
      const root = list?.shadowRoot;

      const controls = (kind: string) =>
        [...(root?.querySelectorAll(`.${kind}`) ?? [])].filter(
          (control) => control instanceof HTMLElement,
        );

      // Only the list writes it, always as JSON
      const stored: Snap["stored"] = JSON.parse(
        localStorage.getItem("tear-nav-list") ?? "{}",
      );

      const toggled: Snap["toggled"] = JSON.parse(
        document.body.dataset["toggled"] ?? "[]",
      );

      const active = root?.activeElement;
      const outside = document.activeElement;

      return JSON.stringify({
        current: list?.current ?? "",
        links: controls("link").map((link) => ({
          key: link.dataset["key"] ?? "",
          visible: link.checkVisibility(),
          ariaCurrent: link.getAttribute("aria-current"),
          partCurrent: link.closest(".row")?.part.contains("current") ?? false,
        })),
        toggles: controls("toggle").map((toggle) => {
          const id = toggle.getAttribute("aria-controls");
          const target = id === null ? null : root?.getElementById(id);

          return {
            key: toggle.dataset["key"] ?? "",
            expanded: toggle.getAttribute("aria-expanded"),
            controlsHidden: target == null ? null : target.hidden,
          };
        }),
        stored,
        focus:
          active instanceof HTMLElement
            ? {
                kind: active.classList.contains("toggle") ? "toggle" : "link",
                key: active.dataset["key"] ?? "",
              }
            : { kind: "page", key: outside?.id || outside?.localName || "" },
        toggled,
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

const keyOf = (item: NavItem) => item.value ?? item.href ?? item.label;

const holds = (item: NavItem, key: string): boolean =>
  (item.children ?? []).some(
    (child) => keyOf(child) === key || holds(child, key),
  );

/** Every row, not headings, in the order they're drawn. */
const rows = (list: readonly NavItem[]): NavItem[] =>
  list.flatMap((item) => [
    ...(item.heading === true ? [] : [item]),
    ...rows(item.children ?? []),
  ]);

const byKey = new Map(rows(items).map((item) => [keyOf(item), item]));

const hasChildren = (key: string) =>
  (byKey.get(key)?.children ?? []).length > 0;

/**
 * Whether a row with children opens, as the docs have it: what someone
 * folded or opened and kept wins, else `open`, else holding `current` or
 * being it.
 */
const opens = (item: NavItem, snap: Snap) =>
  snap.stored[keyOf(item)] ??
  (item.open === true ||
    (snap.current !== "" &&
      (keyOf(item) === snap.current || holds(item, snap.current))));

/** The rows that should show, in order: those under no folded row. */
const showing = (list: readonly NavItem[], snap: Snap): string[] =>
  list.flatMap((item) => {
    if (item.heading === true) return showing(item.children ?? [], snap);

    const under =
      (item.children ?? []).length > 0 && opens(item, snap)
        ? showing(item.children ?? [], snap)
        : [];

    return [keyOf(item), ...under];
  });

const moves = new Set(["ArrowDown", "ArrowUp", "Home", "End"]);

/** The snapshot before this step and what it did, so `check` sees changes. */
interface State {
  prev: Snap | null;
  last: Act | null;
}

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

const step = (action: Act, weight?: number) =>
  choice<Step>({ ui: action }, weight);

export default test<Step, State, { ui: typeof page }>({
  id: "nav-list",
  maxSteps: 16,
  hosts: { ui: page },
  state: () => ({ prev: null, last: null }),
  choices: (w): Choice<Step>[] => {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    const shown = (snap?.links ?? [])
      .filter((link) => link.visible)
      .map((link) => link.key);

    return [
      ...shown.map((key) => step({ op: "link", key })),
      ...shown.filter(hasChildren).map((key) => step({ op: "toggle", key }, 2)),
      ...[
        "ArrowDown",
        "ArrowUp",
        "Home",
        "End",
        "ArrowRight",
        "ArrowLeft",
        "Tab",
      ].map((key) => step({ op: "key", key }, 3)),
      ...["Enter", "Space", "Shift+Tab"].map((key) => step({ op: "key", key })),
      step({ op: "remount" }),
    ];
  },
  act(w, { ui }) {
    w.state.prev = snapOf(JSON.stringify(w.snapshots.ui ?? null)) ?? null;
    w.state.last = ui;
    w.hosts.ui.send(ui);
  },
  check(w) {
    const snap = snapOf(JSON.stringify(w.snapshots.ui ?? null));

    if (snap === undefined) return;

    for (const toggle of snap.toggles) {
      const item = byKey.get(toggle.key);
      const open = item !== undefined && opens(item, snap);

      assert(
        toggle.controlsHidden === (toggle.expanded !== "true"),
        "expanded-matches",
        `${toggle.key} is aria-expanded=${toggle.expanded} while its children are ${toggle.controlsHidden === null ? "missing" : toggle.controlsHidden ? "hidden" : "shown"}`,
      );
      assert(
        toggle.expanded === String(open),
        "opens-as-documented",
        `${toggle.key} is aria-expanded=${toggle.expanded}, kept ${snap.stored[toggle.key]}, current ${snap.current}`,
      );
    }

    const expected = showing(items, snap);

    const visible = snap.links
      .filter((link) => link.visible)
      .map((link) => link.key);

    assert(
      visible.join() === expected.join(),
      "folded-children-hidden",
      `showing ${visible.join()} rather than ${expected.join()}`,
    );

    for (const link of snap.links) {
      const current = link.key === snap.current;
      const isLink = byKey.get(link.key)?.href !== undefined;

      assert(
        link.ariaCurrent === (current && isLink ? "page" : null),
        "one-aria-current",
        `${link.key} has aria-current=${link.ariaCurrent} while current is ${snap.current}`,
      );
      assert(
        link.partCurrent === current,
        "current-part",
        `${link.key}'s row ${link.partCurrent ? "has" : "lacks"} the current part while current is ${snap.current}`,
      );
    }

    const { prev, last } = w.state;

    if (prev === null || last === null) return;

    const was = (key: string) => {
      const item = byKey.get(key);

      return item !== undefined && opens(item, prev);
    };

    const now = (key: string) =>
      snap.toggles.find((toggle) => toggle.key === key)?.expanded === "true";

    const flipped = (key: string) => {
      assert(
        now(key) !== was(key),
        "press-folds",
        `${key} stayed ${now(key) ? "open" : "folded"} when pressed`,
      );
      assert(
        snap.stored[key] === now(key),
        "press-kept",
        `${key} kept as ${snap.stored[key]} while ${now(key) ? "open" : "folded"}`,
      );

      const event = snap.toggled.at(-1);

      assert(
        snap.toggled.length === prev.toggled.length + 1 &&
          event?.value === key &&
          event.open === now(key),
        "toggle-event",
        `toggle fired ${JSON.stringify(snap.toggled.slice(prev.toggled.length))} for ${key}`,
      );
    };

    const picked = (key: string) => {
      if (byKey.get(key)?.href === undefined) return;

      assert(
        snap.current === key,
        "pick-sets-current",
        `current is ${snap.current} after picking ${key}`,
      );
    };

    if (last.op === "remount") {
      assert(
        snap.current === prev.current &&
          JSON.stringify(snap.stored) === JSON.stringify(prev.stored),
        "remount-keeps",
        `current ${prev.current} became ${snap.current}, kept ${JSON.stringify(prev.stored)} became ${JSON.stringify(snap.stored)}`,
      );

      for (const toggle of prev.toggles) {
        assert(
          now(toggle.key) === (toggle.expanded === "true"),
          "remount-restores",
          `${toggle.key} was aria-expanded=${toggle.expanded} before the remount`,
        );
      }

      return;
    }

    if (last.op === "toggle") {
      flipped(last.key);

      return;
    }

    if (last.op === "link") {
      picked(last.key);

      return;
    }

    const { kind, key } = prev.focus;

    if (kind === "page") {
      // Keys pressed outside the list leave it alone
      assert(
        JSON.stringify(snap.stored) === JSON.stringify(prev.stored) &&
          snap.current === prev.current,
        "outside-keys-ignored",
        `${last.key} on ${key} changed the list`,
      );

      return;
    }

    if (moves.has(last.key)) {
      const shown = showing(items, prev);
      const index = Math.max(shown.indexOf(key), 0);
      const end = shown.length - 1;

      const target =
        last.key === "Home"
          ? 0
          : last.key === "End"
            ? end
            : last.key === "ArrowDown"
              ? index >= end
                ? 0
                : index + 1
              : index <= 0
                ? end
                : index - 1;

      assert(
        snap.focus.kind === "link" && snap.focus.key === shown[target],
        "keys-move-between-rows",
        `${last.key} from ${kind} ${key} went to ${snap.focus.kind} ${snap.focus.key}, not ${shown[target]}`,
      );
    } else if (last.key === "ArrowRight" || last.key === "ArrowLeft") {
      if (hasChildren(key)) {
        const opening = last.key === "ArrowRight";

        assert(
          now(key) === opening,
          "arrows-fold",
          `${last.key} left ${key} ${now(key) ? "open" : "folded"}`,
        );
        assert(
          snap.focus.key === key && snap.focus.kind !== "page",
          "arrows-keep-focus",
          `${last.key} on ${key} moved the focus to ${snap.focus.kind} ${snap.focus.key}`,
        );
      } else {
        assert(
          JSON.stringify(snap.stored) === JSON.stringify(prev.stored),
          "arrows-ignore-leaves",
          `${last.key} on ${key}, which has no children, kept ${JSON.stringify(snap.stored)}`,
        );
      }
    } else if (last.key === "Enter" || last.key === "Space") {
      if (kind === "toggle") flipped(key);
      else if (last.key === "Enter") picked(key);
    }
  },
});

/**
 * Runs in the page: a button before the list, whose links route by setting
 * `current` as an app's router would, and a record of its `toggle` events.
 */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-nav-list.js");

  const toggled: unknown[] = [];

  // On the document, so a list put in this one's place routes the same
  document.addEventListener("pick", (event) => {
    if (!(event instanceof CustomEvent)) return;

    const { value, href } = event.detail;
    const list = event.target;

    if (href === undefined || !(list instanceof HTMLElement)) return;

    event.preventDefault();
    list.setAttribute("current", value);
  });
  document.addEventListener("toggle", (event) => {
    if (!(event instanceof CustomEvent)) return;

    toggled.push(event.detail);
    document.body.dataset["toggled"] = JSON.stringify(toggled);
  });

  const before = document.createElement("button");

  before.id = "before";
  before.textContent = "Before";

  const list = document.createElement("gw-nav-list");

  list.setAttribute("label", "Wiki");
  list.setAttribute("current", start);
  list.setAttribute("storage-key", storageKey);
  list.setAttribute("items", JSON.stringify(items));
  root.append(before, list);
}
