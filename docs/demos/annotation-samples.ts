/**
 * The comments demo: a made-up order screen with marks on it, kept in this
 * browser, and a pretend send that answers after a moment.
 *
 * @module
 */
import { boxAround, commentPictures, pictureOf, pointOnPicture, samePicture } from "@timmo001/groundwork-ui";
import type { Comment, Picture } from "@timmo001/groundwork-ui";
import { PictureBoxSchema } from "@timmo001/groundwork-ui/annotation-schema.js";
import { annotationSession } from "@timmo001/groundwork-ui/annotation-session.js";
import { CommentStore } from "@timmo001/groundwork-ui/annotation-store.js";

const loaves = (names: readonly string[]) =>
  names
    .map(
      (name, index) =>
        `<g transform="translate(${20 + index * 125} 70)"><rect width="110" height="84" rx="10" fill="#fff" stroke="#c9bfae"/><ellipse cx="55" cy="30" rx="28" ry="16" fill="#a8743f"/><text x="55" y="70" text-anchor="middle">${name}</text></g>`,
    )
    .join("");

const screen = (names: readonly string[]) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="400" height="240" font-family="sans-serif" font-size="14" fill="#2b2417"><rect width="400" height="240" fill="#f4efe7"/><text x="20" y="38" font-size="20" font-weight="bold">Saturday order</text>${loaves(names)}<rect x="20" y="180" width="360" height="36" rx="18" fill="#2e5e50"/><text x="200" y="203" text-anchor="middle" fill="#fff">Send order</text></svg>`,
  )}`;

const versions = [screen(["Sourdough", "Rye", "Buns"]), screen(["Rye", "Sourdough", "Buns"])] as const;

// The marked box, in the same light and dark strokes as its mark
const outline = () => {
  const box = document.createElement("div");

  Object.assign(box.style, {
    position: "absolute",
    boxSizing: "border-box",
    border: "2px solid #fff",
    outline: "2px solid #000",
    pointerEvents: "none",
  });

  return box;
};

const fill = (root: HTMLElement) => {
  const image = root.querySelector("img");
  const stage = root.querySelector("[data-annotation-stage]");
  const card = root.querySelector("gw-annotation-card");
  const bar = root.querySelector("gw-annotation-bar");
  const add = root.querySelector("[data-annotation-add]");
  const change = root.querySelector("[data-annotation-change]");
  const fail = root.querySelector("gw-checkbox");

  if (image === null || stage === null || card === null || bar === null) return;

  const store = new CommentStore("groundwork-docs:annotations");
  const marks = new Map<string, HTMLElement>();
  const outlines = new Map<string, HTMLElement>();
  let picture: Picture | undefined;
  let shown: readonly Comment[] = [];

  const draw = (comments: readonly Comment[]) => {
    shown = comments;

    if (picture === undefined) return;

    for (const [id, mark] of marks) {
      if (comments.some((comment) => comment.id === id)) continue;

      mark.remove();
      marks.delete(id);
      outlines.get(id)?.remove();
      outlines.delete(id);
    }

    for (const comment of comments) {
      const placed = samePicture(comment.target.picture, picture);
      const { x, y, width, height } = comment.target.box;
      let mark = marks.get(comment.id);

      store.place(comment.id, placed);

      if (mark === undefined) {
        mark = document.createElement("gw-annotation-mark");
        mark.style.position = "absolute";
        // A margin rather than a transform, which the card's placing ignores
        mark.style.margin = "calc(var(--gw-annotation-mark-size, 1.75rem) / -2)";
        mark.addEventListener("click", () => void session.open(comment.id));
        marks.set(comment.id, mark);
        outlines.set(comment.id, outline());
        stage.append(outlines.get(comment.id) ?? "", mark);
      }

      mark.hidden = !placed;
      mark.setAttribute("number", String(comment.number));
      mark.setAttribute("state", comment.state);
      mark.setAttribute("summary", comment.text);
      mark.style.left = `${x * 100}%`;
      mark.style.top = `${y * 100}%`;

      const drawn = outlines.get(comment.id);

      if (drawn !== undefined) {
        drawn.hidden = !placed;
        Object.assign(drawn.style, {
          left: `${x * 100}%`,
          top: `${y * 100}%`,
          width: `${width * 100}%`,
          height: `${height * 100}%`,
        });
      }
    }  };

  const session = annotationSession({
    store,
    card,
    bar,
    draw,
    anchor: (id) => {
      const mark = marks.get(id);

      return mark?.hidden === true ? undefined : mark;
    },
    send: async () => {
      await new Promise((resolve) => setTimeout(resolve, 800));

      return fail?.checked === true ? "failed" : "sent";
    },
    discarded: () => {
      if (add instanceof HTMLElement) add.focus();
    },
  });

  const show = async (version: string) => {
    image.src = version;
    picture = await pictureOf(image, "order-screen.svg");
    draw(shown);
  };

  const mark = async (x: number, y: number) => {
    if (picture === undefined) return;

    const box = boxAround({ x, y }, 0.28, 0.36);

    await session.start({
      target: PictureBoxSchema.make({ picture, box }),
      where: `Box on ${picture.name}`,
      pictures: await commentPictures(image, box),
    });
  };

  image.addEventListener("click", (event) => {
    const point = pointOnPicture(image.getBoundingClientRect(), event.clientX, event.clientY);

    void mark(point.x, point.y);
  });

  add?.addEventListener("click", () => void mark(0.5, 0.5));

  change?.addEventListener("click", () => {
    void show(image.src === versions[0] ? versions[1] : versions[0]);
  });

  void show(versions[0]);
};

/** Wires each comments demo in `frame`. */
export const fillSampleAnnotations = (frame: HTMLElement) => {
  for (const root of frame.querySelectorAll("[data-annotation-demo]")) {
    if (root instanceof HTMLElement) fill(root);
  }
};
