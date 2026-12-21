/**
 * A Groundwork page: the standard header (an app bar with the theme picker,
 * then a page header), the page's blocks, and everything they need inlined,
 * so the page is one HTML file that opens anywhere, an Inbox attachment
 * included. A report is one kind of page; mockups, plans, explainers,
 * findings and review summaries are the others.
 *
 * @module
 */
import type { MappedTheme } from "@timmo001/groundwork-tokens";
import type { OmarchyCurrentTheme } from "@timmo001/groundwork-tokens/runtime";
// From `choices`, not `page`, so a CLI without the DOM lib type-checks it
import { themeBootScript } from "@timmo001/groundwork-tokens/choices";

import { html, raw, render, type Content } from "./html.ts";
import { linkPreviewTags, type LinkPreview } from "./link-preview.ts";
import { reportCss } from "./styles.ts";

/** The theme CSS and the page script, from `assets`. */
export interface PageAssets {
  /** Every built-in theme's CSS. */
  readonly css: string;
  /** The page script: the elements, the theme picker and the filters. */
  readonly script: string;
  /**
   * Mermaid, as a classic script that sets `globalThis.mermaid`. A page only
   * carries it when a `gw-diagram` on it has Mermaid source.
   */
  readonly mermaid?: string | undefined;
}

/** The report page's assets: the same as any page's. */
export type ReportAssets = PageAssets;

/** The kinds of page, each with its own structure. See the pages docs. */
export type PageKind =
  "report" | "findings" | "review" | "plan" | "explainer" | "mockup";

/**
 * Whether rendered markup has a `gw-diagram` drawn from Mermaid source: a
 * `source` attribute, or text inside the element.
 */
export const usesMermaid = (markup: string) =>
  /<gw-diagram\b[^>]*\ssource=/i.test(markup) ||
  /<gw-diagram\b[^>]*>(?!\s*<\/gw-diagram>)/i.test(markup);

/** What the page script reads from the page. */
export interface ReportConfig {
  readonly key: string;
  readonly defaultTheme: string;
  readonly omarchy: OmarchyCurrentTheme | null;
  readonly desktop: readonly MappedTheme[];
  readonly desktopLabel: string;
}

/** The id of the `<script>` holding the `ReportConfig`. */
export const reportConfigId = "gw-report-config";

/** The local storage key a desktop theme's solved CSS is cached under. */
export const desktopCssKey = (key: string, id: string) =>
  `${key}:desktop-css:${id}`;

/** The id of the `<style>` holding the desktop theme in use. */
export const desktopStyleId = "gw-desktop-theme";

/**
 * Puts a picked desktop theme's cached CSS on before the first paint; the
 * page script solves and caches it the first time it's picked.
 */
const desktopBootScript = (key: string) =>
  `(()=>{try{const t=document.documentElement.getAttribute("data-gw-theme");const css=t&&localStorage.getItem(${JSON.stringify(desktopCssKey(key, ""))}+t);if(css){const e=document.createElement("style");e.id=${JSON.stringify(desktopStyleId)};e.textContent=css;document.head.append(e)}}catch{}})();`;

export interface PageOptions extends LinkPreview {
  readonly title: string;
  /** The kind of page, written as `data-kind` on `<body>`. Defaults to `report`. */
  readonly kind?: PageKind | undefined;
  /**
   * Draws the app bar with the brand and theme picker. Defaults to `true`.
   * With `false`, the page starts at its header and the theme picker sits in
   * the header's actions, for mockups and plans.
   */
  readonly appBar?: boolean | undefined;
  /** A line under the title. */
  readonly description?: string | undefined;
  /** The page's language. Defaults to `en`. */
  readonly lang?: string | undefined;
  /**
   * The app bar's brand. Defaults to the title. Plain text is truncated with
   * an ellipsis on a narrow screen; in markup, wrap a text part in an element
   * with the class `gw-report-brand-label` to get the same.
   */
  readonly brand?: Content;
  /** Chips under the header, such as the date and the commits it read. */
  readonly meta?: readonly Content[] | undefined;
  /** Content in the page header's actions. */
  readonly actions?: Content;
  /** The local storage prefix the theme pick is kept under. Defaults to `gw-report:theme`. */
  readonly storageKey?: string | undefined;
  /** The theme to start with. Defaults to `glazing`. */
  readonly defaultTheme?: string | undefined;
  /**
   * The desktop's Omarchy theme, offered beside the built-in ones. The
   * report starts on `defaultTheme` either way. Read it with `readOmarchyTheme` from
   * `@timmo001/groundwork-tokens/omarchy-current` where the page is made.
   */
  readonly omarchy?: OmarchyCurrentTheme | null | undefined;
  /**
   * The machine's other themes, translated, offered in the Desktop group.
   * Read them with `readReportThemes` from `@timmo001/groundwork-pages/desktop`.
   */
  readonly desktop?: readonly MappedTheme[] | undefined;
  /** The picker's group for the desktop's themes, for a report in another language. Defaults to `Desktop`. */
  readonly desktopLabel?: string | undefined;
  /**
   * The theme picker's words, for a report in another language: its label
   * attributes by name, such as `{ label: "Thème", "mode-label": "Mode" }`.
   * Each defaults to the picker's English.
   */
  readonly pickerLabels?: Readonly<Record<string, string>> | undefined;
  readonly assets: PageAssets;
  /** The page's blocks. */
  readonly body: Content;
}

/** A report page's options: the same as any page's. */
export type ReportPageOptions = PageOptions;

/** Keeps inlined text from closing the element it's in. */
const inline = (text: string, tag: "script" | "style") =>
  text.replaceAll(`</${tag}`, `<\\/${tag}`);

/** Renders a page as one self-contained HTML document. */
export const page = (options: PageOptions) => {
  const key = options.storageKey ?? "gw-report:theme";
  const defaultTheme = options.defaultTheme ?? "glazing";
  const appBar = options.appBar ?? true;
  const body = render(options.body);
  const brand = options.brand ?? options.title;

  const brandContent =
    // oxlint-disable-next-line anti-slop/no-runtime-typeof -- the brand is bare text or markup, and only text gets the truncating label
    typeof brand === "string"
      ? html`<span class="gw-report-brand-label">${brand}</span>`
      : brand;

  const mermaid =
    options.assets.mermaid !== undefined && usesMermaid(body)
      ? options.assets.mermaid
      : undefined;

  const config: ReportConfig = {
    key,
    defaultTheme,
    omarchy: options.omarchy ?? null,
    desktop: options.desktop ?? [],
    desktopLabel: options.desktopLabel ?? "Desktop",
  };

  const pickerLabels = Object.entries(options.pickerLabels ?? {})
    .filter(([name]) => /^[a-z-]+$/.test(name))
    .map(([name, value]) => html` ${raw(name)}="${value}"`);

  const picker = (slot?: string) =>
    html`<gw-theme-picker
      ${slot === undefined ? "" : html` slot="${slot}"`}
      no-import${pickerLabels}
    ></gw-theme-picker>`;

  const headerActions =
    options.actions === undefined && appBar
      ? ""
      : html`<span slot="actions"
          >${options.actions ?? ""}${appBar ? "" : picker()}</span
        >`;

  return html`<!doctype html>
    <html lang="${options.lang ?? "en"}">
      <head>
        <meta charset="utf-8" />
        <meta
          name="viewport"
          content="width=device-width, initial-scale=1, viewport-fit=cover"
        />
        <title>${options.title}</title>
        ${
          options.description === undefined
            ? ""
            : html`<meta name="description" content="${options.description}" />`
        }
        ${linkPreviewTags(options)}
        <script>
          ${raw(inline(themeBootScript({ key, defaultTheme }) + desktopBootScript(key), "script"))};
        </script>
        <style>
          ${raw(inline(options.assets.css, "style"))}
        </style>
        <style>
          ${raw(reportCss)}
        </style>
      </head>
      <body data-kind="${options.kind ?? "report"}">
        ${
          appBar
            ? html`<gw-app-bar>
                <span slot="brand" class="gw-report-brand"
                  >${brandContent}</span
                >
                ${picker("actions")}
              </gw-app-bar>`
            : ""
        }
        <gw-page>
          <gw-page-header
            heading="${options.title}"
            ${
              options.description === undefined
                ? ""
                : html` description="${options.description}"`
            }
            >${headerActions}</gw-page-header
          >
          ${
            options.meta === undefined || options.meta.length === 0
              ? ""
              : html`<div class="gw-report-meta">${options.meta}</div>`
          }
          ${raw(body)}
        </gw-page>
        <script type="application/json" id="${reportConfigId}">
          ${raw(inline(JSON.stringify(config), "script"))}
        </script>
        ${
          mermaid === undefined
            ? ""
            : html`<script>
                ${raw(inline(mermaid, "script"))};
              </script>`
        }
        <script type="module">
          ${raw(inline(options.assets.script, "script"))};
        </script>
      </body>
    </html> `.value;
};

/** Renders a report as one self-contained HTML document: `page`, kept under its first name. */
export const reportPage = page;
