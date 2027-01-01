/**
 * What a comment is: where it points, what was left, when, and how far it's
 * got. Plain types, so the elements and an app need nothing else;
 * `annotation-schema.ts` has the Effect schemas that check them.
 *
 * @module
 */

/** A box in fractions of the picture's own size, from its top left. */
export interface Box {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** Which picture it was: its name, the SHA-256 of its bytes and its size. */
export interface Picture {
  readonly name: string;
  /**
   * `sha256:` and the hash, or `unread:` and a stand-in that lasts as long as
   * the page when the bytes couldn't be read, such as from another site.
   */
  readonly hash: string;
  readonly width: number;
  readonly height: number;
}

/** A box on a picture. */
export interface PictureBox {
  readonly _tag: "picture-box";
  readonly picture: Picture;
  readonly box: Box;
}

/** Where a comment points. One kind for now; others join the union. */
export type Target = PictureBox;

/** How far a comment has got. */
export type CommentState = "draft" | "sending" | "sent" | "failed";

export interface Comment {
  readonly id: string;
  /** The number on its mark, kept for good. */
  readonly number: number;
  readonly target: Target;
  /** What it's on in a few words, such as `Box on order.png`. */
  readonly where: string;
  readonly text: string;
  readonly thumbsUp: boolean;
  /** When it was first saved and last changed, in milliseconds. */
  readonly created: number;
  readonly updated: number;
  readonly state: CommentState;
  /** The batch it was last sent in. */
  readonly batch?: string;
}
