/**
 * Set the loader before the UI entry point defines gw-diff, so its demos
 * never show the fallback first.
 */
import { setDiffsLoader } from "@timmo001/groundwork-ui/diffs.ts";

setDiffsLoader(() => import("@pierre/diffs"));
