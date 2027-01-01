/**
 * Headless Chromium launcher and page preparation for `groundwork-pages video`.
 * Loads `playwright-core` dynamically only when a video command runs, prefers
 * an installed Chromium binary before falling back to Playwright's download,
 * and inlines Groundwork's generated `themes.css` and `elements.js` directly
 * into the HTML so pages never rely on `file://` stylesheets.
 *
 * @module
 */
import { existsSync } from "node:fs";
import { extname, resolve, sep } from "node:path";
import type { Browser, Page } from "playwright-core";

import { videoCss } from "./styles.ts";
import type { VideoMode, VideoSize } from "./video-sweep.ts";

/** Options for preparing and opening a video page in headless Chromium. */
export interface OpenVideoPageOptions {
  readonly html: string;
  /** Folder containing the source HTML, used to serve local `<video>` clips. */
  readonly baseDir?: string | undefined;
  readonly size: VideoSize;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  /** JSON data the page reads as `window.videoData`, set before its scripts run. */
  readonly data?: unknown;
  readonly executablePath?: string | undefined;
}

/** An active headless Chromium session with its page and cleanup handle. */
export interface VideoSession {
  readonly browser: Browser;
  readonly page: Page;
  readonly close: () => Promise<void>;
}

const inlineTag = (text: string, tag: "script" | "style") =>
  text.replaceAll(`</${tag}`, `<\\/${tag}`);

export const readGenerated = (name: string) =>
  Bun.file(new URL(`../generated/${name}`, import.meta.url)).text();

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
export const launchVideoBrowser = async (
  explicitExecutablePath?: string,
  purpose = "video rendering",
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

/**
 * Inlines Groundwork's generated `themes.css`, `videoCss` and `elements.js`
 * into a video page's HTML and applies default theme (`glazing`) and mode
 * (`dark`) unless the page or CLI options override them.
 */
export const prepareVideoHtml = async (
  sourceHtml: string,
  options: {
    readonly theme?: string | undefined;
    readonly mode?: VideoMode | undefined;
    readonly data?: unknown;
    readonly size: VideoSize;
  },
): Promise<string> => {
  const [themesCss, elementsJs] = await Promise.all([
    readGenerated("themes.css"),
    readGenerated("elements.js"),
  ]);

  const hasThemes = sourceHtml.includes("data-gw-video-themes");
  const hasElements = sourceHtml.includes("data-gw-video-elements");

  const themeOverride =
    options.theme !== undefined
      ? `document.documentElement.setAttribute("data-gw-theme", ${JSON.stringify(options.theme)});`
      : `if (!document.documentElement.hasAttribute("data-gw-theme")) document.documentElement.setAttribute("data-gw-theme", "glazing");`;

  const modeOverride =
    options.mode !== undefined
      ? `document.documentElement.setAttribute("data-gw-mode", ${JSON.stringify(options.mode)}); document.documentElement.style.colorScheme = ${JSON.stringify(options.mode === "light" ? "light" : "dark")};`
      : `if (!document.documentElement.hasAttribute("data-gw-mode")) { document.documentElement.setAttribute("data-gw-mode", "dark"); document.documentElement.style.colorScheme = "dark"; }`;

  const sizeScript = `(() => {
    ${themeOverride}
    ${modeOverride}
    const stage = document.querySelector("gw-video-stage");
    if (stage) {
      stage.setAttribute("width", ${JSON.stringify(String(options.size.width))});
      stage.setAttribute("height", ${JSON.stringify(String(options.size.height))});
      ${options.theme !== undefined ? `stage.setAttribute("theme", ${JSON.stringify(options.theme)});` : ""}
      ${options.mode !== undefined ? `stage.setAttribute("mode", ${JSON.stringify(options.mode)});` : ""}
    }
  })();`;

  const headInject = [
    hasThemes
      ? ""
      : `<style data-gw-video-themes>${inlineTag(themesCss, "style")}</style>`,
    `<style data-gw-video-base>${inlineTag(videoCss, "style")}</style>`,
  ].join("\n");

  const bodyInject = [
    hasElements
      ? ""
      : `<script type="module" data-gw-video-elements>${inlineTag(elementsJs, "script")}</script>`,
    `<script type="module" data-gw-video-init>${inlineTag(sizeScript, "script")}</script>`,
  ].join("\n");

  let output = sourceHtml;

  if (options.data !== undefined) {
    // First in the head, so the page's own scripts can read it
    const dataTag = `<script data-gw-video-data>window.videoData = ${JSON.stringify(options.data).replaceAll("<", "\\u003c")};</script>`;

    output = /<head[^>]*>/i.test(output)
      ? output.replace(/<head[^>]*>/i, (open) => `${open}\n${dataTag}`)
      : `${dataTag}\n${output}`;
  }

  if (/<\/head>/i.test(output)) {
    output = output.replace(/<\/head>/i, () => `${headInject}\n</head>`);
  } else {
    output = `<!doctype html><html lang="en"><head><meta charset="utf-8" />${headInject}</head><body>${output}</body></html>`;
  }

  if (/<\/body>/i.test(output)) {
    output = output.replace(/<\/body>/i, () => `${bodyInject}\n</body>`);
  } else {
    output = `${output}\n${bodyInject}`;
  }

  return output;
};

const mimeTypes = new Map<string, string>([
  [".mp4", "video/mp4"],
  [".webm", "video/webm"],
  [".mov", "video/quicktime"],
  [".png", "image/png"],
  [".jpg", "image/jpeg"],
  [".jpeg", "image/jpeg"],
  [".webp", "image/webp"],
  [".svg", "image/svg+xml"],
  [".woff2", "font/woff2"],
  [".json", "application/json"],
]);

const startAssetServer = (html: string, baseDir: string) => {
  const root = resolve(baseDir);

  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(request) {
      const url = new URL(request.url);

      if (url.pathname === "/" || url.pathname === "/index.html") {
        return new Response(html, {
          headers: { "content-type": "text/html; charset=utf-8" },
        });
      }

      const rel = decodeURIComponent(url.pathname).replace(/^\/+/, "");
      const target = resolve(root, rel);

      if (target !== root && !target.startsWith(`${root}${sep}`)) {
        return new Response("Forbidden", { status: 403 });
      }

      const file = Bun.file(target);

      if (!(await file.exists())) {
        return new Response("Not found", { status: 404 });
      }

      const type = mimeTypes.get(extname(target).toLowerCase()) ?? file.type;
      const range = request.headers.get("range");

      if (range !== null) {
        const match = /^bytes=(\d*)-(\d*)$/.exec(range);

        if (match !== null) {
          const total = file.size;
          const start = match[1] ? Number.parseInt(match[1], 10) : 0;

          const end = match[2]
            ? Math.min(total - 1, Number.parseInt(match[2], 10))
            : total - 1;

          if (start <= end && start < total) {
            return new Response(file.slice(start, end + 1), {
              status: 206,
              headers: {
                "content-type": type,
                "content-range": `bytes ${start}-${end}/${total}`,
                "accept-ranges": "bytes",
                "content-length": String(end - start + 1),
              },
            });
          }
        }
      }

      return new Response(file, {
        headers: {
          "content-type": type,
          "accept-ranges": "bytes",
        },
      });
    },
  });
};

/**
 * Opens a prepared video page in headless Chromium at the requested viewport
 * size, waits for custom elements and fonts, and returns the live session.
 */
export const openVideoPage = async (
  options: OpenVideoPageOptions,
): Promise<VideoSession> => {
  const prepared = await prepareVideoHtml(options.html, {
    theme: options.theme,
    mode: options.mode,
    data: options.data,
    size: options.size,
  });

  const browser = await launchVideoBrowser(options.executablePath);

  const server =
    options.baseDir !== undefined
      ? startAssetServer(prepared, options.baseDir)
      : undefined;

  try {
    const context = await browser.newContext({
      viewport: { width: options.size.width, height: options.size.height },
      deviceScaleFactor: 1,
      colorScheme: options.mode === "light" ? "light" : "dark",
    });

    const page = await context.newPage();

    if (server !== undefined) {
      await page.goto(server.url.href, { waitUntil: "load" });
    } else {
      await page.setContent(prepared, { waitUntil: "load" });
    }

    await page.evaluate(async () => {
      if ("fonts" in document) await document.fonts.ready;

      await customElements.whenDefined("gw-video-stage");

      if (window.videoReady !== undefined) {
        await Promise.race([
          window.videoReady,
          new Promise((_, reject) => {
            setTimeout(
              () => reject(new Error("window.videoReady did not resolve")),
              30_000,
            );
          }),
        ]);

        if ("fonts" in document) await document.fonts.ready;
      }

      if (window.renderAt !== undefined) {
        await window.renderAt(0);
      }
    });

    return {
      browser,
      page,
      close: async () => {
        await context.close();
        await browser.close();
        await server?.stop(true);
      },
    };
  } catch (error) {
    await browser.close();
    await server?.stop(true);
    throw error;
  }
};
