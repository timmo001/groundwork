/**
 * Ranked search for option lists, behind `gw-option-list`, `gw-select`,
 * `gw-command-menu` and `gw-filter`, and for an app's own list. Each option
 * gets one score: how well each word of the search matches, times the
 * weight of the field it matched in, times the option's own `weight`, times
 * any boost, such as how recently it was picked. Abbreviations match in the
 * label and value, and words match from their start everywhere.
 * Docs: https://groundwork.timmo.dev/components/option-list#ranking
 *
 * @module
 */
import type { Json } from "./element.js";
import type { OptionItem } from "./gw-option-list.js";

/** How much a match in each field counts, before the option's own weight. */
export interface FieldWeights {
  readonly label: number;
  readonly description: number;
  readonly keywords: number;
  readonly group: number;
  readonly value: number;
}

/** The label counts most, then the description, keywords, group and value. */
export const defaultFieldWeights: FieldWeights = {
  label: 1,
  description: 0.7,
  keywords: 0.5,
  group: 0.4,
  value: 0.3,
};

/** How well a term matched a text, from 0 to 1, and the characters it matched. */
export interface TextMatch {
  readonly score: number;
  readonly positions: readonly number[];
}

/** The characters to highlight in an option's label and description. */
export interface Marks {
  readonly label?: readonly number[];
  readonly description?: readonly number[];
}

/** An option the search kept, with its score and what to highlight. */
export interface RankedOption<T extends OptionItem = OptionItem> {
  readonly option: T;
  readonly score: number;
  readonly marks: Marks;
}

export interface RankSettings {
  /** How much each field counts. Defaults to `defaultFieldWeights`. */
  readonly fields?: FieldWeights;
  /** Multiplies an option's score, such as for how recently it was picked. */
  readonly boost?: (option: OptionItem) => number;
}

const wordCharacter = /[\p{L}\p{N}]/u;

/** Whether a word starts at `index`: after a space or symbol, or a camelCase hump. */
const isWordStart = (text: string, index: number) => {
  if (index === 0) return true;

  const previous = text.charAt(index - 1);
  const current = text.charAt(index);

  return (
    !wordCharacter.test(previous) ||
    (previous === previous.toLowerCase() && current !== current.toLowerCase())
  );
};

const span = (start: number, length: number) =>
  Array.from({ length }, (_, offset) => start + offset);

/** Each character a step, jumps to a word's start costing less than other jumps. */
const continuousStep = 1;
const wordJumpStep = 0.9;
const characterJumpStep = 0.17;
const skippedPenalty = 0.999;

/** The most a letter-skipping match scores, so a contiguous one always beats it. */
const looseCeiling = 0.6;

/**
 * The best way to match `term`'s characters in order, skipping others, as
 * an abbreviation such as `shp` for "Shepherd" does.
 */
const subsequence = (
  text: string,
  lower: string,
  term: string,
  place: (index: number) => number,
): TextMatch | undefined => {
  const memo = new Map<number, TextMatch | undefined>();

  const walk = (at: number, from: number): TextMatch | undefined => {
    if (at === term.length) return { score: 1, positions: [] };

    const key = at * (lower.length + 1) + from;

    if (memo.has(key)) return memo.get(key);

    let best: TextMatch | undefined;

    for (
      let index = lower.indexOf(term.charAt(at), from);
      index !== -1;
      index = lower.indexOf(term.charAt(at), index + 1)
    ) {
      const rest = walk(at + 1, index + 1);

      // A later start leaves fewer characters, so it can't match either
      if (rest === undefined) break;

      const step =
        index === from && at > 0
          ? continuousStep
          : isWordStart(text, place(index))
            ? wordJumpStep
            : characterJumpStep;

      const score = step * skippedPenalty ** (index - from) * rest.score;

      if (best === undefined || score > best.score) {
        best = { score, positions: [index, ...rest.positions] };
      }
    }

    memo.set(key, best);

    return best;
  };

  return walk(0, 0);
};

/**
 * For each character of `text.toLowerCase()`, where it came from in `text`,
 * or `undefined` when lowercasing kept every character's length. Some grow,
 * as "İ" becomes "i̇", which would move every highlight after it.
 */
const lowerToText = (text: string, lower: string) => {
  if (lower.length === text.length) return undefined;

  const indexes: number[] = [];
  let at = 0;

  for (const character of text) {
    for (let unit = 0; unit < character.toLowerCase().length; unit++) {
      indexes.push(at);
    }

    at += character.length;
  }

  return indexes.length === lower.length ? indexes : undefined;
};

/**
 * How well a lowercase `term` matches `text`: 1 for the whole text, 0.95
 * from its start, 0.9 from the start of a word, then, with `loose`, 0.75
 * for anywhere else and up to 0.6 for its characters in order with others
 * between. Without `loose`, only whole words from their start match, so a
 * long description doesn't match on scattered letters.
 */
export const scoreText = (
  text: string,
  term: string,
  loose = true,
): TextMatch | undefined => {
  if (term === "") return undefined;

  const lower = text.toLowerCase();
  const indexes = lowerToText(text, lower);
  const place = (index: number) => indexes?.[index] ?? index;

  // Matching runs on `lower`; its positions go back to `text`'s for marks
  const inText = (positions: readonly number[]) =>
    indexes === undefined ? positions : [...new Set(positions.map(place))];

  let anywhere = -1;

  for (
    let index = lower.indexOf(term);
    index !== -1;
    index = lower.indexOf(term, index + 1)
  ) {
    if (index === 0) {
      return {
        score: term.length === lower.length ? 1 : 0.95,
        positions: inText(span(0, term.length)),
      };
    }

    if (isWordStart(text, place(index))) {
      return { score: 0.9, positions: inText(span(index, term.length)) };
    }

    if (anywhere === -1) anywhere = index;
  }

  if (!loose) return undefined;

  if (anywhere !== -1) {
    return { score: 0.75, positions: inText(span(anywhere, term.length)) };
  }

  const match = subsequence(text, lower, term, place);

  return match === undefined
    ? undefined
    : { score: looseCeiling * match.score, positions: inText(match.positions) };
};

interface FieldMatch {
  readonly field: keyof FieldWeights;
  readonly score: number;
  readonly positions: readonly number[];
}

/** The field where `term` counts for most, with its weight applied. */
const bestField = (
  option: OptionItem,
  term: string,
  fields: FieldWeights,
): FieldMatch | undefined => {
  const candidates: readonly (readonly [
    keyof FieldWeights,
    string | undefined,
    boolean,
  ])[] = [
    ["label", option.label, true],
    ["value", option.value, true],
    ["description", option.description, false],
    ["group", option.group, false],
    ...(option.keywords ?? []).map(
      (keyword) => ["keywords", keyword, false] as const,
    ),
  ];

  let best: FieldMatch | undefined;

  for (const [field, text, loose] of candidates) {
    if (text === undefined) continue;

    const match = scoreText(text, term, loose);

    if (match === undefined) continue;

    const score = match.score * fields[field];

    if (best === undefined || score > best.score) {
      best = { field, score, positions: match.positions };
    }
  }

  return best;
};

/**
 * The options a search keeps, best first. Every word of `query` has to match
 * somewhere, in any order. Pinned options come first in their own order,
 * then the groups by their best option, and the options by score within a
 * group, ties keeping the order they came in. An empty query keeps every
 * option in its order.
 */
export const rankOptions = <T extends OptionItem>(
  options: readonly T[],
  query: string,
  { fields = defaultFieldWeights, boost }: RankSettings = {},
): readonly RankedOption<T>[] => {
  const terms = query.trim().toLowerCase().split(/\s+/u).filter(Boolean);

  if (terms.length === 0) {
    return options.map((option) => ({ option, score: 1, marks: {} }));
  }

  const pinned: RankedOption<T>[] = [];
  const scored: (RankedOption<T> & { readonly index: number })[] = [];

  for (const [index, option] of options.entries()) {
    if (option.pinned === true) {
      pinned.push({ option, score: Number.POSITIVE_INFINITY, marks: {} });
      continue;
    }

    let total = 0;
    const label: number[] = [];
    const description: number[] = [];
    let missed = false;

    for (const term of terms) {
      const match = bestField(option, term, fields);

      if (match === undefined) {
        missed = true;
        break;
      }

      total += match.score;

      if (match.field === "label") label.push(...match.positions);

      if (match.field === "description") description.push(...match.positions);
    }

    if (missed) continue;

    scored.push({
      option,
      index,
      score:
        (total / terms.length) * (option.weight ?? 1) * (boost?.(option) ?? 1),
      marks: { label, description },
    });
  }

  scored.sort((a, b) => b.score - a.score || a.index - b.index);

  // A Map keeps the order groups were first seen in, which is by best score
  const groups = new Map<string | undefined, RankedOption<T>[]>();

  for (const { option, score, marks } of scored) {
    const group = groups.get(option.group) ?? [];

    group.push({ option, score, marks });
    groups.set(option.group, group);
  }

  return [...pinned, ...[...groups.values()].flat()];
};

/** How long until a pick counts for half as much: 14 days. */
export const pickHalfLife = 14 * 24 * 60 * 60 * 1000;

/** The most a value's recent picks multiply its score by. */
export const maxPickBoost = 1.5;

/** How many picks it takes, fresh, to reach the most. */
const fullPicks = 3;

/**
 * Multiplies a score by how often and how recently a value was picked: 1
 * with no picks, up to `maxPickBoost` for three or more fresh ones, each
 * pick counting for half as much every `pickHalfLife`.
 */
export const frecency = (picks: readonly number[], now = Date.now()) => {
  const decayed = picks.reduce(
    (sum, at) => sum + 2 ** (-(now - at) / pickHalfLife),
    0,
  );

  return 1 + (maxPickBoost - 1) * Math.min(1, decayed / fullPicks);
};

/** Each value's pick times, newest last, as a command menu keeps them. */
export type PickHistory = Readonly<Record<string, readonly number[]>>;

/** How many picks are kept per value, and how many values. */
const picksPerValue = 10;
const valuesKept = 200;

/** A pick time, boxed so it's told apart without `typeof`. */
const isTime = (value: Json): value is number =>
  Object(value) instanceof Number && Number.isFinite(value);

/** A kept history, checked, since anyone can edit what's kept. */
export const readPickHistory = (kept: Json | undefined): PickHistory => {
  if (!(kept instanceof Object) || Array.isArray(kept)) return {};

  return Object.fromEntries(
    Object.entries(kept).flatMap(([value, picks]) =>
      Array.isArray(picks) ? [[value, picks.filter(isTime)]] : [],
    ),
  );
};

/**
 * The history with a pick of `value` at `now`, keeping the last picks of
 * each value and the values picked most recently.
 */
export const recordPick = (
  history: PickHistory,
  value: string,
  now = Date.now(),
): PickHistory => {
  const next = {
    ...history,
    [value]: [...(history[value] ?? []), now].slice(-picksPerValue),
  };

  const newest = (picks: readonly number[]) => picks.at(-1) ?? 0;

  return Object.fromEntries(
    Object.entries(next)
      .sort(([, a], [, b]) => newest(b) - newest(a))
      .slice(0, valuesKept),
  );
};
