/**
 * Tests for the Markdown form of a landing page, through Blume's own
 * serializer, as a page's `.md` and `llms.txt` get it. A part that stops
 * serializing leaves its JSX, or nothing, where agents read.
 *
 * @module
 */
import { describe, expect, test } from "bun:test";

import { downlevelComponents } from "blume/ai/component-markdown.ts";

import { landingMarkdown } from "./landing-markdown.ts";

const page = `<LandingOpening headline="Play it anywhere.">
  <a slot="actions" href="#install">Install</a>
  <DemoStage
    hint="Press play."
    invite="phone"
    frames={[
      { name: "desk", src: "/demo/", title: "On a computer", label: "Desk" },
      { name: "phone", src: "/demo/#/media", title: "On a phone", label: "Phone" },
    ]}
  />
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
  test("keeps the headline, demo link, commands, features and answers", () => {
    expect(downlevelComponents(page, landingMarkdown).trim()).toBe(
      `# Play it anywhere.

[On a phone](/demo/#/media)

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
