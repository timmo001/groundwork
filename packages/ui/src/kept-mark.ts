/**
 * The `gw-mark` a component draws beside a name. It keeps its element from
 * one draw to the next, so its logo never loads or flashes again.
 *
 * @module
 */
import { h, setAttribute } from "./element.js";
import { markAttributes, type MarkData } from "./mark.js";

/** Gives a `gw-mark` its data, writing only what changed. */
export const setMark = (element: Element, mark: MarkData, label: string) => {
  for (const [name, value] of Object.entries(markAttributes(mark, label))) {
    setAttribute(element, name, value);
  }
};

export const keptMark = (
  kept: Map<string, HTMLElement>,
  key: string,
  mark: MarkData,
  label: string,
) => {
  const element = kept.get(key) ?? h("gw-mark", { part: "mark" });

  setMark(element, mark, label);
  kept.set(key, element);

  return element;
};

/** Lets go of the marks whose keys have gone. */
export const dropMarks = (
  kept: Map<string, HTMLElement>,
  keys: Iterable<string>,
) => {
  const there = new Set(keys);

  for (const key of kept.keys()) {
    if (!there.has(key)) kept.delete(key);
  }
};
