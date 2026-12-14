/**
 * Stand-in loads, install holds and unread counts for the feedback demos.
 *
 * @module
 */

/** Wires the feedback controls in one demo frame. */
export const fillSampleFeedback = (frame: HTMLElement) => {
  const card = frame.querySelector("gw-card");

  if (card?.dataset.sample === "delay") {
    for (const button of frame.querySelectorAll("gw-button")) {
      const { loadTime } = button.dataset;

      if (loadTime === undefined) continue;

      button.addEventListener("click", () => {
        if (card.loading) return;

        card.loading = true;
        setTimeout(() => {
          card.loading = false;
        }, Number(loadTime));
      });
    }
  }

  const banner = frame.querySelector("gw-install-banner");

  if (banner) {
    frame.querySelector("[data-holds-install]")?.addEventListener("click", () => {
      banner.held = !banner.held;
    });
  }

  const mark = frame.querySelector("[data-marks-read]");

  mark?.addEventListener("click", () => {
    const notification = mark.closest("gw-notification");
    const items = notification ? [notification] : frame.querySelectorAll("gw-notification");

    for (const item of items) item.unread = false;
    mark.setAttribute("disabled", "");
  });

  const center = frame.querySelector("gw-notification-center");

  if (center?.dataset.sample !== "unread") return;

  const bell = frame.querySelector("gw-app-bar")?.querySelector("gw-button");
  const count = bell?.querySelector("gw-chip");

  if (!bell || !count) return;

  const items = Array.from(center.querySelectorAll("gw-notification"));

  for (const item of items) {
    item.addEventListener("dismiss", () => {
      item.unread = false;

      const unread = items.filter((entry) => entry.unread).length;

      bell.label = `Notifications, ${unread} unread`;
      count.textContent = String(unread);

      if (unread === 0) count.remove();
    });
  }
};
