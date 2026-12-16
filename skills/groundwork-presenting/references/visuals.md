# Visuals

A visual earns its place when it explains something faster than words, most of all while something is still being decided. See [Visuals](https://groundwork.timmo.dev/workflow/presenting/visuals).

## Which visual, when

| Moment | Visual |
| --- | --- |
| Planning a change | A diagram of the whole, overview first |
| Choosing between looks or flows | A picture choice per option, or a `Prototype:` page per option |
| Proposing a change someone sees | `Before:` and `After:` in the question, or a `gw-compare` mockup page |
| Explaining a finished change or a finding | A diagram on the flow, in the guide's chapter or the attached page |
| Showing motion, a multi-step flow or a timed A/B | A short video (`groundwork-videos`, [Videos](https://groundwork.timmo.dev/workflow/presenting/videos)) |
| Progress | None: the checklist says it |

## Diagrams

Start high level: the first diagram is an overview of six boxes or fewer. Put detail in a fold under it, a guided review's chapter, or the attached page, each with its own diagram. In a message, a fenced `mermaid` block draws natively. In a page, `gw-diagram` takes Mermaid source, or nodes and edges for a small overview. A formatter reflows Mermaid text and breaks it, so put `<!-- prettier-ignore -->` before a `gw-diagram` with Mermaid in HTML.

## Mockups and pages

Make them with `groundwork-pages`: `new mockup`, edit, `build`, `check`, then attach the built file or put it on a `Prototype:` line. The `groundwork-pages` skill has the details.

## Prototypes

- **An attached page** is kept with the message as sent, so it opens wherever the Inbox does, for as long as the thread lasts. Prefer it.
- **A running app** goes on `Prototype: http://localhost:<port>`. The Inbox shows it through its own proxy, so it opens from any device that reaches the Inbox, but only while the app runs. Run it under a process manager, so it outlives the session, and stop it once the question is answered. The Inbox refuses the line when nothing answers there.
- **An https address** loads straight in the reader's browser, so only where that address is reachable.

## Components inside a message

A html block in a message may load scripts from the web, so it can use Groundwork's elements directly:

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@timmo001/groundwork-pages@<version>/generated/themes.css" />
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/@timmo001/groundwork-pages@<version>/generated/inbox.css" />
<script type="module" src="https://cdn.jsdelivr.net/npm/@timmo001/groundwork-pages@<version>/generated/elements.js"></script>
<gw-steps items='[{"label":"Write it","state":"done"},{"label":"Review it","state":"doing"}]'></gw-steps>
```

`inbox.css` puts the tokens on the Inbox's own colors. A block shows up to 480 px before Show more, so keep it small; anything bigger is a page.
