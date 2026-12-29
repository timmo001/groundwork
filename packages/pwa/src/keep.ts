/**
 * Keeps what a page loaded before its worker took over, such as a chunk
 * imported on a first visit, or a new build's while the old worker still
 * answered. Nothing else would keep those until the page is opened again, so
 * an offline start would miss them. For `connectPwa`.
 *
 * @module
 */
import { isHashed, mayHaveLetterHash } from "./config.ts";

/** What {@link filesToKeep} chooses from, all as full URLs. */
export interface LoadedFiles {
  /** The scripts and stylesheets the page's document names. */
  readonly own: readonly string[];
  /** Everything the page has loaded. */
  readonly loaded: readonly string[];
  /** The page's origin. */
  readonly origin: string;
  /** Whether a cache holds the file. */
  readonly held: (url: string) => Promise<boolean>;
}

/**
 * Which of a page's files to ask for again: its own origin's loaded scripts
 * and styles that no cache holds. None unless the caches hold every hashed
 * file the document names: they don't hold an older build's, and asking for
 * that page's files would miss, or put old files in the new cache.
 */
export const filesToKeep = async ({
  own,
  loaded,
  origin,
  held,
}: LoadedFiles): Promise<readonly string[]> => {
  const ours = (url: string) => new URL(url).origin === origin;

  const hashed = (path: string) => isHashed(path) || mayHaveLetterHash(path);
  const named = own.filter((url) => ours(url) && hashed(new URL(url).pathname));

  if (
    named.length === 0 ||
    !(await Promise.all(named.map(held))).every(Boolean)
  )
    return [];

  const files = [...new Set(loaded)].filter(
    (url) => ours(url) && /\.(?:m?js|css)$/.test(new URL(url).pathname),
  );

  const kept = await Promise.all(files.map(held));

  return files.filter((_, at) => !kept[at]);
};

/**
 * Once activated, a worker has dropped the old caches, so what they held no
 * longer counts as kept.
 */
const activated = (worker: ServiceWorker) =>
  new Promise<void>((resolve) => {
    const check = () => {
      if (worker.state === "activated") resolve();
    };

    worker.addEventListener("statechange", check);
    check();
  });

/**
 * Each time a worker takes control of the page, asks through it for the
 * files the page loaded without it, which it keeps.
 */
export const keepLoadedFiles = (): void => {
  // Read now, before the app's lazy loading adds stylesheets of its own
  const own = [
    ...Array.from(document.scripts, (script) => script.src),
    ...Array.from(document.querySelectorAll("link"))
      .filter((link) => link.relList.contains("stylesheet"))
      .map((link) => link.href),
  ].filter((url) => url !== "");

  let observer: PerformanceObserver | undefined;

  navigator.serviceWorker.addEventListener("controllerchange", () => {
    const worker = navigator.serviceWorker.controller;

    if (worker === null) return;

    const takeover = performance.now();

    observer?.disconnect();
    observer = new PerformanceObserver((list) => {
      const loaded = list
        .getEntries()
        .filter((entry) => entry.startTime < takeover)
        .map((entry) => entry.name);

      if (loaded.length === 0) return;

      activated(worker)
        .then(() =>
          filesToKeep({
            own,
            loaded,
            origin: location.origin,
            held: async (url) => (await caches.match(url)) !== undefined,
          }),
        )
        .then((files) => Promise.all(files.map((url) => fetch(url))))
        .catch(() => undefined);
    });
    // What has loaded already, then what's still loading as each finishes
    observer.observe({ type: "resource", buffered: true });
  });
};
