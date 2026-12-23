/**
 * Hides an overlay's footer while nothing in its slot shows, so `gw-popover`
 * and `gw-sheet` leave no empty row when a step hides its actions.
 *
 * @module
 */
export const hideEmptyFooter = (
  host: HTMLElement,
  footer: HTMLElement,
  slot: HTMLSlotElement,
) => {
  const sync = () => {
    footer.hidden = slot
      .assignedNodes({ flatten: true })
      .every((node) => node instanceof Element && node.hasAttribute("hidden"));
  };

  slot.addEventListener("slotchange", sync);

  // Hiding what's slotted fires no `slotchange`
  new MutationObserver(sync).observe(host, {
    subtree: true,
    attributeFilter: ["hidden"],
  });
};
