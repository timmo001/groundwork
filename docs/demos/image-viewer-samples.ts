/**
 * Pictures for the image viewer demos. A `gw-image-viewer` with
 * `data-sample="pictures"` gets a small picture drawn here as a `data:` address,
 * and two screenshots from the site, one wide and one tall.
 *
 * @module
 */
import type { GwImage } from "@timmo001/groundwork-ui";

/** A 400 by 300 picture, smaller than any window, as a `data:` address. */
const small = () => {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="300" viewBox="0 0 400 300">
  <defs>
    <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#3b5bdb"/>
      <stop offset="1" stop-color="#9c36b5"/>
    </linearGradient>
  </defs>
  <rect width="400" height="300" fill="url(#sky)"/>
  <circle cx="300" cy="90" r="40" fill="#ffd43b"/>
  <path d="M0 300 L120 160 L200 240 L280 150 L400 300 Z" fill="#212529" opacity="0.7"/>
  <text x="24" y="48" fill="#fff" font-family="sans-serif" font-size="22">400 × 300</text>
  <text x="24" y="76" fill="#fff" font-family="sans-serif" font-size="14">Smaller than the window, so it stays this size</text>
</svg>`;

  return `data:image/svg+xml,${encodeURIComponent(svg)}`;
};

/** The pictures a demo's viewer shows. */
export const sampleImages = (): readonly GwImage[] => [
  { src: small(), name: "Small picture" },
  {
    src: "/screenshots/terminal/menu-base-dark.png",
    name: "A terminal menu",
    width: 1868,
    height: 1285,
  },
  {
    src: "/screenshots/phones/install-base-dark.png",
    name: "An install prompt on a phone",
    width: 1080,
    height: 2400,
  },
];

/**
 * Gives each sample viewer in `frame` its pictures, and opens the Markdown
 * demo's viewer on the picture pressed there.
 */
export const fillSampleImages = (frame: HTMLElement) => {
  for (const viewer of frame.querySelectorAll("gw-image-viewer")) {
    if (viewer.dataset.sample === "pictures") viewer.images = sampleImages();
  }

  frame.addEventListener("gw-image-open", (event) => {
    if (!(event instanceof CustomEvent)) return;

    frame
      .querySelector("gw-image-viewer")
      ?.show(event.detail.images, event.detail.index);
  });
};
