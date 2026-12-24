/**
 * The video demos' code: a `gw-video` with `data-sample="renewed"` gets its
 * address from `resolveSrc`, and an `[data-video-action]` button beside one
 * expires that address or starts it over.
 *
 * @module
 */
import "@timmo001/groundwork-ui";

const clip = "/videos/sample-clip.mp4";

/** Gives the demo's players their addresses and wires their actions. */
export const fillSampleVideos = (root: HTMLElement) => {
  for (const player of root.querySelectorAll("gw-video")) {
    if (player.dataset.sample !== "renewed") continue;

    let issued = 0;

    player.resolveSrc = async () => {
      // As an app fetching a signed address would take a moment
      await new Promise((resolve) => {
        setTimeout(resolve, 600);
      });
      issued += 1;

      return { src: `${clip}?issue=${issued}` };
    };
  }

  for (const button of root.querySelectorAll("gw-button")) {
    if (button.dataset.videoAction === undefined) continue;

    button.addEventListener("click", () => {
      const video = button.closest("gw-video")?.video;

      if (video === undefined) return;

      if (button.dataset.videoAction === "restart") video.currentTime = 0;
      // Stands in for the server turning the address down, which this static
      // site can't do
      else if (video.currentSrc !== "") {
        video.dispatchEvent(new Event("error"));
      }
    });
  }
};
