/**
 * A week's backups for the list demos, drawn as cards or expansion panels
 * so there's enough to scroll out of view and back.
 *
 * @module
 */
import { h } from "@timmo001/groundwork-ui";

const folders = ["Photos", "Documents", "Music", "Projects", "Videos", "Settings"];

const days = ["Today", "Yesterday", "2 days ago", "3 days ago", "4 days ago", "5 days ago", "6 days ago"];

const backups = days.flatMap((day, index) =>
  folders.map((folder, hour) => ({
    id: `${index}-${folder}`,
    day,
    title: `${folder} · ${day}, 0${6 - hour}:00`,
    detail: `Backed up ${12 + index * 3 + hour} files. Kept for 30 days.`,
  })),
);

/** Each backup by itself, so a list's items read back as backups with no cast. */
const byItem = new Map<unknown, (typeof backups)[number]>(backups.map((backup) => [backup, backup]));

/** Fills each sample list in the frame, grouping the last example by day. */
export const fillSampleLists = (root: HTMLElement) => {
  for (const list of root.querySelectorAll("gw-list")) {
    const sample = list.dataset.sample;

    if (sample === undefined) continue;

    const tag = sample === "cards" ? "gw-card" : "gw-expansion";

    list.items = backups;
    list.keyOf = (item) => byItem.get(item)?.id ?? "";
    list.draw = (item, target) => {
      const backup = byItem.get(item);

      if (backup === undefined) return;

      target.replaceChildren(h(tag, { heading: backup.title }, backup.detail));
    };

    if (sample === "days") list.groupOf = (item) => byItem.get(item)?.day ?? "";
  }
};
