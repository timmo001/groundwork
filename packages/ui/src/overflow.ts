/**
 * What controls folded out of a bar share: the menu item each one mirrors,
 * working it when that item is chosen, and what stands in for it as an anchor.
 *
 * @module
 */
import { h } from "./element.js";
import type { MenuItem } from "./menu.js";

// MDI's dots-vertical, for a More menu
export const moreIcon =
  "M12,16A2,2 0 0,1 14,18A2,2 0 0,1 12,20A2,2 0 0,1 10,18A2,2 0 0,1 12,16M12,10A2,2 0 0,1 14,12A2,2 0 0,1 12,14A2,2 0 0,1 10,12A2,2 0 0,1 12,10M12,4A2,2 0 0,1 14,6A2,2 0 0,1 12,8A2,2 0 0,1 10,6A2,2 0 0,1 12,4Z";

/** The attributes of a control its item mirrors. */
export const mirroredAttributes = [
  "label",
  "icon",
  "disabled",
  "toggle",
  "pressed",
  "hidden",
  "href",
];

/** An element that may say what it's called and its icon. */
interface Named extends Element {
  readonly label?: string;
  readonly icon?: string;
}

/** An attribute, or else the property of the same name, such as a default. */
const text = (control: Named, name: "label" | "icon") =>
  control.getAttribute(name) ?? (control[name] || undefined);

/** A control as an item: a toggle's says whether it's on. */
export function overflowItem(control: Element, value: string): MenuItem {
  const icon = text(control, "icon");

  const plain = {
    value,
    label:
      text(control, "label") ??
      (control.textContent?.trim() ||
        (control.getAttribute("aria-label") ?? "")),
    disabled: control.hasAttribute("disabled"),
  };

  const item = icon === undefined ? plain : { ...plain, icon };

  return control.hasAttribute("toggle")
    ? { ...item, checkbox: true, checked: control.hasAttribute("pressed") }
    : item;
}

/** Does what the control does: follows its link, or else clicks it. */
export function workControl(control: Element) {
  if (control.hasAttribute("disabled")) return;

  // A link, such as Download, is followed as its own would be
  const href = control.getAttribute("href");

  if (href === null) {
    if (control instanceof HTMLElement) control.click();

    return;
  }

  const link = h("a", {
    href,
    target: control.getAttribute("target"),
    rel: control.getAttribute("rel"),
    download: control.getAttribute("download"),
  });

  link.click();
}

/** Marks a control folded out of sight, which its bar's styles go by. */
export const foldedAttribute = "data-gw-folded";

const buttons = new WeakMap<Element, () => HTMLElement | undefined>();

/** Folds `control` behind the menu `button` returns, or unfolds it without. */
export function setFolded(
  control: Element,
  button?: () => HTMLElement | undefined,
) {
  control.toggleAttribute(foldedAttribute, button !== undefined);

  if (button === undefined) buttons.delete(control);
  else buttons.set(control, button);
}

/**
 * The menu button standing in for `element` while it's in a folded control,
 * looking up through shadow roots, or else `element` itself. An overlay opens
 * beside it and gives the focus back to it.
 */
export function standIn(element: Element): Element {
  for (
    let node: Node | null = element;
    node !== null;
    node = node instanceof ShadowRoot ? node.host : node.parentNode
  ) {
    const button = node instanceof Element ? buttons.get(node)?.() : undefined;

    if (button !== undefined) return button;
  }

  return element;
}
