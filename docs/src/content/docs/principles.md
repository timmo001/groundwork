---
title: Principles
description: What Groundwork apps share, what each app chooses and how to check a screen against the interface rules.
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

## Systems and updates

- **Share operations across tools.** Use the latest [Effect](/systems/effect) versions for SDKs, CLIs, servers and MCP, and [Atoms](/systems/effect/lit) for app state.
- **Give agents access.** Include every page in `llms.txt` and the docs MCP server, give each job a skill and expose each system through [agent tools](/systems/agents).
- **Use the same contracts in any language.** TypeScript is one implementation. A Go service, for example, follows the same docs and test cases. Build what it needs locally until a second project in that language makes sharing worthwhile.
- **Let the design evolve with the apps.** The design itself has no versions or releases. Apps pin package versions and record the source commit for [synced copies](/workflow/sync). The update system carries changes to them.
- **Support only the latest release.** Each app supports its latest release and clients support the latest service. Ship a breaking change and its migration together, signing clients in again if needed. Remove the old behavior as soon as the affected clients have updated.

## References

- Home Assistant: [Principles](https://contributors.home-assistant.io/design/principles/) · [Code](https://github.com/home-assistant/frontend)
- Web Awesome: [Docs](https://webawesome.com/docs/) · [Code](https://github.com/shoelace-style/webawesome)
