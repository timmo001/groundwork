# Kinds of page

Each kind's structure, top to bottom. `new` copies a template for report, findings, mockup, plan and explainer; review uses the report template with its own structure.

| Kind | Structure | App bar |
| --- | --- | --- |
| `report` | The outcome in an alert, the headline numbers (`stats`), a summary that points at each part, the parts as sections, the long detail folded | Yes |
| `findings` | Written as Markdown (`new findings`, then `findings`): the question and a tag legend, the summary as the top alert linking to each section, each section with its evidence and a link back, the gaps as headed blocks, the sources folded with their tag | Yes |
| `review` | What changed and why, the parts worth a close read, the checks run, the rest folded | Yes |
| `plan` | The plan in a sentence, an overview diagram, the steps (`gw-steps`), the decisions already made (`gw-decision`), the detail folded | No |
| `explainer` | The idea in two sentences, an overview diagram, a card for each part, each part's detail folded with its own diagram | Yes |
| `mockup` | What changes in a sentence, then the screen before and after (`gw-compare` around two `gw-frame`s) | No |

## Rules for every kind

- The first thing on the page is the outcome, in plain words.
- One alert at most near the top; tones mean the same as in a message: success when something landed, warning or danger when something's wrong, info for the summary.
- A summary links to its parts (`pointsTo`), each part links back (`backTo`), and options are marked in place (`picked`, `turnedDown`).
- Long lists and evidence go in folds (`gw-expansion`), so the page reads top to bottom in a minute.
- Pictures are embedded, never linked beside the page.
- A page published as a link has a preview: its title and description are the card's text, `--url` and `--image` (a 1200x630 PNG from `groundwork-pages preview`) complete it. Build the card first, upload it, then build the page pointing at it; `SKILL.md` has the order.
- No personal paths or machine names in a page that may be shared.
