/**
 * A scroll box's native scrollbar in a theme. OpenTUI's own track is near
 * black in every theme, so this one is clear, as the web's is.
 */
import type { ScrollBoxOptions } from "@opentui/core";
import type { Theme } from "./theme.ts";

export const scrollbarIn = (
  theme: Theme,
): NonNullable<ScrollBoxOptions["verticalScrollbarOptions"]> => ({
  trackOptions: {
    backgroundColor: "transparent",
    foregroundColor: theme.fgSubtle,
  },
});
