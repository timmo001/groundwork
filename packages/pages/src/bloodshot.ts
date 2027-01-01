/**
 * The one Bloodshot release Groundwork renders with, pinned here. Only the
 * installed program is used so far, and only when it's exactly that release.
 *
 * @module
 */
export const bloodshotVersion = "0.1.2";

export const findBloodshot = async (): Promise<string> => {
  const path = Bun.which("bloodshot");

  if (path === null) {
    throw new Error(`bloodshot ${bloodshotVersion} isn't installed`);
  }

  if (Bun.which("ffmpeg") === null) {
    throw new Error("bloodshot needs ffmpeg, which isn't installed");
  }

  const asked = Bun.spawn([path, "--version"], { stdout: "pipe" });
  const said = (await new Response(asked.stdout).text()).trim();

  if (said !== `bloodshot ${bloodshotVersion}`) {
    throw new Error(
      `${path} is "${said}"; Groundwork renders with ${bloodshotVersion}`,
    );
  }

  return path;
};
