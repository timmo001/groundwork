/**
 * The Markdown form of the landing page components, for each page's `.md` and
 * `llms.txt`: the headline, a link to the demo, each install command under its
 * platform, and the features and questions in full.
 *
 * @module
 */
import type { ComponentMarkdown } from "blume/ai/component-markdown.ts";
import { isString } from "blume/ai/component-markdown.ts";

type Props = Parameters<ComponentMarkdown>[0]["props"];

const join = (blocks: readonly string[]) =>
  blocks.filter((block) => block.trim() !== "").join("\n\n");

/** The frame a stage invites to press, or its first. */
const leadFrame = ({ frames, invite }: Props) => {
  if (!Array.isArray(frames)) return undefined;

  const named = frames.map((frame) => Object(frame));

  return named.find((frame) => frame.name === invite) ?? named[0];
};

export const landingMarkdown = {
  DemoStage: ({ props }) => {
    const frame = leadFrame(props);

    return isString(frame?.src) && isString(frame?.title)
      ? `[${frame.title}](${frame.src})`
      : null;
  },
  Feature: ({ children, props: { title, href, link } }) =>
    isString(title) && isString(href)
      ? join([
          `### ${title}`,
          children,
          `[${isString(link) ? link : title}](${href})`,
        ])
      : null,
  FeatureGrid: ({ childBlocks }) =>
    join(childBlocks().map((block) => block.markdown)),
  InstallSwitch: ({ childComponents, props: { href, linkLabel } }) => {
    let last: string | undefined;

    const options = childComponents("InstallOption").map(
      ({ children, props: { platform, variant } }) => {
        const name = isString(platform) ? platform : "";
        const heading = name === last ? "" : `### ${name}`;

        last = name;

        return join([
          heading,
          isString(variant) ? `#### ${variant}` : "",
          children,
        ]);
      },
    );

    const steps = isString(href)
      ? `[${isString(linkLabel) ? linkLabel : "Full install steps"}](${href})`
      : "";

    return join([...options, steps]);
  },
  LandingOpening: ({ childBlocks, childComponents, props: { headline } }) =>
    isString(headline)
      ? join([
          `# ${headline}`,
          ...childBlocks()
            .filter((block) => block.name !== "a")
            .map((block) => block.markdown),
          ...childComponents("a").map(({ children, props: { href } }) =>
            isString(href) ? `[${children.trim()}](${href})` : "",
          ),
        ])
      : null,
  Question: ({ children, props: { question } }) =>
    isString(question) ? join([`### ${question}`, children]) : null,
} satisfies Record<string, ComponentMarkdown>;
