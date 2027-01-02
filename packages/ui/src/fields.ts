/**
 * What the form fields share: the light DOM base and the styles for labels,
 * hints, errors, the select's trigger and list and the date picker's trigger
 * and popup.
 *
 * @module
 */
import { sheetLayout } from "./adaptive.js";
import { GwElement, css } from "./element.js";
import { besideLayout, besidePositionTry } from "./placement.js";

/**
 * Field components render their native control in light DOM, never in a
 * shadow root: password managers and `<label for>` can't reach across one,
 * and a form only submits controls it can see. Their styles are adopted into
 * whichever document or shadow root they sit in.
 */
export const fieldStyles = css`
  ${besidePositionTry}

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox) {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-2);
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  /* The display above, and gw-range's below, beat the browser's own
     [hidden] rule, so hidden hides them here, as the state layer does for
     the shadow hosts. A page's own display on one still wins */
  :where(
    gw-input,
    gw-select,
    gw-date-picker,
    gw-switch,
    gw-checkbox,
    gw-range
  )[hidden] {
    display: none;
  }

  /* As base does for the shadow root controls, since these render theirs in
     the page */
  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox, gw-range)
    :where(button, label, input, textarea) {
    -webkit-tap-highlight-color: var(--gw-tap-highlight-color, transparent);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-field-heading {
    display: flex;
    gap: var(--gw-space-1);
    align-items: center;
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-field-heading > label {
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
  }

  /* The (i) button by the label that opens a field's longer help */
  :where(gw-input, gw-select, gw-date-picker) .gw-info {
    position: relative;
    display: inline-grid;
    place-items: center;
    width: var(--gw-field-info-size, 1.5rem);
    height: var(--gw-field-info-size, 1.5rem);
    padding: 0;
    color: var(--gw-color-text-secondary);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: var(--gw-radius-pill);
    transition:
      color var(--gw-motion-fast) var(--gw-motion-easing),
      background-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info:hover {
    color: var(--gw-color-text-strong);
    background: var(--gw-color-fill-neutral-hovered);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info:active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info[hidden] {
    display: none;
  }

  /* Its hit area reaches down only as far as the gap above the field, so
     it never covers the field, and takes the rest above */
  :where(gw-input, gw-select, gw-date-picker) .gw-info::after {
    --_gw-info-below: max(
      calc(var(--gw-space-2) * -1),
      min(0px, calc((100% - var(--gw-target-min, 0px)) / 2))
    );

    position: absolute;
    inset-block: min(
        0px,
        calc(100% - var(--gw-target-min, 0px) - var(--_gw-info-below))
      )
      var(--_gw-info-below);
    inset-inline: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }

  :where(gw-input, gw-select, gw-date-picker) .gw-info > .icon {
    width: calc(var(--gw-field-info-size, 1.5rem) * 2 / 3);
    height: calc(var(--gw-field-info-size, 1.5rem) * 2 / 3);
    fill: currentColor;
  }

  /* Sizes run xs to xl through --gw-field-scale, around 1 for medium, and
     the control's height follows the theme's density too */
  :where(gw-input, gw-select, gw-date-picker)[size="xs"] {
    --gw-field-scale: 0.6;
  }

  :where(gw-input, gw-select, gw-date-picker)[size="small"] {
    --gw-field-scale: 0.8;
  }

  :where(gw-input, gw-select, gw-date-picker)[size="large"] {
    --gw-field-scale: 1.2;
  }

  :where(gw-input, gw-select, gw-date-picker)[size="xl"] {
    --gw-field-scale: 1.4;
  }

  :where(gw-input, gw-select, gw-date-picker)
    :where(input, textarea, .gw-select-trigger, .gw-date-picker-trigger) {
    --gw-field-size: var(--gw-field-scale, 1);
    --gw-icon-size: calc(
      1.25rem * var(--gw-field-size) * var(--gw-control-scale, 1)
    );

    width: 100%;
    min-height: calc(
      2.5rem * var(--gw-field-size) * var(--gw-control-scale, 1)
    );
    padding: 0 calc(var(--gw-space-3) * var(--gw-field-size));
    font: inherit;
    font-size: calc(var(--gw-font-size-s) * var(--gw-field-size));
    color: var(--gw-color-text-strong);
    background: var(--gw-color-surface-lower);
    border: var(--gw-border-width) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-control);
    transition: border-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  /* A hit area of at least --gw-target-min, past the field's top and bottom
     where it's shorter, as targetArea() gives the shadow root controls. An
     input's sits behind it, so a press on the input still lands there, and
     one around it focuses the input */
  :where(gw-select) .gw-select-trigger,
  :where(gw-date-picker) .gw-date-picker-trigger {
    position: relative;
  }

  :where(gw-select) .gw-select-trigger::after,
  :where(gw-date-picker) .gw-date-picker-trigger::after,
  :where(gw-input) .gw-input-control::after,
  :where(gw-input) .gw-reveal::after {
    position: absolute;
    inset: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }

  :where(gw-input) .gw-input-control::after {
    z-index: -1;
  }

  /* An icon inside the field, before the text, with the text moved clear of
     it */
  :where(gw-input) .gw-input-control {
    position: relative;
    isolation: isolate;
    display: flex;
    align-items: center;
  }

  :where(gw-input) .gw-input-control > .icon {
    position: absolute;
    inset-inline-start: calc(var(--gw-space-3) * var(--gw-field-scale, 1));
    width: calc(1.125rem * var(--gw-field-scale, 1));
    height: calc(1.125rem * var(--gw-field-scale, 1));
    color: var(--gw-color-text-secondary);
    pointer-events: none;
    fill: currentColor;
  }

  :where(gw-input) .gw-input-control > .icon[hidden] {
    display: none;
  }

  :where(gw-input) .gw-input-control > .icon:not([hidden]) + input {
    padding-inline-start: calc(
      (var(--gw-space-3) * 2 + 1.125rem) * var(--gw-field-scale, 1)
    );
  }

  /* A textarea keeps the field's padding on every side and grows by its
     corner, never sideways out of the layout */
  :where(gw-input) textarea {
    display: block;
    /* Pill-shaped controls would make a tall box a stadium, so it rounds no
       more than a panel */
    border-radius: min(var(--gw-radius-control), var(--gw-radius-panel));
    padding-block: calc(var(--gw-space-2) * var(--gw-field-size));
    line-height: 1.5;
    resize: vertical;
  }

  :where(gw-input[monospace]) :is(input, textarea) {
    font-family: var(--gw-font-mono);
  }

  /* One that grows with its text is sized for it, not by its corner */
  :where(gw-input[grow]) textarea {
    max-height: var(
      --gw-input-grow-max,
      calc(12lh + 2 * var(--gw-space-2) * var(--gw-field-size) + 2px)
    );
    overflow-y: auto;
    resize: none;
  }

  :where(gw-input) .gw-optional {
    font-weight: var(--gw-font-weight-regular);
    color: var(--gw-color-text-secondary);
  }

  :where(gw-input) .gw-optional[hidden] {
    display: none;
  }

  /* The show and hide button sits inside the end of a password field, with
     the text kept clear of it */
  :where(gw-input) .gw-reveal {
    position: absolute;
    inset-inline-end: calc(var(--gw-space-1) * var(--gw-field-scale, 1));
    display: grid;
    place-items: center;
    width: calc(2rem * var(--gw-field-scale, 1));
    height: calc(2rem * var(--gw-field-scale, 1));
    padding: 0;
    color: var(--gw-color-text-secondary);
    cursor: pointer;
    background: none;
    border: 0;
    border-radius: var(--gw-radius-control);
    transition:
      color var(--gw-motion-fast) var(--gw-motion-easing),
      background-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  :where(gw-input) .gw-reveal:hover:not(:disabled) {
    color: var(--gw-color-text-strong);
    background: var(--gw-color-fill-neutral-hovered);
  }

  :where(gw-input) .gw-reveal:active:not(:disabled) {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-input) .gw-reveal:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(var(--gw-focus-width) * -1);
  }

  :where(gw-input) .gw-reveal:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  :where(gw-input) .gw-reveal[hidden] {
    display: none;
  }

  :where(gw-input) .gw-reveal > .icon {
    width: calc(1.125rem * var(--gw-field-scale, 1));
    height: calc(1.125rem * var(--gw-field-scale, 1));
    fill: currentColor;
  }

  :where(gw-input) .gw-input-control:has(> .gw-reveal:not([hidden])) > input {
    padding-inline-end: calc(
      (var(--gw-space-1) + 2rem + var(--gw-space-1)) * var(--gw-field-scale, 1)
    );
  }

  /* A suffix sits inside the end of the field, before any reveal button, with
     the text kept clear of it */
  :where(gw-input) .gw-input-suffix {
    position: absolute;
    inset-inline-end: calc(var(--gw-space-3) * var(--gw-field-scale, 1));
    font-size: calc(var(--gw-font-size-s) * var(--gw-field-scale, 1));
    color: var(--gw-color-text-secondary);
    white-space: nowrap;
    pointer-events: none;
  }

  :where(gw-input) .gw-input-suffix[hidden] {
    display: none;
  }

  :where(gw-input)
    .gw-input-control:has(> .gw-reveal:not([hidden]))
    > .gw-input-suffix {
    inset-inline-end: calc(
      (var(--gw-space-1) + 2rem + var(--gw-space-1)) * var(--gw-field-scale, 1)
    );
  }

  :where(gw-input)
    .gw-input-control:has(> .gw-input-suffix:not([hidden]))
    > input {
    padding-inline-end: calc(
      (var(--gw-space-3) + var(--gw-space-2)) * var(--gw-field-scale, 1) +
        var(--gw-input-suffix-width, 1ch)
    );
  }

  :where(gw-input)
    .gw-input-control:has(> .gw-input-suffix:not([hidden])):has(
      > .gw-reveal:not([hidden])
    )
    > input {
    padding-inline-end: calc(
      (var(--gw-space-1) + 2rem + var(--gw-space-1) + var(--gw-space-2)) *
        var(--gw-field-scale, 1) + var(--gw-input-suffix-width, 1ch)
    );
  }

  /* The trigger shows the chosen option, with its icon, and a chevron with
     room around it that turns over while the list is open */
  :where(gw-select) .gw-select-trigger {
    display: flex;
    gap: calc(var(--gw-space-2) * var(--gw-field-size));
    align-items: center;
    padding-inline-end: calc(var(--gw-space-3) * var(--gw-field-size));
    text-align: start;
    cursor: pointer;
  }

  :where(gw-select) .gw-select-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  /* With an inline label the select sits among toolbar controls, so it's a
     pill that fits its content, like the toggles and buttons beside it */
  :where(gw-select[inline-label]) {
    display: inline-flex;
  }

  :where(gw-select[inline-label]) .gw-select-trigger {
    width: auto;
    padding-inline: calc(var(--gw-space-4) * var(--gw-field-size))
      calc(var(--gw-space-3) * var(--gw-field-size));
    border-radius: var(--gw-radius-pill);
  }

  /* An inline label reads as a quiet prefix to the value */
  :where(gw-select) .gw-select-inline-label {
    flex: none;
    color: var(--gw-color-text-secondary);
  }

  :where(gw-select) .gw-select-inline-label[hidden] {
    display: none;
  }

  :where(gw-select) .gw-select-value[data-placeholder] {
    color: var(--gw-color-text-secondary);
  }

  :where(gw-select) .gw-select-trigger > .icon {
    flex: none;
    width: var(--gw-icon-size, 1.25rem);
    height: var(--gw-icon-size, 1.25rem);
    fill: currentColor;
  }

  :where(gw-select) .gw-select-trigger > .icon:last-child {
    color: var(--gw-color-text-secondary);
    transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-select[open]) .gw-select-trigger > .icon:last-child {
    rotate: 180deg;
  }

  :where(gw-select) .gw-select-trigger > .icon[hidden] {
    display: none;
  }

  /* A mark grows and shrinks with the select's size, as the icon does. Not
     with the theme's control scale, so the default stays the mark's own */
  :where(gw-select) .gw-select-mark {
    width: var(--gw-mark-size, calc(1.25rem * var(--gw-field-size, 1)));
    height: var(--gw-mark-size, calc(1.25rem * var(--gw-field-size, 1)));
  }

  /* The list opens under the trigger, or over it when there's no room
     below, as wide as its longest choice needs, never narrower than the
     trigger and growing from its top edge, or as a bottom sheet sliding up
     on phones */
  :where(gw-select) .gw-select-popup {
    ${besideLayout("select", 6)}
    position: fixed;
    box-sizing: border-box;
    /* A column, so the list shrinks to the room there is and scrolls, keeping
       the search field and Clear in view. Set here, not on :popover-open,
       which stops matching while the closing list is still on screen */
    flex-direction: column;
    width: min(
      max(anchor-size(width), 14rem, var(--gw-select-list-width, 0px)),
      calc(100vw - 2 * var(--gw-beside-gap))
    );
    max-width: calc(100vw - 2 * var(--gw-beside-gap));
    padding: 0;
    overflow: hidden;
    color: var(--gw-color-text-primary);
    background: var(--gw-color-surface-overlay);
    border: max(var(--gw-border-width), 1px) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-panel);
    box-shadow: var(--gw-shadow-l);
    opacity: 0;
    scale: 1 0.96;
    transform-origin: top;
    transition:
      opacity var(--gw-motion-fast) var(--gw-motion-easing),
      scale var(--gw-motion-normal) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  :where(gw-select) .gw-select-popup:popover-open {
    display: flex;
    opacity: 1;
    scale: 1;
  }

  @starting-style {
    :where(gw-select) .gw-select-popup:popover-open {
      opacity: 0;
      scale: 1 0.96;
    }
  }

  :where(gw-select) .gw-select-popup[data-placement="sheet"] {
    position-area: none;
    position-try-fallbacks: none;
    ${sheetLayout}
    padding-block-end: env(safe-area-inset-bottom);
    /* The sheet sizes it, so the list fills what there is */
    --gw-option-list-height: var(--gw-select-sheet-height, none);
  }

  :where(gw-select) .gw-select-popup[data-placement="sheet"]:popover-open {
    translate: 0 0;
  }

  @starting-style {
    :where(gw-select) .gw-select-popup[data-placement="sheet"]:popover-open {
      translate: 0 100%;
    }
  }

  :where(gw-select) .gw-select-popup[data-placement="sheet"]::backdrop {
    background: var(--gw-select-backdrop, rgb(0 0 0 / 40%));
  }

  /* With multiple, a row under the list: Clear empties the choice and Done
     closes the list, each half of it, or Done all of it with nothing to
     clear */
  :where(gw-select) .gw-select-actions {
    display: flex;
    flex: none;
    border-block-start: var(--gw-border-width) solid
      var(--gw-color-border-quiet);
  }

  :where(gw-select) .gw-select-actions[hidden] {
    display: none;
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done) {
    display: block;
    flex: 1 1 0;
    min-width: 0;
    min-height: var(--gw-select-clear-height, 2.5rem);
    padding: 0 var(--gw-space-3);
    font: inherit;
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-secondary);
    cursor: pointer;
    background: none;
    border: 0;
    transition:
      color var(--gw-motion-fast) var(--gw-motion-easing),
      background-color var(--gw-motion-fast) var(--gw-motion-easing);
  }

  :where(gw-select) .gw-select-done {
    color: var(--gw-color-accent);
  }

  :where(gw-select) .gw-select-clear + .gw-select-done {
    border-inline-start: var(--gw-border-width) solid
      var(--gw-color-border-quiet);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done):hover {
    color: var(--gw-color-text-strong);
    background: var(--gw-color-fill-neutral-hovered);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done):active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done):focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: calc(var(--gw-focus-width) * -1);
  }

  :where(gw-select) :is(.gw-select-clear, .gw-select-done)[hidden] {
    display: none;
  }

  /* The date picker's trigger reads like the select's: a calendar icon, the
     day, and a chevron that turns over while the calendar is open */
  :where(gw-date-picker) .gw-date-picker-trigger {
    display: flex;
    gap: calc(var(--gw-space-2) * var(--gw-field-size));
    align-items: center;
    padding-inline-end: calc(var(--gw-space-3) * var(--gw-field-size));
    font-variant-numeric: tabular-nums;
    text-align: start;
    cursor: pointer;
  }

  :where(gw-date-picker) .gw-date-picker-value {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  :where(gw-date-picker[inline-label]) {
    display: inline-flex;
  }

  :where(gw-date-picker[inline-label]) .gw-date-picker-trigger {
    width: auto;
    padding-inline: calc(var(--gw-space-4) * var(--gw-field-size))
      calc(var(--gw-space-3) * var(--gw-field-size));
    border-radius: var(--gw-radius-pill);
  }

  :where(gw-date-picker) .gw-date-picker-inline-label {
    flex: none;
    color: var(--gw-color-text-secondary);
  }

  :where(gw-date-picker) .gw-date-picker-inline-label[hidden] {
    display: none;
  }

  :where(gw-date-picker) .gw-date-picker-value[data-placeholder] {
    color: var(--gw-color-text-secondary);
  }

  :where(gw-date-picker) .gw-date-picker-trigger > .icon {
    flex: none;
    width: var(--gw-icon-size, 1.25rem);
    height: var(--gw-icon-size, 1.25rem);
    color: var(--gw-color-text-secondary);
    fill: currentColor;
  }

  :where(gw-date-picker) .gw-date-picker-trigger > .icon:last-child {
    transition: rotate var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-date-picker[open]) .gw-date-picker-trigger > .icon:last-child {
    rotate: 180deg;
  }

  :where(gw-date-picker) .gw-date-picker-trigger > .icon[hidden] {
    display: none;
  }

  /* The calendar opens under the trigger, or over it when there's no room
     below, growing from its top edge */
  :where(gw-date-picker) .gw-date-picker-popup {
    ${besideLayout("date-picker", 6)}
    position: fixed;
    box-sizing: border-box;
    max-width: calc(100vw - 2 * var(--gw-beside-gap));
    padding: var(--gw-space-3);
    overflow: auto;
    color: var(--gw-color-text-primary);
    background: var(--gw-color-surface-overlay);
    border: max(var(--gw-border-width), 1px) solid var(--gw-color-border-normal);
    border-radius: var(--gw-radius-panel);
    box-shadow: var(--gw-shadow-l);
    opacity: 0;
    scale: 1 0.96;
    transform-origin: top;
    transition:
      opacity var(--gw-motion-fast) var(--gw-motion-easing),
      scale var(--gw-motion-normal) var(--gw-motion-easing),
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      display var(--gw-motion-normal) allow-discrete,
      overlay var(--gw-motion-normal) allow-discrete;
  }

  :where(gw-date-picker) .gw-date-picker-popup:popover-open {
    opacity: 1;
    scale: 1;
  }

  @starting-style {
    :where(gw-date-picker) .gw-date-picker-popup:popover-open {
      opacity: 0;
      scale: 1 0.96;
    }
  }

  /* A bottom sheet on narrow or short screens, the calendar centered in it */
  :where(gw-date-picker) .gw-date-picker-popup[data-placement="sheet"] {
    position-area: none;
    position-try-fallbacks: none;
    ${sheetLayout}
    flex-direction: column;
    align-items: center;
    padding-block-end: calc(var(--gw-space-3) + env(safe-area-inset-bottom));
  }

  /* The bar's row stands in for the padding above the calendar */
  :where(gw-date-picker)
    .gw-date-picker-popup[data-sheet-drag]:has(
      > [data-sheet-handle]:not([hidden])
    ) {
    padding-block-start: 0;
  }

  :where(gw-date-picker)
    .gw-date-picker-popup[data-placement="sheet"]:popover-open {
    display: flex;
    translate: 0 0;
  }

  @starting-style {
    :where(gw-date-picker)
      .gw-date-picker-popup[data-placement="sheet"]:popover-open {
      translate: 0 100%;
    }
  }

  :where(gw-date-picker)
    .gw-date-picker-popup[data-placement="sheet"]::backdrop {
    background: var(--gw-date-picker-backdrop, rgb(0 0 0 / 40%));
  }

  /* Shortcuts sit in a wrapping row under the calendar */
  :where(gw-date-picker) .gw-date-picker-presets:not([hidden]) {
    display: flex;
    flex-wrap: wrap;
    gap: var(--gw-space-1);
    padding-top: var(--gw-space-2);
    margin-top: var(--gw-space-2);
    border-top: max(var(--gw-border-width), 1px) solid
      var(--gw-color-border-quiet);
  }

  :where(gw-input) .gw-input-control:focus-within > .icon {
    color: var(--gw-color-text-strong);
  }

  :where(gw-input, gw-select, gw-date-picker)
    :where(input, textarea, .gw-select-trigger, .gw-date-picker-trigger):hover {
    border-color: var(--gw-color-border-loud);
  }

  /* A press shows within --gw-motion-instant, before the popup answers */
  :where(gw-select, gw-date-picker)
    :where(.gw-select-trigger, .gw-date-picker-trigger):active {
    background: var(--gw-color-fill-neutral-hovered);
    border-color: var(--gw-color-border-loud);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox)
    :where(
      input,
      textarea,
      .gw-select-trigger,
      .gw-date-picker-trigger
    ):focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  :where(gw-input, gw-select, gw-date-picker) [aria-invalid="true"] {
    border-color: var(--gw-color-border-danger);
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox)
    :disabled {
    color: var(--gw-color-text-disabled);
    cursor: not-allowed;
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox) .gw-hint {
    margin: 0;
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-text-secondary);
  }

  :where(gw-input, gw-select, gw-date-picker, gw-switch, gw-checkbox)
    .gw-error {
    margin: 0;
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-danger);
  }

  /* At least --gw-target-min tall, so ones stacked one above another make
     room for each other's hit areas rather than overlapping, which only
     grows them on a touch screen */
  :where(gw-switch, gw-checkbox) > label {
    position: relative;
    display: inline-flex;
    gap: var(--gw-space-3);
    align-items: center;
    min-block-size: var(--gw-target-min, 0px);
    font-size: var(--gw-font-size-s);
    cursor: pointer;
  }

  /* A hit area of at least --gw-target-min, past the label's edges where
     it's smaller, as targetArea() gives the shadow root controls */
  :where(gw-switch, gw-checkbox) > label::after {
    position: absolute;
    inset: min(0px, calc((100% - var(--gw-target-min, 0px)) / 2));
    content: "";
  }

  :where(gw-input, gw-switch, gw-checkbox, gw-select, gw-date-picker)
    .gw-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  :where(gw-checkbox) input {
    width: var(--gw-checkbox-size, 1.125rem);
    height: var(--gw-checkbox-size, 1.125rem);
    margin: 0;
    accent-color: var(--gw-color-fill-accent-resting);
  }

  :where(gw-switch) input {
    position: relative;
    flex: none;
    width: var(--gw-switch-width, 2.5rem);
    height: var(--gw-switch-height, 1.5rem);
    margin: 0;
    cursor: pointer;
    appearance: none;
    background: var(--gw-color-surface-lower);
    border: var(--gw-border-width) solid var(--gw-color-border-loud);
    border-radius: var(--gw-radius-pill);
    transition:
      background-color var(--gw-motion-normal) var(--gw-motion-easing),
      border-color var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-switch) input::after {
    position: absolute;
    inset-block-start: 0.1875rem;
    inset-inline-start: 0.1875rem;
    width: calc(var(--gw-switch-height, 1.5rem) - 0.5rem);
    height: calc(var(--gw-switch-height, 1.5rem) - 0.5rem);
    content: "";
    background: var(--gw-color-text-secondary);
    border-radius: 50%;
    transition:
      translate var(--gw-motion-normal) var(--gw-motion-easing),
      background-color var(--gw-motion-normal) var(--gw-motion-easing);
  }

  :where(gw-switch) input:checked {
    background: var(--gw-color-fill-accent-resting);
    border-color: transparent;
  }

  :where(gw-switch) input:checked::after {
    translate: calc(
        var(--gw-switch-width, 2.5rem) - var(--gw-switch-height, 1.5rem)
      )
      0;
    background: var(--gw-color-on-accent);
  }

  /* A translation is physical, so right to left the thumb goes the other way */
  :where(gw-switch) input:dir(rtl):checked::after {
    translate: calc(
        var(--gw-switch-height, 1.5rem) - var(--gw-switch-width, 2.5rem)
      )
      0;
  }

  :where(gw-switch) > label:active input:enabled,
  :where(gw-switch) input:enabled:active {
    background: var(--gw-color-fill-neutral-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-switch) > label:active input:checked:enabled,
  :where(gw-switch) input:checked:enabled:active {
    background: var(--gw-color-fill-accent-pressed);
    transition-duration: var(--gw-motion-instant);
  }

  :where(gw-switch) input:disabled {
    opacity: 0.5;
  }

  /* Forced colors drop the thumb's and track's fills, so the switch draws
     in system colors: a text-colored thumb, and a highlighted track on */
  @media (forced-colors: active) {
    :where(gw-switch) input {
      forced-color-adjust: none;
      background: Canvas;
      border-color: CanvasText;
    }

    :where(gw-switch) input::after {
      background: CanvasText;
    }

    :where(gw-switch) input:checked {
      background: Highlight;
      border-color: Highlight;
    }

    :where(gw-switch) input:checked::after {
      background: HighlightText;
    }

    :where(gw-switch) input:disabled {
      border-color: GrayText;
    }

    :where(gw-switch) input:disabled::after {
      background: GrayText;
    }

    :where(gw-switch) input:focus-visible {
      outline-color: Highlight;
    }
  }

  :where(gw-range) {
    display: flex;
    flex-direction: column;
    gap: var(--gw-space-2);
    min-width: 0;
    font-family: var(--gw-font-sans);
    color: var(--gw-color-text-primary);
  }

  :where(gw-range) > label {
    font-size: var(--gw-font-size-s);
    font-weight: var(--gw-font-weight-strong);
    color: var(--gw-color-text-strong);
  }

  :where(gw-range) .gw-range-row {
    display: flex;
    gap: var(--gw-space-3);
    align-items: center;
  }

  :where(gw-range) .gw-range-control {
    position: relative;
    display: block;
    flex: 1;
    min-width: 0;
  }

  /* The value beside the track, with readout */
  :where(gw-range) .gw-range-readout {
    min-width: 5ch;
    font-size: var(--gw-font-size-s);
    font-variant-numeric: tabular-nums;
    color: var(--gw-color-text-secondary);
    text-align: end;
    white-space: nowrap;
  }

  :where(gw-range) .gw-range-readout[hidden] {
    display: none;
  }

  /* The input is at least --gw-target-min tall, with the track centered in
     it, and gives the extra back as a negative margin so the row keeps its
     height */
  :where(gw-range) input {
    display: block;
    width: 100%;
    block-size: max(var(--gw-range-thumb, 1rem), var(--gw-target-min, 0px));
    margin: 0;
    margin-block: min(
      0px,
      calc((var(--gw-range-thumb, 1rem) - var(--gw-target-min, 0px)) / 2)
    );
    accent-color: var(--gw-color-fill-accent-resting);
    cursor: pointer;
  }

  :where(gw-range) input:focus-visible {
    outline: var(--gw-focus-width) solid var(--gw-color-focus);
    outline-offset: var(--gw-focus-offset);
  }

  :where(gw-range) input:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  /* The value above the thumb while it's held */
  :where(gw-range) .gw-range-bubble {
    position: absolute;
    bottom: calc(100% + var(--gw-space-1));
    padding: var(--gw-space-1) var(--gw-space-2);
    font-size: var(--gw-font-size-xs);
    font-variant-numeric: tabular-nums;
    color: var(--gw-color-on-accent);
    white-space: nowrap;
    pointer-events: none;
    background: var(--gw-color-fill-accent-resting);
    border-radius: var(--gw-radius-control);
    box-shadow: var(--gw-shadow-s);
    translate: -50% 0;
  }

  :where(gw-range) .gw-range-bubble[hidden] {
    display: none;
  }

  :where(gw-range) .gw-hint {
    margin: 0;
    font-size: var(--gw-font-size-xs);
    color: var(--gw-color-text-secondary);
  }

  :where(gw-range) .gw-visually-hidden {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
`;

/**
 * Adopts a stylesheet into the document or shadow root an element sits in,
 * once, so a light DOM element's styles reach it wherever it's placed.
 */
export const adoptStyles = (element: Element, sheet: CSSStyleSheet) => {
  const root = element.getRootNode();

  if (root instanceof Document || root instanceof ShadowRoot) {
    if (!root.adoptedStyleSheets.includes(sheet)) {
      root.adoptedStyleSheets = [...root.adoptedStyleSheets, sheet];
    }
  }
};

let lastId = 0;

/** An id for a control, unique on the page, for labels and descriptions. */
export const fieldId = () => {
  lastId += 1;

  return `gw-field-${lastId}`;
};

/** A component that renders into itself, so its native control stays in light DOM. */
export class LightElement extends GwElement {
  static override shadow = false;

  override connectedCallback() {
    super.connectedCallback();
    adoptStyles(this, fieldStyles);
  }
}
