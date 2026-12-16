# Blocks and elements

In a page written as HTML, use the elements; in code, the block functions from `@timmo001/groundwork-pages` render the same elements. The [Components](https://groundwork.timmo.dev/components) pages document every attribute.

| Element | Block | Use it for | Key attributes |
| --- | --- | --- | --- |
| `gw-alert` | `alert` | The outcome or a status | `tone`, `heading` |
| `gw-card` in `gw-grid` | `cards` | A part with a heading, linked or not | `heading`, `description`, `href` |
| `gw-expansion` | `expansion` | Detail read only when wanted | `heading`, `description`, `open` |
| `gw-facts` | `facts` | Label and value pairs | `items` (JSON `[{ label, value }]`) |
| `gw-table` | `table` | Rows that sort, search, group and filter | In code: `table({ label, columns: [{ id, header, numeric?, wide? }], rows })` (rows key cells by column `id`) |
| `gw-badge`, `gw-chip` | `badge`, `chip`, `picked`, `turnedDown` | A state, a count, a pick | `tone` |
| `gw-steps` | `steps` | Steps with a state each | `items` (JSON `[{ label, detail?, state }]`; state `done`, `doing`, `todo`, `needs-you` or `dropped`) |
| `gw-diagram` | `diagram` | Mermaid source as its text, or a small flow | text content or `source`; or `nodes`, `edges`, `direction`; `label` |
| `gw-compare` | `compare` | Options, or a before and after | `mode` (`before-after`), `picked`; each child pane has `data-heading` |
| `gw-decision` | `decision` | A settled decision | `heading`, `chosen`, `why`, `cost`, `turned-down` (JSON `[{ label, tradeoff }]`) |
| `gw-frame` | `frame` | A device around a mockup | `device` (`window`, `phone`, `tablet`, `desktop`), `heading` |
| `figure` | `picture` | A screenshot with a caption | In code: `picture({ src: await embed(path), alt, caption })` |

Page-only blocks in code: `section`, `heading`, `paragraph`, `note`, `stats`, `breakdown`, `progress`, `list`, `link`, `pointsTo`, `backTo`. Anything a summary links to takes an `id`.

Every word an element shows has a `*-label` attribute, for a page in another language.
