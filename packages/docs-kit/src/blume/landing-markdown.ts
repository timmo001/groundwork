/**
 * The Markdown form of the landing page components, for each page's `.md` and
 * `llms.txt`: the headline, a link to the demo and its clip, each install
 * command under its platform, and the features and questions in full.
 *
 * @module
 */
import type { ComponentMarkdown } from "blume/ai/component-markdown.ts";
import { isString } from "blume/ai/component-markdown.ts";

type Context = Parameters<ComponentMarkdown>[0];

type Props = Context["props"];

const join = (blocks: readonly string[]) =>
  blocks.filter((block) => block.trim() !== "").join("\n\n");

/**
 * What's in one named slot, in the page's order. A plain element or Fragment
 * there only holds the slot, so it gives its body.
 */
const slotBlocks = (
  { childBlocks, childComponents }: Context,
  slot: string,
) => {
  const seen = new Map<string, number>();

  return childBlocks().map(({ name, markdown }) => {
    if (name === undefined) return "";

    const at = seen.get(name) ?? 0;
    seen.set(name, at + 1);

    const child = childComponents(name)[at];

    if (child?.props.slot !== slot) return "";

    const holds = name === "Fragment" || name === name.toLowerCase();

    return holds && child.children !== "" ? child.children : markdown;
  });
};

/** The frame a stage invites to press, or its first. */
const leadFrame = ({ frames, invite }: Props) => {
  if (!Array.isArray(frames)) return undefined;

  const named = frames.map((frame) => Object(frame));

  return named.find((frame) => frame.name === invite) ?? named[0];
};

/** A stage's quick jumps, as a list of what each does. */
const jumpList = ({ jumps }: Props) =>
  Array.isArray(jumps)
    ? jumps
        .map((jump) => Object(jump))
        .filter(({ label, say }) => isString(label) && isString(say))
        .map(({ label, say }) => `- ${label}: ${say}`)
        .join("\n")
    : "";

export const landingMarkdown = {
  DemoStage: (context) => {
    const frame = leadFrame(context.props);

    return isString(frame?.src) && isString(frame?.title)
      ? join([
          `[${frame.title}](${frame.src})`,
          jumpList(context.props),
          ...slotBlocks(context, "clip"),
        ])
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
  // It only sends old links on, so it says nothing
  MovedSections: () => "",
} satisfies Record<string, ComponentMarkdown>;
