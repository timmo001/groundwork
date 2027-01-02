/**
 * Tree helpers for nested `OptionItem` lists behind `gw-option-list` and
 * `gw-select`. Keeps parent-before-children order while browsing and
 * filtering, and computes each row's ancestor continuation guides and
 * last-sibling end flag over the visible tree, leaving out folded branches.
 * Docs: https://groundwork.timmo.dev/components/option-list#nested-options
 *
 * @module
 */
import type { OptionItem } from "./gw-option-list.js";

/** One visible row in a flattened option tree, with its branch geometry. */
export interface TreeOptionRow {
  readonly option: OptionItem;
  /** Nesting level, 0 for a top-level option. */
  readonly depth: number;
  /**
   * For each ancestor column before this option's own branch (`0 .. depth - 2`),
   * whether that ancestor still has visible siblings below, so a vertical
   * guide continues through this row.
   */
  readonly guides: readonly boolean[];
  /** Whether this option is the last visible sibling under its parent. */
  readonly end: boolean;
  /** Effective group name, inherited from the root option when omitted. */
  readonly group: string | undefined;
  /**
   * Whether the option has nested `children` to show, shown or folded: with
   * `keep`, only those it kept.
   */
  readonly branch: boolean;
  /**
   * Whether this option or a visible sibling is a branch, so a column for
   * their fold toggles lines the siblings' labels up.
   */
  readonly branchSiblings: boolean;
  /** Whether its `children` are folded away. */
  readonly folded: boolean;
}

/** Whether any option in the list carries nested `children`. */
export const hasOptionChildren = (options: readonly OptionItem[]): boolean =>
  options.some(
    (option) => option.children !== undefined && option.children.length > 0,
  );

/**
 * Every option in `options` and its nested `children`, depth-first, with
 * children inheriting their root's `group` when they don't set one.
 */
export const flattenOptions = (
  options: readonly OptionItem[],
  parentGroup?: string,
): readonly OptionItem[] => {
  const flat: OptionItem[] = [];

  for (const option of options) {
    const group = option.group ?? parentGroup;

    const effective =
      option.group === undefined && group !== undefined
        ? { ...option, group }
        : option;

    flat.push(effective);

    if (option.children !== undefined && option.children.length > 0) {
      flat.push(...flattenOptions(option.children, group));
    }
  }

  return flat;
};

/**
 * The values of the options that sit beside one with a mark, so their labels
 * line up: at the top level those in the same group, and below it those under
 * the same parent.
 */
export const valuesBesideMarks = (
  options: readonly OptionItem[],
): ReadonlySet<string> => {
  const values = new Set<string>();

  const walk = (items: readonly OptionItem[], top: boolean) => {
    const groupOf = (item: OptionItem) => (top ? item.group : undefined);

    const marked = new Set(
      items.flatMap((item) => (item.mark === undefined ? [] : [groupOf(item)])),
    );

    for (const item of items) {
      if (marked.has(groupOf(item))) values.add(item.value);

      if (item.children !== undefined) walk(item.children, false);
    }
  };

  walk(options, true);

  return values;
};

/** Finds an option by `value` anywhere in a flat or nested option list. */
export const findOption = (
  options: readonly OptionItem[],
  value: string,
): OptionItem | undefined => {
  for (const option of options) {
    if (option.value === value) return option;

    if (option.children !== undefined && option.children.length > 0) {
      const found = findOption(option.children, value);

      if (found !== undefined) return found;
    }
  }

  return undefined;
};

interface PrunedNode {
  readonly option: OptionItem;
  readonly children: readonly PrunedNode[];
}

const prune = (
  options: readonly OptionItem[],
  keep: (option: OptionItem) => boolean,
): readonly PrunedNode[] => {
  const result: PrunedNode[] = [];

  for (const option of options) {
    const children =
      option.children !== undefined && option.children.length > 0
        ? prune(option.children, keep)
        : [];

    if (keep(option) || children.length > 0) {
      result.push({ option, children });
    }
  }

  return result;
};

const toNodes = (options: readonly OptionItem[]): readonly PrunedNode[] =>
  options.map((option) => ({
    option,
    children:
      option.children !== undefined && option.children.length > 0
        ? toNodes(option.children)
        : [],
  }));

/**
 * Flattens a tree of options into visible rows with branch connector metadata.
 *
 * When `keep` is given (such as during a search), a node is kept if `keep`
 * matches it or any of its descendants, keeping parent-before-children order.
 * When `folded` says an option is folded, its descendants are left out.
 * `guides` and `end` are computed over the visible pruned tree, so the last
 * visible child of each parent always ends its branch cleanly.
 */
export const buildOptionTree = (
  options: readonly OptionItem[],
  keep?: (option: OptionItem) => boolean,
  folded?: (option: OptionItem) => boolean,
): readonly TreeOptionRow[] => {
  const roots = keep === undefined ? toNodes(options) : prune(options, keep);
  const rows: TreeOptionRow[] = [];

  const walk = (
    nodes: readonly PrunedNode[],
    depth: number,
    guides: readonly boolean[],
    parentGroup: string | undefined,
  ) => {
    const branchSiblings = nodes.some((node) => node.children.length > 0);

    for (const [index, node] of nodes.entries()) {
      const end = index === nodes.length - 1;
      const group = node.option.group ?? parentGroup;
      const branch = node.children.length > 0;
      const isFolded = branch && folded?.(node.option) === true;

      rows.push({
        option: node.option,
        depth,
        guides,
        end,
        group,
        branch,
        branchSiblings,
        folded: isFolded,
      });

      if (!isFolded && node.children.length > 0) {
        const nextGuides = depth === 0 ? guides : [...guides, !end];

        walk(node.children, depth + 1, nextGuides, group);
      }
    }
  };

  walk(roots, 0, [], undefined);

  return rows;
};
