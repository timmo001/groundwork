/**
 * What `gw-diff` works out about each file around the library: its part of
 * the patch, what kind of change it is, whether it starts folded and which
 * lines the diff holds.
 *
 * @module
 */
import type { LibraryFile, LibrarySide } from "./diffs.js";

export interface DiffFile {
  readonly path: string;
  /** Where it was, when it was renamed. */
  readonly oldPath?: string | undefined;
  readonly status: "changed" | "new" | "deleted" | "renamed";
  readonly additions: number;
  readonly deletions: number;
  readonly binary: boolean;
}

/** `old` is the file before the change and `new` the file after it. */
export type DiffSide = "old" | "new";

/** A line in the rows of one file, as they read down one column. */
export interface DiffRow {
  readonly side: LibrarySide;
  readonly line: number;
}

/** Each file's part of a git or plain unified patch. */
export const splitPatch = (patch: string) => {
  const git = /^diff --git /m.test(patch);

  return patch
    .split(git ? /^(?=diff --git )/m : /^(?=--- [^\n]*\n\+\+\+ )/m)
    .filter((chunk) => chunk.startsWith(git ? "diff --git " : "--- "));
};

const statuses = new Map<string, DiffFile["status"]>([
  ["new", "new"],
  ["deleted", "deleted"],
  ["rename-pure", "renamed"],
  ["rename-changed", "renamed"],
]);

export const describeFile = (chunk: string, meta: LibraryFile): DiffFile => {
  // A plain patch keeps git's a/ and b/ in its paths, unlike git's own
  const plain =
    !chunk.startsWith("diff --git ") && /^(?:--- a\/|\+\+\+ b\/)/m.test(chunk);

  const bare = (path: string) => (plain ? path.replace(/^[ab]\//, "") : path);
  const path = bare(meta.name);

  const oldPath = meta.prevName === undefined ? undefined : bare(meta.prevName);

  return {
    path,
    oldPath: oldPath === path ? undefined : oldPath,
    status: statuses.get(meta.type) ?? "changed",
    additions: meta.hunks.reduce((sum, hunk) => sum + hunk.additionLines, 0),
    deletions: meta.hunks.reduce((sum, hunk) => sum + hunk.deletionLines, 0),
    binary: /^(?:Binary files .* differ|GIT binary patch)$/m.test(chunk),
  };
};

/** The old and new mode of a file whose mode changed. */
export const modeChange = (chunk: string) => {
  const [, from, to] = /^old mode (\d+)\r?\nnew mode (\d+)/m.exec(chunk) ?? [];

  return from === undefined || to === undefined ? undefined : { from, to };
};

const lockfile =
  /(?:^|\/)(?:package-lock\.json|npm-shrinkwrap\.json|yarn\.lock|pnpm-lock\.yaml|bun\.lockb?|deno\.lock|Cargo\.lock|poetry\.lock|uv\.lock|Pipfile\.lock|Gemfile\.lock|composer\.lock|go\.sum|flake\.lock|mise\.lock|Podfile\.lock|pubspec\.lock|packages\.lock\.json|gradle\.lockfile)$/;

const generatedPath =
  /(?:^|\/)(?:dist|generated|__snapshots__)\/|\.(?:gen|generated)\.[^/]+$|\.min\.(?:js|css)$|\.snap$|\.g\.dart$|_pb2\.py$|\.pb\.go$/;

// The markers generators write into a file, as a changed or unchanged line
const generatedMarker = /^[ +].{0,80}(?:@generated\b|DO NOT EDIT)/m;

/** Why a file starts folded, if it does. */
export const foldKind = (file: DiffFile, chunk: string, lines: number) => {
  if (lockfile.test(file.path)) return "lockfile";

  if (generatedPath.test(file.path) || generatedMarker.test(chunk)) {
    return "generated";
  }

  return lines > 0 && file.additions + file.deletions > lines
    ? "large"
    : undefined;
};

/** Whether a line is in one of the file's hunks, so the library draws it. */
export const holdsLine = (meta: LibraryFile, side: DiffSide, line: number) =>
  meta.hunks.some((hunk) => {
    const start = side === "old" ? hunk.deletionStart : hunk.additionStart;
    const count = side === "old" ? hunk.deletionCount : hunk.additionCount;

    return line >= start && line < start + count;
  });

/** Every line of the hunks, in the order one column shows them. */
export const rowsOf = (meta: LibraryFile) => {
  const rows: DiffRow[] = [];

  for (const hunk of meta.hunks) {
    let old = hunk.deletionStart;
    let next = hunk.additionStart;

    for (const part of hunk.hunkContent) {
      if (part.type === "context") {
        for (let i = 0; i < part.lines; i++) {
          rows.push({ side: "additions", line: next++ });
          old++;
        }
      } else {
        for (let i = 0; i < part.deletions; i++) {
          rows.push({ side: "deletions", line: old++ });
        }

        for (let i = 0; i < part.additions; i++) {
          rows.push({ side: "additions", line: next++ });
        }
      }
    }
  }

  return rows;
};
