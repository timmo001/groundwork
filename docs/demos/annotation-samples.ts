/**
 * The comments demo: a made-up order screen that takes comments, on the page
 * and large in the image viewer, kept in this browser, and a pretend send that
 * answers after a moment.
 *
 * @module
 */
import { pictureAnnotations } from "@timmo001/groundwork-ui/annotation-picture-session.js";
import { CommentStore } from "@timmo001/groundwork-ui/annotation-store.js";

const name = "order-screen.svg";

const loaves = (names: readonly string[]) =>
  names
    .map(
      (loaf, index) =>
        `<g transform="translate(${20 + index * 125} 70)"><rect width="110" height="84" rx="10" fill="#fff" stroke="#c9bfae"/><ellipse cx="55" cy="30" rx="28" ry="16" fill="#a8743f"/><text x="55" y="70" text-anchor="middle">${loaf}</text></g>`,
    )
    .join("");

const screen = (names: readonly string[]) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" font-family="sans-serif" font-size="14" fill="#2b2417"><rect width="400" height="240" fill="#f4efe7"/><text x="20" y="38" font-size="20" font-weight="bold">Saturday order</text>${loaves(names)}<rect x="20" y="180" width="360" height="36" rx="18" fill="#2e5e50"/><text x="200" y="203" text-anchor="middle" fill="#fff">Send order</text></svg>`,
  )}`;

const versions = [screen(["Sourdough", "Rye", "Buns"]), screen(["Rye", "Sourdough", "Buns"])] as const;

// The demo's own part, rather than the viewer's
const own = <Tag extends keyof HTMLElementTagNameMap>(root: HTMLElement, tag: Tag) =>
  Array.from(root.children).find(
    (child): child is HTMLElementTagNameMap[Tag] => child.localName === tag,
  );

const fill = (root: HTMLElement) => {
  const picture = own(root, "gw-annotation-picture");
  const image = picture?.querySelector("img");
  const card = own(root, "gw-annotation-card");
  const bar = own(root, "gw-annotation-bar");
  const viewer = root.querySelector("gw-image-viewer");
  const open = root.querySelector("[data-annotation-open]");
  const change = root.querySelector("[data-annotation-change]");
  const fail = root.querySelector("gw-checkbox");

  if (!picture || !image || !card || !bar || !viewer) return;

  const send = async () => {
    await new Promise((resolve) => setTimeout(resolve, 800));

    return fail?.checked === true ? "failed" : "sent";
  };

  // A store each for the page and the viewer, which keep in step by themselves
  const subject = "groundwork-docs:annotations";

  pictureAnnotations({
    pictures: [picture],
    store: new CommentStore(subject),
    card,
    bar,
    send,
  });

  const layer = viewer.querySelector("gw-annotation-picture");
  const viewerCard = viewer.querySelector("gw-annotation-card");
  const viewerBar = viewer.querySelector("gw-annotation-bar");

  if (layer && viewerCard && viewerBar) {
    pictureAnnotations({
      pictures: [layer],
      store: new CommentStore(subject),
      card: viewerCard,
      bar: viewerBar,
      send,
    });
  }

  image.src = versions[0];
  open?.addEventListener("click", () => viewer.show([{ src: image.src, name }]));
  change?.addEventListener("click", () => {
    image.src = image.src === versions[0] ? versions[1] : versions[0];
  });
};

/** Wires each comments demo in `frame`. */
export const fillSampleAnnotations = (frame: HTMLElement) => {
  for (const root of frame.querySelectorAll("[data-annotation-demo]")) {
    if (root instanceof HTMLElement) fill(root);
  }
};
