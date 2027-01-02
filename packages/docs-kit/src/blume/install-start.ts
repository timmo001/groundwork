/**
 * The panel an `<InstallSwitch>` starts on: the visitor's own system when a
 * platform's name says which that is, or else the first.
 *
 * @module
 */

/**
 * Marks that panel as chosen and returns its platform. The page runs it inline,
 * from its source, so the panel is chosen before it's drawn and nothing under it
 * moves as the switches' script arrives. So it must use nothing outside itself.
 */
export const startInstall = (install: Element) => {
  const agent = navigator.userAgent;
  let system: string | undefined;

  if (/Android/.test(agent)) system = "android";
  // An iPad says it's a Mac, but a Mac has no touch screen
  else if (
    /iPhone|iPad|iPod/.test(agent) ||
    (/Mac/.test(agent) && navigator.maxTouchPoints > 1)
  ) {
    system = "ios";
  } else if (/Windows/.test(agent)) system = "windows";
  else if (/Mac/.test(agent)) system = "macos";
  else if (/Linux|X11/.test(agent)) system = "linux";

  const options = [
    ...install.querySelectorAll("div[data-gw-install-option]"),
  ].filter((option) => option instanceof HTMLElement);

  const chosen =
    options.find(
      (option) => option.dataset.platform?.toLowerCase() === system,
    ) ?? options[0];

  const platform = chosen?.dataset.platform ?? "";

  const variants = options.filter(
    (option) =>
      option.dataset.platform === platform &&
      option.dataset.variant !== undefined,
  );

  chosen?.setAttribute("data-chosen", "");
  install.toggleAttribute("data-gw-install-single", variants.length < 2);

  return platform;
};
