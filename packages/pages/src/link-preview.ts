/**
 * The tags that make a page's link preview: Open Graph for Discord, Slack,
 * GitHub and the Inbox, and the Twitter card type, which those fall back to.
 * A page gets them from its title and description; an address and an image
 * come from the person who publishes it, since only they know where it ends up.
 *
 * @module
 */
import { html, type Html } from "./html.ts";

/** What a page says about itself to a link preview. */
export interface LinkPreview {
  /** The address the page is published at, absolute (`http` or `https`). */
  readonly url?: string | undefined;
  /** The card image's address, absolute, 1200x630 unless `imageSize` says otherwise. */
  readonly image?: string | undefined;
  /** What the image shows, for anyone who can't see it. Defaults to the title. */
  readonly imageAlt?: string | undefined;
  /** The image's size in pixels. Defaults to 1200x630, what `groundwork-pages preview` draws. */
  readonly imageSize?:
    { readonly width: number; readonly height: number } | undefined;
  /** The site's name beside the title. Defaults to `Groundwork`. */
  readonly siteName?: string | undefined;
}

/** The size of the card `groundwork-pages preview` draws, which previews show best. */
export const previewImageSize = { width: 1200, height: 630 } as const;

/**
 * Checks that an address is absolute and on the web, since a preview is
 * fetched by a service that can't resolve a relative one. Returns it as given.
 */
export const absoluteUrl = (label: string, value: string) => {
  const reason = (() => {
    try {
      const { protocol } = new URL(value);

      return protocol === "http:" || protocol === "https:"
        ? undefined
        : `its scheme is ${protocol}`;
    } catch {
      return "it isn't an address";
    }
  })();

  if (reason !== undefined) {
    throw new Error(
      `${label} must be an absolute http or https address, got "${value}" (${reason})`,
    );
  }

  return value;
};

/** The head's preview tags for a page. Anything not given is left out. */
export const linkPreviewTags = (
  page: LinkPreview & {
    readonly title: string;
    readonly description?: string | undefined;
  },
): Html => {
  const url = page.url === undefined ? undefined : absoluteUrl("url", page.url);

  const image =
    page.image === undefined ? undefined : absoluteUrl("image", page.image);

  const size = page.imageSize ?? previewImageSize;
  const description = page.description?.trim();

  return html`<meta property="og:title" content="${page.title}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="${page.siteName ?? "Groundwork"}" />
    ${
      description === undefined || description === ""
        ? ""
        : html`<meta property="og:description" content="${description}" />`
    }${url === undefined ? "" : html`<meta property="og:url" content="${url}" />`}${
      image === undefined
        ? ""
        : html`<meta property="og:image" content="${image}" />
            <meta property="og:image:width" content="${size.width}" />
            <meta property="og:image:height" content="${size.height}" />
            <meta
              property="og:image:alt"
              content="${page.imageAlt ?? page.title}"
            />`
    }
    <meta
      name="twitter:card"
      content="${image === undefined ? "summary" : "summary_large_image"}"
    />`;
};
