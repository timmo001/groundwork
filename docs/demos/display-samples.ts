/**
 * Draws a diff when its expansion panel first opens and reports a saved
 * panel's toggle in the Display demos.
 *
 * @module
 */
import { h } from "@timmo001/groundwork-ui";

/** Wires the expansion panel demos in this frame. */
export const fillSampleExpansions = (root: HTMLElement) => {
  for (const panel of root.querySelectorAll("gw-expansion")) {
    if (panel.dataset.sample === "diff") {
      panel.draw = (target) => {
        target.replaceChildren(
          h("gw-code", {
            label: "Backup settings",
            diff: true,
            content: "@@ -1,2 +1,2 @@\n schedule: nightly\n-keep: 7\n+keep: 30",
          }),
        );
      };
    }

    if (panel.dataset.sample === "saved") {
      panel.addEventListener("toggle", () => {
        panel.description = panel.open ? "Hide schedule" : "Show schedule";
      });
    }
  }
};
