/**
 * The part of `@pierre/diffs` that `gw-diff` uses, and where it's loaded
 * from. The package is an optional peer, so these types are written out here
 * rather than imported from it: an app without it still type-checks and
 * builds. Any build with the same API works, such as a fork with more in it.
 *
 * @module
 */

/** A file's side of a diff, as the library names it. */
export type LibrarySide = "additions" | "deletions";

export interface LibraryHunk {
  readonly additionStart: number;
  readonly additionCount: number;
  readonly additionLines: number;
  readonly deletionStart: number;
  readonly deletionCount: number;
  readonly deletionLines: number;
  readonly hunkContent: readonly (
    | { readonly type: "context"; readonly lines: number }
    | {
        readonly type: "change";
        readonly additions: number;
        readonly deletions: number;
      }
  )[];
}

/** One file as the library reads it from a patch. */
export interface LibraryFile {
  readonly name: string;
  readonly prevName?: string;
  readonly type: string;
  readonly mode?: string;
  readonly prevMode?: string;
  readonly hunks: readonly LibraryHunk[];
  /** Whether it holds the patch's lines alone, not the file's whole text. */
  readonly isPartial: boolean;
  readonly additionLines: readonly string[];
  readonly deletionLines: readonly string[];
}

export interface LibraryRange {
  readonly start: number;
  readonly side?: LibrarySide;
  readonly end: number;
  readonly endSide?: LibrarySide;
}

export interface LibraryAnnotation {
  readonly side: LibrarySide;
  readonly lineNumber: number;
  readonly metadata: string;
}

/** How the library draws a file. */
export interface LibraryOptions {
  readonly theme: string;
  readonly themeType: "system";
  readonly diffStyle: "unified" | "split";
  readonly diffIndicators: "classic";
  readonly lineDiffType: "word-alt";
  readonly hunkSeparators: "line-info";
  readonly overflow: "wrap" | "scroll";
  readonly disableFileHeader: boolean;
  readonly enableLineSelection: true;
  readonly lineHoverHighlight: "number";
  readonly unsafeCSS: string;
  readonly onLineSelectionEnd: (range: LibraryRange | null) => void;
  readonly renderAnnotation: (annotation: LibraryAnnotation) => HTMLElement;
  /** Runs after each time the file is drawn, as when a gap opens. */
  readonly onPostRender: () => void;
  readonly loadDiffFiles?: () => Promise<LibraryBothContents>;
}

export interface LibraryBothContents {
  oldFile: LibraryContents;
  newFile: LibraryContents;
}

export interface LibraryContents {
  name: string;
  contents: string;
  cacheKey: string;
}

/** The sizes the library estimates with before it measures. */
export interface LibraryMetrics {
  readonly hunkLineCount: number;
  readonly lineHeight: number;
  readonly diffHeaderHeight: number;
  readonly spacing: number;
}

export interface LibraryInstance<File extends LibraryFile> {
  render(props: {
    // Read from `processFile` alone: here it's optional in the library, which
    // would make `File` possibly undefined
    fileDiff: NoInfer<File>;
    fileContainer: HTMLElement;
    lineAnnotations: LibraryAnnotation[];
    forceRender: boolean;
  }): boolean;
  setOptions(options: LibraryOptions): void;
  setSelectedLines(range: LibraryRange | null): void;
  getLineIndex(
    line: number,
    side?: LibrarySide,
  ): readonly [number, number] | undefined;
  /** Whether a line is hidden in a gap that hasn't been opened. */
  isLineInCollapsedContext(line: number, side?: LibrarySide): boolean;
  cleanUp(): void;
}

export interface LibraryVirtualizer {
  setup(root: HTMLElement | Document, content?: Element): void;
  cleanUp(): void;
}

/** The module, as `import("@pierre/diffs")` gives it. */
export interface Diffs<
  Virtualizer extends LibraryVirtualizer,
  File extends LibraryFile,
> {
  processFile(
    patch: string,
    options: {
      cacheKey: string;
      isGitDiff: boolean;
      throwOnError: boolean;
      oldFile?: LibraryContents;
      newFile?: LibraryContents;
    },
  ): File | undefined;
  registerCustomCSSVariableTheme(
    name: string,
    defaults: Record<string, string>,
  ): void;
  readonly Virtualizer: new () => Virtualizer;
  readonly VirtualizedFileDiff: new (
    options: LibraryOptions,
    virtualizer: Virtualizer,
    metrics: LibraryMetrics,
  ) => LibraryInstance<File>;
}

/** Loads the library, as `() => import("@pierre/diffs")` does. */
export type DiffsLoader<
  Virtualizer extends LibraryVirtualizer,
  File extends LibraryFile,
> = () => Promise<Diffs<Virtualizer, File>>;

/** One file drawn into its container. */
export interface FileView {
  readonly draw: (
    container: HTMLElement,
    annotations: LibraryAnnotation[],
  ) => void;
  readonly setOptions: (options: LibraryOptions) => void;
  readonly select: (range: LibraryRange | null) => void;
  /** Where a line sits among the rows, in one column. */
  readonly row: (line: number, side: LibrarySide) => number | undefined;
  readonly collapsed: (line: number, side: LibrarySide) => boolean;
  readonly close: () => void;
}

/** One file read from its part of the patch. */
export interface ParsedFile {
  readonly meta: LibraryFile;
  readonly view: (options: LibraryOptions, metrics: LibraryMetrics) => FileView;
}

/** One scroll container's worth of files, drawn only near the screen. */
export interface Scroller {
  /** Reads a file's part of the patch, and throws when it can't be read. */
  readonly parse: (
    chunk: string,
    cacheKey: string,
    contents?: LibraryBothContents,
  ) => ParsedFile | undefined;
  readonly close: () => void;
}

/** A loaded library, with its own types kept inside. */
export interface Viewer {
  /** Registers the colors, once for each build of the library, and starts. */
  readonly open: (
    root: HTMLElement | Document,
    theme: string,
    colors: Record<string, string>,
  ) => Scroller;
}

// Keyed by the library's own registry function, one for each build of it
const registered = new WeakSet();

const viewer = <
  Virtualizer extends LibraryVirtualizer,
  File extends LibraryFile,
>(
  diffs: Diffs<Virtualizer, File>,
): Viewer => ({
  open: (root, theme, colors) => {
    if (!registered.has(diffs.Virtualizer)) {
      diffs.registerCustomCSSVariableTheme(theme, colors);
      registered.add(diffs.Virtualizer);
    }

    const virtualizer = new diffs.Virtualizer();

    virtualizer.setup(root);

    return {
      parse: (chunk, cacheKey, contents) => {
        const file = diffs.processFile(chunk, {
          cacheKey,
          isGitDiff: chunk.startsWith("diff --git "),
          throwOnError: true,
          ...contents,
        });

        if (file === undefined) return undefined;

        return {
          meta: file,
          view: (options, metrics) => {
            const instance = new diffs.VirtualizedFileDiff(
              options,
              virtualizer,
              metrics,
            );

            return {
              draw: (container, annotations) => {
                instance.render({
                  fileDiff: file,
                  fileContainer: container,
                  lineAnnotations: annotations,
                  forceRender: true,
                });
              },
              setOptions: (next) => instance.setOptions(next),
              select: (range) => instance.setSelectedLines(range),
              row: (line, side) => instance.getLineIndex(line, side)?.[0],
              collapsed: (line, side) =>
                instance.isLineInCollapsedContext(line, side),
              close: () => instance.cleanUp(),
            };
          },
        };
      },
      close: () => virtualizer.cleanUp(),
    };
  },
});

let load: (() => Promise<Viewer>) | undefined;

/** Components that found no library, drawn again once a loader is set. */
export const waitingForDiffs = new Set<{
  requestUpdate: (name: string) => void;
}>();

/**
 * Where `gw-diff` loads `@pierre/diffs` from. An app that installs the
 * optional package passes its own import, so only its bundle names it and an
 * app without it builds unchanged. It's called when a diff is first drawn,
 * and what it loads is kept; one that fails is called again at the next draw.
 * Diffs already on the page that found no library draw again.
 *
 * ```ts
 * setDiffsLoader(() => import("@pierre/diffs"));
 * ```
 */
export const setDiffsLoader = <
  Virtualizer extends LibraryVirtualizer,
  File extends LibraryFile,
>(
  loader: DiffsLoader<Virtualizer, File>,
) => {
  let loading: Promise<Viewer> | undefined;

  load = () => {
    if (loading === undefined) {
      loading = loader().then(viewer);
      // One that fails is let go, so the next draw calls the loader again
      loading.catch(() => {
        loading = undefined;
      });
    }

    return loading;
  };

  for (const diff of waitingForDiffs) diff.requestUpdate("patch");

  waitingForDiffs.clear();
};

/** The library, or `undefined` straight away when there's no loader yet. */
export const loadDiffs = () => load?.();
