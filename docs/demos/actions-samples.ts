/**
 * Repeatable presses and a shared error message for the button demos.
 *
 * @module
 */
import { GwButton, on } from "@timmo001/groundwork-ui";

/** Stands in for a slow zoom step and gathers the quiet buttons' failures. */
export const fillSampleButtonFeedback = (root: HTMLElement) => {
  const zoom = root.querySelector('gw-button[data-sample="pending"]');

  if (zoom instanceof GwButton) {
    zoom.addEventListener("click", () => {
      void zoom.waitFor(
        new Promise<void>((resolve) => {
          setTimeout(resolve, 1500);
        }),
      );
    });
  }

  const message = root.querySelector("gw-alert[data-action-errors]");

  if (!(message instanceof HTMLElement)) return;

  for (const button of root.querySelectorAll("gw-action-button")) {
    if (!button.hasAttribute("quiet")) continue;

    button.addEventListener("click", () => {
      message.hidden = true;
    });
    on(button, "failed", (event) => {
      message.textContent = event.detail.message;
      message.hidden = false;
    });
  }
};
