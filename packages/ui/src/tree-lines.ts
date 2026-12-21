/**
 * Draws the connector lines of a tree, for `gw-option-list` and
 * `gw-nav-list`: an SVG that stretches to its box with a stroke that keeps
 * its width and dashes however far it stretches.
 * Docs: https://groundwork.timmo.dev/components/nav-list#tree-lines
 *
 * @module
 */

const svgNamespace = "http://www.w3.org/2000/svg";

/** One straight line in an SVG's own units: x1, y1, x2, y2. */
export type TreeSegment = readonly [
  x1: number,
  y1: number,
  x2: number,
  y2: number,
];

/**
 * An SVG of `width` by `height` units holding `segments`, stretched to fill
 * its box without keeping its proportions. Each line has
 * `vector-effect: non-scaling-stroke`, so a stretched dash stays even and
 * the stroke keeps its width. Its look comes from the element's own CSS.
 */
export const createTreeSvg = (
  width: number,
  height: number,
  ...segments: readonly TreeSegment[]
) => {
  const svg = document.createElementNS(svgNamespace, "svg");

  svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
  svg.setAttribute("preserveAspectRatio", "none");
  svg.setAttribute("aria-hidden", "true");

  for (const [x1, y1, x2, y2] of segments) {
    const line = document.createElementNS(svgNamespace, "line");

    line.setAttribute("x1", String(x1));
    line.setAttribute("y1", String(y1));
    line.setAttribute("x2", String(x2));
    line.setAttribute("y2", String(y2));
    line.setAttribute("vector-effect", "non-scaling-stroke");
    svg.append(line);
  }

  return svg;
};
