/**
 * The second step in the popover and sheet demos: picking from the list in one
 * with `data-sample="steps"` shows that idea, and Back shows the list again.
 *
 * @module
 */
import { GwOptionList, GwPopover, GwSheet } from "@timmo001/groundwork-ui";

/** The overlay `node` is in, when it's one of the step demos. */
const stepsOf = (node: EventTarget | null) => {
  const overlay = node instanceof Element ? node.closest('[data-sample="steps"]') : null;

  return overlay instanceof GwPopover || overlay instanceof GwSheet ? overlay : undefined;
};

/** Shows the list, or the picked idea's step over it. */
const show = (overlay: GwPopover | GwSheet, idea: string) => {
  for (const element of overlay.querySelectorAll("[data-step]")) {
    if (element instanceof HTMLElement) {
      element.hidden = element.dataset.step !== (idea ? "idea" : "list");
    }
  }

  overlay.heading = idea || "Ideas";
  overlay.back = idea !== "";
};

/** Wires each step demo in the frame. */
export const fillSampleSteps = (root: HTMLElement) => {
  root.addEventListener("pick", (event) => {
    const overlay = stepsOf(event.target);
    const list = event.target;

    if (!overlay || !(list instanceof GwOptionList) || !(event instanceof CustomEvent)) return;

    const value: unknown = event.detail?.value;
    const idea = list.options.find((option) => option.value === value)?.label ?? "";

    void overlay.step(() => show(overlay, idea));
  });
  root.addEventListener("back", (event) => {
    const overlay = stepsOf(event.target);

    if (overlay) void overlay.step(() => show(overlay, ""), "back");
  });
  // Opened again, it starts from the list
  root.addEventListener("close", (event) => {
    const overlay = stepsOf(event.target);

    if (overlay && overlay === event.target) show(overlay, "");
  });
};
