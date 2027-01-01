/**
 * The Layout demos' controls that need a click handler, and the resize
 * handle demos' panels.
 *
 * @module
 */

/** Wires the side layout demo's own Browse button to its sheet. */
export const fillSampleLayouts = (frame: HTMLElement) => {
  for (const layout of frame.querySelectorAll("gw-side-layout")) {
    const browse = layout.querySelector('gw-button[data-sample="browse"]');

    browse?.addEventListener("click", () => layout.toggleSide());
  }

  // A dock layout demo's buttons show and hide its panes, and say which show
  for (const layout of frame.querySelectorAll("gw-dock-layout")) {
    const buttons = (["start", "end"] as const).flatMap((side) => {
      const button = layout.querySelector(`gw-button[data-sample="dock-${side}"]`);

      if (button === null) return [];

      button.addEventListener("click", () => layout.toggle(side));

      return [{ side, button }];
    });

    const sync = () => {
      for (const { side, button } of buttons) {
        button.setAttribute(
          "aria-expanded",
          String(side === "start" ? layout.startOpen : layout.endOpen),
        );
      }
    };

    layout.addEventListener("toggle", sync);
    void layout.updateComplete.then(sync);
  }

  // A split layout demo's buttons open its sheet, go to the detail and back,
  // and a link picked in its list shows the detail
  for (const layout of frame.querySelectorAll("gw-split-layout")) {
    for (const back of layout.querySelectorAll('[data-sample="split-back"]')) {
      back.addEventListener("click", () => layout.back());
    }

    layout
      .querySelector('[data-sample="split-save"]')
      ?.addEventListener("click", () => {
        layout.dirty = false;
      });

    layout
      .querySelector('[data-sample="split-open"]')
      ?.addEventListener("click", () => {
        layout.page = "detail";
      });
    layout.querySelector('[slot="list"]')?.addEventListener("click", (event) => {
      const link = event
        .composedPath()
        .some((target) => target instanceof HTMLAnchorElement);

      if (!link) return;

      // The demo's links go nowhere
      event.preventDefault();
      layout.page = "detail";
    });
  }

  frame
    .querySelector('gw-button[data-sample="split-sheet"]')
    ?.addEventListener("click", () => {
      frame.querySelector("gw-sheet")?.show();
    });

  // A resize handle's panel takes its width from `--panel-width` on the row
  for (const handle of frame.querySelectorAll("gw-resize-handle")) {
    if (!handle.hasAttribute("data-sample")) continue;

    handle.addEventListener("input", () => {
      handle.parentElement?.style.setProperty(
        "--panel-width",
        `${handle.value ?? 0}px`,
      );
    });
  }
};
