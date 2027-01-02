/**
 * Tests for the Markdown form of a landing page, through Blume's own
 * serializer, as a page's `.md` and `llms.txt` get it. A part that stops
 * serializing leaves its JSX, or nothing, where agents read.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import { downlevelComponents, isString } from "blume/ai/component-markdown.ts";

import { landingMarkdown } from "./landing-markdown.ts";

const page = `<LandingOpening headline="Play it anywhere.">
  <a slot="actions" href="#install">Install</a>
  <DemoStage
    hint="Press play."
    invite="phone"
    jumps={[
      { label: "A short song", change: { open: 2 }, say: "Playing a short song." },
    ]}
    frames={[
      { name: "desk", src: "/demo/", title: "On a computer", label: "Desk" },
      { name: "phone", src: "/demo/#/media", title: "On a phone", label: "Phone" },
    ]}
  >
    <span slot="note">Runs in your browser.</span>
    <DemoVideo slot="clip" src="/tour.mp4" title="The tour">

    A finger presses play.

    </DemoVideo>
    <div slot="clip">

    Recorded on a phone.

    </div>
  </DemoStage>
</LandingOpening>

<InstallSwitch href="/install">
  <InstallOption platform="Linux" variant="Arch">

\`\`\`sh
yay -S example
\`\`\`

  </InstallOption>
  <InstallOption platform="Linux" variant="mise">

\`\`\`sh
mise use example
\`\`\`

  </InstallOption>
  <InstallOption platform="Windows">

\`\`\`sh
winget install example
\`\`\`

  </InstallOption>
</InstallSwitch>

<FeatureGrid>
  <Feature title="Controls it" href="/control" link="Remote control">
    Play and pause.
  </Feature>
</FeatureGrid>

<Question question="Is it free?">
  Yes, all of it.
</Question>
`;

describe("the landing page as Markdown", () => {
  test("keeps the headline, demo, clip, commands, features and answers", () => {
    // A stand-in for a part with its own Markdown form, such as `<DemoVideo>`
    const markdown = downlevelComponents(page, {
      ...landingMarkdown,
      DemoVideo: ({ props: { src, title }, children }) =>
        isString(src) && isString(title)
          ? `[${title}](${src})\n\n${children}`
          : null,
    });

    expect(markdown.trim()).toBe(
      `# Play it anywhere.

[On a phone](/demo/#/media)

- A short song: Playing a short song.

[The tour](/tour.mp4)

A finger presses play.

Recorded on a phone.

[Install](#install)

### Linux

#### Arch

\`\`\`sh
yay -S example
\`\`\`

#### mise

\`\`\`sh
mise use example
\`\`\`

### Windows

\`\`\`sh
winget install example
\`\`\`

[Full install steps](/install)

### Controls it

Play and pause.

[Remote control](/control)

### Is it free?

Yes, all of it.`,
    );
  });
});
