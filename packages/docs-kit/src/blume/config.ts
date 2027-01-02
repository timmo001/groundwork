/**
 * `docsConfig`: a Blume config with the shared defaults every timmo001 docs
 * site starts from, each one replaceable by the site's own option.
 *
 * @module
 */
import type { BlumeConfig } from "blume";
import { cloudflare } from "blume/deploy";
import { filesystem, githubReleases } from "blume/sources";
import type { GithubReleasesOptions } from "blume/sources";

import { readDemo } from "./demo.ts";
import { headingMarks } from "./heading-marks.ts";
import { landingMarkdown } from "./landing-markdown.ts";

/**
 * How {@link docsConfig} reads the repository's GitHub releases into the
 * changelog: Blume's `githubReleases()` options, with the repository taken
 * from `github` and the pages under `/changelog/`.
 */
export type DocsReleasesOptions = Omit<
  GithubReleasesOptions,
  "owner" | "prefix" | "repo"
>;

/** Options for {@link docsConfig}: a Blume config plus the shared site details. */
export interface DocsConfigOptions extends Omit<
  BlumeConfig,
  "github" | "title"
> {
  /** Site title, also used for the header logo text and alt text. */
  title: string;
  /** Host name the site deploys to, such as `docs.example.dev`. */
  site: string;
  /** Repository the docs live in. `branch` defaults to `main` and `dir` to `docs`. */
  github: NonNullable<BlumeConfig["github"]>;
  /**
   * The repository's GitHub releases as the changelog: a page each under
   * `/changelog/`, in the `/changelog` timeline and its feed, with a
   * Changelog link pinned at the top of the sidebar. On by default. Pass
   * options to tune it, or `false` for a repository that doesn't cut
   * releases, which writes `type: changelog` pages instead.
   */
  releases?: DocsReleasesOptions | false;
}

/** Where every site keeps its pages. */
const contentRoot = "src/content/docs";

/**
 * The repository's `skills/` folder, relative to the docs site in `dir`, so
 * the site publishes the skills `npx skills add owner/repo` installs.
 */
const repositorySkills = (dir: string): string => {
  const depth = dir.split("/").filter((part) => part && part !== ".").length;

  return depth === 0 ? "./skills" : `${"../".repeat(depth)}skills`;
};

/**
 * Build a Blume config with the shared defaults: light and dark logos from
 * `public/`, Cloudflare deployment, agent surfaces on (publishing the
 * repository's `skills/`), the repository's GitHub releases as the changelog,
 * Ask AI and feedback off, high-contrast code themes and generated share
 * cards. Any option given here wins over the default it replaces; `agents`,
 * `markdown`, `navigation` and `seo` merge one level deep.
 */
export const docsConfig = ({
  site,
  github,
  releases = {},
  agents,
  markdown,
  navigation,
  seo,
  ...config
}: DocsConfigOptions): BlumeConfig => ({
  logo: {
    image: {
      alt: config.title,
      dark: "/logo-dark.svg",
      light: "/logo-light.svg",
    },
    text: config.title,
  },
  content:
    releases === false
      ? { root: contentRoot }
      : {
          sources: [
            filesystem({ root: contentRoot }),
            githubReleases({
              ...releases,
              owner: github.owner,
              prefix: "changelog",
              repo: github.repo,
            }),
          ],
        },
  ai: {
    assistant: {
      enabled: false,
    },
  },
  agents: {
    agentReadability: true,
    contentSignals: {
      aiInput: true,
      aiTrain: false,
      search: true,
    },
    llmsTxt: true,
    mcp: {
      enabled: true,
      route: "/mcp",
    },
    // Blume replaces its generated docs skill with a skill of the same name
    // here, and only warns when the folder is missing
    skills: repositorySkills(github.dir ?? "docs"),
    webmcp: true,
    ...agents,
    markdownComponents: {
      ...landingMarkdown,
      // A framed demo means nothing as text, so it's a plain link to the page
      DemoFrame: ({ props: { src, title } }) =>
        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Blume hands a prop over as whatever value the page wrote
        typeof src === "string" && typeof title === "string"
          ? `[${title}](${src})`
          : null,
      // A video is its link, its caption and the transcript, which is its body
      // or, for a demo by name, the manifest's
      DemoVideo: ({ props: { demo, ...written }, children }) => {
        const entry =
          // oxlint-disable-next-line anti-slop/no-runtime-typeof -- Blume hands a prop over as whatever value the page wrote
          typeof demo === "string" ? readDemo(demo) : undefined;

        const src = written.src ?? entry?.src;
        const title = written.title ?? entry?.title;
        const { caption } = written;

        // oxlint-disable-next-line anti-slop/no-runtime-typeof -- as above
        return typeof src === "string" && typeof title === "string"
          ? [
              `[${title}](${src})`,
              // oxlint-disable-next-line anti-slop/no-runtime-typeof -- as above
              typeof caption === "string" ? caption : "",
              children || entry?.transcript,
            ]
              .filter(Boolean)
              .join("\n\n")
          : null;
      },
      ...agents?.markdownComponents,
    },
  },
  deployment: cloudflare({
    site: `https://${site}`,
  }),
  feedback: false,
  lastModified: "git",
  ...config,
  integrations: [headingMarks(), ...(config.integrations ?? [])],
  github: {
    branch: "main",
    dir: "docs",
    ...github,
  },
  // The high-contrast GitHub themes, since the default ones miss WCAG AA on
  // comments and keywords
  markdown: {
    externalLinks: true,
    ...markdown,
    code: {
      ...markdown?.code,
      theme: {
        dark: "github-dark-high-contrast",
        light: "github-light-high-contrast",
        ...markdown?.code?.theme,
      },
    },
  },
  navigation: {
    repo: true,
    ...(releases !== false && {
      featured: [{ href: "/changelog", icon: "history", label: "Changelog" }],
    }),
    ...navigation,
  },
  seo: {
    ...seo,
    og: {
      enabled: true,
      logo: "src/assets/logo.svg",
      site,
      ...seo?.og,
    },
    organization: {
      logo: "/logo.png",
      sameAs: [`https://github.com/${github.owner}/${github.repo}`],
      ...seo?.organization,
    },
  },
});
