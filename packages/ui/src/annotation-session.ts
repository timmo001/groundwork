/**
 * Joins a comment store to a `gw-annotation-card` and `gw-annotation-bar`, and
 * to whatever draws the marks, so a surface only says where each comment is.
 *
 * @module
 */
import type { CommentPictures } from "./annotation-picture.js";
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
   * What gets the focus back from a comment's card, when that isn't what it
   * opened beside, such as the mark on a box.
   */
  readonly focus?: (id: string) => HTMLElement | null | undefined;
  /**
   * A comment's own words, where they show, which the card of one already
   * written opens over rather than beside `anchor`.
   */
  readonly over?: (id: string) => Element | null | undefined;
  /**
   * Brings a comment's mark into what's shown before its card opens, such as
   * by turning to its picture.
   */
  readonly reveal?: (comment: Comment) => void | Promise<void>;
  /**
   * A comment's mark is gone, deleted or closed while empty: put the focus
   * back somewhere.
   */
  readonly discarded?: (comment: Comment) => void;
}

/** Pictures of what's marked, now or once they're cut out. */
type Cut = CommentPictures | Promise<CommentPictures | undefined> | undefined;

/** Wires the parts together. `stop` undoes it. */
export const annotationSession = ({
  store,
  card,
  bar,
  send,
  draw,
  anchor,
  focus,
  over,
  reveal,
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

  // Cutting out a large picture takes a while, so the card doesn't wait for
  // it, and Send does
  const cutting = new Set<Promise<void>>();

  const attach = (id: string, target: Comment["target"], cut: Cut) => {
    if (cut === undefined) return;

    const work = Promise.resolve(cut)
      .then(async (pictures) => {
        const added = pending?.comment.id === id;
        const now = added ? pending?.comment.target : undefined;

        if (added && now === target && pending !== undefined) {
          pending = { ...pending, with: { ...pending.with, pictures } };
        }

        await store.update(
          id,
          // Moved again since, so these are of the wrong part
          (kept) =>
            JSON.stringify(kept.target) === JSON.stringify(target)
              ? kept
              : undefined,
          pictures,
        );
      })
      .finally(() => cutting.delete(work));

    cutting.add(work);
  };

  const show = async (wanted: Comment) => {
    await reveal?.(wanted);
    await render();

    // What's being typed to start one mustn't wait
    if (pending?.comment.id !== wanted.id) await store.flush();

    // It may have changed on the way here, and what's typed into the card is
    // saved from the copy it holds
    const comment =
      card.open && card.comment?.id === wanted.id
        ? card.comment
        : (shown().find(({ id }) => id === wanted.id) ?? wanted);

    const at = anchor(comment.id) ?? undefined;

    // A new one opens beside its mark, whatever was typed to start it
    const words =
      pending?.comment.id === comment.id
        ? undefined
        : (over?.(comment.id) ?? undefined);

    card.comment = comment;
    card.unplaced = store.unplaced.has(comment.id);
    card.crop = store.pictures(comment.id)?.crop;
    at?.scrollIntoView({ block: "nearest", inline: "nearest" });
    words?.scrollIntoView({ block: "nearest", inline: "nearest" });
    await card.show(at, focus?.(comment.id) ?? undefined, words);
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
      void Promise.allSettled(cutting).then(() => store.send(send));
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
    start: async ({
      pictures,
      ...added
    }: Omit<NewComment, "pictures"> & { readonly pictures?: Cut }) => {
      await store.ready;

      const comment = store.draft(added);

      pending = { comment, with: added };
      attach(comment.id, comment.target, pictures);

      // What was typed to start it is already something to keep, and is saved
      // before the card can add to it
      const kept = added.text ? store.save(comment) : undefined;

      await show(comment);

      if (kept === undefined) return;

      await kept;
      await render();
    },
    /** Adds to the open comment what was typed before its field had the cursor. */
    type: async (text: string) => {
      const open = card.comment;

      if (!card.open || open === undefined) return;

      const comment = { ...open, text: open.text + text };
      const added = pending?.comment.id === open.id;

      card.comment = comment;
      await store.save(comment, added ? pending?.with.pictures : undefined);
    },
    /** Puts a comment somewhere else, such as a resized box, and keeps it. */
    move: async (id: string, target: Comment["target"], pictures?: Cut) => {
      if (!shown().some((each) => each.id === id)) return;

      const moved = (comment: Comment) => ({ ...comment, target });

      if (pending?.comment.id === id) {
        pending = {
          comment: moved(pending.comment),
          with: { ...pending.with, target },
        };
      }

      if (card.comment?.id === id) card.comment = moved(card.comment);

      attach(id, target, pictures);
      await store.update(id, moved);
      await render();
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
