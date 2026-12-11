/**
 * Tests reading release notes in Groundwork's format, leniently, comparing
 * versions, picking what's new after an update, reading releases from
 * GitHub and a docs site through a fake fetch, and the terminal text.
 *
 * @module
 */
import { expect, test } from "bun:test";
import {
  compareVersions,
  docsReleases,
  formatReleaseNotes,
  githubReleases,
  parseReleaseNotes,
  whatsNew,
  type FetchJson,
  type ReleaseNotes,
} from "./changelog.ts";

const notes = `Overlays and pickers fit a phone better, and the back gesture closes them.

### Highlights

- **New:** Android's back gesture closes popovers, dialogs and sheets
- **Changed**: Pickers no longer pop up a [phone's](https://example.com) keyboard
- **Fixed:** The app bar no longer widens a narrow page
- Not a highlight
- **Experimental:** \`Promise<void>\` returns from \`close\`

### Back closes overlays

An open popover now closes on Android's back gesture.

### Breaking

- The \`--port\` flag is now \`--listen\`.
`;

test("reads the summary, highlights, breaking changes and the rest", () => {
  const release = parseReleaseNotes(notes, { version: "0.64.0" });

  expect(release.summary).toBe(
    "Overlays and pickers fit a phone better, and the back gesture closes them.",
  );

  expect(release.highlights).toEqual([
    {
      label: "New",
      kind: "new",
      tone: "accent",
      text: "Android's back gesture closes popovers, dialogs and sheets",
    },
    {
      label: "Changed",
      kind: "changed",
      tone: "info",
      text: "Pickers no longer pop up a phone's keyboard",
    },
    {
      label: "Fixed",
      kind: "fixed",
      tone: "success",
      text: "The app bar no longer widens a narrow page",
    },
    {
      label: "Experimental",
      kind: undefined,
      tone: "neutral",
      text: "`Promise<void>` returns from `close`",
    },
  ]);

  expect(release.breaking).toEqual(["The `--port` flag is now `--listen`."]);
  expect(release.notes).toStartWith("### Back closes overlays");
  expect(release.notes).toContain("### Breaking");
  expect(release.notes).not.toContain("Highlights");
});

test("keeps five highlights, cuts long ones, and reads notes without any", () => {
  const many = parseReleaseNotes(
    `### Highlights\n\n${Array.from({ length: 7 }, (_, index) => `- **New:** ${index === 0 ? "x".repeat(200) : `Thing ${index}`}`).join("\n")}`,
    { version: "1.0.0" },
  );

  expect(many.summary).toBe("");
  expect(many.highlights).toHaveLength(5);
  expect(many.highlights[0]?.text).toHaveLength(120);
  expect(many.highlights[0]?.text).toEndWith("…");

  const plain = parseReleaseNotes("Fixes a crash.\n\n- **ui**: a fix\n", {
    version: "1.0.1",
  });

  expect(plain.summary).toBe("Fixes a crash.");
  expect(plain.highlights).toEqual([]);
  expect(plain.notes).toBe("- **ui**: a fix");
});

test("compares versions as numbers, prereleases first", () => {
  expect(compareVersions("0.10.0", "0.9.1")).toBe(1);
  expect(compareVersions("v2.5.1", "2.5.1")).toBe(0);
  expect(compareVersions("1.0.0-beta.2", "1.0.0-beta.10")).toBe(-1);
  expect(compareVersions("1.0.0-beta.10", "1.0.0")).toBe(-1);
  expect(compareVersions("20261109.0", "20261108.3")).toBe(1);
  expect(compareVersions("nightly", "0.1.0")).toBe(-1);
});

const release = (version: string, prerelease = false): ReleaseNotes =>
  parseReleaseNotes(`Release ${version}.`, { version, prerelease });

test("shows nothing on a first run and keeps the running version", () => {
  expect(
    whatsNew({
      current: "1.2.0",
      seen: undefined,
      releases: [release("1.2.0")],
    }),
  ).toEqual({ releases: [], more: 0, seen: "1.2.0" });
});

test("shows every release since the last one seen, newest first", () => {
  const releases = ["1.0.0", "1.1.0", "1.2.0", "1.3.0", "1.3.0-rc.1"].map(
    (version) => release(version, version.includes("-")),
  );

  const shown = whatsNew({
    current: "1.2.0",
    seen: "1.0.0",
    releases,
    limit: 1,
  });

  expect(shown.releases.map(({ version }) => version)).toEqual(["1.2.0"]);
  expect(shown.more).toBe(1);
  expect(shown.seen).toBe("1.2.0");
});

test("leaves seen alone when nothing's newer or the notes are missing", () => {
  expect(
    whatsNew({ current: "1.2.0", seen: "1.2.0", releases: [release("1.2.0")] })
      .seen,
  ).toBeUndefined();

  // The running version's notes weren't read, so the next start tries again
  const partial = whatsNew({
    current: "1.3.0",
    seen: "1.1.0",
    releases: [release("1.2.0")],
  });

  expect(partial.releases.map(({ version }) => version)).toEqual(["1.2.0"]);
  expect(partial.seen).toBe("1.2.0");

  expect(
    whatsNew({ current: "2.0.0-dev", seen: "1.0.0", releases: [] }).seen,
  ).toBeUndefined();
});

/** A fetch that answers each URL with its JSON, and 404 for anything else. */
const fakeFetch =
  (answers: ReadonlyMap<string, object>): FetchJson =>
  async (url) => {
    const answer = answers.get(url);

    return answer === undefined
      ? new Response("Not found", { status: 404, statusText: "Not Found" })
      : Response.json(answer);
  };

test("reads GitHub releases, leaving out drafts and prereleases", async () => {
  const github = new Map<string, object>();

  github.set(
    "https://api.github.com/repos/timmo001/example/releases?per_page=20",
    [
      {
        tag_name: "0.3.0",
        body: null,
        published_at: null,
        html_url: "u3",
        prerelease: false,
        draft: true,
      },
      {
        tag_name: "0.2.0-rc.1",
        body: "",
        published_at: null,
        html_url: "u2",
        prerelease: true,
        draft: false,
      },
      {
        tag_name: "0.1.0",
        body: notes,
        published_at: "2026-12-09T19:35:30Z",
        html_url: "u1",
        prerelease: false,
        draft: false,
      },
    ],
  );

  const releases = await githubReleases(
    { owner: "timmo001", repo: "example" },
    { fetch: fakeFetch(github) },
  );

  expect(releases.map(({ version }) => version)).toEqual(["0.1.0"]);
  expect(releases[0]?.highlights).toHaveLength(4);
  expect(releases[0]?.url).toBe("u1");
});

test("reads a docs site's changelog pages, newer than a version", async () => {
  const site = "https://docs.example.dev";

  const page = (version: string) => ({
    contentType: "changelog",
    json: `${site}/api/docs/pages/changelog/${version.replaceAll(".", "-")}.json`,
    lastModified: `2026-12-0${version.at(-1)}T00:00:00Z`,
    title: version,
    markdown: `---\nchangelog:\n  category: Release\n  version: ${version}\ndate: '2026-12-0${version.at(-1)}'\ntitle: ${version}\ntype: changelog\n---\n${notes}`,
    url: `${site}/changelog/${version.replaceAll(".", "-")}`,
  });

  const pages = [page("0.1.1"), page("0.1.2")];
  const docs = new Map<string, object>();

  docs.set(`${site}/api/docs/pages.json`, {
    pages: [
      {
        contentType: "doc",
        json: `${site}/api/docs/pages/index.json`,
        title: "Home",
      },
      ...pages,
    ],
  });

  for (const entry of pages) docs.set(entry.json, entry);

  const releases = await docsReleases("docs.example.dev", {
    fetch: fakeFetch(docs),
    after: "0.1.1",
  });

  expect(releases.map(({ version }) => version)).toEqual(["0.1.2"]);
  expect(releases[0]?.date).toBe("2026-12-02");
  expect(releases[0]?.summary).toStartWith("Overlays and pickers");
});

test("writes releases as terminal text, colored only when asked", () => {
  const release = parseReleaseNotes(notes, {
    version: "0.64.0",
    url: "https://groundwork.timmo.dev/changelog/0-64-0",
  });

  const text = formatReleaseNotes([release], { width: 60 });

  expect(text).toStartWith("0.64.0\n\nOverlays and pickers fit a phone better");
  expect(text).toContain(
    "  New           Android's back gesture closes popovers",
  );
  expect(text).toContain(
    "  Breaking\n  • The `--port` flag is now `--listen`.",
  );
  expect(text).toEndWith(
    "Notes: https://groundwork.timmo.dev/changelog/0-64-0",
  );
  expect(text).not.toContain("\u001B[");
  expect(text.split("\n").every((line) => line.length <= 60)).toBe(true);

  expect(formatReleaseNotes([release], { color: true })).toContain(
    "\u001B[36mNew\u001B[0m",
  );
});
