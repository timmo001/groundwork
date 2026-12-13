/**
 * What the Plannotator Inbox's attachment rules would stop in a page. An
 * attached page runs only its own inline scripts and styles, loads only
 * pictures from the web, and keeps only itself, so a file beside it is gone
 * once its folder is cleared. `groundwork-pages check` runs this before a
 * page is sent.
 *
 * @module
 */

export interface PageProblems {
  /** What the Inbox would block: the page would open broken. */
  readonly errors: readonly string[];
  /** What works now but breaks later, such as a picture beside the page. */
  readonly warnings: readonly string[];
}

const isWeb = (url: string) => /^(?:https?:)?\/\//i.test(url.trim());

const isBeside = (url: string) => {
  const trimmed = url.trim();

  return (
    trimmed !== "" && !isWeb(trimmed) && !/^(?:data:|blob:|#)/i.test(trimmed)
  );
};

/** Lists what would break a page as an Inbox attachment. */
export const checkPage = (source: string): PageProblems => {
  const errors: string[] = [];
  const warnings: string[] = [];

  const outside = (tag: string, url: string, what: string) => {
    if (isWeb(url)) {
      errors.push(
        `<${tag}> ${url}: the Inbox blocks ${what} from the web; build puts Groundwork inside the page`,
      );
    } else if (isBeside(url)) {
      errors.push(
        `<${tag}> ${url}: a file beside the page is gone once its folder is cleared; put it inside the page`,
      );
    }
  };

  new HTMLRewriter()
    .on("script[src]", {
      element(element) {
        outside("script", element.getAttribute("src") ?? "", "scripts");
      },
    })
    .on("link[href]", {
      element(element) {
        const rel = (element.getAttribute("rel") ?? "").toLowerCase();

        if (rel.split(/\s+/).includes("stylesheet")) {
          outside("link", element.getAttribute("href") ?? "", "stylesheets");
        }
      },
    })
    .on("iframe[src]", {
      element(element) {
        outside("iframe", element.getAttribute("src") ?? "", "frames");
      },
    })
    // Only pictures load from the web, so sound, video and embeds don't
    .on("video[src], audio[src], source[src], embed[src]", {
      element(element) {
        outside(element.tagName, element.getAttribute("src") ?? "", "media");
      },
    })
    .on("object[data]", {
      element(element) {
        outside("object", element.getAttribute("data") ?? "", "embeds");
      },
    })
    .on("img[src]", {
      element(element) {
        const src = element.getAttribute("src") ?? "";

        if (isBeside(src)) {
          warnings.push(
            `<img> ${src}: a picture beside the page breaks once its folder is cleared; build embeds it`,
          );
        }
      },
    })
    .on("style", {
      text(chunk) {
        if (/@import\s+(?:url\()?\s*["']?(?:https?:)?\/\//i.test(chunk.text)) {
          errors.push("<style> @import from the web: the Inbox blocks it");
        }
      },
    })
    .transform(source);

  return { errors, warnings };
};
