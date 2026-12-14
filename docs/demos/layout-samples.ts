/**
 * The Layout demos' controls that need a click handler.
 *
 * @module
 */

/** Wires the side layout demo's own Browse button to its sheet. */
export const fillSampleLayouts = (frame: HTMLElement) => {
  for (const layout of frame.querySelectorAll("gw-side-layout")) {
    const browse = layout.querySelector('gw-button[data-sample="browse"]');

    browse?.addEventListener("click", () => layout.toggleSide());
  }
};
