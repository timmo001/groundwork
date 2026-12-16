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
  axisTicks,
  formatAxisValue,
  formatSpeedLabel,
  fromSeconds,
  interpolateWaypoints,
  isAxisValid,
  parseSize,
  playheadOpacity,
  recommendedSpeed,
  sweepDuration,
  sweepKeyframes,
  sweepValue,
  toSeconds,
  type CursorPose,
  type CursorWaypoint,
  type TimingLane,
  type TimingSpan,
  type TimingTone,
  type TimingUnit,
  type VideoKeyframe,
  type VideoSize,
} from "./video-sweep.ts";
