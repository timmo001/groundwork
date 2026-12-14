import { docsConfig } from "@timmo001/docs-kit/blume";
import { defineConfig } from "blume";

export default defineConfig(
  docsConfig({
    title: "Groundwork",
    description:
      "The groundwork for designing and building apps, sites, CLIs, terminal UIs, Omarchy panels and agents.",
    site: "groundwork.timmo.dev",
    github: { owner: "timmo001", repo: "groundwork" },
    redirects: [
      { from: "/demo", to: "/templates/app" },
      { from: "/reports", to: "/presenting/pages" },
      // What's built is in the changelog, and what's planned in the issues
      { from: "/roadmap/:slug*", to: "/changelog" },
    ],
    navigation: {
      // The components have a tab of their own, which scopes the sidebar to
      // the Components group; every other page shows the guide without it
      tabs: [
        { label: "Guide", path: "/" },
        { label: "Components", path: "/components" },
      ],
      sidebar: {
        // Flat groups: Blume's folding `group` display puts each group's
        // link inside the <summary> that folds it, which axe fails as
        // nested controls
        items: [
          {
            label: "Start",
            display: "flat",
            items: [
              "/",
              "/principles",
              "/setup",
              {
                label: "Templates",
                root: "/templates",
                items: ["/templates/app", "/templates/report"],
              },
              "/targets",
            ],
          },
          {
            label: "Design",
            display: "flat",
            items: [
              {
                label: "Foundations",
                root: "/foundations",
                items: [
                  "/foundations/color",
                  "/foundations/type",
                  "/foundations/spacing",
                  "/foundations/iconography",
                  "/foundations/shape",
                  "/foundations/motion",
                  "/foundations/layout",
                ],
              },
              {
                label: "Themes",
                root: "/themes",
                items: [
                  "/themes/using",
                  "/themes/your-own",
                  "/themes/app-tones",
                  "/themes/writing-a-theme",
                  "/themes/contrast",
                  {
                    label: "The themes",
                    items: [
                      "/themes/base",
                      "/themes/glazing",
                      "/themes/survey",
                      "/themes/slate",
                      "/themes/bridge",
                      "/themes/snag",
                      "/themes/optional",
                    ],
                  },
                ],
              },
              {
                label: "Interfaces",
                root: "/interfaces",
                items: [
                  "/interfaces/content",
                  "/interfaces/responding",
                  "/interfaces/keys",
                  "/interfaces/touch",
                  "/interfaces/help",
                  "/interfaces/controls-over-a-picture",
                  "/interfaces/zooming-a-picture",
                  "/interfaces/steering",
                ],
              },
            ],
          },
          {
            label: "Systems",
            display: "flat",
            items: [
              {
                label: "Behavior",
                root: "/behavior",
                items: [
                  "/behavior/clis-and-agents",
                  "/behavior/notifications",
                  "/behavior/pairing",
                  "/behavior/client-keys",
                ],
              },
              "/agents",
              {
                label: "Effect",
                root: "/effect",
                items: [
                  "/effect/services",
                  "/effect/schema",
                  "/effect/cli-and-agents",
                  "/effect/lit",
                  "/effect/platform",
                ],
              },
            ],
          },
          {
            label: "Platforms",
            display: "flat",
            items: [
              {
                label: "Terminal",
                root: "/terminal",
                items: ["/terminal/components"],
              },
              {
                label: "Desktop",
                root: "/desktop",
                items: ["/desktop/building", "/desktop/panels"],
              },
              {
                label: "Phones",
                root: "/phones",
                items: ["/phones/pwa", "/phones/android", "/phones/shell"],
              },
            ],
          },
          {
            label: "Workflow",
            display: "flat",
            items: [
              {
                label: "Conventions",
                root: "/conventions",
                items: [
                  "/conventions/labels",
                  "/conventions/repositories",
                  "/conventions/release-notes",
                ],
              },
              {
                label: "Presenting",
                root: "/presenting",
                items: [
                  "/presenting/messages",
                  "/presenting/pages",
                  "/presenting/visuals",
                ],
              },
              "/sync",
              "/deploying",
            ],
          },
          {
            label: "Components",
            root: "/components",
            items: [
              {
                label: "Using them",
                display: "flat",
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
                  "/components/date-picker",
                  "/components/option-list",
                  "/components/sortable-list",
                  "/components/volume",
                  "/components/filter",
                  "/components/other-inputs",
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
                  "/components/diagram",
                  "/components/pairing",
                  "/components/status",
                  "/components/meters-and-gauges",
                  "/components/reports-and-plans",
                  "/components/other-display",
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
                  "/components/other-feedback",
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
                ],
              },
              {
                label: "Layout",
                root: "/components/layout",
                items: [
                  "/components/app-bar",
                  "/components/page-header-and-section-title",
                  "/components/side-layout",
                  "/components/nav-list",
                  "/components/stack-row-and-grid",
                  "/components/control-bar",
                  "/components/control-group",
                  "/components/other-layout",
                ],
              },
            ],
          },
        ],
      },
    },
  }),
);
