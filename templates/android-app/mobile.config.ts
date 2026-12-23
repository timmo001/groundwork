/**
 * The app's shell config: what the Android shell gives it. Every default is
 * on unless it's turned off here, such as `push: false`. The build writes it
 * to the app's assets as JSON for the shell, and the page reads it too.
 */
import { defineMobileConfig } from "@timmo001/groundwork-mobile";

// Demo only: the phone's own pushes answer their actions in place, and
// serve.ts's hosted page may use the bridge
export default defineMobileConfig({
  answerInPlace: true,
  origins: ["http://localhost:7371"],
});
