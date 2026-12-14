/**
 * Release notes in Groundwork's format, for apps that show what's new after
 * an update: reads a release's notes into its summary, highlights and
 * breaking changes, reads releases from a repository's GitHub releases or
 * its docs site's changelog, works out which ones someone hasn't seen yet,
 * and writes them as terminal text in the 16 ANSI colors. It uses no DOM
 * and no file system, so a page, a server, a TUI and a CLI share it.
 * The format: https://groundwork.timmo.dev/workflow/conventions/release-notes
 *
 * @module
 */
import { Schema } from "effect";
import ansi from "../generated/ansi.json" with { type: "json" };

/** The kinds of change the format's highlights are labeled with. */
export type HighlightKind =
  "new" | "changed" | "fixed" | "removed" | "security";

/** The tone a highlight shows in: its kind's, or neutral for a label of a repository's own. */
export type HighlightTone =
  "neutral" | "accent" | "info" | "success" | "warning" | "danger";

/** Each kind's tone, the same on the web, in a TUI and in a CLI. */
export const highlightTones: Readonly<Record<HighlightKind, HighlightTone>> = {
  new: "accent",
  changed: "info",
  fixed: "success",
  removed: "warning",
  security: "danger",
};

/** One line of a release's highlights. */
export interface Highlight {
  /** The label as written, such as `New`, or a repository's own, such as `Experimental`. */
  readonly label: string;
  /** The kind the label names, or `undefined` for a label of a repository's own. */
  readonly kind: HighlightKind | undefined;
  /** The kind's tone, or `neutral`. */
  readonly tone: HighlightTone;
  /** The text after the label, with links and emphasis taken out and code kept. */
  readonly text: string;
}

/** What a release's notes say, read into the parts an app shows. */
export interface ReleaseNotes {
  /** The version, as its tag or changelog entry names it, such as `0.64.0` or `v2.5.1`. */
  readonly version: string;
  /** When it was published, as an ISO date. */
  readonly date: string | undefined;
  /** Its page: the GitHub release, or the docs site's changelog entry. */
  readonly url: string | undefined;
  /** Whether it's a prerelease, which what's new leaves out. */
  readonly prerelease: boolean;
  /** The first paragraph, as plain text. Empty when the notes open with a heading or a list. */
  readonly summary: string;
  /** The highlights, at most five. */
  readonly highlights: readonly Highlight[];
  /** Each item of the Breaking section, as plain text. */
  readonly breaking: readonly string[];
  /** The rest of the notes as markdown: everything but the summary and the highlights. */
  readonly notes: string;
}

/** What {@link parseReleaseNotes} takes from the release itself rather than its notes. */
export interface ReleaseDetails {
  readonly version: string;
  readonly date?: string | undefined;
  readonly url?: string | undefined;
  readonly prerelease?: boolean | undefined;
}

/** The most highlights a release shows. */
export const maxHighlights = 5;

/** The most characters a highlight's text keeps. */
export const maxHighlightLength = 120;

/** The most characters a summary keeps. */
export const maxSummaryLength = 280;

const highlightKinds = [
  "new",
  "changed",
  "fixed",
  "removed",
  "security",
] as const satisfies readonly HighlightKind[];

const heading = /^(#{1,6})\s+(.*?)\s*#*\s*$/;
const listItem = /^\s{0,3}[-*+]\s+(.*)$/;
const fence = /^\s*(```|~~~)/;

/**
 * Cuts `text` to `length` characters, ending with an ellipsis when it's cut,
 * without splitting a character that takes two, such as an emoji.
 */
const cut = (text: string, length: number) => {
  if (text.length <= length) return text;

  const end = /[\uD800-\uDBFF]/.test(text.charAt(length - 2))
    ? length - 2
    : length - 1;

  return `${text.slice(0, end).trimEnd()}…`;
};

/**
 * Markdown as plain text on one line: links keep their words, images and
 * HTML tags go, emphasis marks go, and code spans stay as written.
 */
const plain = (markdown: string) =>
  markdown
    .split(/(`[^`\n]*`)/)
    .map((part, index) =>
      index % 2 === 1
        ? part
        : part
            .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
            .replace(/\[([^\]]*)\]\([^)]*\)/g, "$1")
            .replace(/<\/?[A-Za-z][\w-]*(?:\s[^<>]*)?\/?>/g, "")
            .replace(/(\*\*|__)(?=\S)(.+?)(?<=\S)\1/g, "$2")
            .replace(/(^|[^\w*])\*(?=\S)(.+?)(?<=\S)\*(?!\w)/g, "$1$2")
            .replace(/~~(?=\S)(.+?)(?<=\S)~~/g, "$1"),
    )
    .join("")
    .replace(/\s+/g, " ")
    .trim();

/** A section's lines, from its heading to the next heading, or `undefined` when the notes have none. */
const section = (lines: readonly string[], names: readonly string[]) => {
  let inFence = false;

  for (const [index, line] of lines.entries()) {
    if (fence.test(line)) inFence = !inFence;

    if (inFence) continue;

    const title = heading.exec(line)?.[2]?.toLowerCase().replace(/:$/, "");

    if (title === undefined || !names.includes(title)) continue;

    // It runs to the next heading, past a `#` line in a code block
    let end = index + 1;
    let fenced = false;

    for (; end < lines.length; end++) {
      const next = lines[end] ?? "";

      if (fence.test(next)) fenced = !fenced;
      else if (!fenced && heading.test(next)) break;
    }

    return { start: index, end };
  }

  return undefined;
};

/** A section's list items, each with its continuation lines joined on, leaving code blocks out. */
const items = (lines: readonly string[]) => {
  const found: string[] = [];
  let fenced = false;

  for (const line of lines) {
    if (fence.test(line)) fenced = !fenced;

    if (fenced || fence.test(line)) continue;

    const item = listItem.exec(line);

    if (item !== null) {
      found.push(item[1] ?? "");
    } else if (found.length > 0 && /^\s+\S/.test(line)) {
      found.push(`${found.pop() ?? ""} ${line.trim()}`);
    }
  }

  return found;
};

/** A highlight from its list item, or `undefined` when it isn't `**Kind:** text`. */
const highlight = (item: string): Highlight | undefined => {
  const match = /^\*\*(.+?)\*\*\s*(.*)$/.exec(item.trim());

  if (match === null) return undefined;

  const label = (match[1] ?? "").trim().replace(/:$/, "").trim();

  const text = cut(
    plain((match[2] ?? "").replace(/^:\s*/, "")),
    maxHighlightLength,
  );

  if (label === "" || text === "") return undefined;

  const kind = highlightKinds.find((name) => name === label.toLowerCase());

  return {
    label,
    kind,
    tone: kind === undefined ? "neutral" : highlightTones[kind],
    text,
  };
};

/**
 * Reads a release's notes in Groundwork's format: the first paragraph as the
 * summary, the `### Highlights` list, the `### Breaking` items, and the rest
 * as markdown. It's lenient, so one release's slip never breaks what's new:
 * a highlight that isn't `**Kind:** text` is left out, text past
 * {@link maxHighlightLength} characters is cut, and highlights past the
 * {@link maxHighlights}th are dropped. Notes without highlights have none,
 * and their summary stands alone.
 */
export const parseReleaseNotes = (
  markdown: string,
  release: ReleaseDetails,
): ReleaseNotes => {
  const lines = markdown
    .replace(/\r\n?/g, "\n")
    .replace(/<!--[\s\S]*?-->/g, "")
    .split("\n");

  // The summary is the first paragraph, as long as nothing comes before it
  const first = lines.findIndex((line) => line.trim() !== "");
  let summaryEnd = first;

  const opensWithText =
    first !== -1 &&
    ![heading, listItem, fence, /^\s*[|>]/].some((pattern) =>
      pattern.test(lines[first] ?? ""),
    );

  if (opensWithText) {
    while (
      summaryEnd < lines.length &&
      (lines[summaryEnd] ?? "").trim() !== "" &&
      !heading.test(lines[summaryEnd] ?? "")
    ) {
      summaryEnd++;
    }
  }

  const highlights = section(lines, ["highlights"]);
  const breaking = section(lines, ["breaking", "breaking changes"]);

  const kept = lines.filter(
    (_, index) =>
      !(opensWithText && index >= first && index < summaryEnd) &&
      !(
        highlights !== undefined &&
        index >= highlights.start &&
        index < highlights.end
      ),
  );

  return {
    version: release.version,
    date: release.date,
    url: release.url,
    prerelease: release.prerelease ?? false,
    summary: opensWithText
      ? cut(plain(lines.slice(first, summaryEnd).join(" ")), maxSummaryLength)
      : "",
    highlights:
      highlights === undefined
        ? []
        : items(lines.slice(highlights.start + 1, highlights.end))
            .flatMap((item) => highlight(item) ?? [])
            .slice(0, maxHighlights),
    breaking:
      breaking === undefined
        ? []
        : items(lines.slice(breaking.start + 1, breaking.end))
            .map(plain)
            .filter((item) => item !== ""),
    notes: kept
      .join("\n")
      .replace(/\n{3,}/g, "\n\n")
      .trim(),
  };
};

interface Version {
  readonly parts: readonly number[];
  readonly pre: readonly string[];
}

/** A whole version, such as `v1.2.0`, `0.10.0-beta.2` or `20261109.0`. */
const versionPattern =
  /^v?(\d+(?:\.\d+)*)(?:-([0-9A-Za-z.-]+))?(?:\+[0-9A-Za-z.-]+)?$/;

/** A version inside a title, such as `1.2.0` in `v1.2.0: Big update`. */
const titleVersion = /v?\d+(?:\.\d+)+(?:-[0-9A-Za-z.-]+)?/;

/** A version's numbers and prerelease tag, or `undefined` when it isn't one. */
const parseVersion = (version: string): Version | undefined => {
  const match = versionPattern.exec(version.trim());

  if (match === null) return undefined;

  return {
    parts: (match[1] ?? "").split(".").map(Number),
    pre: match[2] === undefined ? [] : match[2].split("."),
  };
};

const compareParsed = (a: Version, b: Version) => {
  for (
    let index = 0;
    index < Math.max(a.parts.length, b.parts.length);
    index++
  ) {
    const difference = (a.parts[index] ?? 0) - (b.parts[index] ?? 0);

    if (difference !== 0) return Math.sign(difference);
  }

  // A prerelease comes before its release
  if (a.pre.length === 0 || b.pre.length === 0) {
    return Math.sign(b.pre.length - a.pre.length);
  }

  for (let index = 0; index < Math.max(a.pre.length, b.pre.length); index++) {
    const left = a.pre[index];
    const right = b.pre[index];

    if (left === undefined || right === undefined) {
      return left === undefined ? -1 : 1;
    }

    const leftNumber = /^\d+$/.test(left);
    const rightNumber = /^\d+$/.test(right);

    // As semver orders them: numbers by value and before words, words by ASCII
    const order =
      leftNumber && rightNumber
        ? Math.sign(Number(left) - Number(right))
        : leftNumber !== rightNumber
          ? leftNumber
            ? -1
            : 1
          : Number(left > right) - Number(left < right);

    if (order !== 0) return order;
  }

  return 0;
};

/**
 * Compares two versions part by part as numbers, so `0.10.0` comes after
 * `0.9.1`: negative when `a` is older, positive when it's newer and 0 when
 * they're the same. A leading `v` is ignored, a prerelease such as
 * `1.0.0-beta.2` comes before its release, and a calendar version such as
 * `20261109.0` compares the same way. Anything that isn't a version comes
 * before every version.
 */
export const compareVersions = (a: string, b: string) => {
  const left = parseVersion(a);
  const right = parseVersion(b);

  if (left === undefined || right === undefined) {
    return Number(left !== undefined) - Number(right !== undefined);
  }

  return compareParsed(left, right);
};

/** Whether `version` is a release: numbers only, with no prerelease tag. */
export const isStableVersion = (version: string) =>
  parseVersion(version)?.pre.length === 0;

/** What {@link whatsNew} works from. */
export interface WhatsNewOptions {
  /** The version running now. */
  readonly current: string;
  /** The newest version already shown, or `undefined` before the app has shown any. */
  readonly seen: string | undefined;
  /** The releases to pick from, in any order. */
  readonly releases: readonly ReleaseNotes[];
  /** At most this many, newest first. Defaults to 5. */
  readonly limit?: number;
}

/** What to show after an update, and what to keep as seen. */
export interface WhatsNew {
  /** The releases to show, newest first. Empty when there's nothing new. */
  readonly releases: readonly ReleaseNotes[];
  /** How many more there are past `limit`, for an "and N earlier" link to the changelog. */
  readonly more: number;
  /**
   * The version to keep as seen once `releases` has been shown or
   * dismissed, or straight away when it's empty. `undefined` leaves what's
   * kept alone, such as when the running version's notes couldn't be read,
   * so the next start tries again.
   */
  readonly seen: string | undefined;
}

/**
 * Which releases to show someone after an update: every release newer than
 * the last one they saw, up to the one running, newest first. A first run,
 * with nothing seen yet, shows nothing and keeps the running version, so a
 * new install never opens on a changelog. Prereleases, and a running
 * version that isn't a release such as a development build, show nothing.
 * `seen` only moves forward, to the newest release shown, so notes that
 * couldn't be read yet are tried again next time.
 */
export const whatsNew = ({
  current,
  seen,
  releases,
  limit = 5,
}: WhatsNewOptions): WhatsNew => {
  if (!isStableVersion(current)) {
    return { releases: [], more: 0, seen: undefined };
  }

  if (seen === undefined) return { releases: [], more: 0, seen: current };

  if (compareVersions(current, seen) <= 0) {
    return { releases: [], more: 0, seen: undefined };
  }

  const unseen = releases
    .filter(
      (release) =>
        !release.prerelease &&
        isStableVersion(release.version) &&
        compareVersions(release.version, seen) > 0 &&
        compareVersions(release.version, current) <= 0,
    )
    .toSorted((a, b) => compareVersions(b.version, a.version));

  return {
    releases: unseen.slice(0, limit),
    more: Math.max(0, unseen.length - limit),
    seen: unseen[0]?.version,
  };
};

/** What the readers pass to `fetch` with each request. */
export interface FetchInit {
  readonly headers: Record<string, string>;
  readonly signal?: AbortSignal;
}

/** The part of `fetch` the readers use, so an app can pass its own. */
export type FetchJson = (url: string, init: FetchInit) => Promise<Response>;

/** How {@link githubReleases} and {@link docsReleases} read releases. */
export interface ReadReleasesOptions {
  /** At most this many, newest first. Defaults to 20. */
  readonly limit?: number;
  /** Only releases newer than this version, such as the last one seen. */
  readonly after?: string | undefined;
  /** Prereleases too. Off by default. */
  readonly prereleases?: boolean;
  /** Stops the requests, such as `AbortSignal.timeout(15_000)`. */
  readonly signal?: AbortSignal;
  /** The `fetch` to use, the global one by default. */
  readonly fetch?: FetchJson;
}

/** A repository on GitHub, for {@link githubReleases}. */
export interface GithubRepository {
  readonly owner: string;
  readonly repo: string;
  /** A token, for a private repository or more than 60 requests an hour. */
  readonly token?: string | undefined;
  /** The REST API's address, for GitHub Enterprise Server. Defaults to `https://api.github.com`. */
  readonly baseUrl?: string;
}

const GithubRelease = Schema.Struct({
  tag_name: Schema.String,
  body: Schema.NullOr(Schema.String),
  published_at: Schema.NullOr(Schema.String),
  html_url: Schema.String,
  prerelease: Schema.Boolean,
  draft: Schema.Boolean,
});

const decodeGithubReleases = Schema.decodeUnknownSync(
  Schema.Array(GithubRelease),
);

/** Requests `url`, rejecting on an error status. */
const request = async (
  url: string,
  options: ReadReleasesOptions,
  headers: Record<string, string> = { accept: "application/json" },
): Promise<Response> => {
  const init: FetchInit =
    options.signal === undefined
      ? { headers }
      : { headers, signal: options.signal };

  const response = await (options.fetch ?? fetch)(url, init);

  if (!response.ok) {
    throw new Error(
      `Couldn't read ${url}: ${response.status} ${response.statusText}`,
    );
  }

  return response;
};

/** Whether a release falls inside `options`' `after` and `prereleases`. */
const wanted = (
  version: string,
  prerelease: boolean,
  options: ReadReleasesOptions,
) =>
  (options.prereleases === true || !prerelease) &&
  (options.after === undefined || compareVersions(version, options.after) > 0);

/**
 * A repository's GitHub releases, newest first, with their notes read.
 * Drafts are left out. A public repository needs no token, but GitHub
 * allows 60 requests an hour from one address without one, so read only
 * when there's something to read, such as when the running version is
 * newer than the last one seen. Rejects when GitHub can't be reached or
 * answers with an error.
 */
export const githubReleases = async (
  repository: GithubRepository,
  options: ReadReleasesOptions = {},
): Promise<ReleaseNotes[]> => {
  const limit = options.limit ?? 20;
  const base = repository.baseUrl ?? "https://api.github.com";

  const headers = {
    accept: "application/vnd.github+json",
    "x-github-api-version": "2022-11-28",
  };

  const response = await request(
    `${base}/repos/${repository.owner}/${repository.repo}/releases?per_page=${Math.min(100, Math.max(limit, 1))}`,
    options,
    repository.token === undefined
      ? headers
      : { ...headers, authorization: `Bearer ${repository.token}` },
  );

  return decodeGithubReleases(await response.json())
    .filter(
      (release) =>
        !release.draft && wanted(release.tag_name, release.prerelease, options),
    )
    .slice(0, limit)
    .map((release) =>
      parseReleaseNotes(release.body ?? "", {
        version: release.tag_name,
        date: release.published_at ?? undefined,
        url: release.html_url,
        prerelease: release.prerelease,
      }),
    );
};

const DocsPageIndex = Schema.Struct({
  pages: Schema.Array(
    Schema.Struct({
      contentType: Schema.String,
      json: Schema.String,
      lastModified: Schema.optionalKey(Schema.NullOr(Schema.String)),
      title: Schema.String,
    }),
  ),
});

const DocsPage = Schema.Struct({
  markdown: Schema.String,
  title: Schema.String,
  url: Schema.String,
  lastModified: Schema.optionalKey(Schema.NullOr(Schema.String)),
});

const decodeDocsPageIndex = Schema.decodeUnknownSync(DocsPageIndex);
const decodeDocsPage = Schema.decodeUnknownSync(DocsPage);

/**
 * A changelog page's frontmatter, as flat fields (`changelog.version` for
 * one level of nesting), and its body.
 */
const frontmatter = (markdown: string) => {
  const text = markdown.replace(/\r\n?/g, "\n");
  const match = /^---\n([\s\S]*?)\n---\n?/.exec(text);
  const fields: Record<string, string> = {};

  if (match === null) return { fields, body: text };

  let parent = "";

  for (const line of (match[1] ?? "").split("\n")) {
    const field = /^(\s*)([\w-]+):\s*(.*)$/.exec(line);

    if (field === null) continue;

    const [, indent = "", key = "", value = ""] = field;

    if (indent === "") parent = key;

    fields[indent === "" ? key : `${parent}.${key}`] = value
      .trim()
      .replace(/^(['"])(.*)\1$/, "$2");
  }

  return { fields, body: text.slice(match[0].length) };
};

/**
 * A docs site's changelog entries, newest first, with their notes read, from
 * the JSON every docs-kit site publishes at `/api/docs/pages.json`. It reads
 * releases and `type: changelog` pages alike, so it suits a repository that
 * doesn't cut releases. `site` is the site's address, such as
 * `https://groundwork.timmo.dev`. Rejects when the site can't be reached. A
 * page on another site reads it only where the docs site allows that, so
 * read it from the app's server or a CLI instead.
 */
export const docsReleases = async (
  site: string,
  options: ReadReleasesOptions = {},
): Promise<ReleaseNotes[]> => {
  const origin = (/^https?:\/\//.test(site) ? site : `https://${site}`).replace(
    /\/+$/,
    "",
  );

  const index = decodeDocsPageIndex(
    await (await request(`${origin}/api/docs/pages.json`, options)).json(),
  );

  // The index names each version in its title, so only the pages wanted are read
  const entries = index.pages
    .filter(({ contentType }) => contentType === "changelog")
    .filter(({ title }) => {
      const version = titleVersion.exec(title)?.[0];

      return version === undefined || wanted(version, false, options);
    })
    .toSorted((a, b) =>
      (b.lastModified ?? "").localeCompare(a.lastModified ?? ""),
    )
    .slice(0, options.limit ?? 20);

  const releases = await Promise.all(
    entries.map(async (entry) => {
      const page = decodeDocsPage(
        await (await request(entry.json, options)).json(),
      );

      const { fields, body } = frontmatter(page.markdown);
      const category = fields["changelog.category"];

      return {
        draft: category === "Draft",
        notes: parseReleaseNotes(body, {
          version:
            fields["changelog.version"] ||
            titleVersion.exec(page.title)?.[0] ||
            page.title,
          date:
            fields.date ||
            fields["changelog.date"] ||
            page.lastModified ||
            undefined,
          url: page.url,
          prerelease: category === "Prerelease",
        }),
      };
    }),
  );

  return releases
    .filter(
      ({ draft, notes }) =>
        !draft && wanted(notes.version, notes.prerelease, options),
    )
    .map(({ notes }) => notes)
    .toSorted((a, b) => compareVersions(b.version, a.version));
};

type AnsiRole = keyof typeof ansi.roles;

/** Wraps `text` in an ANSI role's color when `color` is on. */
const paint = (text: string, role: AnsiRole, color: boolean) => {
  const spec: { readonly index: number | null; readonly bold?: boolean } =
    ansi.roles[role];

  if (!color || text === "") return text;

  const codes = [
    ...(spec.bold === true ? [1] : []),
    ...(spec.index === null
      ? []
      : [spec.index < 8 ? 30 + spec.index : 82 + spec.index]),
  ];

  return codes.length === 0
    ? text
    : `\u001B[${codes.join(";")}m${text}\u001B[0m`;
};

const toneRoles: Readonly<Record<HighlightTone, AnsiRole>> = {
  neutral: "text-secondary",
  accent: "accent",
  info: "info",
  success: "success",
  warning: "warning",
  danger: "danger",
};

/** What a terminal shows two columns wide: CJK, Hangul, full-width forms and emoji. */
const wide =
  /[ᄀ-ᅟ⺀-〾ぁ-㏿㐀-䶿一-鿿ꀀ-꓏가-힣豈-﫿︰-﹏＀-｠￠-￦\u{1F300}-\u{1F64F}\u{1F900}-\u{1F9FF}\u{20000}-\u{3FFFD}]/u;

const graphemes = new Intl.Segmenter(undefined, { granularity: "grapheme" });

/**
 * The terminal columns `text` takes: one for each character as people see
 * it, such as a letter with its accent, and two for a wide one.
 */
const columns = (text: string) => {
  let total = 0;

  for (const { segment } of graphemes.segment(text)) {
    total += wide.test(segment) ? 2 : 1;
  }

  return total;
};

/**
 * Breaks `text` into lines of at most `width` terminal columns, the first
 * after `first` and the rest after `indent`. `first` can hold color codes,
 * so its visible width is passed apart.
 */
const wrap = (
  text: string,
  width: number,
  indent = "",
  first = indent,
  firstWidth = columns(first),
) => {
  const lines: string[] = [];
  let line = first;
  let used = firstWidth;
  let start = firstWidth;

  for (const word of text.split(/\s+/).filter((part) => part !== "")) {
    if (used > start && used + 1 + columns(word) > width) {
      lines.push(line);
      line = `${indent}${word}`;
      used = columns(indent) + columns(word);
      start = columns(indent);
    } else {
      line = used > start ? `${line} ${word}` : `${line}${word}`;
      used += (used > start ? 1 : 0) + columns(word);
    }
  }

  return [...lines, line].join("\n");
};

/** How {@link formatReleaseNotes} writes releases for a terminal. */
export interface FormatReleaseNotesOptions {
  /**
   * Colors from the terminal's 16 ANSI colors. Off by default; turn it on
   * only on a terminal without `NO_COLOR`.
   */
  readonly color?: boolean;
  /** The widest a line gets. Defaults to 80. */
  readonly width?: number;
  /** Each release's notes too, after its highlights. */
  readonly full?: boolean;
  /** How dates read, such as `en-GB`. Defaults to the system's. */
  readonly locale?: string;
  /** The words it shows, for a CLI in another language. */
  readonly labels?: {
    /** Above a release's breaking changes. Defaults to `Breaking`. */
    readonly breaking?: string;
    /** Before each release's link. Defaults to `Notes`. */
    readonly notes?: string;
  };
}

/** The notes' markdown for a terminal: headings strong, list items as bullets and paragraphs wrapped. */
const terminalNotes = (markdown: string, width: number, color: boolean) => {
  const blocks: string[] = [];
  let paragraph: string[] = [];
  let code: string[] | undefined;

  const flush = () => {
    if (paragraph.length > 0) {
      blocks.push(wrap(plain(paragraph.join(" ")), width, "  "));
    }

    paragraph = [];
  };

  for (const line of markdown.split("\n")) {
    if (fence.test(line)) {
      if (code === undefined) {
        flush();
        code = [];
      } else {
        blocks.push(code.map((text) => `    ${text}`).join("\n"));
        code = undefined;
      }

      continue;
    }

    if (code !== undefined) {
      code.push(line);
      continue;
    }

    const title = heading.exec(line)?.[2];
    const item = listItem.exec(line)?.[1];

    if (title !== undefined) {
      flush();
      blocks.push(`  ${paint(plain(title), "text-strong", color)}`);
    } else if (item !== undefined) {
      flush();
      blocks.push(wrap(plain(item), width, "    ", "  • "));
    } else if (line.trim() === "") {
      flush();
    } else if (/^\s+\S/.test(line) && paragraph.length === 0) {
      // A list item's continuation, joined onto it
      const last = blocks.pop() ?? "";

      blocks.push(`${last}\n${wrap(plain(line), width, "    ")}`);
    } else {
      paragraph.push(line);
    }
  }

  flush();

  return blocks.join("\n\n");
};

/**
 * Releases as terminal text: each one's version and date, its summary, its
 * highlights with their labels in their kind's color, its breaking changes,
 * its notes with `full`, and its link. It's plain text unless `color` is
 * on, so pass `color: process.stdout.isTTY && !process.env.NO_COLOR`.
 */
export const formatReleaseNotes = (
  releases: readonly ReleaseNotes[],
  options: FormatReleaseNotesOptions = {},
) => {
  const color = options.color ?? false;
  const width = options.width ?? 80;

  const dates = new Intl.DateTimeFormat(options.locale, {
    dateStyle: "medium",
  });

  return releases
    .map((release) => {
      const date =
        release.date === undefined || Number.isNaN(Date.parse(release.date))
          ? ""
          : `  ${paint(dates.format(new Date(release.date)), "text-secondary", color)}`;

      const labelWidth = Math.max(
        0,
        ...release.highlights.map((item) => columns(item.label)),
      );

      const full = options.full === true && release.notes !== "";

      return [
        `${paint(release.version, "text-strong", color)}${date}`,
        release.summary === "" ? "" : wrap(release.summary, width),
        release.highlights
          .map((item) =>
            wrap(
              item.text,
              width,
              " ".repeat(labelWidth + 4),
              `  ${paint(item.label, toneRoles[item.tone], color)}${" ".repeat(labelWidth - columns(item.label) + 2)}`,
              labelWidth + 4,
            ),
          )
          .join("\n"),
        // The full notes hold the Breaking section already
        release.breaking.length === 0 || full
          ? ""
          : [
              `  ${paint(options.labels?.breaking ?? "Breaking", "warning", color)}`,
              ...release.breaking.map((item) =>
                wrap(item, width, "    ", "  • "),
              ),
            ].join("\n"),
        full ? terminalNotes(release.notes, width, color) : "",
        release.url === undefined
          ? ""
          : `${options.labels?.notes ?? "Notes"}: ${paint(release.url, "text-secondary", color)}`,
      ]
        .filter((part) => part !== "")
        .join("\n\n");
    })
    .join("\n\n\n");
};
