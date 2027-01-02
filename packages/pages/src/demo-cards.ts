/**
 * Draws everything with words, and the pointer and marks, once each in the
 * browser as a transparent picture with the theme's real tokens and fonts,
 * at the size the video shows it. The words are measured as they're drawn,
 * since Bloodshot passes text that's cut off.
 *
 * @module
 */
import { join } from "node:path";
import type { Browser } from "playwright-core";

import { escape as escapeHtml } from "./html.ts";
import { readGenerated } from "./video-browser.ts";

export interface CardSpec {
  readonly id: string;
  readonly html: string;
  /** The card's own size; left to its words where unset. */
  readonly width?: number;
  readonly height?: number;
}

export interface Card {
  readonly id: string;
  readonly file: string;
  readonly width: number;
  readonly height: number;
  /** The smallest text on it, or `undefined` with no words. */
  readonly textSize: number | undefined;
  /** The words that don't fit. */
  readonly cut: readonly string[];
}

const css = `
  html, body { margin: 0; background: transparent !important; }
  body { font-family: var(--gw-font-sans); color: var(--gw-color-text-primary); -webkit-font-smoothing: antialiased; }
  #card { display: flex; flex-direction: column; align-items: center; justify-content: center; box-sizing: border-box; width: max-content; overflow: hidden; }
  #card p { margin: 0; white-space: nowrap; text-align: center; }
  .name { font-size: 148px; font-weight: 700; letter-spacing: -0.03em; line-height: 1.2; }
  .tagline { font-size: 50px; color: var(--gw-color-text-secondary); line-height: 1.5; margin-top: 16px !important; }
  .note { font-size: 44px; color: var(--gw-color-accent); margin-top: 56px !important; }
  .caption { font-size: 58px; font-weight: 600; letter-spacing: -0.015em; line-height: 1.4; padding: 8px 12px; }
  .label { font-size: 30px; color: var(--gw-color-text-secondary); line-height: 1.5; padding: 4px 12px; }
  .keys { display: flex; align-items: center; gap: 14px; padding: 14px; }
  kbd { display: flex; align-items: center; justify-content: center; min-width: 96px; height: 92px; padding: 0 22px; box-sizing: border-box;
    font: 600 44px/1 var(--gw-font-mono); color: var(--gw-color-text-primary); background: var(--gw-color-surface-raised);
    border: 2px solid var(--gw-color-border-normal); border-bottom-width: 7px; border-radius: 16px; }
  .mark { box-sizing: border-box; width: 100%; height: 100%; padding: 10px; }
  .mark > div { box-sizing: border-box; width: 100%; height: 100%; border: 5px solid var(--gw-color-accent); border-radius: 999px;
    box-shadow: 0 0 0 5px color-mix(in oklab, var(--gw-color-accent) 35%, transparent); }
`;

export const keyName = (key: string) =>
  ({
    ArrowLeft: "←",
    ArrowRight: "→",
    ArrowUp: "↑",
    ArrowDown: "↓",
    Escape: "Esc",
  })[key] ?? key;

export const words = (text: string, kind: string) =>
  `<p class="${kind}">${escapeHtml(text)}</p>`;

export const keyCaps = (chord: string) =>
  `<div class="keys">${chord
    .split("+")
    .map((key) => `<kbd>${escapeHtml(keyName(key))}</kbd>`)
    .join("")}</div>`;

export const highlightRing = `<div class="mark"><div></div></div>`;

export const pointerArrow = `<svg width="56" height="56" viewBox="0 0 28 28"><path d="M5 2.5v20l5.2-4.9 3.3 7.6 4-1.7-3.3-7.5h7.3z" fill="#fff" stroke="#10131a" stroke-width="1.6" stroke-linejoin="round"/></svg>`;

export const pressRing = `<svg width="72" height="72" viewBox="0 0 72 72"><circle cx="36" cy="36" r="33" fill="rgb(255 255 255 / 0.1)" stroke="rgb(255 255 255 / 0.75)" stroke-width="3"/><g fill="none" stroke="#10131a" stroke-width="1.5"><circle cx="36" cy="36" r="35.25"/><circle cx="36" cy="36" r="30.75"/></g></svg>`;

/** The `@font-face` rules for the theme's fonts, from the project's own packages. */
const fontFaces = async (families: readonly string[], project: string) => {
  const faces: string[] = [];

  for (const family of families) {
    const name = family.toLowerCase().replaceAll(" ", "-");
    const request = `@fontsource-variable/${name}/files/${name}-latin-wght-normal.woff2`;

    const file = Bun.file(Bun.resolveSync(request, project));

    const bytes = await file.bytes();

    faces.push(
      `@font-face { font-family: "${family} Variable"; font-weight: 100 900; src: url(data:font/woff2;base64,${bytes.toBase64()}) format("woff2"); }`,
    );
  }

  return faces.join("\n");
};

export const openCards = async (
  browser: Browser,
  options: {
    readonly theme: string;
    readonly mode: string;
    /** Where the theme's fonts are installed. */
    readonly project: string;
    readonly dir: string;
  },
) => {
  const themes = await readGenerated("themes.css");

  const context = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
  });

  const page = await context.newPage();

  await page.setContent(
    `<!doctype html><html data-gw-theme="${escapeHtml(options.theme)}" data-gw-mode="${escapeHtml(options.mode)}"><head><style>${themes}</style><style>${css}</style></head><body><div id="card"></div></body></html>`,
  );

  const theme = await page.evaluate(() => {
    const style = getComputedStyle(document.documentElement);
    const canvas = document.createElement("canvas").getContext("2d");

    if (canvas === null) throw new Error("No 2D canvas to read colors with");

    const hex = (token: string) => {
      canvas.clearRect(0, 0, 1, 1);
      canvas.fillStyle = style.getPropertyValue(token);
      canvas.fillRect(0, 0, 1, 1);

      return `#${[...canvas.getImageData(0, 0, 1, 1).data]
        .slice(0, 3)
        .map((v) => v.toString(16).padStart(2, "0"))
        .join("")}`;
    };

    const first = (token: string) =>
      style
        .getPropertyValue(token)
        .replace(/,.*/s, "")
        .replaceAll('"', "")
        .replace(" Variable", "")
        .trim();

    const role = (name: string) => hex(`--gw-color-${name}`);

    // The roles `ansi.json` puts on ANSI colors, the other way round.
    const ansiRoles = [
      "danger",
      "success",
      "warning",
      "info",
      "important",
      "accent",
    ].map(role);

    // Black and white keep to their names in a light mode too.
    const [black, white] =
      document.documentElement.dataset["gwMode"] === "light"
        ? [role("text-primary"), role("border-normal")]
        : [role("surface-raised"), role("text-primary")];

    return {
      background: role("surface-lower"),
      border: role("border-quiet"),
      fonts: [first("--gw-font-sans"), first("--gw-font-mono")],
      terminal: {
        background: role("surface-default"),
        foreground: role("text-primary"),
        cursor: role("text-primary"),
        ansi: [
          black,
          ...ansiRoles,
          white,
          role("text-secondary"),
          ...ansiRoles,
          role("text-primary"),
        ],
      },
    };
  });

  await page.addStyleTag({
    content: await fontFaces(theme.fonts, options.project),
  });

  const draw = async (spec: CardSpec): Promise<Card> => {
    const measured = await page.evaluate(
      async ({ html, width, height }) => {
        const card = document.getElementById("card");

        if (card === null) throw new Error("The card page has no card");

        card.innerHTML = html;
        card.style.width = width === undefined ? "" : `${width}px`;
        card.style.height = height === undefined ? "" : `${height}px`;
        await document.fonts.ready;

        // Bloodshot takes only even sizes.
        const natural = card.getBoundingClientRect();
        const even = (value: number) => Math.ceil(value / 2) * 2;

        const box = {
          width: even(width ?? natural.width),
          height: even(height ?? natural.height),
        };

        card.style.width = `${box.width}px`;
        card.style.height = `${box.height}px`;

        const outer = card.getBoundingClientRect();

        const texts = [...card.querySelectorAll("p, kbd")].filter(
          (element) => element instanceof HTMLElement,
        );

        const cut = texts.filter((text) => {
          const inner = text.getBoundingClientRect();

          return (
            text.scrollWidth > text.clientWidth + 1 ||
            inner.left < outer.left - 1 ||
            inner.right > outer.right + 1 ||
            inner.top < outer.top - 1 ||
            inner.bottom > outer.bottom + 1
          );
        });

        return {
          ...box,
          sizes: texts.map((text) =>
            Number.parseFloat(getComputedStyle(text).fontSize),
          ),
          cut: cut.map((text) => text.textContent ?? ""),
        };
      },
      { html: spec.html, width: spec.width, height: spec.height },
    );

    const file = join(options.dir, `${spec.id}.png`);

    await page.locator("#card").screenshot({
      path: file,
      omitBackground: true,
    });

    return {
      id: spec.id,
      file,
      width: measured.width,
      height: measured.height,
      textSize:
        measured.sizes.length === 0 ? undefined : Math.min(...measured.sizes),
      cut: measured.cut,
    };
  };

  return { theme, draw, close: () => context.close() };
};
