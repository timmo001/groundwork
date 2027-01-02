/**
 * Finds and restores scrolled elements inside a container, walking through
 * open shadow roots and slots so measuring a sheet or layout doesn't jump
 * inner scrollers back to the top.
 *
 * @module
 */

/** A scrolled element and the offsets it was scrolled to. */
export interface Scrolled {
  readonly element: Element;
  readonly top: number;
  readonly left: number;
}

/**
 * Every element scrolled inside `root`, including `root` itself, walking
 * through open shadow roots and slots. Skips elements that can't scroll,
 * such as slots and SVG subtrees.
 */
export const scrolledIn = (root: Element): Scrolled[] => {
  const saved: Scrolled[] = [];
  const stack: Element[] = [root];

  while (stack.length > 0) {
    const element = stack.pop();

    if (element === undefined || element instanceof SVGElement) continue;

    if (element instanceof HTMLSlotElement) {
      const assigned = element.assignedElements();

      if (assigned.length > 0) {
        for (const child of assigned) stack.push(child);
      } else {
        for (
          let child = element.firstElementChild;
          child !== null;
          child = child.nextElementSibling
        ) {
          stack.push(child);
        }
      }

      continue;
    }

    const top = element.scrollTop;
    const left = element.scrollLeft;

    if (top !== 0 || left !== 0) saved.push({ element, top, left });

    const container = element.shadowRoot ?? element;

    for (
      let child = container.firstElementChild;
      child !== null;
      child = child.nextElementSibling
    ) {
      stack.push(child);
    }
  }

  return saved;
};

/**
 * Puts each element back where `scrolledIn` found it, jumping straight there
 * even when the element sets `scroll-behavior: smooth`.
 */
export const restoreScrolled = (saved: readonly Scrolled[]) => {
  for (const { element, top, left } of saved) {
    if (element.scrollTop !== top || element.scrollLeft !== left) {
      element.scrollTo({ top, left, behavior: "instant" });
    }
  }
};
