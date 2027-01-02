/**
 * Joins `gw-annotation-picture`s to a comment store, card and bar: new boxes
 * open the card, moved ones are kept with new pictures of what they mark, and
 * each comment goes back on the picture it was made on, or couldn't be placed.
 *
 * @module
 */
import { PictureBoxSchema } from "./annotation-schema.js";
import { annotationSession } from "./annotation-session.js";
import type { AnnotationSessionOptions } from "./annotation-session.js";
import { commentPictures } from "./annotation-picture.js";
import type { Comment } from "./annotation.js";
import type {
  BoxDetail,
  GwAnnotationPicture,
  StartDetail,
} from "./gw-annotation-picture.js";

export interface PictureAnnotationsOptions extends Pick<
  AnnotationSessionOptions,
  "store" | "card" | "bar" | "send"
> {
  /**
   * The pictures the store's comments are on. Give each set of pictures, such
   * as a page's and a viewer's, a store of its own.
   */
  readonly pictures: readonly GwAnnotationPicture[];
}

/** Wires pictures to the shared parts. `stop` undoes it. */
export const pictureAnnotations = ({
  pictures,
  store,
  card,
  bar,
  send,
}: PictureAnnotationsOptions) => {
  const listening = new AbortController();
  const { signal } = listening;
  let last = pictures[0];
  // The comment whose card is open, or about to be
  let editing = "";

  // The bar's rows say a comment's state in the words its mark does, so what
  // the pictures were given goes to the bar too
  for (const [name, theirs] of [
    ["draft-label", "comment-draft-label"],
    ["sending-label", "comment-sending-label"],
    ["sent-label", "comment-sent-label"],
    ["failed-label", "comment-failed-label"],
    ["unplaced-label", "unplaced-label"],
  ] as const) {
    const words = pictures
      .find((picture) => picture.hasAttribute(name))
      ?.getAttribute(name);

    if (words && !bar.hasAttribute(theirs)) bar.setAttribute(theirs, words);
  }

  const showing = (id: string) =>
    pictures.find((picture) => picture.boxOf(id) !== undefined);

  // Each one that couldn't be placed is listed by one picture, of its name if
  // there is one
  const unplaced = (comments: readonly Comment[]) => {
    for (const picture of pictures) {
      picture.unplaced = new Set(
        comments.flatMap(({ id, target }) =>
          store.unplaced.has(id) &&
          (pictures.find(
            (each) => each.picture?.name === target.picture.name,
          ) ?? pictures[0]) === picture
            ? [id]
            : [],
        ),
      );
    }
  };

  const session = annotationSession({
    store,
    card,
    bar,
    send,
    draw: async (comments) => {
      for (const picture of pictures) {
        picture.editing = editing;
        picture.comments = comments;
      }

      // Nothing is lost until every picture has been read
      if (pictures.some((picture) => picture.picture === undefined)) return;

      await Promise.all(pictures.map((picture) => picture.updateComplete));

      for (const comment of comments) {
        store.place(
          comment.id,
          showing(comment.id) !== undefined ||
            pictures.some((picture) => picture.elsewhere(comment)),
        );
      }

      unplaced(comments);
      // So the card opens beside where things end up
      await Promise.all(pictures.map((picture) => picture.updateComplete));
    },
    reveal: async (comment: Comment) => {
      editing = comment.id;

      if (showing(comment.id) !== undefined) return;

      await pictures
        .find((picture) => picture.elsewhere(comment))
        ?.reveal(comment);
    },
    anchor: (id) => showing(id)?.boxOf(id),
    over: (id) =>
      pictures.map((picture) => picture.wordsOf(id)).find((words) => words),
    focus: (id) =>
      pictures.map((picture) => picture.stopOf(id)).find((stop) => stop),
    discarded: () => last?.focus(),
  });

  // The pictures hear of it with the comments the close leaves
  card.addEventListener(
    "annotation-close",
    () => {
      if (!card.open) editing = "";
    },
    { signal },
  );

  for (const picture of pictures) {
    picture.addEventListener("annotation-load", () => void session.render(), {
      signal,
    });

    picture.addEventListener(
      "annotation-start",
      (event) => {
        if (!(event instanceof CustomEvent)) return;

        const { box, text }: StartDetail = event.detail;
        const { image, picture: shown } = picture;

        if (image === undefined || shown === undefined) return;

        last = picture;
        void session.start({
          target: PictureBoxSchema.make({ picture: shown, box }),
          where: picture.where,
          pictures: commentPictures(image, box),
          text,
        });
      },
      { signal },
    );

    picture.addEventListener(
      "annotation-typed",
      (event) => {
        if (!(event instanceof CustomEvent)) return;

        void session.type(event.detail.text);
      },
      { signal },
    );

    picture.addEventListener(
      "annotation-open",
      (event) => {
        if (!(event instanceof CustomEvent)) return;

        last = picture;
        void session.open(event.detail.id);
      },
      { signal },
    );

    picture.addEventListener(
      "annotation-box",
      (event) => {
        if (!(event instanceof CustomEvent)) return;

        const { id, box }: BoxDetail = event.detail;
        const { image, picture: shown } = picture;

        if (image === undefined || shown === undefined) return;

        void session.move(
          id,
          PictureBoxSchema.make({ picture: shown, box }),
          commentPictures(image, box),
        );
      },
      { signal },
    );
  }

  return {
    ...session,
    stop: () => {
      listening.abort();
      session.stop();
    },
  };
};
