/**
 * `groundwork-pages demo new`: a demo file to start from, with comments.
 *
 * @module
 */
import { join } from "node:path";

import { demosFolder, slugOf } from "./demo-outputs.ts";

export const demoTemplate = (slug: string) => `---
# A demo video of a web page. Make it with:
#   groundwork-pages demo docs/demos/${slug}.demo.yml --base <address>
# Every field: https://groundwork.timmo.dev/workflow/demo-videos

title: Example app
source: web
tagline: One line on what it does
# note: Made-up data

site:
  # Run from the repository's root first. Leave out if dir is already built.
  build: bun run demo:build
  # The built site, from the repository's root.
  dir: dist

# The page it opens.
# url: /

# Left out, there's one view, wide, of the whole page at 1280x800.
views:
  wide:
    viewport: 1280x800
  phone:
    viewport: 390x780
    touch: true

steps:
  # Each step is a caption and what happens under it, in order.
  - id: open
    caption: Open an order to see what's in it
    do:
      # A target is a Playwright selector. A role and name break least.
      - press: 'role=button[name="Juniper Books"]'
    hold: 1.5

  # - id: search
  #   caption: Find one by typing
  #   do:
  #     - go: "#/search"
  #     - type:
  #         in: 'role=textbox[name="Search"]'
  #         text: sourdough
  #     - keys: [ArrowDown, Enter]
  #     - wait: role=heading[name="Sourdough"]

  - id: phone
    view: phone
    caption: The same on a phone
    do:
      - press: 'role=button[name="Meadow School"]'
    hold: 1.5

# Up to three lines on the end card.
end:
  - example.com

# Music that suits the app, never a voice, licensed for publishing.
# sound: docs/demos/sound.flac

# The step whose end is the poster. Left out, the first.
# poster: open

# When these change, "demo check" says the clip is out of date.
# watch:
#   - src
`;

export const terminalTemplate = (slug: string) => `---
# A demo video of a terminal. Make it with:
#   groundwork-pages demo docs/demos/${slug}.demo.yml --base <address>
# Every field: https://groundwork.timmo.dev/workflow/demo-videos

title: Example tool
source: terminal
tagline: One line on what it does

# terminal:
#   # A Bash script that puts the demo's files where the recording starts. It
#   # runs first and is never seen.
#   setup: docs/demos/${slug}-setup.sh
#   cols: 92
#   rows: 22

steps:
  # Each step is a caption and what happens under it, in order.
  - id: version
    caption: See what you're running
    do:
      # Typed, entered, and waited for until the prompt is back.
      - run: git --version
    hold: 1.5

  # - id: pick
  #   caption: Pick one from the list
  #   do:
  #     # For a program that stays open, say what shows when it's ready.
  #     - run: example pick
  #       until: Choose a file
  #     - keys: [ArrowDown, Enter]
  #     - wait: Done

# Up to three lines on the end card.
end:
  - example.com

# Music that suits the tool, never a voice, licensed for publishing.
# sound: docs/demos/sound.flac

# The step whose end is the poster. Left out, the first.
# poster: version

# When these change, "demo check" says the clip is out of date.
# watch:
#   - src
`;

export const recordingTemplate = (slug: string) => `---
# A demo video of footage you record yourself, by hand or with a script. Make
# it with:
#   groundwork-pages demo docs/demos/${slug}.demo.yml --base <address>
# Every field: https://groundwork.timmo.dev/workflow/demo-videos

title: Example app
source: recording
tagline: One line on what it does
# note: Made-up data

recording:
  # A script, run from the repository's root. It leaves clip.mp4 and marks.json
  # in the folder $GW_DEMO_TAKE. Record large: footage is never scaled up.
  # It runs as itself, so its first line says what runs it, such as
  # #!/usr/bin/env bash, and it has to be executable:
  #   chmod +x scripts/demo/make.sh
  make: scripts/demo/make.sh
  # Or, instead of make, a folder that already holds them, or a "video perform"
  # take.
  # take: docs/demos/${slug}-take

steps:
  # Each step is a caption. marks.json says when each one happened.
  - id: volume
    caption: Turn the volume up from another room
  - id: notify
    caption: Send a message to the screen
    # Seconds to rest on the step's last picture.
    hold: 1.5

# Up to three lines on the end card.
end:
  - example.com

# Music that suits the app, never a voice, licensed for publishing.
# sound: docs/demos/sound.flac

# The step whose end is the poster. Left out, the first.
# poster: volume

# When these change, "demo check" says the clip is out of date.
# watch:
#   - src
`;

const templates = {
  web: demoTemplate,
  terminal: terminalTemplate,
  recording: recordingTemplate,
};

export const newDemo = async (slug: string, source: keyof typeof templates) => {
  const path = join(demosFolder(process.cwd()), `${slug}.demo.yml`);

  slugOf(path);

  if (await Bun.file(path).exists()) {
    throw new Error(`${path} is already there`);
  }

  await Bun.write(path, templates[source](slug));

  return path;
};
