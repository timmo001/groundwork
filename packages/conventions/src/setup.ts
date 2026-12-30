/**
 * The checks behind `conventions setup`: what a repository checkout is
 * missing from the Setup page, read from its files, each finding linked to
 * the step that covers it. The `asking` check, off until the person switches
 * it on, finds rules about asking in a repository's agent files. The
 * `marketplace` check reads the README of a repository in Home Assistant's
 * Marketplace.
 *
 * @module
 */
import { Effect, FileSystem, Path } from "effect";
import type { Manifest } from "./resolve.ts";
import type { SetupCheck } from "./schema.ts";

const setupPage = "https://groundwork.timmo.dev/setup";

/** One thing a repository is missing, and the Setup step that covers it. */
export interface Finding {
  readonly check: SetupCheck;
  readonly missing: string;
  readonly step: string;
}

/** A check the repository's conventions file skips, and why. */
export interface Skipped {
  readonly check: SetupCheck;
  readonly reason: string;
}

/** A repository checkout, what it's missing and what it skips. */
export interface SetupReport {
  readonly directory: string;
  readonly repo: string;
  readonly findings: readonly Finding[];
  readonly skipped: readonly Skipped[];
}

const finding = (
  check: SetupCheck,
  missing: string,
  anchor: string,
): Finding => ({
  check,
  missing,
  step: `${setupPage}#${anchor}`,
});

/** The `owner/name` the checkout's origin points at, or `undefined`. */
const originOf = (gitConfig: string) => {
  const section = gitConfig
    .split(/^\[/m)
    .find((part) => part.startsWith('remote "origin"'));

  const match = section?.match(
    /url\s*=\s*\S*github\.com[:/]([\w.-]+\/[\w.-]+?)(?:\.git)?\s*$/m,
  );

  return match?.[1];
};

const renovateFiles = [
  "renovate.json",
  "renovate.json5",
  ".github/renovate.json",
  ".github/renovate.json5",
  ".renovaterc",
  ".renovaterc.json",
];

const prettierFiles = [
  ".prettierrc",
  ".prettierrc.json",
  ".prettierrc.yaml",
  ".prettierrc.yml",
  "prettier.config.js",
  "prettier.config.mjs",
  "prettier.config.ts",
];

/** Words for sending a change out, which most rules must mention to count. */
const shipping = /\b(commit|push|releas|tag\b)/i;

/**
 * The wordings that make a sentence a repository's own rule about asking.
 * `about` is what the sentence must also mention, so a rule about hardware, a
 * design or an app's own approvals is left alone. Missing a clever wording is
 * better than a false alarm.
 */
const askingRules: readonly {
  readonly rule: RegExp;
  readonly about?: RegExp;
}[] = [
  // "No go-ahead needed"
  { rule: /\bgo-ahead\b/i },
  // "Release it without asking", "push without waiting for confirmation"
  {
    rule: /\b(without|rather than) (asking|being asked|waiting for (confirmation|approval))\b(?! (for|about)\b)/i,
    about: /\b(commit|push|releas|tag\b|chang)/i,
  },
  // "Commit only when asked", "never push unless you're told to"
  {
    rule: /\b(unless|until|only (when|if|once|after|on)|only\b[^;]{0,120}\bwhen|(never|not)\b[^;]{0,120}\bwithout)\b[^;,]{0,120}?\b(asked|asks|requested|request|told (you )?to)\b(?! (do )?otherwise)/i,
    about: shipping,
  },
  // "Releases wait for the user to ask"
  {
    rule: /\bwaits? (for|until)\b[^;]{0,120}\b(to ask|approv\w*|go-ahead|sign-off)\b/i,
    about: shipping,
  },
  // "A release needs approval", "each push requires authorization"
  {
    rule: /\b(needs?|requires?)\b[^;]{0,120}\b(approval|sign-off|authori[sz]ation)\b/i,
    about: shipping,
  },
  // "Drafting notes doesn't authorize publication"
  {
    rule: /\bauthori[sz](es?|ation)( (for|to)\b| (the |a |its )?(commit|push|release|publication))/i,
    about: shipping,
  },
  // "Ask before cutting a release", "get approval before tagging"
  {
    rule: /\bask\b[^;,]{0,120}\bbefore (you |any |each |cutting (a |the )?(new )?)?(push|commit|releas|tag)|\bget (approval|sign-off) before ([\w-]+ ){0,4}?(pushing|committing|releasing|tagging)\b/i,
  },
  // "Don't ask whether to push"
  {
    rule: /\b(don't|do not|never) ask\b[^;]{0,120}\b(push|commit|releas|review)/i,
  },
  // "Changes are reviewed before they're pushed", "don't push until it's
  // approved", but not "Review the diff before committing", which is the
  // agent's own step
  {
    rule: /\b(reviewed|approved|approval|sign-off|(a|an|no|keeps?|needs?|guided|diff) review)\b[^;]{0,120}\bbefore (the |a |any |each |every |you |it's |it is |they're )?(push|commit)|\b(don't|do not|never) (push|commit)\b[^;,]{0,60}\buntil\b[^;,]{0,60}\b(reviewed|approved)\b/i,
  },
  // "No review needed", "skip the review", "no branches or reviews"
  {
    rule: /\b(no|without( a| an| any)?|skips?( the| a)?|(doesn't|don't|does not) (take|need|require))( [\w-]+){0,2}? (review|sign-off|approval)s?\b|\bno\b[\w ,-]{0,120}\bor reviews\b/i,
    about: /\b(commit|push|releas|chang|branch|repositor|merg)/i,
  },
  // "Approval here means commit and push", "on approval, commit"
  {
    rule: /\bapprov\w* (here )?means (a )?(commit|push)|\b(on|once|after|upon) (your )?approval,? (commit|push)/i,
  },
];

/** What the standard says too, or what only looks like a rule about asking. */
const notAsking =
  /\b(breaking|allowBuilds|approve-builds|build approvals?|other people|someone else|upstream)\b/i;

/** Rules about pull requests and comments, unless they're about a push too. */
const elsewhere =
  /\b(comments?|repl(y|ies|ying)|pull requests?|PRs?|issues?)\b/i;

/** A push into a pull request, or the branch one is on: about the request. */
const pullRequestPlace =
  /\bpush(es|ing)? (to|onto|into) ((a|an|the|any|another|their|its) )?([\w-]+['’]s? )?(pull requests?|PRs?)( branch(es)?)?\b|\b(pull requests?|PRs?) (on|in|into|against|from) ((a|an|the|any) )?([\w-]+ )?branch(es)?\b/gi;

/**
 * The part of a sentence that a match at `at` is about: its clause between
 * semicolons, without an opening "When …," before the match and without what
 * only says where a pull request is.
 */
const partAt = (text: string, at: number) => {
  const start = text.lastIndexOf(";", at) + 1;
  const end = text.indexOf(";", at);
  const clause = text.slice(start, end === -1 ? text.length : end);

  const opening =
    clause.match(/^\s*(when(ever)?|if|after|once|while)\b[^,]*,/i)?.[0]
      .length ?? 0;

  return clause
    .slice(at - start >= opening ? opening : 0)
    .replace(pullRequestPlace, "");
};

/**
 * Follows a Markdown file's code blocks: given each line in turn, says
 * whether it opens, closes or sits in one.
 */
const codeBlocks = () => {
  let fence: string | undefined;

  return (line: string) => {
    const marker = line.match(/^\s*(`{3,}|~{3,})/)?.[1];

    if (fence === undefined) {
      fence = marker;

      return marker !== undefined;
    }

    // A closing fence has no info string
    if (marker?.startsWith(fence) && line.trim() === marker) fence = undefined;

    return true;
  };
};

/** The sentences of a Markdown file outside code blocks, and their lines. */
const sentencesOf = (markdown: string) => {
  const sentences: { line: number; text: string }[] = [];
  let block: { line: number; text: string }[] = [];
  const inCode = codeBlocks();

  // Sentences wrap over lines, so a block is read whole
  const flush = () => {
    const text = block.map((part) => part.text).join(" ");
    let start = 0;

    for (const sentence of text.split(
      /(?<=[.!?][)"'*_]*)\s+(?=[*_("'`[]*[A-Z`])/,
    )) {
      const offset = text.indexOf(sentence, start);
      let end = 0;

      const line = block.find((part) => {
        end += part.text.length + 1;

        return offset < end;
      })?.line;

      if (line !== undefined) sentences.push({ line, text: sentence });
      start = offset + sentence.length;
    }

    block = [];
  };

  for (const [index, raw] of markdown.split("\n").entries()) {
    if (inCode(raw)) {
      flush();
      continue;
    }

    if (/^\s*([-*+] |\d+[.)] |#|\||$)/.test(raw)) flush();

    const text = raw.replace(/^\s*([-*+]|\d+[.)]|#+|>)\s+/, "").trim();

    if (text !== "") block.push({ line: index + 1, text });

    if (/^\s*[#|]/.test(raw)) flush();
  }

  flush();

  return sentences;
};

/** A long sentence cut to the part around the rule. */
const shorten = (text: string, at: number) => {
  const start = at > 50 ? text.lastIndexOf(" ", at - 30) + 1 : 0;
  const end = start + 80;

  return `${start > 0 ? "…" : ""}${text.slice(start, end).trim()}${end < text.length ? "…" : ""}`;
};

/** The lines of a Markdown file that start a rule about asking, once each. */
const askingLines = (markdown: string) => {
  const lines = new Map<number, string>();

  for (const { line, text } of sentencesOf(markdown)) {
    if (notAsking.test(text)) continue;

    const mentionsElsewhere = elsewhere.test(text);

    for (const { rule, about } of askingRules) {
      const match = rule.exec(text);

      if (match === null || about?.test(text) === false) continue;

      if (
        mentionsElsewhere &&
        !/\b(commit|push|releas|branch)/i.test(partAt(text, match.index))
      )
        continue;

      if (!lines.has(line)) lines.set(line, shorten(text, match.index));
      break;
    }
  }

  return [...lines];
};

/**
 * The repository's agent files that say their own rule about asking:
 * `AGENTS.md`, `CLAUDE.md` and its release skills, each read once however
 * many links point at it.
 */
const askingFindings = Effect.fn("askingFindings")(function* (
  directory: string,
  asking: string,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const read = (file: string) =>
    fs
      .readFileString(path.join(directory, file))
      .pipe(Effect.orElseSucceed(() => ""));

  const releaseSkills = yield* Effect.forEach(
    [".agents/skills", ".claude/skills", "skills"],
    (root) =>
      fs.readDirectory(path.join(directory, root)).pipe(
        Effect.orElseSucceed((): string[] => []),
        Effect.map((names) =>
          names
            .toSorted()
            .flatMap((name) =>
              name.includes("release") ? [`${root}/${name}/SKILL.md`] : [],
            ),
        ),
      ),
  );

  const named = [
    // Starts only where a path does, so a long word is read once
    ...(yield* read("AGENTS.md")).matchAll(/(?<![\w./-])[\w./-]+\/SKILL\.md/g),
  ].flatMap(([match]) => {
    const file = path.normalize(match);

    return file.includes("release") && !file.startsWith("..") ? [file] : [];
  });

  const seen = new Set<string>();
  const findings: Finding[] = [];

  for (const file of [
    "AGENTS.md",
    "CLAUDE.md",
    ...releaseSkills.flat(),
    ...named,
  ]) {
    const real = yield* fs
      .realPath(path.join(directory, file))
      .pipe(Effect.orElseSucceed(() => undefined));

    if (real === undefined || seen.has(real)) continue;
    seen.add(real);

    for (const [line, text] of askingLines(yield* read(file)))
      findings.push(
        finding(
          "asking",
          `${file}:${line} has its own rule about asking ("${text}"), which ${asking} settles`,
          "3-agent-files",
        ),
      );
  }

  return findings;
});

const excludeStart = "<!-- ha-marketplace:exclude-start -->";
const excludeEnd = "<!-- ha-marketplace:exclude-end -->";

/**
 * A README as a reader sees it, without code or comments, one line for each
 * of its own, and where each exclude comment sat in that text.
 */
const visibleOf = (markdown: string) => {
  // The Marketplace takes these with or without the spaces
  const marker = /<!--\s*ha-marketplace:exclude-(start|end)\s*-->/y;
  const inCode = codeBlocks();
  const lines: string[] = [];
  const marks: { line: number; at: number; start: boolean }[] = [];
  let commented = false;
  let offset = 0;

  for (const [index, raw] of markdown.split("\n").entries()) {
    // A code block can be quoted, and a comment can hold one that isn't
    const code =
      !commented && inCode(raw.replace(/^(?:\s{0,3}>)+/, "")) ? raw.length : 0;

    let text = "";
    let at = code;

    while (at < raw.length) {
      if (commented) {
        const end = raw.indexOf("-->", at);

        if (end === -1) break;
        commented = false;
        at = end + 3;
        continue;
      }

      const next = /<!--|`+/g;

      next.lastIndex = at;

      const match = next.exec(raw);

      if (match === null) {
        text += raw.slice(at);
        break;
      }

      const [token] = match;

      text += raw.slice(at, match.index);
      at = match.index + token.length;

      if (token === "<!--") {
        marker.lastIndex = match.index;

        const kind = marker.exec(raw)?.[1];

        if (kind !== undefined)
          marks.push({
            line: index + 1,
            at: offset + text.length,
            start: kind === "start",
          });

        commented = true;
        continue;
      }

      // Inline code closes on a run of as many backticks
      const closing = new RegExp(`(?<!\`)${token}(?!\`)`, "g");

      closing.lastIndex = at;

      if (closing.exec(raw) === null) text += token;
      else {
        text += " ";
        at = closing.lastIndex;
      }
    }

    lines.push(text);
    offset += text.length + 1;
  }

  return { lines, marks };
};

/** Where a README's Marketplace words, link or comments are out of date. */
const marketplaceFindings = Effect.fn("marketplaceFindings")(function* (
  directory: string,
  origin: string | undefined,
) {
  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;

  const exists = (file: string) => fs.exists(path.join(directory, file));

  if (!(yield* exists("hacs.json"))) return [];

  const wrong = (missing: string) =>
    finding("marketplace", missing, "marketplace");

  if (!(yield* exists("README.md")))
    return [wrong("No README.md for the Marketplace to show")];

  const categories = (yield* exists("custom_components"))
    ? ["integration"]
    : ["plugin", "theme", "template", "appdaemon", "python_script"];

  const { lines, marks } = visibleOf(
    yield* fs.readFileString(path.join(directory, "README.md")),
  );

  const findings: Finding[] = [];
  const links: { line: number; at: number; query: URLSearchParams }[] = [];
  let offset = 0;

  for (const [index, text] of lines.entries()) {
    const prose = text.replace(/https?:\/\/[^\s<>()"']*|\]\([^()\s]*\)/g, " ");

    if (/\bHACS\b/.test(prose))
      findings.push(
        wrong(`README.md:${index + 1} says HACS, which is now Marketplace`),
      );

    for (const match of text.matchAll(
      /https:\/\/my\.home-assistant\.io\/redirect\/marketplace_repository(?![\w-])[^\s<>()"'\]]*/g,
    ))
      links.push({
        line: index + 1,
        at: offset + match.index,
        query: new URL(match[0].replaceAll("&amp;", "&")).searchParams,
      });

    offset += text.length + 1;
  }

  const excluded: { from: number; to: number }[] = [];
  let open: (typeof marks)[number] | undefined;

  for (const mark of marks) {
    if (mark.start) open ??= mark;
    else if (open !== undefined) {
      excluded.push({ from: open.at, to: mark.at });
      open = undefined;
    }
  }

  if (open !== undefined) {
    // The Marketplace then leaves out everything after it
    excluded.push({ from: open.at, to: Number.POSITIVE_INFINITY });
    findings.push(
      wrong(`README.md:${open.line} has ${excludeStart} with no end`),
    );
  }

  const [owner, repository] = origin?.split("/") ?? [];

  const same = (value: string | null, expected: string) =>
    value?.toLowerCase() === expected.toLowerCase();

  // A README may link to a sibling too, so only this repository's links count
  // where it has any
  const own = links.filter(
    ({ query }) =>
      owner !== undefined &&
      repository !== undefined &&
      same(query.get("owner"), owner) &&
      same(query.get("repository"), repository),
  );

  const checked = own.length > 0 ? own : links;

  if (checked.length === 0)
    findings.push(
      wrong(
        "README.md has no My Home Assistant link to marketplace_repository",
      ),
    );

  for (const { line, at, query } of checked) {
    const link = `README.md:${line} links to the Marketplace`;

    const got = (name: string) =>
      JSON.stringify(query.get(name)?.slice(0, 100) ?? "");

    for (const [name, expected] of [
      ["owner", owner],
      ["repository", repository],
    ] as const)
      if (expected !== undefined && !same(query.get(name), expected))
        findings.push(
          wrong(`${link} with ${name} ${got(name)}, not "${expected}"`),
        );

    if (!categories.includes(query.get("category") ?? ""))
      findings.push(
        wrong(
          `${link} with category ${got("category")}, not ${categories.join(" or ")}`,
        ),
      );

    if (!excluded.some(({ from, to }) => from <= at && at < to))
      findings.push(wrong(`${link} outside ${excludeStart} and ${excludeEnd}`));
  }

  return findings;
});

/** Checks one checkout against the Setup page. */
export const checkSetup = Effect.fn("checkSetup")(function* (
  manifest: Manifest,
  directory: string,
  options: {
    /** Where what agents ask is settled; unset leaves the check off. */
    readonly asking?: string | undefined;
    /** Reports just these checks; every one when empty. */
    readonly only?: readonly SetupCheck[];
  } = {},
) {
  const only = [...new Set(options.only)];

  const wanted = (check: SetupCheck) =>
    only.length === 0 || only.includes(check);

  const fs = yield* FileSystem.FileSystem;
  const path = yield* Path.Path;
  const at = (...parts: string[]) => path.join(directory, ...parts);
  const exists = (...parts: string[]) => fs.exists(at(...parts));

  const anyExists = (files: readonly string[]) =>
    Effect.map(
      Effect.forEach(files, (file) => exists(file)),
      (found) => found.some(Boolean),
    );

  const read = (...parts: string[]) =>
    fs.readFileString(at(...parts)).pipe(Effect.orElseSucceed(() => ""));

  const origin = originOf(yield* read(".git", "config"));
  const repo = origin ?? path.basename(directory);

  const entry = manifest.repos.find(
    (item) => item.repo.toLowerCase() === repo.toLowerCase(),
  );

  // The rest of Setup builds on the kind file, and a checkout without one,
  // such as a fork of someone else's project, isn't on Groundwork yet
  if (entry === undefined) {
    const unkinded = "No kind file in conventions/repos";

    // A new repository has no file yet, and this check needs nothing from it
    const alone = only.includes("marketplace")
      ? yield* marketplaceFindings(directory, origin)
      : [];

    const report: SetupReport = {
      directory,
      repo,
      findings: [
        ...(wanted("kind")
          ? [finding("kind", unkinded, "1-create-the-repository")]
          : []),
        ...alone,
      ],
      // Asked for alone, a check that couldn't run mustn't read as passing
      skipped: wanted("kind")
        ? []
        : only.flatMap((check) =>
            check !== "marketplace" &&
            (check !== "asking" || options.asking !== undefined)
              ? [{ check, reason: unkinded }]
              : [],
          ),
    };

    return report;
  }

  const findings: Finding[] = [];

  if (!(yield* exists("mise.lock")))
    findings.push(
      finding("mise-lock", "No mise.lock", "2-tools-and-workspace"),
    );

  const rootPackage = yield* read("package.json");

  if (
    !(yield* anyExists(prettierFiles)) &&
    !rootPackage.includes('"prettier":')
  )
    findings.push(
      finding("prettier", "No Prettier config", "2-tools-and-workspace"),
    );

  if (!(yield* exists("hk.pkl")))
    findings.push(
      finding("hk", "No hk hooks (hk.pkl)", "2-tools-and-workspace"),
    );

  if (!(yield* exists("AGENTS.md")))
    findings.push(finding("agents-md", "No AGENTS.md", "3-agent-files"));

  if (!(yield* exists("opencode.json")))
    findings.push(
      finding(
        "opencode-permissions",
        "No opencode.json with the agent permissions",
        "agent-permissions",
      ),
    );

  if (!(yield* exists(".claude", "settings.json")))
    findings.push(
      finding(
        "claude-permissions",
        "No .claude/settings.json with the agent permissions",
        "agent-permissions",
      ),
    );

  const workflows = yield* fs
    .readDirectory(at(".github", "workflows"))
    .pipe(Effect.orElseSucceed((): string[] => []));

  const workflowTexts = yield* Effect.forEach(workflows, (file) =>
    read(".github", "workflows", file),
  );

  if (!workflowTexts.some((text) => text.includes("timmo001/workflows/")))
    findings.push(finding("ci", "No CI from the shared workflows", "4-ci"));

  if (!(yield* anyExists(renovateFiles)))
    findings.push(finding("renovate", "No Renovate config", "4-ci"));

  const miseConfig = yield* read("mise.toml");

  const miseTasks = miseConfig.split(/^\[/m);

  const monolithicTest = miseTasks.some(
    (part) => /^tasks\.("test"|test)\]/.test(part) && /^run\s*=/m.test(part),
  );

  const splitTests = miseTasks.some((part) => part.startsWith('tasks."test:'));

  if (monolithicTest && !splitTests)
    findings.push(
      finding(
        "tests-split",
        "One test task runs everything, with no test:<area> tasks",
        "2-tools-and-workspace",
      ),
    );

  const docsPackage = yield* read("docs", "package.json");
  const hasDocsSite = docsPackage.includes('"@timmo001/docs-kit"');

  if (!hasDocsSite)
    findings.push(
      finding("docs-site", "No docs-kit site in docs/", "5-docs-site"),
    );

  // A library follows the apps that use it, so it has no agent surface or
  // theme of its own
  if (entry.kind !== "library") {
    const skills = yield* fs
      .readDirectory(at("skills"))
      .pipe(Effect.orElseSucceed((): string[] => []));

    const owned = yield* Effect.forEach(skills, (skill) =>
      exists("skills", skill, "SKILL.md"),
    );

    if (!owned.some(Boolean))
      findings.push(
        finding(
          "agent-surface",
          "No tool-owned skill in skills/<tool>/SKILL.md",
          "7-agent-surface",
        ),
      );

    const themeCss = yield* read("docs", "theme.css");

    const onBase =
      themeCss.includes("blume/themes/base.css") &&
      !/blume\/themes\/(?!(?:base|all)\.css)[\w-]+\.css|blumeThemeCss|theme\.json/.test(
        themeCss,
      );

    if (hasDocsSite && onBase && entry.theme === undefined)
      findings.push(
        finding(
          "theme",
          "No theme picked, and the docs site is still on Base",
          "9-theme",
        ),
      );
  }

  if (wanted("marketplace"))
    findings.push(...(yield* marketplaceFindings(directory, origin)));

  if (options.asking !== undefined && wanted("asking"))
    findings.push(...(yield* askingFindings(directory, options.asking)));

  const skip = entry.skip ?? {};
  const reported = findings.filter((item) => wanted(item.check));

  const report: SetupReport = {
    directory,
    repo,
    findings: reported.filter((item) => skip[item.check] === undefined),
    // One line for a check, however many findings it had
    skipped: [...new Set(reported.map((item) => item.check))].flatMap(
      (check) => {
        const reason = skip[check];

        return reason === undefined ? [] : [{ check, reason }];
      },
    ),
  };

  return report;
});
