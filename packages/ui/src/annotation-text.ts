/**
 * Comments as plain text for an agent or a person: one block each, saying what
 * it's on, what was attached and what was said.
 *
 * @module
 */
import type { Comment } from "./annotation.js";

const percent = (fraction: number) => `${Math.round(fraction * 100)}%`;

/** What goes with a comment's text. */
export interface AgentTextOptions {
  /** The ids of the comments whose pictures go along. */
  readonly attached?: ReadonlySet<string>;
  /** The ids of the comments that couldn't be placed on what's shown now. */
  readonly unplaced?: ReadonlySet<string>;
}

/**
 * `comments` as plain text, in order, with a blank line between each. A box is
 * given in percent of its picture. The words are English, as an agent reads
 * them.
 */
export const agentText = (
  comments: readonly Comment[],
  {
    attached = new Set<string>(),
    unplaced = new Set<string>(),
  }: AgentTextOptions = {},
) =>
  comments
    .toSorted((a, b) => a.number - b.number)
    .map((comment, index, all) => {
      const { picture, box } = comment.target;
      const placed = unplaced.has(comment.id) ? "couldn't place" : "placed";

      return [
        `[${index + 1}/${all.length} · picture box · ${placed}]`,
        `Picture: ${picture.name} (${picture.width}x${picture.height})`,
        `Box: left ${percent(box.x)}, top ${percent(box.y)}, ${percent(box.width)} x ${percent(box.height)}`,
        attached.has(comment.id)
          ? "Attached: the marked part, and the whole picture with the box on it"
          : "Attached: nothing, the picture couldn't be read",
        comment.thumbsUp ? "Thumbs up" : "",
        comment.text.trim() === "" ? "" : `Comment: ${comment.text.trim()}`,
      ]
        .filter((line) => line !== "")
        .join("\n");
    })
    .join("\n\n");
