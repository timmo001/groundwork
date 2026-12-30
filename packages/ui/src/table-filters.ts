/**
 * `gw-table`'s quick filters: which rows the picked choices leave, and how
 * many each choice would show.
 *
 * @module
 */
import type { FilterBarSet } from "./gw-filter-bar.js";
import type { TableFilter, TableRow, TableValue } from "./gw-table.js";

/** A set as read from the rows. */
export interface ReadFilter {
  readonly filter: TableFilter;
  readonly choices: NonNullable<TableFilter["choices"]>;
  /** The picked values that are still choices. */
  readonly on: ReadonlySet<string>;
  /** The values each row matches, in the rows' order. */
  readonly matched: readonly (readonly string[])[];
}

/** A row only one set leaves out, which still counts towards that set. */
export interface NearlyRow {
  readonly row: number;
  readonly set: number;
}

/** Whether a set takes one choice at a time. */
export const takesOne = (filter: TableFilter) =>
  filter.as === "select" || filter.as === "segmented";

const order = new Intl.Collator(undefined, { numeric: true });

const textsIn = (value: TableValue | readonly string[]): readonly string[] => {
  const texts = (Array.isArray(value) ? value : [value]).flatMap((each) =>
    each === undefined || each === null || each === "" ? [] : [String(each)],
  );

  return texts.length > 1 ? [...new Set(texts)] : texts;
};

export const readFilter = (
  filter: TableFilter,
  rows: readonly TableRow[],
  valueOf: (row: TableRow) => TableValue,
  picked: readonly string[],
): ReadFilter => {
  const { match } = filter;

  const matched = rows.map((row) =>
    textsIn(match === undefined ? valueOf(row) : match(row)),
  );

  const choices =
    filter.choices ??
    [...new Set(matched.flat())]
      .sort(order.compare)
      .map((value) => ({ value, label: value }));

  const known = picked.filter(
    (value) => value !== "" && choices.some((choice) => choice.value === value),
  );

  return {
    filter,
    choices,
    on: new Set(takesOne(filter) ? known.slice(0, 1) : known),
    matched,
  };
};

/**
 * The rows every set with a choice on leaves, and those only one set takes
 * out, both by their place among the rows.
 */
export const splitRows = (count: number, sets: readonly ReadFilter[]) => {
  const active = sets.flatMap((set, index) =>
    set.on.size > 0 ? [{ set, index }] : [],
  );

  const passing: number[] = [];
  const nearly: NearlyRow[] = [];

  for (let row = 0; row < count; row++) {
    let failed = -1;
    let fails = 0;

    for (const { set, index } of active) {
      if (set.matched[row]?.some((value) => set.on.has(value))) continue;

      failed = index;

      if (++fails > 1) break;
    }

    if (fails === 0) passing.push(row);
    else if (fails === 1) nearly.push({ row, set: failed });
  }

  return { passing, nearly };
};

/**
 * The sets as the filter bar draws them. Each choice counts the rows it would
 * show, given the search and the other sets, so `passing` and `nearly` hold
 * only rows the search matches. Without them, no counts.
 */
export const barSets = (
  sets: readonly ReadFilter[],
  found?: {
    readonly passing: readonly number[];
    readonly nearly: readonly NearlyRow[];
  },
): readonly FilterBarSet[] => {
  const counts = sets.map(() => new Map<string, number>());
  const totals = sets.map(() => 0);

  const add = (row: number, index: number) => {
    const tally = counts[index];

    if (tally === undefined) return;

    totals[index] = (totals[index] ?? 0) + 1;

    for (const value of sets[index]?.matched[row] ?? []) {
      tally.set(value, (tally.get(value) ?? 0) + 1);
    }
  };

  for (const row of found?.passing ?? []) {
    for (let index = 0; index < sets.length; index++) add(row, index);
  }

  for (const { row, set } of found?.nearly ?? []) add(row, set);

  return sets.map(({ filter, choices }, index) => ({
    id: filter.id,
    label: filter.label,
    ...(filter.as !== undefined && { as: filter.as }),
    ...(filter.allLabel !== undefined && { allLabel: filter.allLabel }),
    choices:
      found === undefined
        ? choices.map(({ value, label }) => ({ value, label }))
        : choices.map(({ value, label }) => ({
            value,
            label,
            count:
              value === ""
                ? (totals[index] ?? 0)
                : (counts[index]?.get(value) ?? 0),
          })),
  }));
};
