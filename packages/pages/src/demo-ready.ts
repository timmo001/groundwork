/**
 * Waits until a target can take a press without touching the mouse: it's
 * visible, enabled and still, and nothing covers the point to be pressed.
 * Playwright's own trial press does this from outside, which holds the
 * recording up for seconds on a busy machine and hovers the target early.
 *
 * @module
 */
import type { Locator } from "playwright-core";

interface Want {
  /** The point to be pressed, as fractions of the target's box. */
  readonly from: readonly [number, number];
  /**
   * Whether the target has to have stopped moving, and may be scrolled into
   * view. Neither is wanted once the pointer is on it.
   */
  readonly settle: boolean;
  readonly timeout: number;
}

/**
 * Runs in the page. Gives `null` once the target can be pressed, what's in the
 * way when the time is up, or `"gone"` if the page replaced it.
 */
const pressable = async (element: Element, want: Want) => {
  // By what they have, since a frame's parent has classes of its own.
  const isShadow = (node: Node): node is ShadowRoot => "host" in node;
  const isHTML = (node: Element): node is HTMLElement => "offsetWidth" in node;

  // Chromium's own, which TypeScript doesn't list.
  const isScrollable = (
    node: Element,
  ): node is Element & { scrollIntoViewIfNeeded: () => void } =>
    "scrollIntoViewIfNeeded" in node;

  /** A node and everything round it, out through slots and shadow roots. */
  const round = (from: Element) => {
    const found: Element[] = [];
    let node: Element | null = from;

    while (node !== null) {
      const root: Node = node.getRootNode();

      found.push(node);
      node =
        node.assignedSlot ??
        node.parentElement ??
        (isShadow(root) ? root.host : null);
    }

    return found;
  };

  // As Playwright does, a press on the inside of a button is one on the button.
  const control = element.matches("input, textarea, select")
    ? element
    : (element.closest(
        "button, [role=button], [role=checkbox], [role=radio], a, [role=link]",
      ) ?? element);

  /** What the point lands on, as far in as open shadow roots go. */
  const under = (document: Document, x: number, y: number) => {
    let hit = document.elementFromPoint(x, y);
    const seen = new Set<Element>();

    while (hit?.shadowRoot && !seen.has(hit)) {
      seen.add(hit);
      hit = hit.shadowRoot.elementFromPoint(x, y) ?? hit;
    }

    return hit;
  };

  const named = (node: Element) => {
    const id = node.id === "" ? "" : ` id="${node.id}"`;
    const names = node.getAttribute("class") ?? node.getAttribute("part");

    return `<${node.localName}${id}${names ? ` "${names.slice(0, 60)}"` : ""}>`;
  };

  const covering = () => {
    let box = element.getBoundingClientRect();
    let x = box.left + box.width * want.from[0];
    let y = box.top + box.height * want.from[1];
    let wanted: Element = control;
    let view: Window = window;

    // Then out through each frame it's in, as far as the page may look.
    for (;;) {
      const hit = under(view.document, x, y);

      if (hit === null) return { x, y, by: "it's outside the page" };

      const reached = round(hit).some(
        (node) =>
          node === wanted ||
          (node.localName === "label" &&
            "control" in node &&
            node.control === wanted),
      );

      if (!reached) return { x, y, by: `${named(hit)} covers it` };

      const frame = view.frameElement;

      if (frame === null || !isHTML(frame)) return { x, y, by: null };

      box = frame.getBoundingClientRect();
      view = view.parent ?? view;

      const style = view.getComputedStyle(frame);
      const across = box.width / (frame.offsetWidth || box.width);
      const down = box.height / (frame.offsetHeight || box.height);

      x =
        box.left +
        (x + frame.clientLeft + parseFloat(style.paddingLeft)) * across;
      y = box.top + (y + frame.clientTop + parseFloat(style.paddingTop)) * down;
      wanted = frame;
    }
  };

  const frame = () => new Promise((next) => requestAnimationFrame(next));
  const end = performance.now() + want.timeout;
  let last = "";
  let scrolled = 0;
  let since: number | undefined;

  // Poses are only compared between frames: an animation that's about to start
  // hasn't moved yet outside one.
  if (want.settle) await frame();

  for (;;) {
    if (!element.isConnected) return "gone";

    const box = element.getBoundingClientRect();
    let blocked: string | null = null;

    if (
      box.width === 0 ||
      box.height === 0 ||
      getComputedStyle(element).visibility !== "visible"
    ) {
      blocked = "it's hidden";
    } else if (
      control.matches(":disabled") ||
      round(control)
        .find((node) => node.hasAttribute("aria-disabled"))
        ?.getAttribute("aria-disabled") === "true"
    ) {
      blocked = "it's disabled";
    } else {
      const { x, y, by } = covering();
      const here = [x, y, box.width, box.height].join();

      if (want.settle && here !== last) blocked = "it's still moving";
      else blocked = by;

      last = here;

      // It may only be scrolled out of sight, or under a header that stays put.
      if (want.settle && by !== null) {
        since ??= performance.now();

        if (scrolled === 0 && isScrollable(element)) {
          element.scrollIntoViewIfNeeded();
          scrolled = 1;
        } else if (scrolled === 1 && performance.now() - since > 500) {
          element.scrollIntoView({ block: "center", behavior: "instant" });
          scrolled = 2;
        }
      }
    }

    if (blocked === null || performance.now() >= end) return blocked;

    await frame();
  }
};

export const untilPressable = async (target: Locator, want: Want) => {
  const end = Date.now() + want.timeout;

  for (;;) {
    const timeout = Math.max(1, end - Date.now());

    try {
      const blocked = await target.evaluate(
        pressable,
        { ...want, timeout },
        { timeout },
      );

      if (blocked === null) return;

      if (blocked !== "gone" || Date.now() >= end) {
        throw new Error(
          blocked === "gone" ? "the page keeps replacing it" : blocked,
        );
      }
    } catch (error) {
      // A page that's just moved on takes the check with it; look again.
      if (!/context was destroyed/i.test(String(error)) || Date.now() >= end) {
        throw error;
      }
    }
  }
};
