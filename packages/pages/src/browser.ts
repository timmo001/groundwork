/**
 * The headless Chromium that `preview` and `demo` draw in. Loads
 * `playwright-core` only when one of them runs, and prefers an installed
 * Chromium binary before falling back to Playwright's download.
 *
 * @module
 */
import { existsSync } from "node:fs";
import type { Browser } from "playwright-core";

/**
 * Finds an installed Chromium or Chrome binary on this machine, returning
 * `undefined` when none is found so Playwright can try its own download.
 */
export const findSystemChromium = (explicit?: string): string | undefined => {
  const candidates = [
    explicit,
    process.env.GW_VIDEO_BROWSER,
    process.env.CHROMIUM_PATH,
    Bun.which("chromium") ?? undefined,
    Bun.which("chromium-browser") ?? undefined,
    Bun.which("google-chrome") ?? undefined,
    Bun.which("google-chrome-stable") ?? undefined,
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ];

  for (const candidate of candidates) {
    if (candidate !== undefined && candidate !== "" && existsSync(candidate)) {
      return candidate;
    }
  }

  return undefined;
};

/** Chromium's own binaries, where `/usr/bin` holds a wrapper script. */
const chromiumBinaries = [
  "/usr/lib/chromium/chromium",
  "/usr/lib64/chromium-browser/chromium-browser",
  "/opt/google/chrome/chrome",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Chromium.app/Contents/MacOS/Chromium",
];

/**
 * Launches headless Chromium via dynamically imported `playwright-core`,
 * preferring an installed Chromium binary and falling back to Playwright's own.
 */
export const launchBrowser = async (
  explicitExecutablePath: string | undefined,
  purpose: string,
  extra: readonly string[] = [],
  /**
   * `demo` records as it will anywhere: Playwright's own Chromium or a real
   * binary, never a wrapper that adds the user's flags and extensions, video
   * decoded in software, and Ctrl+C left to the caller, which cleans up more.
   */
  { demo = false }: { readonly demo?: boolean } = {},
): Promise<Browser> => {
  const { chromium } = await import("playwright-core");

  const named = demo
    ? Object.entries({
        "The executable path": explicitExecutablePath,
        GW_VIDEO_BROWSER: process.env.GW_VIDEO_BROWSER,
        CHROMIUM_PATH: process.env.CHROMIUM_PATH,
      }).flatMap(([name, path]) =>
        path === undefined || path === "" ? [] : [{ name, path }],
      )
    : [];

  const missing = named.find(({ path }) => !existsSync(path));

  if (missing !== undefined) {
    throw new Error(
      `${missing.name} names ${missing.path}, and there's nothing there`,
    );
  }

  const options = {
    headless: true,
    args: [
      "--font-render-hinting=none",
      "--autoplay-policy=no-user-gesture-required",
      // Hardware decoding fails in headless Chromium on some graphics cards.
      ...(demo ? ["--disable-accelerated-video-decode"] : []),
      ...extra,
    ],
    handleSIGINT: !demo,
    handleSIGTERM: !demo,
    handleSIGHUP: !demo,
  };

  const systemPath = demo
    ? named[0]?.path
    : findSystemChromium(explicitExecutablePath);

  if (systemPath !== undefined) {
    return chromium.launch({ ...options, executablePath: systemPath });
  }

  try {
    return await chromium.launch(options);
  } catch (error) {
    const real = demo
      ? chromiumBinaries.find((each) => existsSync(each))
      : undefined;

    if (real !== undefined) {
      return chromium.launch({ ...options, executablePath: real });
    }

    const detail = error instanceof Error ? error.message : String(error);

    throw new Error(
      `No Chromium browser found for ${purpose}. Install chromium on your system, set CHROMIUM_PATH, or run: bunx playwright-core install chromium\n(${detail})`,
      { cause: error },
    );
  }
};
