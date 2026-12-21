/**
 * The card `groundwork-pages preview` draws: a 1200x630 image of a page's
 * title, kind, description and date, in the page's theme, for the image
 * place of a link preview. It's a small HTML card of its own, not a
 * screenshot of the page, so the text is sized for a thumbnail. It's drawn
 * in the headless Chromium the video commands use, so it needs no display.
 *
 * @module
 */
import { Option, Schema } from "effect";

import { escape } from "./html.ts";
import { previewImageSize } from "./link-preview.ts";
import { launchVideoBrowser, readGenerated } from "./video-browser.ts";
import type { VideoMode } from "./video-sweep.ts";

/** What the card says, read from a built page. */
export interface PageCard {
  readonly title: string;
  readonly description?: string | undefined;
  /** The page's kind, such as `findings`. */
  readonly kind?: string | undefined;
  /** The date chip, `YYYY-MM-DD`. */
  readonly date?: string | undefined;
  /** The theme the page starts on. */
  readonly theme?: string | undefined;
}

const decodeConfig = Schema.decodeUnknownOption(
  Schema.fromJsonString(Schema.Struct({ defaultTheme: Schema.String })),
);

const unescapeText = (text: string) =>
  text
    .replaceAll("&lt;", "<")
    .replaceAll("&gt;", ">")
    .replaceAll("&quot;", '"')
    .replaceAll("&#39;", "'")
    .replaceAll("&amp;", "&");

/** Reads a page's title, description, kind, date and starting theme from its markup. */
export const readPageCard = (source: string): PageCard => {
  let title = "";
  let config = "";
  let description: string | undefined;
  let kind: string | undefined;

  new HTMLRewriter()
    .on("title", {
      text(chunk) {
        title += chunk.text;
      },
    })
    .on('meta[name="description"]', {
      element(element) {
        const content = element.getAttribute("content");

        description = content === null ? undefined : unescapeText(content);
      },
    })
    .on("body[data-kind]", {
      element(element) {
        kind = element.getAttribute("data-kind") ?? undefined;
      },
    })
    .on("script#gw-report-config", {
      text(chunk) {
        config += chunk.text;
      },
    })
    .transform(source);

  const metaRow = /class="gw-report-meta">([\s\S]*?)<\/div>/.exec(source)?.[1];

  const theme = Option.getOrUndefined(decodeConfig(config))?.defaultTheme;

  return {
    title: unescapeText(title.trim()),
    description,
    kind,
    date:
      metaRow === undefined
        ? undefined
        : /\d{4}-\d{2}-\d{2}/.exec(metaRow)?.[0],
    theme,
  };
};

/** A smaller title for a longer one, so it fits the card in at most four lines. */
const titleSize = (title: string) =>
  title.length > 100
    ? 48
    : title.length > 70
      ? 58
      : title.length > 40
        ? 68
        : 80;

export interface CardOptions {
  /** The Groundwork theme CSS, from `generated/themes.css`. */
  readonly css: string;
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  readonly siteName?: string | undefined;
}

/** The card's HTML, with the theme CSS inside it. Text is escaped. */
export const cardMarkup = (card: PageCard, options: CardOptions) => {
  const mode = options.mode ?? "dark";
  const theme = options.theme ?? card.theme ?? "glazing";
  const { width, height } = previewImageSize;

  return `<!doctype html>
<html lang="en" data-gw-theme="${escape(theme)}" data-gw-mode="${mode}" style="color-scheme: ${mode === "light" ? "light" : "dark"}">
<head>
<meta charset="utf-8" />
<style>${options.css.replaceAll("</style", "<\\/style")}</style>
<style>
  html, body { margin: 0; width: ${width}px; height: ${height}px; overflow: hidden; }
  body {
    box-sizing: border-box;
    display: flex;
    flex-direction: column;
    gap: 28px;
    padding: 64px 72px;
    border-top: 12px solid var(--gw-color-accent);
    background: var(--gw-color-surface-default);
    color: var(--gw-color-text-primary);
    font-family: var(--gw-font-sans);
  }
  .top { display: flex; gap: 20px; align-items: center; font-size: 26px; }
  .kind {
    padding: 4px 18px;
    border: 2px solid var(--gw-color-accent);
    border-radius: 999px;
    color: var(--gw-color-accent);
    font-weight: 600;
    letter-spacing: 0.06em;
    text-transform: uppercase;
  }
  .date { color: var(--gw-color-text-secondary); font-variant-numeric: tabular-nums; }
  h1 {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 4;
    color: var(--gw-color-text-strong);
    font-size: ${titleSize(card.title)}px;
    font-weight: 700;
    line-height: 1.12;
  }
  p {
    display: -webkit-box;
    margin: 0;
    overflow: hidden;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 3;
    color: var(--gw-color-text-secondary);
    font-size: 32px;
    line-height: 1.35;
  }
  .brand {
    display: flex;
    gap: 14px;
    align-items: center;
    margin-top: auto;
    color: var(--gw-color-text-secondary);
    font-size: 28px;
    font-weight: 600;
  }
  .mark { width: 28px; height: 28px; border-radius: 8px; background: var(--gw-color-accent); }
</style>
</head>
<body>
<div class="top">${card.kind === undefined ? "" : `<span class="kind">${escape(card.kind)}</span>`}${card.date === undefined ? "" : `<span class="date">${escape(card.date)}</span>`}</div>
<h1>${escape(card.title)}</h1>
${card.description === undefined || card.description === card.title ? "" : `<p>${escape(card.description)}</p>`}
<div class="brand"><span class="mark"></span>${escape(options.siteName ?? "Groundwork")}</div>
</body>
</html>`;
};

export interface RenderPreviewOptions {
  readonly theme?: string | undefined;
  readonly mode?: VideoMode | undefined;
  readonly siteName?: string | undefined;
  /** A Chromium or Chrome binary, in place of the one found on the machine. */
  readonly executablePath?: string | undefined;
}

/** Draws a built page's preview card as PNG bytes, 1200x630. */
export const renderPreview = async (
  source: string,
  options: RenderPreviewOptions = {},
) => {
  const css = await readGenerated("themes.css");

  const markup = cardMarkup(readPageCard(source), { ...options, css });

  const browser = await launchVideoBrowser(
    options.executablePath,
    "the preview card",
  );

  try {
    const tab = await browser.newPage({
      viewport: previewImageSize,
      deviceScaleFactor: 1,
      colorScheme: options.mode === "light" ? "light" : "dark",
    });

    await tab.setContent(markup, { waitUntil: "load" });
    await tab.evaluate(() => document.fonts.ready);

    return await tab.screenshot({
      type: "png",
      clip: { x: 0, y: 0, ...previewImageSize },
    });
  } finally {
    await browser.close();
  }
};
