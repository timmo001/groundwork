/**
 * Markdown to safe HTML: GitHub's extensions, plus colored boxes
 * (`:::warning`) as `gw-alert` and folds (`<details>`) as `gw-expansion`.
 * All other HTML shows as text, so text from anyone is safe.
 *
 * micromark has no hook for either, so each is a block that takes its opening
 * line, parses the lines inside as a document of their own, and ends at its
 * closing line. One regular expression per line says what's accepted.
 *
 * @module
 */
import { decodeNamedCharacterReference } from "decode-named-character-reference";
import { micromark } from "micromark";
import { gfm, gfmHtml } from "micromark-extension-gfm";
import { factorySpace } from "micromark-factory-space";
import { markdownLineEnding } from "micromark-util-character";
import { decodeNumericCharacterReference } from "micromark-util-decode-numeric-character-reference";
import type {
  CompileContext,
  Construct,
  Extension,
  HtmlExtension,
  State,
  Token,
  Tokenizer,
} from "micromark-util-types";

declare module "micromark-util-types" {
  interface TokenTypeMap {
    gwBox: "gwBox";
    gwBoxOpen: "gwBoxOpen";
    gwBoxContent: "gwBoxContent";
    gwFold: "gwFold";
    gwFoldOpen: "gwFoldOpen";
    gwFoldSummary: "gwFoldSummary";
    gwFoldContent: "gwFoldContent";
    gwClose: "gwClose";
  }

  interface CompileData {
    /** A fold whose opening tag waits for its summary */
    gwFold?: { open: boolean; summary: string } | undefined;
  }
}

/**
 * How many boxes and folds sit inside one another; deeper ones stay text. Each
 * level parses its lines again, so the cost of hostile text grows with it.
 */
const maxDepth = 5;

// Each is matched against a whole line, without its indent or line ending
const boxOpen =
  /^(:{3,})(success|warning|danger|info)(?:\[([^\]]*)\][ \t]*|[ \t]+(.*))?$/s;

const boxClose = /^(:{3,})[ \t]*$/;

const foldOpen =
  /^<details(?:[ \t]+(open))?[ \t]*>[ \t]*(?:<summary[ \t]*>(.*)<\/summary[ \t]*>[ \t]*)?$/is;

const foldSummary = /^<summary[ \t]*>(.*)<\/summary[ \t]*>[ \t]*$/is;
const foldClose = /^<\/details[ \t]*>[ \t]*$/i;

interface Kind {
  readonly block: "gwBox" | "gwFold";
  readonly openLine: "gwBoxOpen" | "gwFoldOpen";
  readonly content: "gwBoxContent" | "gwFoldContent";
  readonly open: RegExp;
  /** The character a closing line starts with */
  readonly marker: number;
  readonly closes: (line: string, open: RegExpExecArray) => boolean;
  /** Whether a line inside opens another, which takes the next closing line */
  readonly nests: (line: string, open: RegExpExecArray) => boolean;
}

/** A box is closed by at least as many colons as opened it */
const colons = (pattern: RegExp, line: string, open: RegExpExecArray) =>
  (pattern.exec(line)?.[1]?.length ?? 0) >= (open[1]?.length ?? 0);

const box: Kind = {
  block: "gwBox",
  openLine: "gwBoxOpen",
  content: "gwBoxContent",
  open: boxOpen,
  marker: 58, // :
  closes: (line, open) => colons(boxClose, line, open),
  nests: (line, open) => colons(boxOpen, line, open),
};

const fold: Kind = {
  block: "gwFold",
  openLine: "gwFoldOpen",
  content: "gwFoldContent",
  open: foldOpen,
  marker: 60, // <
  closes: (line) => foldClose.test(line),
  nests: (line) => foldOpen.test(line),
};

/** The code fence open after a line, given the one before it; `""` is none */
const fenceAfter = (line: string, fence: string) => {
  const [, marker, rest = ""] = /^(`{3,}|~{3,})(.*)$/s.exec(line) ?? [];

  if (marker === undefined) return fence;

  if (fence === "") {
    return marker.startsWith("`") && rest.includes("`") ? "" : marker;
  }

  return marker.startsWith(fence) && /^[ \t]*$/.test(rest) ? "" : fence;
};

/**
 * The two blocks, for one document. `depths` is how many of them each line is
 * inside, by line number, which the parsers of the nested documents share.
 */
const blocks = (): Extension => {
  const depths: Record<number, number> = {};

  const construct = (kind: Kind): Construct => ({
    name: kind.block,
    concrete: true,
    tokenize(effects, ok, nok) {
      const tail = this.events.at(-1);

      // The opening line's indent, which is taken off the lines inside
      const indent =
        tail?.[1].type === "linePrefix"
          ? tail[2].sliceSerialize(tail[1], true).length
          : 0;

      const depth = depths[this.now().line] ?? 0;
      let open: RegExpExecArray;
      let previous: Token | undefined;
      let fence = "";
      let nested = 0;

      /** Takes a whole line as `type` if `accepts` it, leaving its ending */
      const line = (
        type: "gwBoxOpen" | "gwFoldOpen" | "gwFoldSummary" | "gwClose",
        marker: number,
        accepts: (text: string) => boolean,
      ): Tokenizer =>
        function (lineEffects, lineOk, lineNok) {
          const rest: State = (code) => {
            if (code !== null && !markdownLineEnding(code)) {
              lineEffects.consume(code);

              return rest;
            }

            const token = lineEffects.exit(type);

            return accepts(this.sliceSerialize(token))
              ? lineOk(code)
              : lineNok(code);
          };

          const start: State = (code) => {
            if (code !== marker) return lineNok(code);

            lineEffects.enter(type);

            return rest(code);
          };

          // Up to three spaces more than the opening line's
          return factorySpace(lineEffects, start, "linePrefix", indent + 4);
        };

      /** Steps over a line ending, unless the next line is a lazy one */
      const nextLine: Construct = {
        partial: true,
        tokenize(lineEffects, lineOk, lineNok) {
          const after: State = (code) =>
            this.parser.lazy[this.now().line] ? lineNok(code) : lineOk(code);

          return (code) => {
            lineEffects.enter("lineEnding");
            lineEffects.consume(code);
            lineEffects.exit("lineEnding");

            return after;
          };
        },
      };

      const blankLine: Construct = {
        partial: true,
        tokenize(lineEffects, lineOk, lineNok) {
          const end: State = (code) => {
            if (!markdownLineEnding(code)) return lineNok(code);

            lineEffects.enter("lineEndingBlank");
            lineEffects.consume(code);
            lineEffects.exit("lineEndingBlank");

            return lineOk;
          };

          return factorySpace(lineEffects, end, "linePrefix");
        },
      };

      const summaryLine: Construct = {
        partial: true,
        tokenize: line("gwFoldSummary", 60, (text) => foldSummary.test(text)),
      };

      const closingLine: Construct = {
        partial: true,
        tokenize: line("gwClose", kind.marker, (text) =>
          kind.closes(text, open),
        ),
      };

      const done: State = (code) => {
        effects.exit(kind.block);

        return ok(code);
      };

      const endContent: State = (code) => {
        effects.exit(kind.content);

        return done(code);
      };

      /** At the end of a line outside the content: on to `next`, or finish */
      const then =
        (next: State): State =>
        (code) =>
          code === null
            ? done(code)
            : effects.attempt(nextLine, next, done)(code);

      const enterContent: State = (code) => {
        effects.enter(kind.content);

        return lineStart(code);
      };

      // Nothing to enter at the end of the text, or before a lazy line
      const content: State = (code) => {
        if (code === null) return done(code);

        return markdownLineEnding(code)
          ? effects.check(nextLine, enterContent, done)(code)
          : enterContent(code);
      };

      // A fold's summary may sit on a line of its own, after blank ones
      const summary: State = (code) =>
        effects.attempt(
          summaryLine,
          then(content),
          effects.attempt(blankLine, summary, content),
        )(code);

      const lineStart: State = (code) => {
        const inside: State = indent
          ? factorySpace(effects, chunkStart, "linePrefix", indent + 1)
          : chunkStart;

        return fence === "" && nested === 0
          ? effects.attempt(closingLine, endContent, inside)(code)
          : inside(code);
      };

      const chunkStart: State = (code) => {
        if (code === null) return endContent(code);

        return markdownLineEnding(code)
          ? effects.check(nextLine, chunk, endContent)(code)
          : chunk(code);
      };

      const chunk: State = (code) => {
        const token = effects.enter("chunkDocument", {
          contentType: "document",
          previous,
        });

        if (previous) previous.next = token;
        previous = token;

        return chunkRest(code);
      };

      const chunkRest: State = (code) => {
        if (code === null) return lastChunk(code);

        if (markdownLineEnding(code)) {
          return effects.check(nextLine, chunkEnd, lastChunk)(code);
        }

        effects.consume(code);

        return chunkRest;
      };

      const chunkEnd: State = (code) => {
        effects.consume(code);
        track(effects.exit("chunkDocument"));

        return lineStart;
      };

      const lastChunk: State = (code) => {
        track(effects.exit("chunkDocument"));

        return endContent(code);
      };

      const track = (token: Token) => {
        this.parser.lazy[token.start.line] = false;
        depths[token.start.line] = depth + 1;

        const text = this.sliceSerialize(token)
          .replace(/[\r\n]+$/, "")
          .replace(/^ {0,3}/, "");

        const before = fence;
        fence = fenceAfter(text, fence);

        if (before !== "" || fence !== "") return;

        if (kind.nests(text, open)) nested++;
        else if (nested > 0 && kind.closes(text, open)) nested--;
      };

      const opened: State = (code) => {
        // Only asking whether it can interrupt a paragraph
        if (this.interrupt) return ok(code);

        const summaryFollows = kind === fold && open[2] === undefined;

        return then(summaryFollows ? summary : content)(code);
      };

      const openingLine: Construct = {
        partial: true,
        tokenize: line(kind.openLine, kind.marker, (text) => {
          const match = kind.open.exec(text);

          if (match) open = match;

          return match !== null;
        }),
      };

      return (code) => {
        if (depth >= maxDepth) return nok(code);

        effects.enter(kind.block);

        return effects.attempt(openingLine, opened, nok)(code);
      };
    },
  });

  return {
    flow: { [box.marker]: construct(box), [fold.marker]: construct(fold) },
  };
};

/** A heading as plain text: character references decoded, tags left alone */
const plainText = (source: string) =>
  source
    .replace(
      /&(?:#(\d{1,7})|#x([\da-f]{1,6})|([a-z][\da-z]{0,30}));/gi,
      (reference, decimal?: string, hex?: string, name?: string) => {
        if (decimal) return decodeNumericCharacterReference(decimal, 10);

        if (hex) return decodeNumericCharacterReference(hex, 16);

        return decodeNamedCharacterReference(name ?? "") || reference;
      },
    )
    .trim();

const blocksHtml = (detailsLabel: string): HtmlExtension => {
  // As in a quote: a tight list around it doesn't reach the paragraphs inside
  function enterBlock(this: CompileContext): undefined {
    this.getData("tightStack").push(false);
    this.lineEndingIfNeeded();
  }

  function exitBlock(context: CompileContext, tag: string) {
    context.getData("tightStack").pop();
    context.lineEndingIfNeeded();
    context.tag(tag);
    context.setData("slurpAllLineEndings", false);
    context.setData("slurpOneLineEnding", true);
  }

  function openFold(context: CompileContext) {
    const pending = context.getData("gwFold");

    if (!pending) return;

    context.setData("gwFold");
    context.lineEndingIfNeeded();
    context.tag(
      `<gw-expansion${pending.open ? " open" : ""} heading="${context.encode(pending.summary || detailsLabel)}">`,
    );
  }

  return {
    enter: {
      gwBox: enterBlock,
      gwFold: enterBlock,
      gwFoldContent() {
        openFold(this);
      },
    },
    exit: {
      gwBoxOpen(token) {
        const [, , tone, bracketed, spaced] =
          boxOpen.exec(this.sliceSerialize(token)) ?? [];

        const heading = plainText(bracketed ?? spaced ?? "");

        this.tag(
          `<gw-alert static tone="${tone}"${heading ? ` heading="${this.encode(heading)}"` : ""}>`,
        );
        this.setData("slurpOneLineEnding", true);
      },
      gwBox() {
        exitBlock(this, "</gw-alert>");
      },
      gwFoldOpen(token) {
        const [, open, source = ""] =
          foldOpen.exec(this.sliceSerialize(token)) ?? [];

        this.setData("gwFold", {
          open: open !== undefined,
          summary: plainText(source),
        });
        this.setData("slurpOneLineEnding", true);
      },
      gwFoldSummary(token) {
        const pending = this.getData("gwFold");
        const source = foldSummary.exec(this.sliceSerialize(token))?.[1] ?? "";

        if (pending) pending.summary = plainText(source);
        this.setData("slurpOneLineEnding", true);
      },
      gwFold() {
        // Still waiting when there's nothing inside
        openFold(this);
        exitBlock(this, "</gw-expansion>");
      },
    },
  };
};

/** How `renderMarkdownHtml` words what the text leaves out. */
export interface RenderMarkdownOptions {
  /** Heading of a `<details>` with no `<summary>`. Defaults to `"Details"`. */
  readonly detailsLabel?: string;
}

/**
 * Markdown as HTML, with GitHub's extensions, boxes and folds. HTML in the
 * text shows as text, and links with unsafe protocols are dropped, so the
 * result is safe to put in a page even when the text is anyone's.
 *
 * A box is `:::success`, `:::warning`, `:::danger` or `:::info`, with an
 * optional heading, after a space or as `[heading]`, closed by `:::`; it
 * draws as a `static` `gw-alert`. A fold is
 * `<details>` or `<details open>` with a `<summary>`, closed by `</details>`,
 * each on its own line; it draws as `gw-expansion`. The app defines the two
 * elements, such as with `define/gw-alert.js` and `define/gw-expansion.js`.
 */
export const renderMarkdownHtml = (
  markdown: string,
  { detailsLabel = "Details" }: RenderMarkdownOptions = {},
): string =>
  micromark(markdown, {
    extensions: [gfm(), blocks()],
    htmlExtensions: [gfmHtml(), blocksHtml(detailsLabel)],
  });
