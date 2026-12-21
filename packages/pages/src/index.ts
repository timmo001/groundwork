/**
 * Groundwork's pages: blocks built as markup where the page is made, put
 * together by `page` into one HTML file with the standard header, every
 * theme and the desktop's own. A report is one kind of page; mockups, plans,
 * explainers, findings and review summaries are the others. `assets` from
 * `@timmo001/groundwork-pages/assets` reads the CSS and script a page
 * inlines, and the `groundwork-pages` command makes pages without code.
 *
 * @module
 */
export * from "./blocks.ts";

export {
  table,
  type CellBadge,
  type CellChip,
  type CellText,
  type CellValue,
  type TableCell,
  type TableColumn,
  type TableFilter,
  type TableOptions,
  type TableRowInput,
} from "./table.ts";

export {
  escape,
  html,
  Html,
  json,
  prose,
  raw,
  render,
  type Content,
  type Json,
} from "./html.ts";

export {
  page,
  reportConfigId,
  reportPage,
  usesMermaid,
  type PageAssets,
  type PageKind,
  type PageOptions,
  type ReportAssets,
  type ReportConfig,
  type ReportPageOptions,
} from "./page.ts";

export { checkPage, type PageProblems } from "./check.ts";

export {
  absoluteUrl,
  linkPreviewTags,
  previewImageSize,
  type LinkPreview,
} from "./link-preview.ts";

export { findingsPage, findingTags, type FindingsOptions } from "./findings.ts";

export {
  markdownRenderer,
  parseMarkdown,
  plainMarkdown,
  safeHref,
  type MarkdownBlock,
  type MarkdownItem,
  type MarkdownRenderer,
} from "./markdown.ts";

export {
  Block,
  blockContent,
  decodePageData,
  PageData,
  PageSection,
  sectionsContent,
} from "./data.ts";
