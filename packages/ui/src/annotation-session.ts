/**
 * Joins a comment store to a `gw-annotation-card` and `gw-annotation-bar`, and
 * to whatever draws the marks, so a surface only says where each comment is.
 *
 * @module
 */
import type {
  CommentStore,
  NewComment,
  SendComments,
} from "./annotation-store.js";
import type { Comment } from "./annotation.js";
import type { GwAnnotationBar } from "./gw-annotation-bar.js";
import type { GwAnnotationCard } from "./gw-annotation-card.js";

export interface AnnotationSessionOptions {
  readonly store: CommentStore;
  readonly card: GwAnnotationCard;
  readonly bar: GwAnnotationBar;
  readonly send: SendComments;
  /**
   * Draws a mark for each comment, the last of which may not be kept yet.
   * Keep the element for an id, as the card stays beside it and gives it the
   * focus back.
   */
  readonly draw: (comments: readonly Comment[]) => void | Promise<void>;
  /**
   * What the card opens beside for a comment, such as its mark, or nothing
   * for one with no place, whose card opens in the middle.
   */
  readonly anchor: (id: string) => Element | null | undefined;
  /**
   * A comment's mark is gone, deleted or closed while empty: put the focus
   * back somewhere.
   */
  readonly discarded?: (comment: Comment) => void;
}

/** Wires the parts together. `stop` undoes it. */
export const annotationSession = ({
  store,
  card,
  bar,
  send,
  draw,
  anchor,
  discarded,
}: AnnotationSessionOptions) => {
  const listening = new AbortController();
  const { signal } = listening;
  let pending: { comment: Comment; with: NewComment } | undefined;

  const shown = () =>
    pending === undefined ||
    store.comments.some(({ id }) => id === pending?.comment.id)
      ? store.comments
      : [...store.comments, pending.comment];

  const render = async () => {
    const open = card.comment;
    const kept = store.comments.find(({ id }) => id === open?.id);

    // What's being typed is newer than what's stored, unless another tab has
    // the focus and so made the change
    if (card.open && open !== undefined && kept !== undefined) {
      card.comment = document.hasFocus()
        ? { ...open, number: kept.number, state: kept.state }
        : kept;
    }

    bar.comments = store.comments;
    bar.unplaced = new Set(store.unplaced);
    bar.crops = new Map(
      [...store.unplaced].flatMap((id) => {
        const crop = store.pictures(id)?.crop;

        return crop === undefined ? [] : [[id, crop] as const];
      }),
    );
    bar.sending = store.sending;
    bar.unavailable = store.state === "unavailable";
    await draw(shown());
  };

  const show = async (comment: Comment) => {
    await render();

    const at = anchor(comment.id) ?? undefined;

    card.comment = comment;
    card.unplaced = store.unplaced.has(comment.id);
    card.crop = store.pictures(comment.id)?.crop;
    at?.scrollIntoView({ block: "nearest", inline: "nearest" });
    await card.show(at);
  };

  store.addEventListener("change", () => void render(), { signal });

  card.addEventListener(
    "annotation-input",
    () => {
      const comment = card.comment;

      if (comment === undefined) return;

      const started = pending?.comment.id === comment.id;

      void store.save(comment, started ? pending?.with.pictures : undefined);
    },
    { signal },
  );

  card.addEventListener(
    "annotation-delete",
    () => {
      const id = card.comment?.id;

      if (id === undefined) return;

      if (pending?.comment.id === id) pending = undefined;

      void store.remove(id);
    },
    { signal },
  );

  card.addEventListener(
    "annotation-close",
    () => {
      const closed = card.comment;

      pending = undefined;

      // Its mark is gone when it was deleted or left empty
      void store.flush().then(async () => {
        await render();

        if (
          closed !== undefined &&
          !store.comments.some(({ id }) => id === closed.id)
        ) {
          discarded?.(closed);
        }
      });
    },
    { signal },
  );

  bar.addEventListener(
    "annotation-send",
    () => {
      void store.send(send);
    },
    { signal },
  );

  bar.addEventListener(
    "annotation-go",
    (event) => {
      if (!(event instanceof CustomEvent)) return;

      const comment = store.comments.find(({ id }) => id === event.detail.id);

      if (comment !== undefined) void show(comment);
    },
    { signal },
  );

  void store.ready.then(render);

  return {
    /** Starts a new comment and opens its card. */
    start: async (added: NewComment) => {
      await store.ready;
      pending = { comment: store.draft(added), with: added };
      await show(pending.comment);
    },
    /** Opens a comment's card, as a press on its mark does. */
    open: async (id: string) => {
      const comment = shown().find((each) => each.id === id);

      if (comment !== undefined) await show(comment);
    },
    render,
    stop: () => {
      listening.abort();
    },
  };
};
