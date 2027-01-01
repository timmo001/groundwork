import { docsConfig } from "@timmo001/docs-kit/blume";
import { defineConfig } from "blume";

/** A section's old top-level folder, now under its tab, with what's below it */
const movedUnder = (section: string, folder: string) => [
  { from: `/${folder}`, to: `/${section}/${folder}` },
  { from: `/${folder}/:slug*`, to: `/${section}/${folder}/:slug*` },
];

export default defineConfig(
  docsConfig({
    title: "Groundwork",
    description:
      "The groundwork for designing and building apps, sites, CLIs, terminal UIs, Omarchy panels and agents.",
    site: "groundwork.timmo.dev",
    github: { owner: "timmo001", repo: "groundwork" },
    redirects: [
      { from: "/demo", to: "/templates/app" },
      { from: "/reports", to: "/workflow/presenting/pages" },
      // What's built is in the changelog, and what's planned in the issues
      { from: "/roadmap/:slug*", to: "/changelog" },
      // The pages of small components were "Other <category>" in 0.69.2,
      // whose docstrings link to them; the #section carries through
      { from: "/components/other-inputs", to: "/components/settings-controls" },
      { from: "/components/other-display", to: "/components/text-keys-and-codes" },
      {
        from: "/components/other-feedback",
        to: "/components/spinners-fades-and-empty-states",
      },
      {
        from: "/components/other-layout",
        to: "/components/sections-dividers-and-frames",
      },
      // Each section moved under its tab in 0.69.3; releases before it link
      // to the old addresses
      ...movedUnder("design", "foundations"),
      ...movedUnder("design", "themes"),
      ...movedUnder("design", "interfaces"),
      ...movedUnder("systems", "behavior"),
      ...movedUnder("systems", "effect"),
      { from: "/agents", to: "/systems/agents" },
      ...movedUnder("platforms", "terminal"),
      ...movedUnder("platforms", "desktop"),
      ...movedUnder("platforms", "phones"),
      { from: "/targets", to: "/platforms" },
      ...movedUnder("workflow", "conventions"),
      ...movedUnder("workflow", "presenting"),
      { from: "/sync", to: "/workflow/sync" },
      { from: "/deploying", to: "/workflow/deploying" },
    ],
    search: {
      // Element names, token names and commands are mostly in code
      indexing: { includeCodeBlocks: true },
      popular: [
        { href: "/setup", icon: "rocket", label: "Setup" },
        { href: "/components", icon: "blocks", label: "Components" },
        { href: "/design/themes/using", icon: "palette", label: "Using a theme" },
        { href: "/design/foundations/color", icon: "swatch-book", label: "Color" },
        { href: "/design/interfaces", icon: "pointer", label: "Interfaces" },
        { href: "/workflow/presenting/messages", icon: "message-square", label: "Messages" },
      ],
    },
    navigation: {
      // A tab per section. Under a tab the sidebar shows only that section's
      // groups, matched on the tab's path, so a section's name is never
      // stacked over its groups' names; Start shows the pages under no tab
      tabs: [
        { label: "Start", path: "/" },
        { label: "Design", path: "/design" },
        { label: "Components", path: "/components" },
        { label: "Systems", path: "/systems" },
        { label: "Platforms", path: "/platforms" },
        { label: "Workflow", path: "/workflow" },
      ],
      sidebar: {
        // Flat groups: Blume's folding `group` display puts each group's
        // link inside the <summary> that folds it, which axe fails as
        // nested controls
        items: [
          "/",
          "/principles",
          "/setup",
          {
            label: "Templates",
            root: "/templates",
            items: ["/templates/app", "/templates/report"],
          },
          {
            label: "Design",
            root: "/design",
            items: [
              {
                label: "Foundations",
                root: "/design/foundations",
                items: [
                  "/design/foundations/color",
                  "/design/foundations/type",
                  "/design/foundations/spacing",
                  "/design/foundations/iconography",
                  "/design/foundations/shape",
                  "/design/foundations/motion",
                  "/design/foundations/layout",
                ],
              },
              {
                label: "Themes",
                root: "/design/themes",
                items: [
                  "/design/themes/using",
                  "/design/themes/your-own",
                  "/design/themes/app-tones",
                  "/design/themes/writing-a-theme",
                  "/design/themes/contrast",
                ],
              },
              {
                label: "Every theme",
                items: [
                  "/design/themes/base",
                  "/design/themes/glazing",
                  "/design/themes/survey",
                  "/design/themes/slate",
                  "/design/themes/bridge",
                  "/design/themes/snag",
                  "/design/themes/optional",
                ],
              },
              {
                label: "Interfaces",
                root: "/design/interfaces",
                items: [
                  "/design/interfaces/content",
                  "/design/interfaces/responding",
                  "/design/interfaces/keys",
                  "/design/interfaces/touch",
                  "/design/interfaces/help",
                  "/design/interfaces/controls-over-a-picture",
                  "/design/interfaces/zooming-a-picture",
                  "/design/interfaces/steering",
                ],
              },
            ],
          },
          {
            label: "Components",
            root: "/components",
            items: [
              {
                label: "Using them",
                items: [
                  "/components/install",
                  "/components/styling",
                  "/components/lit",
                  "/components/accessibility",
                  "/components/helpers",
                ],
              },
              {
                label: "Actions",
                root: "/components/actions",
                items: [
                  "/components/button",
                  "/components/menu-button",
                  "/components/context-menu",
                  "/components/segmented-control",
                  "/components/theme-picker",
                ],
              },
              {
                label: "Inputs",
                root: "/components/inputs",
                items: [
                  "/components/input",
                  "/components/select",
                  "/components/choice-group",
                  "/components/date-picker",
                  "/components/option-list",
                  "/components/suggestions",
                  "/components/sortable-list",
                  "/components/volume",
                  "/components/filter",
                  "/components/filter-bar",
                  "/components/settings-controls",
                ],
              },
              {
                label: "Display",
                root: "/components/display",
                items: [
                  "/components/card",
                  "/components/expansion-panel",
                  "/components/table",
                  "/components/list",
                  "/components/code",
                  "/components/video",
                  "/components/diagram",
                  "/components/diff",
                  "/components/pairing",
                  "/components/status",
                  "/components/mark",
                  "/components/meters-and-gauges",
                  "/components/reports-and-plans",
                  "/components/text-keys-and-codes",
                ],
              },
              {
                label: "Feedback",
                root: "/components/feedback",
                items: [
                  "/components/loading",
                  "/components/banner",
                  "/components/notifications",
                  "/components/toast",
                  "/components/spinners-fades-and-empty-states",
                ],
              },
              {
                label: "Overlays",
                root: "/components/overlays",
                items: [
                  "/components/popover",
                  "/components/sheet",
                  "/components/dialog",
                  "/components/command-menu",
                  "/components/image-viewer",
                  "/components/annotations",
                ],
              },
              {
                label: "Layout",
                root: "/components/layout",
                items: [
                  "/components/app-bar",
                  "/components/page-header-and-section-title",
                  "/components/side-layout",
                  "/components/dock-layout",
                  "/components/split-layout",
                  "/components/resize-handle",
                  "/components/nav-list",
                  "/components/stack-row-and-grid",
                  "/components/control-bar",
                  "/components/control-group",
                  "/components/sections-dividers-and-frames",
                ],
              },
            ],
          },
          {
            label: "Systems",
            root: "/systems",
            items: [
              "/systems/agents",
              {
                label: "Behavior",
                root: "/systems/behavior",
                items: [
                  "/systems/behavior/clis-and-agents",
                  "/systems/behavior/notifications",
                  "/systems/behavior/pairing",
                  "/systems/behavior/client-keys",
                ],
              },
              {
                label: "Effect",
                root: "/systems/effect",
                items: [
                  "/systems/effect/services",
                  "/systems/effect/schema",
                  "/systems/effect/cli-and-agents",
                  "/systems/effect/lit",
                  "/systems/effect/platform",
                ],
              },
            ],
          },
          {
            label: "Platforms",
            root: "/platforms",
            items: [
              {
                label: "Terminal",
                root: "/platforms/terminal",
                items: ["/platforms/terminal/components"],
              },
              {
                label: "Desktop",
                root: "/platforms/desktop",
                items: ["/platforms/desktop/building", "/platforms/desktop/panels"],
              },
              {
                label: "Phones",
                root: "/platforms/phones",
                items: [
                  "/platforms/phones/pwa",
                  "/platforms/phones/android",
                  "/platforms/phones/shell",
                "/platforms/phones/widgets",
                ],
              },
            ],
          },
          {
            label: "Workflow",
            root: "/workflow",
            items: [
              "/workflow/sync",
              "/workflow/deploying",
              "/workflow/app-demos",
              "/workflow/demo-videos",
              "/workflow/landing-pages",
              {
                label: "Conventions",
                root: "/workflow/conventions",
                items: [
                  "/workflow/conventions/labels",
                  "/workflow/conventions/repositories",
                  "/workflow/conventions/release-notes",
                ],
              },
              {
                label: "Presenting",
                root: "/workflow/presenting",
                items: [
                  "/workflow/presenting/messages",
                  "/workflow/presenting/pages",
                  "/workflow/presenting/visuals",
                  "/workflow/presenting/videos",
                ],
              },
            ],
          },
        ],
      },
    },
  }),
);
