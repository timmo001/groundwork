/**
 * The lists under the filter bar demos, which do the matching and counting
 * a page does itself.
 *
 * @module
 */
import { on } from "@timmo001/groundwork-ui";
import type { FilterBarSet, FilterBarValues } from "@timmo001/groundwork-ui";

interface Item {
  readonly title: string;
  readonly detail: string;
  /** The values it has, by set id. */
  readonly has: Readonly<Record<string, readonly string[]>>;
}

const coordinators = { general: "General", docs: "Docs", home: "Home" };

const automation = (
  title: string,
  coordinator: keyof typeof coordinators,
  state: readonly string[],
  trigger: readonly string[],
) => ({
  title,
  detail: `${coordinators[coordinator]} · ${trigger.join(", ")}`,
  has: { coordinator: [coordinator], state, trigger },
});

const work = (
  title: string,
  scope: string,
  repository: string,
  label: string,
  kind: string,
) => ({
  title,
  detail: `${repository} · ${label}`,
  has: {
    scope: [scope],
    repository: [repository],
    label: [label],
    kind: [kind],
  },
});

const lists = {
  automations: [
    automation("Daily summary", "general", ["on"], ["schedule", "hand"]),
    automation("Decision check", "general", ["on"], ["schedule"]),
    automation("Docs drift", "docs", ["on", "imported"], ["schedule"]),
    automation("GitHub activity", "general", ["on"], ["event"]),
    automation("Labels", "docs", ["on"], ["event", "hand"]),
    automation("Morning lights", "home", ["on", "failing"], ["schedule"]),
    automation("Release check", "home", ["off", "imported"], ["event"]),
    automation("Weekly sweep", "docs", ["off"], ["hand"]),
  ],
  work: [
    work("Show dates in the calendar", "work", "frontend", "design", "pr"),
    work("Volume per speaker", "work", "frontend", "tests", "pr"),
    work("Time zones in date rows", "work", "frontend", "dashboards", "issue"),
    work("Scroll while dragging", "work", "frontend", "tests", "notification"),
    work("Pair a phone by code", "personal", "bridge", "design", "issue"),
    work("Keep a disabled slider", "personal", "bridge", "tests", "pr"),
    work("Theme the login page", "personal", "site", "design", "issue"),
  ],
} satisfies Readonly<Record<string, readonly Item[]>>;

const fits = (
  item: Item,
  values: FilterBarValues,
  query: string,
  skip = "",
) =>
  item.title.toLowerCase().includes(query.trim().toLowerCase()) &&
  Object.entries(values).every(
    ([id, on]) => id === skip || on.some((value) => item.has[id]?.includes(value)),
  );

/** Wire the filter bars in one demo frame to the lists under them. */
export const fillSampleFilterBars = (root: HTMLElement) => {
  for (const bar of root.querySelectorAll("gw-filter-bar")) {
    const sample = bar.dataset.sample;

    const items: readonly Item[] | undefined =
      sample === "automations" || sample === "work" ? lists[sample] : undefined;

    const list = bar.parentElement?.querySelector("ul");

    if (!items || !list) continue;

    const sets: readonly FilterBarSet[] = JSON.parse(
      bar.getAttribute("sets") ?? "[]",
    );

    let newestFirst = false;

    const show = () => {
      const { values, query } = bar;
      const shown = items.filter((item) => fits(item, values, query));

      bar.sets = sets.map((set) => ({
        ...set,
        choices: set.choices.map((choice) => ({
          ...choice,
          count: items.filter(
            (item) =>
              fits(item, values, query, set.id) &&
              (choice.value === "" || item.has[set.id]?.includes(choice.value)),
          ).length,
        })),
      }));
      bar.total = items.length;
      bar.shown = shown.length;
      list.replaceChildren(
        ...(newestFirst ? shown.toReversed() : shown).map((item) => {
          const row = document.createElement("li");
          const title = document.createElement("div");
          const detail = document.createElement("div");

          row.style.cssText =
            "margin: 0; padding: var(--gw-space-2) var(--gw-space-3); border-block-end: var(--gw-border-width) solid var(--gw-color-border-quiet)";
          title.textContent = item.title;
          detail.textContent = item.detail;
          detail.style.cssText =
            "font-size: var(--gw-font-size-s); color: var(--gw-color-text-secondary)";
          row.append(title, detail);

          return row;
        }),
      );
    };

    on(bar, "change", ({ target }) => {
      // A control of the page's own in the slot fires change too
      if (target === bar) show();
    });

    const order = bar.querySelector("gw-button");

    order?.addEventListener("click", () => {
      newestFirst = !newestFirst;
      order.pressed = newestFirst;
      show();
    });
    show();
  }
};
