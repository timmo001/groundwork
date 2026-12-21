---
name: groundwork-pages
description: Make a report, findings, review summary, plan, explainer or mockup as one self-contained Groundwork page with the groundwork-pages command or @timmo001/groundwork-pages, ready to attach to a Plannotator Inbox message or put on a Prototype line. Use when a finding, plan, change or choice needs more than a message can hold, when a mockup or explainer would show it better than words, when writing a page in code, or when moving code off @timmo001/groundwork-report.
---

# Groundwork pages

A page is one HTML file with Groundwork inside it: the standard header, every theme, the components, and its pictures embedded. It opens from disk or as an Inbox attachment with no server. When motion, a sequence of steps or a timed A/B comparison fits better than a static page, use `groundwork-videos` instead. The full reference is the [Pages](https://groundwork.timmo.dev/workflow/presenting/pages) page; read it through the `docs-groundwork` MCP server (`get_page`) when something here isn't enough.

## Make one

Work in a scratch folder, then:

```sh
bunx @timmo001/groundwork-pages new <report|findings|mockup|plan|explainer> <folder>
# edit <folder>/page.html (or page.ts for the report, findings.md for findings)
bunx @timmo001/groundwork-pages build <folder>/page.html -o <folder>/plan.html
bunx @timmo001/groundwork-pages check <folder>/plan.html
```

- Write the page with Groundwork's elements, starting from the template. `references/blocks.md` lists them, with their attributes.
- Findings are Markdown, not HTML: edit `<folder>/findings.md`, then `findings <folder>/findings.md -o <folder>/findings.html` builds the page (`check` it the same way). `# Title`, an intro with the tag legend, `## Summary` opening with a list (the top alert, linked from every section), other `##` sections, `## Gaps` as numbered items, `## Sources` with a `###` group per tag. Tag code spans (`documented`, `template`, `maintainer practice`, `one-off`, `implemented`, `measured`, `opinion`, `secondary`) draw as chips, and so does a column headed Tag. A `mermaid` fence draws a diagram and an optional `## Stats` list (`- Label: value`) a strip of numbers. A table cell is text or only a link, never text around a link (it is dropped, with a warning). The first intro paragraph is the page's description, so don't repeat it. The starter shows each.
- `build` puts Groundwork inside the page and embeds each local picture. Its `<title>`, `<meta name="description">` and `<meta name="groundwork-kind">` set the header and the kind.
- `check` fails on anything an Inbox attachment can't load: scripts, stylesheets or frames from outside the page. Fix every error before sending.
- For a page drawn from data, such as a tool's report, write `PageData` JSON and run `render data.json --message message.md`: it writes the page and its Inbox message from the same data.
- `bunx` keeps the package in Bun's cache, so later runs are quick, also after a restart. Pin the version once a release is out: `bunx @timmo001/groundwork-pages@<version>`.
- A page that will be published as a link (a chat, Discord, Slack, GitHub, the Inbox) needs a link preview: Open Graph and Twitter tags with a title, description and image. Every page has the title and description. The address and image are known only once it's uploaded, so publish in this order:

  ```sh
  bunx @timmo001/groundwork-pages findings <folder>/findings.md -o findings.html   # or build <folder>/page.html
  bunx @timmo001/groundwork-pages preview findings.html -o findings.png            # a 1200x630 card, headless
  # upload findings.png, then rebuild the page pointing at it and at its own address
  bunx @timmo001/groundwork-pages findings <folder>/findings.md -o findings.html \
    --url https://host/findings.html --image https://host/findings.png
  # upload findings.html
  ```

  `--url`, `--image`, `--image-alt` (defaults to the title) and `--site-name` (defaults to Groundwork) work on `build` for an HTML source, `findings` and `render`; addresses must be absolute `http` or `https`. `preview` needs Chromium (`CHROMIUM_PATH`, or `bunx playwright-core install chromium`) and no display. Without `--image` a page still previews with its title and description, and its card is the small `summary` type.

## Structure

Each kind has its structure, in the same order as a message: the outcome first, the detail next, folds for the rest. `references/kinds.md` has each one.

- A summary points at what it means: link each line to its part, link the part back, and mark the options a proposal picks or turns down where they're shown.
- Diagrams start as an overview of six boxes or fewer, with drill-downs in folds. Mermaid is the better choice for reports and explainers; put `<!-- prettier-ignore -->` before a `gw-diagram` with Mermaid source, since a formatter breaks its line breaks.
- A mockup shows the screen in a `gw-frame`, and a change as a `gw-compare` before and after.

## Send it

Attach the built file to the message it belongs to, with the message's own short report on top (`groundwork-presenting`), or put it on a question's `Prototype:` line. Keep the built file somewhere that lasts until the thread is done: the Inbox keeps the version sent, but a later rebuild needs the source.

## In code

```ts
import { assets } from "@timmo001/groundwork-pages/assets";
import { embed } from "@timmo001/groundwork-pages/files";
import { page, picture, pointsTo, section, steps } from "@timmo001/groundwork-pages";

const html = page({
  kind: "plan",
  appBar: false,
  title: "Plan: keep losing sync edits",
  assets: await assets(),
  body: [
    pointsTo("#steps", "The steps"),
    picture({ src: await embed("shot.png"), alt: "Settings with kept edits", caption: "Where kept edits show." }),
    section({ id: "steps", title: "Steps" }, steps(items)),
  ],
});
```

`@timmo001/groundwork-report` moved here: `reportPage` and `reportAssets` keep their names, so moving is a change of import path.
