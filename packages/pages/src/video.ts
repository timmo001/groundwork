/**
 * Public API for `@timmo001/groundwork-pages/video`: performing a take on a
 * Linux/Hyprland desktop, and reading what it left.
 *
 * @module
 */
export {
  demoSteps,
  performVideo,
  requireGpuScreenRecorder,
  type PerformVideoOptions,
  type PerformVideoResult,
} from "./video-perform.ts";

export {
  parseActiveWindowJson,
  parseHyprMonitorsJson,
  parseShotListText,
  type ActiveWindowInfo,
  type MonitorInfo,
  type PromptMode,
  type ShotList,
  type ShotStep,
} from "./video-perform-types.ts";

export {
  formatEventsJsonl,
  parseEventsJsonl,
  parseTakeMetaText,
  type CaptureRect,
  type ClickEvent,
  type KeyEvent,
  type KeyLogMode,
  type PerformEvent,
  type PerformTakeMeta,
  type PointerEvent,
  type ScrollEvent,
  type StepEvent,
} from "./take.ts";
