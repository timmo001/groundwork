/**
 * The release notes dialog: what's new in one release or several, from
 * notes read with the `changelog` entry of `@timmo001/groundwork-tokens`.
 * Each release shows its version and date, its summary, its highlights with
 * their labels in their kind's color, its breaking changes and its link,
 * in a body that scrolls. Enter or Escape closes it.
 * Docs: https://groundwork.timmo.dev/platforms/terminal/components#release-notes
 *
 * @module
 */
import {
  BoxRenderable,
  StyledText,
  TextRenderable,
  bold,
  fg,
} from "@opentui/core";
import type { CliRenderer, KeyEvent, TextChunk } from "@opentui/core";
import type {
  HighlightTone,
  ReleaseNotes,
} from "@timmo001/groundwork-tokens/changelog";
import { Dialog } from "./dialog.ts";
import type { HelpEntry } from "./help-bar.ts";
import { ScrollSurface } from "./scroll-surface.ts";
import { surfaceBackground } from "./styles.ts";
import type { Theme } from "./theme.ts";

export interface ReleaseNotesDialogOptions {
  readonly id: string;
  readonly theme: Theme;
  /** 64 by default, and never wider than the terminal */
  readonly width?: number | undefined;
  /** 20 by default, and never taller than the terminal */
  readonly height?: number | undefined;
  /** The title for one release; "What's new in" and its version by default */
  readonly titleLabel?: ((version: string) => string) | undefined;
  /** The title for several; "What's new" by default */
  readonly titleManyLabel?: string | undefined;
  /** Above a release's breaking changes; "Breaking" by default */
  readonly breakingLabel?: string | undefined;
  /** Before each release's link; "Notes" by default */
  readonly notesLabel?: string | undefined;
  /** The line after the releases when some were left out; "And N earlier releases" by default */
  readonly moreLabel?: ((count: number) => string) | undefined;
  /** Where the rest are, such as the docs site's changelog, shown after that line */
  readonly changelogUrl?: string | undefined;
  /** How dates read, such as `en-GB`; the system's by default */
  readonly locale?: string | undefined;
  /** The key hints along the bottom; ↑↓ to scroll, Enter and Esc to close by default */
  readonly help?: readonly HelpEntry[] | undefined;
  /** Runs once each time it closes, such as to keep the version as seen */
  readonly onClose?: (() => void) | undefined;
}

/** Each highlight tone's color: the kinds' tones on the theme's own. */
const toneColor = (theme: Theme, tone: HighlightTone) => {
  switch (tone) {
    case "accent":
      return theme.accent;
    case "info":
      return theme.fg;
    case "success":
      return theme.green;
    case "warning":
      return theme.yellow;
    case "danger":
      return theme.red;
    case "neutral":
      return theme.fgMuted;
  }
};

/** Shows what's new in a dialog. */
export class ReleaseNotesDialog {
  private readonly renderer: CliRenderer;
  private readonly options: ReleaseNotesDialogOptions;
  private readonly dialog: Dialog;
  private readonly surface: ScrollSurface;
  private readonly dates: Intl.DateTimeFormat;
  private rows = 0;

  constructor(renderer: CliRenderer, options: ReleaseNotesDialogOptions) {
    this.renderer = renderer;
    this.options = options;

    this.dates = new Intl.DateTimeFormat(options.locale, {
      dateStyle: "medium",
    });

    this.dialog = new Dialog(renderer, {
      id: options.id,
      theme: options.theme,
      title: "",
      width: options.width ?? 64,
      height: options.height ?? 20,
      help: options.help ?? [
        { key: "↑↓", action: "scroll" },
        { key: "Enter", action: "close" },
      ],
      onClose: options.onClose,
    });

    this.surface = new ScrollSurface(renderer, {
      id: `${options.id}-notes`,
      theme: options.theme,
      flexGrow: 1,
      minHeight: 0,
      scrollY: true,
      scrollX: false,
      focusable: true,
      backgroundColor: surfaceBackground(options.theme),
      contentOptions: { flexDirection: "column", width: "100%" },
    });

    this.dialog.body.add(this.surface);
    this.dialog.setFocusables([this.surface]);

    renderer.keyInput.prependListener("keypress", this.onKey);
  }

  /** Whether it's open. */
  get visible(): boolean {
    return this.dialog.visible;
  }

  /**
   * Shows `releases`, newest first as `whatsNew` gives them, and a line for
   * the `more` it left out.
   */
  show(releases: readonly ReleaseNotes[], more = 0): void {
    const { theme } = this.options;

    for (const child of this.surface.scrollBox.getChildren()) {
      this.surface.scrollBox.remove(child);
    }

    const [only] = releases;

    this.dialog.setTitle(
      releases.length === 1 && only !== undefined
        ? (this.options.titleLabel?.(only.version) ??
            `What's new in ${only.version}`)
        : (this.options.titleManyLabel ?? "What's new"),
    );

    for (const [index, release] of releases.entries()) {
      if (index > 0) this.add([fg(theme.fgSubtle)(" ")]);

      this.addRelease(release, releases.length > 1);
    }

    if (more > 0) {
      this.add([
        fg(theme.fgMuted)(
          this.options.moreLabel?.(more) ??
            `And ${more} earlier ${more === 1 ? "release" : "releases"}`,
        ),
      ]);

      if (this.options.changelogUrl !== undefined) {
        this.add([fg(theme.fgSubtle)(this.options.changelogUrl)]);
      }
    }

    this.surface.scrollBox.scrollTo(0);
    this.dialog.show();
  }

  /** Removes the dialog and stops listening for keys. */
  destroy(): void {
    this.renderer.keyInput.off("keypress", this.onKey);
    this.dialog.destroy();
  }

  private addRelease(release: ReleaseNotes, heading: boolean): void {
    const { theme } = this.options;

    const date =
      release.date === undefined || Number.isNaN(Date.parse(release.date))
        ? undefined
        : this.dates.format(new Date(release.date));

    // The title names the version when there's only one release
    if (heading || date !== undefined) {
      this.add([
        ...(heading ? [bold(fg(theme.fg)(release.version))] : []),
        ...(heading && date !== undefined ? [fg(theme.fgSubtle)("  ")] : []),
        ...(date === undefined ? [] : [fg(theme.fgMuted)(date)]),
      ]);
    }

    if (release.summary !== "") {
      this.add([fg(theme.fg)(release.summary)], 1);
    }

    const labelWidth = Math.max(
      0,
      // Terminal columns, so a label in a wide script lines up
      ...release.highlights.map(({ label }) => Bun.stringWidth(label)),
    );

    for (const [index, item] of release.highlights.entries()) {
      this.addRow(
        [fg(toneColor(theme, item.tone))(item.label)],
        labelWidth + 2,
        [fg(theme.fg)(item.text)],
        index === 0 ? 1 : 0,
      );
    }

    if (release.breaking.length > 0) {
      this.add([fg(theme.yellow)(this.options.breakingLabel ?? "Breaking")], 1);

      for (const item of release.breaking) {
        this.addRow([fg(theme.fgMuted)("•")], 2, [fg(theme.fg)(item)]);
      }
    }

    if (release.url !== undefined) {
      this.add(
        [
          fg(theme.fgMuted)(`${this.options.notesLabel ?? "Notes"}: `),
          fg(theme.fgSubtle)(release.url),
        ],
        1,
      );
    }
  }

  /** Adds a line of styled text, which wraps to the dialog's width. */
  private add(chunks: TextChunk[], marginTop = 0): void {
    this.rows += 1;

    this.surface.scrollBox.add(
      new TextRenderable(this.renderer, {
        id: `${this.options.id}-line-${this.rows}`,
        content: new StyledText(chunks),
        marginTop,
        flexShrink: 0,
      }),
    );
  }

  /** Adds a label in a fixed column beside text that wraps under itself. */
  private addRow(
    label: TextChunk[],
    labelWidth: number,
    text: TextChunk[],
    marginTop = 0,
  ): void {
    this.rows += 1;

    const id = `${this.options.id}-row-${this.rows}`;

    const row = new BoxRenderable(this.renderer, {
      id,
      flexDirection: "row",
      width: "100%",
      marginTop,
      flexShrink: 0,
    });

    row.add(
      new TextRenderable(this.renderer, {
        id: `${id}-label`,
        content: new StyledText(label),
        width: labelWidth,
        flexShrink: 0,
        wrapMode: "none",
      }),
    );

    row.add(
      new TextRenderable(this.renderer, {
        id: `${id}-text`,
        content: new StyledText(text),
        flexGrow: 1,
        flexShrink: 1,
        minWidth: 0,
      }),
    );

    this.surface.scrollBox.add(row);
  }

  private readonly onKey = (key: KeyEvent): void => {
    if (!this.dialog.visible || key.name !== "return") return;

    key.preventDefault();
    key.stopPropagation();
    this.dialog.close();
  };
}
