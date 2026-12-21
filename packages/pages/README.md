# @timmo001/groundwork-pages

Groundwork's pages: reports, mockups, plans, explainers, findings and review
summaries, each one self-contained HTML file with the standard header, every
Groundwork theme and the desktop's own. Open it from disk, mail it or attach
it to an Inbox message; it needs no server.

## The command

```sh
bunx @timmo001/groundwork-pages new plan ./plan        # copy a template
bunx @timmo001/groundwork-pages build ./plan/page.html # Groundwork inside, one file
bunx @timmo001/groundwork-pages findings findings.md   # findings from Markdown
bunx @timmo001/groundwork-pages render data.json --message message.md
bunx @timmo001/groundwork-pages check page.html        # what the Inbox would block
```

- `new <report|findings|mockup|plan|explainer> <folder>` copies a template, in
  the standard's order: the outcome first, the detail next, folds for the rest.
  The findings template is a `findings.md`.
- `findings <findings.md> [-o out.html]` builds a findings page from Markdown:
  a title and intro with the tag legend, a `## Summary` that opens with a
  list (the top alert, linked from every section), `##` sections that link
  back to it, `## Gaps` as headed blocks and `## Sources` as folds with their
  tag as a chip. A known tag in code (`documented`, `template`,
  `maintainer practice`, `one-off`, `implemented`, `measured`, `opinion`,
  `secondary`) and a column headed Tag draw as chips, a `mermaid` fence as a
  diagram, and an optional `## Stats` list of `Label: value` items as a strip.
  A table cell is text or only a link (a link among other text is dropped,
  with a warning), and the intro's first paragraph is the header's description,
  shown once.
- `build` takes a page written with Groundwork's elements (`gw-card`,
  `gw-steps`, `gw-diagram`, `gw-compare`, `gw-frame` and the rest) and puts
  Groundwork's script and themes inside it, embedding each local picture. A
  `page.ts` runs instead, as the report template does.
- `render` turns a `PageData` JSON file into the page and, with `--message`,
  its Inbox message, from the same data.
- `check` fails on a script, stylesheet or frame from outside the page, which
  an Inbox attachment can't load, and warns on pictures beside it.

## In code

```ts
import { assets } from "@timmo001/groundwork-pages/assets";
import { readReportThemes } from "@timmo001/groundwork-pages/desktop";
import { alert, page, section, steps } from "@timmo001/groundwork-pages";

const html = page({
  kind: "plan",
  appBar: false,
  title: "Plan: keep losing sync edits",
  assets: await assets(),
  ...(await readReportThemes()),
  body: [
    alert({ tone: "info", heading: "Outcome" }, "Kept for 30 days."),
    section({ id: "steps", title: "Steps" }, steps(items)),
  ],
});
```

- `page` lays out the app bar (brand and theme picker), the page header and
  the blocks. `appBar: false` starts at the header, with the picker in its
  actions. `kind` is written on `<body>` as `data-kind`. `reportPage` is the
  same function under the report's name.
- Blocks are plain functions that return markup: `section`, `heading`,
  `paragraph`, `note`, `alert`, `stats`, `breakdown`, `progress`, `facts`,
  `cards`, `expansion`, `list`, `table`, `chip`, `chips`, `badge`, `link`,
  `picture`, `picked`, `turnedDown`, `pointsTo`, `backTo`, `steps`,
  `diagram`, `compare`, `decision` and `frame`. Text is escaped; `html` and
  `raw` mark markup. Alerts, cards, expansions, pictures and the new blocks
  take an `id`, so a summary can link to them.
- `diagram` takes Mermaid source, the better choice for reports and
  explainers, or nodes and edges for a small overview. A page carries Mermaid
  only when one of its diagrams uses it.
- `findingsPage(markdown, { assets })` is what the `findings` command runs,
  and `parseMarkdown` and `markdownRenderer` are the Markdown reader under it.
- `embed` from `@timmo001/groundwork-pages/files` reads a local picture as a
  `data:` URL, so the page still shows it once the folder is gone.
- `assets` reads the generated page script and theme CSS, and Mermaid's
  browser build unless `mermaid: false`. `reportAssets` is `assets` without
  Mermaid, for apps that inline it at build time as a Bun macro.
- `generated/elements.js`, `generated/themes.css` and `generated/inbox.css`
  are for a html block inside an Inbox message: the elements alone, the
  themes, and the tokens on the Inbox's own colors. jsDelivr serves them from
  this package.

`mise run gen` writes `generated/` from `src/client.ts`, `src/elements.ts`
and `src/hosts/inbox.css`. The Groundwork docs' Pages page covers each kind
of page and its structure.
