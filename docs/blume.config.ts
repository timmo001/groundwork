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
      sidebar: [
        "/",
        "/principles",
        "/setup",
        "/deploying",
        "/agents",
        "/targets",
        "/behavior",
        "/sync",
        {
          label: "Presenting",
          root: "/presenting",
          items: [
            "/presenting/messages",
            "/presenting/pages",
            "/presenting/visuals",
          ],
        },
        {
          label: "Templates",
          root: "/templates",
          items: ["/templates/app", "/templates/report"],
        },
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
            "/themes/base",
            "/themes/glazing",
            "/themes/survey",
            "/themes/slate",
            "/themes/bridge",
            "/themes/snag",
            "/themes/optional",
            "/themes/contrast",
            "/themes/writing-a-theme",
          ],
        },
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
          label: "Components",
          root: "/components",
          items: [
            "/components/actions",
            "/components/inputs",
            "/components/display",
            "/components/feedback",
            "/components/overlays",
            "/components/layout",
          ],
        },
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
  }),
);
