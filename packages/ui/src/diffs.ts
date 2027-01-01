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

export interface LibraryInstance {
  render(props: {
    fileDiff: LibraryFile;
    fileContainer: HTMLElement;
    lineAnnotations?: LibraryAnnotation[];
    forceRender?: boolean;
  }): boolean;
  setOptions(options: object): void;
  setLineAnnotations(annotations: LibraryAnnotation[]): void;
  setSelectedLines(range: LibraryRange | null): void;
  getLineIndex(
    line: number,
    side?: LibrarySide,
  ): readonly [number, number] | undefined;
  rerender(): void;
  cleanUp(): void;
}

export interface LibraryVirtualizer {
  setup(root: HTMLElement | Document, content?: Element): void;
  cleanUp(): void;
}

/** The module, as `import("@pierre/diffs")` gives it. */
export interface Diffs {
  readonly processFile: (
    patch: string,
    options: {
      cacheKey: string;
      isGitDiff: boolean;
      throwOnError: boolean;
    },
  ) => LibraryFile | undefined;
  readonly registerCustomCSSVariableTheme: (
    name: string,
    defaults: Record<string, string>,
  ) => void;
  readonly Virtualizer: new () => LibraryVirtualizer;
  readonly VirtualizedFileDiff: new (
    // The library's own option and metric types, which only it can check
    options: never,
    virtualizer: never,
    metrics?: never,
  ) => unknown;
}

/** Loads the library, as `() => import("@pierre/diffs")` does. */
export type DiffsLoader = () => Promise<Diffs>;

let diffsLoader: DiffsLoader | undefined;

/** Components that found no library, drawn again once a loader is set. */
export const waitingForDiffs = new Set<{
  requestUpdate: (name: string) => void;
}>();

/**
 * Where `gw-diff` loads `@pierre/diffs` from. An app that installs the
 * optional package passes its own import, so only its bundle names it and an
 * app without it builds unchanged. It's called when a diff is first drawn.
 * Diffs already on the page that found no library draw again.
 *
 * ```ts
 * setDiffsLoader(() => import("@pierre/diffs"));
 * ```
 */
export const setDiffsLoader = (loader: DiffsLoader) => {
  diffsLoader = loader;

  for (const diff of waitingForDiffs) diff.requestUpdate("patch");

  waitingForDiffs.clear();
};

/** The library, or `undefined` straight away when there's no loader yet. */
export const loadDiffs = () => diffsLoader?.();
