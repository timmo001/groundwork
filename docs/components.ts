/**
 * The site's own components for Blume: the header and banner in the layout,
 * and the ones the MDX pages use, such as `<Demo>` and `<ThemePreview>`.
 *
 * @module
 */
import DemoFrame from "@timmo001/docs-kit/blume/demo-frame.astro";
import DemoVideo from "@timmo001/docs-kit/blume/demo-video.astro";
import DemoStage from "@timmo001/docs-kit/blume/demo-stage.astro";
import Feature from "@timmo001/docs-kit/blume/feature.astro";
import FeatureGrid from "@timmo001/docs-kit/blume/feature-grid.astro";
import HomeBanner from "@timmo001/docs-kit/blume/home-banner.astro";
import InstallOption from "@timmo001/docs-kit/blume/install-option.astro";
import InstallSwitch from "@timmo001/docs-kit/blume/install-switch.astro";
import LandingOpening from "@timmo001/docs-kit/blume/landing-opening.astro";
import Question from "@timmo001/docs-kit/blume/question.astro";
import { defineComponents } from "blume";
import AppTones from "./components/app-tones.astro";
import Demo from "./components/demo.astro";
import DemoApp from "./components/demo-app.astro";
import ElementApi from "./components/element-api.astro";
import FontSpecimen from "./components/font-specimen.astro";
import HeaderSearch from "./components/header-search.astro";
import HomeSample from "./components/home-sample.astro";
import LabelSet from "./components/label-set.astro";
import MovedSections from "./components/moved-sections.astro";
import OverlayPlayer from "./components/overlay-player.astro";
import OwnLook from "./components/own-look.astro";
import PageCards from "./components/page-cards.astro";
import RepoKinds from "./components/repo-kinds.astro";
import ThemeGrid from "./components/theme-grid.astro";
import ThemePreview from "./components/theme-preview.astro";
import ThemeSwatches from "./components/theme-swatches.astro";
import ThemeEditor from "./components/theme-editor.astro";
import TokenScale from "./components/token-scale.astro";
import WidgetMocks from "./components/widget-mocks.astro";

export default defineComponents({
  layout: {
    PageHeader: HomeBanner,
    Search: HeaderSearch,
  },
  mdx: {
    AppTones,
    Demo,
    DemoApp,
    DemoFrame,
    DemoVideo,
    DemoStage,
    Feature,
    FeatureGrid,
    InstallOption,
    InstallSwitch,
    LandingOpening,
    Question,
    ElementApi,
    FontSpecimen,
    HomeSample,
    LabelSet,
    MovedSections,
    OverlayPlayer,
    OwnLook,
    PageCards,
    RepoKinds,
    ThemeGrid,
    ThemePreview,
    ThemeEditor,
    ThemeSwatches,
    TokenScale,
    WidgetMocks,
  },
});
