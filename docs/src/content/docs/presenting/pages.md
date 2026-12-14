---
title: Pages
description: Reports, mockups, plans and explainers as one self-contained HTML file from @timmo001/groundwork-pages, the groundwork-pages command, and how a page reaches a Plannotator Inbox thread.
---

A page is one HTML file that an agent or a tool writes: a weekly report, a review summary, findings, a plan, an explainer or a mockup. `@timmo001/groundwork-pages` builds it from Groundwork's elements and tokens, so every page has the same header, sections, tables and states, and every theme. The file carries its CSS and script inline, so it opens from disk, a mail or an Inbox attachment, with no server. The [Report template](/templates/report) runs a sample report.

## Kinds of page

Each kind has a structure, in the same order as a [message](/presenting/messages): the outcome first, the detail next, folds for the rest.

| Kind | Structure |
| --- | --- |
| `report` | The outcome, the headline numbers, a summary that points at each part, the parts, then the long detail folded |
| `findings` | What was found, the evidence for each finding, what was ruled out, folded |
| `review` | What changed and why, the parts worth a close read, the checks, the rest folded |
| `plan` | The plan in a sentence, a diagram of the whole, the steps, the decisions already made, the detail folded |
| `explainer` | The idea in two sentences, an overview diagram, a card for each part, each part's detail folded with its own diagram |
| `mockup` | What changes in a sentence, then the screen before and after, in a device frame |

A summary points at what it means: `pointsTo` links each line down to its part, `backTo` links the part back up, and `picked` and `turnedDown` mark the options in place.

## The command

`groundwork-pages` makes a page without writing code. Run it with `bunx`, which keeps it in Bun's cache:

```sh
bunx @timmo001/groundwork-pages new plan ./plan
bunx @timmo001/groundwork-pages build ./plan/page.html
bunx @timmo001/groundwork-pages render data.json --message message.md
bunx @timmo001/groundwork-pages check page.html
```

- `new <report|mockup|plan|explainer> <folder>` copies a template.
- `build` takes a page written with Groundwork's elements and puts Groundwork's script and themes inside it, embedding each local picture, so it's one file. A `page.ts` runs instead, as the report template does. The page's `<title>`, `<meta name="description">` and `<meta name="groundwork-kind">` set its header and kind.
- `render` turns a `PageData` JSON file into the page and, with `--message`, its Inbox message, from the same data, so the two never drift apart.
- `check` fails on a script, stylesheet or frame from outside the page, which an attachment can't load, and warns on a picture beside it, which breaks once its folder is cleared.

## In code

```ts
import { assets } from "@timmo001/groundwork-pages/assets";
import { readReportThemes } from "@timmo001/groundwork-pages/desktop";
import { alert, page, section, stats } from "@timmo001/groundwork-pages";

const html = page({
  kind: "report",
  title: "Weekly migration report",
  description: "Where the move to the new data layer stands.",
  assets: await assets(),
  ...(await readReportThemes()),
  body: [
    alert({ tone: "info", heading: "This week" }, "Nine more files moved."),
    section({ id: "migration", title: "Migration" }, stats(numbers)),
  ],
});
```

Every page has the standard header: a `gw-app-bar` with the brand and the theme picker, then a `gw-page-header` with the title, a line under it, and chips such as the date and the commit it read. `appBar: false` starts at the header instead, with the theme picker in its actions, for mockups and plans. Sections follow, each under a level 2 `gw-page-header`. The order and nesting are the page's own. `reportPage` is `page` under its earlier name.

## Blocks

| Block | Shows | On |
| --- | --- | --- |
| `section`, `heading` | A titled part of the page, a heading within one | `gw-page-header` |
| `alert`, `note` | A message with a tone, a quiet aside | `gw-alert` |
| `stats`, `breakdown`, `progress` | Headline numbers, how a whole splits, one value of many | Page styles, `gw-meter` |
| `facts`, `list`, `paragraph` | Label and value pairs, lists, text | `gw-facts` |
| `cards`, `expansion` | Linked cards, a section that folds away | `gw-card`, `gw-expansion` |
| `badge`, `picked`, `turnedDown` | A state, such as Migrated or Blocking, or an option's pick | `gw-badge` |
| `chip`, `chips` | Counts, names, dates and links | `gw-chip` |
| `table` | Rows that sort, search, group and filter | `gw-table`, `gw-sheet`, `gw-filter` |
| `picture` | A screenshot or mockup with a caption | Page styles |
| `pointsTo`, `backTo` | A summary's link down to a part, and back | Page styles |
| `steps` | Steps with a state each | `gw-steps` |
| `diagram` | A Mermaid diagram, or a small flow from nodes and edges | `gw-diagram` |
| `compare` | Options, or a before and after, side by side | `gw-compare` |
| `decision` | A settled decision: chosen, turned down, why and cost | `gw-decision` |
| `frame` | A phone, tablet, desktop or window around a mockup | `gw-frame` |

Text is escaped. `html` marks a template as markup and `raw` a string. Alerts, cards, expansions, pictures and the newer blocks take an `id`, so a summary can link to them. `embed` from `@timmo001/groundwork-pages/files` reads a local picture as a `data:` URL for `picture`.

`diagram` takes Mermaid source, the better choice for reports and explainers, or nodes and edges for a small overview. A page carries Mermaid's script only when one of its diagrams uses it.

## Tables

`table` is `gw-table`, so long tables window their rows and keep scrolling smooth. Cells are described as data, and the page's script draws them: text, a link, monospace, a quieter color, a second line, badges, chips or a breakdown bar. A cell's `value` is what it sorts and searches by.

`group` groups the rows by a column, and `groupsCollapsed` starts every group folded away, for long lists. `contained` scrolls a long table inside its own frame, up to `maxHeight` (`70vh`), with the header and each group's heading pinned while its rows scroll past. A table wider than the page fades its edges and, with a mouse or trackpad, has ‹ and › buttons over its heading row to scroll it sideways in place of a scrollbar; `scrollEdges: false` turns that off. `filters` add a Filters button beside the search field, opening a sheet of `gw-filter`s, each matched against values the rows carry under the filter's id. `searchLabel`, `empty` and `filtersLabel` change every word the table shows, for a page in another language.

## Themes

The picker offers the page's own theme, then the other [core themes](/themes), then the [optional ones](/themes/optional) by family, then a Desktop group. A page starts on Glazing until one is picked. `readReportThemes` reads the machine where the page is made: the Omarchy theme in use, offered as a choice, every installed Omarchy theme, and the terminals' own themes (Ghostty, kitty, Alacritty and foot), each translated onto the roles, leaving out any that match a built-in one. `lang`, `desktopLabel` and `pickerLabels` change the page's words, for a page in another language.

## In the Inbox

- **Attached,** a page opens beside the thread. An attachment runs only its own inline scripts and keeps only itself, which is why `build` puts Groundwork inside the page and embeds its pictures, and why `check` exists.
- **On a `Prototype:` line,** a page is something the reader tries before picking an option.
- **Inside a message,** a html block may load scripts from the web, so it can use Groundwork's elements directly: `generated/elements.js`, `generated/themes.css` and `generated/inbox.css` from the package on jsDelivr. `inbox.css` puts the tokens on the Inbox's own colors, so the components follow its light and dark themes.

## Building

`assets` reads the package's generated page script and theme CSS, and Mermaid's own browser build unless `mermaid: false`, so building a page needs no bundler. `reportAssets` is `assets` without Mermaid, for an app compiled to one binary that inlines them at build time as a Bun macro. `liveAssets` bundles the page script from source on every call, for a dev server that shows a change to the elements at once. `mise run gen` writes the generated files.

```sh
mise run report:dev
mise run report:build
```

## References

- [Bun: Macros](https://bun.sh/docs/bundler/macros)
- [Mermaid](https://mermaid.js.org/)
- [Omarchy: Themes](https://learn.omacom.io/2/the-omarchy-manual/52/themes)
- [GitHub's VS Code themes](https://github.com/primer/github-vscode-theme), the source of the GitHub optional themes
