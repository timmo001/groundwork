---
title: Principles
description: What Groundwork apps share, what each app chooses, how to check a screen against the interface rules and how fast to move.
search:
  keywords:
    - design rules
    - native controls
    - host themes
    - CSS custom properties
    - accessibility
    - touch targets
    - groundwork-interfaces
    - agent tools
    - breaking changes
    - pace
    - try first
    - check first
    - suggest first
---

Use the same data and behavior rules across [platforms](/platforms). Give each app its own look and use the controls people know on their device.

## Themes and native controls

- **Start with data.** Store [themes](/design/themes), tokens and behavior rules as data. Generate each platform's output from that data instead of porting a web design.
- **Choose a theme for each app.** Set its color, shape, density, type and surface accents. Groundwork has its own design rather than using Material.
- **Follow the host.** [Home Assistant cards](/design/themes/your-own#home-assistant-cards) use Home Assistant's variables, [Omarchy panels](/platforms/desktop/panels) use the desktop theme and plain CLI output uses the terminal's palette.
- **Start with native controls.** Use the browser's buttons, inputs and dialogs, the terminal's colors and keys, and Quickshell's types in a panel. Add components where those fall short.
- **Share CSS variables across the page.** Web apps use global CSS custom properties without Tailwind or utility classes.

## Components and behavior

- **Build from small parts.** Use framework-free [web components](/components) with thin wrappers for the host framework, OpenTUI for [terminals](/platforms/terminal) and QML for panels. [Build composites from the base elements](/components/install#building-from-parts). Each works on its own and is defined only when imported.
- **Design how the app responds.** [CLIs and agent tools](/systems/behavior/clis-and-agents), [agent messages](/workflow/presenting), progress, [status and notifications](/systems/behavior/notifications) follow conventions just as buttons do.
- **Build in [accessibility](/components/accessibility).** Give every component keyboard support, visible focus, labels and enough contrast. Keep accessible names when labels hide and expose all text through attributes for translation. Stop movement under reduced motion. In forced colors mode, use system colors for states shown only by a fill.
- **Keep long views fast.** Components draw only the visible part of long content, draw a fold's contents when it first opens and keep [view state](/design/interfaces/content#view-state) with `storage-key`.

## Interfaces

Use these rules to review a screen, or have the `groundwork-interfaces` skill check it against the [interface guidelines](/design/interfaces).

- **Nothing gets in the way.** [Place controls beside the content](/design/foundations/layout) people are reading or watching. [Overlays](/components/overlays#staying-out-of-the-way) leave it in view unless there's no room left.
- **Everything can be pressed with a finger.** On touch screens, give even small controls a [hit area of at least 44px](/design/foundations/spacing#touch-targets). Hit areas never overlap.
- **One press does one thing.** [Show the result immediately](/design/interfaces/responding). Closing an overlay never activates what's underneath. [Page shortcuts](/design/interfaces/keys) leave keys to the field or control using them.
- **Things travel, they don't jump.** Use [motion](/design/foundations/motion) to show a change of position, size or container. Show where something came from and send it back the same way, like a menu opening from its button.
- **Share the layout.** When several views share a layout, [build one element](/components/install#building-from-parts) with slots and properties for what varies.
- **Cite the pattern.** Base each value and pattern on a design system, standard or research. List sources under References on each page and explain any differences in the text.

## How fast to move [#pace]

Use the newest thing that works best, and know how you'd go back before you switch. How much checking comes first depends on who a bad change would reach. The pace doesn't decide what agents ask you, or which changes get a review.

| Pace | When | How a change goes |
| --- | --- | --- |
| **Try first** | Only you depend on the project | Pass its checks, use the change for real, then fix it or go back. |
| **Check first** | It's yours, and other people depend on it | Test the change and what it could break, then ship. Good tests are what make this fast. |
| **Suggest first** | It's someone else's | Make the case in an issue, a discussion or a pull request, at the project's pace. Its maintainers decide. |

- **Standards hold at every pace.** Moving fast never skips them, whether they're Groundwork's own or shared ones such as WCAG. Replace one when a better one turns up, and say why.
- **Habit isn't a standard.** In 1976, Computerworld reported Grace Hopper calling "We've always done it that way" the most dangerous phrase a data processing manager can use. Ask what a choice is for and what the evidence says. That holds in someone else's project too: being careful there doesn't mean leaving things as they are.
- **Keep a way back.** Go back to an earlier commit or release, or to an alternative the standard lists. That's a way to restore, not old code to keep: [support only the latest release](#systems-and-updates). When a change can't be undone, such as deleting people's data, check before you make it, whatever the pace.
- **Make your own suggestions.** In someone else's project, the person suggests the change, not their agent. An agent can help prepare it, and posts only what they've asked for and read.

## Systems and updates

- **Share operations across tools.** Use the latest [Effect](/systems/effect) versions for SDKs, CLIs, servers and MCP, and [Atoms](/systems/effect/lit) for app state.
- **Give agents access.** Include every page in `llms.txt` and the docs MCP server, give each job a skill and expose each system through [agent tools](/systems/agents).
- **Use the same contracts in any language.** TypeScript is one implementation. A Go service, for example, follows the same docs and test cases. Build what it needs locally until a second project in that language makes sharing worthwhile.
- **Let the design evolve with the apps.** The design itself has no versions or releases. Apps pin package versions and record the source commit for [synced copies](/workflow/sync). The update system carries changes to them.
- **Support only the latest release.** Each app supports its latest release and clients support the latest service. Ship a breaking change and its migration together, signing clients in again if needed. Remove the old behavior as soon as the affected clients have updated.

## References

- Home Assistant: [Principles](https://contributors.home-assistant.io/design/principles/) · [Code](https://github.com/home-assistant/frontend)
- Web Awesome: [Docs](https://webawesome.com/docs/) · [Code](https://github.com/shoelace-style/webawesome)
- Computerworld, January 26, 1976, page 9: [Quote Investigator](https://quoteinvestigator.com/2014/11/27/always-done/)
