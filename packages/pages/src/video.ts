/**
 * Public video API for `@timmo001/groundwork-pages/video`: timing sweep math,
 * pre-encode key frame checks, headless Chromium capture and ffmpeg encoding.
 *
 * @module
 */
export {
  findSystemChromium,
  launchVideoBrowser,
  openVideoPage,
  prepareVideoHtml,
  type OpenVideoPageOptions,
  type VideoSession,
} from "./video-browser.ts";

export {
  checkOpenVideoSession,
  checkVideoPage,
  type CheckVideoOptions,
  type KeyframeCapture,
  type VideoCheckIssue,
  type VideoCheckResult,
} from "./video-check.ts";

export {
  defaultMaxBytes,
  renderVideoPage,
  requireFfmpeg,
  type RenderVideoOptions,
  type RenderVideoResult,
} from "./video-render.ts";

export {
  cutPerformTake,
  performVideo,
  probeVideo,
  requireAutoEditor,
  requireGpuScreenRecorder,
  type CutPerformTakeOptions,
  type PerformVideoOptions,
  type PerformVideoResult,
} from "./video-perform.ts";

export {
  buildPerformPageHtml,
  computeClipBox,
  computeMotionRegion,
  mapEventsToStage,
  parseAutoEditorTimeline,
  parseTimebase,
  remapStepTime,
  remapTime,
  type PerformCaptionCue,
  type PerformKeyCue,
  type StageClipBox,
} from "./video-perform-timeline.ts";

export {
  formatEventsJsonl,
  parseAutoEditorTimelineText,
  parseEventsJsonl,
  parseShotListText,
  parseTakeMetaText,
  type AutoEditorTimeline,
  type CaptureRect,
  type ClickEvent,
  type KeptSegment,
  type KeyEvent,
  type KeyLogMode,
  type MonitorInfo,
  type PerformEvent,
  type PerformKind,
  type PerformTakeMeta,
  type PointerEvent,
  type PromptMode,
  type ScrollEvent,
  type ShotList,
  type ShotStep,
  type StepEvent,
} from "./video-perform-types.ts";

export {
  axisTicks,
  cubicBezier,
  ease,
  formatAxisValue,
  formatSpeedLabel,
  fromSeconds,
  interpolateWaypoints,
  isAxisValid,
  parseSize,
  parseVideoMode,
  playheadOpacity,
  recommendedSpeed,
  sweepDuration,
  sweepKeyframes,
  sweepValue,
  toSeconds,
  tween,
  videoEasings,
  videoModes,
  videoMotion,
  videoSizes,
  type CursorPose,
  type CursorWaypoint,
  type TimingLane,
  type TimingSpan,
  type TimingTone,
  type TimingUnit,
  type VideoEasing,
  type VideoKeyframe,
  type VideoMode,
  type VideoSize,
} from "./video-sweep.ts";
