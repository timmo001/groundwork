/**
 * The choices the page owns in the input demos: a calendar shortcut,
 * a folded filter and the selected options and groups in a list.
 *
 * @module
 */
import { on, toDayString } from "@timmo001/groundwork-ui";

/** Wire the sample controls in one demo frame. */
export const fillSampleInputs = (root: HTMLElement) => {
  for (const calendar of root.querySelectorAll("gw-calendar")) {
    if (calendar.dataset.sample !== "today") continue;

    calendar.querySelector("gw-button")?.addEventListener("click", () => {
      const today = toDayString(new Date());

      calendar.month = today.slice(0, 7);
      calendar.value = today;
      calendar.focus();
    });
  }

  for (const filter of root.querySelectorAll("gw-filter")) {
    if (filter.dataset.sample === "folded") filter.expanded = false;
  }

  for (const list of root.querySelectorAll("gw-option-list")) {
    if (list.dataset.sample !== "choices") continue;

    on(list, "pick", ({ detail: { value } }) => {
      if (list.multiple) {
        list.values = list.values.includes(value)
          ? list.values.filter((item) => item !== value)
          : [...list.values, value];
      } else {
        list.value = value;
      }
    });

    for (const button of list.querySelectorAll("gw-button")) {
      const group = button.dataset.group;

      if (!group) continue;

      button.addEventListener("click", () => {
        button.pressed = !button.pressed;
        list.groups = button.pressed
          ? [...list.groups, group]
          : list.groups.filter((name) => name !== group);
      });
    }
  }
};
