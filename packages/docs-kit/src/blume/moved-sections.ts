/**
 * Resolves `<MovedSections>` target addresses against the site's base path so a
 * root-relative target such as `/#install` stays under `/sub/` when the site is
 * mounted there.
 *
 * @module
 */

/** Prefix a root-relative target with `baseUrl` when it isn't already prefixed. */
export const resolveMovedTarget = (target: string, baseUrl: string): string => {
  const prefix = baseUrl.replace(/\/+$/u, "");

  if (prefix === "" || !target.startsWith("/") || target.startsWith("//")) {
    return target;
  }

  if (
    target === prefix ||
    target.startsWith(`${prefix}/`) ||
    target.startsWith(`${prefix}?`) ||
    target.startsWith(`${prefix}#`)
  ) {
    return target;
  }

  return `${prefix}${target}`;
};

/** Resolve every moved-section target against `baseUrl`. */
export const resolveMovedSections = (
  sections: Readonly<Record<string, string>>,
  baseUrl: string,
): Record<string, string> =>
  Object.fromEntries(
    Object.entries(sections).map(([id, target]) => [
      id,
      resolveMovedTarget(target, baseUrl),
    ]),
  );
