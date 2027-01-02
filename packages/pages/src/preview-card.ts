/**
 * The card `groundwork-pages preview` draws: a 1200x630 image of a page's
 * title, kind, description and date, in the page's theme, for the image
 * place of a link preview. It's a small HTML card of its own, not a
 * screenshot of the page, so the text is sized for a thumbnail. It's drawn
 * in the headless Chromium `demo` uses, so it needs no display.
 *
 * @module
 */
import { Option, Schema } from "effect";

import { launchBrowser } from "./browser.ts";
import { readGenerated } from "./generated.ts";
import { escape } from "./html.ts";
import { previewImageSize } from "./link-preview.ts";

export type ColorMode = "dark" | "darker" | "light";

/** Every mode `--mode` accepts. */
export const colorModes: readonly ColorMode[] = ["dark", "darker", "light"];

export const parseColorMode = (raw: string): ColorMode | undefined =>
  colorModes.find((mode) => mode === raw);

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
  /** The site name the page's `og:site_name` gives. */
  readonly siteName?: string | undefined;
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

const blankAsAbsent = (text: string | undefined) =>
  text === undefined || text.trim() === "" ? undefined : text.trim();

/** Reads a page's title, description, kind, date and starting theme from its markup. */
export const readPageCard = (source: string): PageCard => {
  let title = "";
  let titles = 0;
  let config = "";
  let description: string | undefined;
  let siteName: string | undefined;
  let kind: string | undefined;

  new HTMLRewriter()
    .on("title", {
      element() {
        titles++;
      },
      // The page's own comes first; a drawing in it can have one too
      text(chunk) {
        if (titles === 1) title += chunk.text;
      },
    })
    .on('meta[name="description"]', {
      element(element) {
        const content = element.getAttribute("content");

        description = content === null ? undefined : unescapeText(content);
      },
    })
    .on('meta[property="og:site_name"]', {
      element(element) {
        const content = element.getAttribute("content");

        siteName = content === null ? undefined : unescapeText(content);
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
    description: blankAsAbsent(description),
    siteName: blankAsAbsent(siteName),
    kind,
    date:
      metaRow === undefined
        ? undefined
        : /\d{4}-\d{2}-\d{2}/.exec(metaRow)?.[0],
    theme,
  };
};

/**
 * The title's size for its length, so the longest of each tier fits in the
 * three lines it's clamped to: at most 3 lines plus the description's 2
 * need 506px less the pill row, the brand row and the gaps, about 356px.
 */
const titleSize = (title: string) =>
  title.length > 100
    ? 50
    : title.length > 60
      ? 58
      : title.length > 30
        ? 68
        : 80;

export interface CardOptions {
  /** The Groundwork theme CSS, from `generated/themes.css`. */
  readonly css: string;
  readonly theme?: string | undefined;
  readonly mode?: ColorMode | undefined;
  readonly siteName?: string | undefined;
}

/**
 * Gives the description two lines instead of three when the title takes
 * three, so both always end on a whole line. Defined on the page for
 * `renderPreview` to run again once the fonts are in.
 */
const fitScript = `window.fitCard = () => {
  const title = document.querySelector("h1");
  const line = parseFloat(getComputedStyle(title).lineHeight);

  document.body.classList.toggle("tall", title.scrollHeight / line > 2.5);
};
document.fonts.ready.then(window.fitCard);`;

/** The card's HTML, with the theme CSS inside it. Text is escaped. */
export const cardMarkup = (card: PageCard, options: CardOptions) => {
  const mode = options.mode ?? "dark";
  const theme = options.theme ?? card.theme ?? "glazing";
  const { width, height } = previewImageSize;
  const description = blankAsAbsent(card.description);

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
    gap: 24px;
    padding: 56px 72px;
    border-top: 12px solid var(--gw-color-accent);
    background: var(--gw-color-surface-default);
    color: var(--gw-color-text-primary);
    font-family: var(--gw-font-sans);
  }
  .top, h1, p, .brand { flex-shrink: 0; }
  .top { display: flex; gap: 20px; align-items: center; min-height: 44px; font-size: 26px; }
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
    -webkit-line-clamp: 3;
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
    font-size: 30px;
    line-height: 1.35;
  }
  body.tall p { -webkit-line-clamp: 2; }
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
${description === undefined || description === card.title ? "" : `<p>${escape(description)}</p>`}
<div class="brand"><span class="mark"></span>${escape(options.siteName ?? card.siteName ?? "Groundwork")}</div>
<script>${fitScript}</script>
</body>
</html>`;
};

export interface RenderPreviewOptions {
  readonly theme?: string | undefined;
  readonly mode?: ColorMode | undefined;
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

  const browser = await launchBrowser(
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
    await tab.evaluate("window.fitCard()");

    return await tab.screenshot({
      type: "png",
      clip: { x: 0, y: 0, ...previewImageSize },
    });
  } finally {
    await browser.close();
  }
};
