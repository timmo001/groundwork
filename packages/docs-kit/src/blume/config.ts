/**
 * `docsConfig`: a Blume config with the shared defaults every timmo001 docs
 * site starts from, each one replaceable by the site's own option.
 *
 * @module
 */
import type { BlumeConfig } from "blume";
import { cloudflare } from "blume/deploy";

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
}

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
 * repository's `skills/`), Ask AI and feedback off, high-contrast code themes
 * and generated share cards. Any option given here wins over the default it
 * replaces; `agents`, `markdown`, `navigation` and `seo` merge one level deep.
 */
export const docsConfig = ({
  site,
  github,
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
  content: {
    root: "src/content/docs",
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
  },
  deployment: cloudflare({
    site: `https://${site}`,
  }),
  feedback: false,
  lastModified: "git",
  ...config,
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
