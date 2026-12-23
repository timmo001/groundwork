/**
 * The page's theme as a home screen widget draws it, resolved to sRGB in
 * light and dark for the shell to keep as `ShellTheme`. The page does it, as
 * only it knows the themes, the app's token overrides and the contrast
 * preference.
 */
import { androidThemeId } from "@timmo001/groundwork-tokens/choices";

/** The shell's `ShellColors` fields, each from a `--gw-color-*` token. */
const tokens = {
  surfaceLower: "surface-lower",
  surfaceDefault: "surface-default",
  surfaceRaised: "surface-raised",
  borderNormal: "border-normal",
  textStrong: "text-strong",
  textPrimary: "text-primary",
  textSecondary: "text-secondary",
  accent: "accent",
  fillAccent: "fill-accent-resting",
  onAccent: "on-accent",
  info: "info",
  success: "success",
  warning: "warning",
  danger: "danger",
} as const;

/** The `widgetTheme` request's params: each color `#rrggbb` or `#aarrggbb`. */
export type WidgetTheme = {
  mode: string;
  dynamic: boolean;
  light: Record<string, string>;
  dark: Record<string, string>;
};

let canvas: CanvasRenderingContext2D | null | undefined;

const hex = (context: CanvasRenderingContext2D, color: string) => {
  context.clearRect(0, 0, 1, 1);
  context.fillStyle = color;
  context.fillRect(0, 0, 1, 1);

  const [red = 0, green = 0, blue = 0, alpha = 255] = context.getImageData(
    0,
    0,
    1,
    1,
  ).data;

  const channels = [red, green, blue];

  if (alpha < 255) channels.unshift(alpha);

  return `#${channels.map((value) => value.toString(16).padStart(2, "0")).join("")}`;
};

/**
 * Each role's color as an element under `<html>` computes it, with `mode` on
 * that element when it's given. The element is never shown, and is removed
 * again before the page can paint. It goes on `<html>`, whose children no
 * observer of the theme watches.
 */
const probe = (context: CanvasRenderingContext2D, mode?: "light" | "dark") => {
  const { gwTheme } = document.documentElement.dataset;
  const element = document.createElement("div");
  element.style.display = "none";

  if (mode !== undefined) {
    if (gwTheme !== undefined) element.dataset["gwTheme"] = gwTheme;

    element.dataset["gwMode"] = mode;
    element.style.colorScheme = mode;
  }

  const spans = Object.entries(tokens).map(([role, token]) => {
    const span = element.appendChild(document.createElement("span"));
    span.style.color = `var(--gw-color-${token})`;

    return { role, span };
  });

  document.documentElement.append(element);

  const colors = Object.fromEntries(
    spans.map(({ role, span }) => [
      role,
      hex(context, getComputedStyle(span).color),
    ]),
  );

  element.remove();

  return colors;
};

/**
 * The theme to send, or `undefined` when the page lacks a token a widget
 * draws with, as one not on Groundwork's tokens does. `scheme` is the one the
 * page shows.
 */
export const readWidgetTheme = (
  scheme: "light" | "dark",
): WidgetTheme | undefined => {
  const style = getComputedStyle(document.documentElement);

  const themed = Object.values(tokens).every(
    (token) => style.getPropertyValue(`--gw-color-${token}`) !== "",
  );

  if (!themed) return undefined;

  if (canvas === undefined)
    canvas = document
      .createElement("canvas")
      .getContext("2d", { willReadFrequently: true });

  if (canvas === null) return undefined;

  const { gwTheme, gwMode } = document.documentElement.dataset;
  const shown = probe(canvas);
  // A mode locked in the app is the same whatever the phone's dark mode
  const light = gwMode === undefined ? probe(canvas, "light") : { ...shown };
  const dark = gwMode === undefined ? probe(canvas, "dark") : { ...shown };

  if (gwMode === undefined) {
    const current = scheme === "light" ? { ...light } : { ...dark };

    // A token the app overrides on `:root` reaches the page but not an element
    // with its own theme, so what the page shows stands for both modes
    for (const [role, color] of Object.entries(shown))
      if (color !== current[role]) light[role] = dark[role] = color;
  }

  return {
    mode: gwMode ?? "auto",
    dynamic: gwTheme === androidThemeId,
    light,
    dark,
  };
};
