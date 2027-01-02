/**
 * A tear model test for `gw-video` in Chromium. Nothing is asked for or
 * fetched before the play button is pressed; a plain player starts muted and
 * stays unmuted once the person turns sound on, while `unmuted` and
 * `player.muted = false` opt out; a new address carries on from
 * the same time, playing or paused as it was; addresses that keep failing end
 * in the failure with no more asking; and an address that arrives after the
 * source changed or the player was removed is dropped. With `autoplay` it
 * never starts with sound, a pause made with under half of it showing stays,
 * and with less motion it keeps its poster. `bun
 * scripts/test.ts browser video` runs it. Its clip is `video-clip.ts` beside
 * it.
 *
 * @module
 */
import { assert, choice, test, type Choice } from "@anomaly/tear/mbt";
import { browser } from "@anomaly/tear-browser";
import { clip } from "./video-clip.js";

type Op =
  | "before"
  | "playing"
  | "paused"
  | "sound"
  | "dead"
  | "changed"
  | "removed"
  | "alone"
  | "held"
  | "still";

interface Act {
  readonly op: Op;
}

interface Snap {
  readonly op: Op;
  /** Times `resolveSrc` was called before the press. */
  readonly askedEarly: number;
  /** Why it was called, in order. */
  readonly asked: string;
  readonly src: string | null;
  readonly paused: boolean;
  /** Seconds past where it was when the address was turned down. */
  readonly moved: number;
  readonly failed: boolean;
  /** Mute states sampled by `alone` and `sound`. */
  readonly muted: string;
  /** With `autoplay`: whether the play button is still over it. */
  readonly cover: boolean;
}

const expected: Readonly<Record<Op, (snap: Snap) => boolean>> = {
  before: (s) => s.askedEarly === 0 && s.src === null,
  playing: (s) =>
    s.asked === "load,expired" && !s.paused && s.moved > -0.3 && !s.failed,
  paused: (s) =>
    s.asked === "load,expired" &&
    s.paused &&
    Math.abs(s.moved) < 0.3 &&
    !s.failed,
  sound: (s) =>
    s.asked === "load,expired" &&
    s.muted ===
      "true,true,false,false,false,false,true,true,true,true," +
        "true,false,true,false,true,true,true,true" &&
    !s.paused &&
    !s.failed,
  dead: (s) => s.asked === "load,expired,expired" && s.failed,
  changed: (s) => s.src === null && !s.failed,
  removed: (s) => s.src === null && s.paused && !s.failed,
  alone: (s) => s.muted === "true,true" && !s.paused && !s.failed,
  held: (s) => s.paused && !s.failed,
  still: (s) => s.src === null && s.paused && s.cover && !s.failed,
};

/**
 * Runs in the page: an `autoplay` player, on screen. With less motion it's
 * left to itself. Otherwise the person either gives it sound, scrolls away and
 * comes back, or, with under half of it showing, plays and pauses it with the
 * browser's controls and scrolls it back in.
 */
const runAlone = async ([kind, data]: readonly [
  "alone" | "still" | "held",
  string,
]) => {
  const root = document.querySelector("#videos");
  const player = document.createElement("gw-video");
  const muted: boolean[] = [];
  const quiet = kind === "still";

  // Asking for sound, which `autoplay` is to overrule
  player.muted = false;
  player.autoplay = true;
  player.loop = true;
  player.src = data;

  const next = (name: string) =>
    new Promise((resolve) => {
      player.video.addEventListener(name, resolve, { once: true });
    });

  // Past the player's own observer, which was made first
  const observed = () =>
    new Promise<void>((resolve) => {
      const seen = new IntersectionObserver(() => {
        seen.disconnect();
        resolve();
      });

      seen.observe(player);
    });

  const started = next("playing");

  root?.replaceChildren(player);

  if (quiet) {
    await player.updateComplete;
    await observed();
  } else if (kind === "held") {
    await started;

    const stopped = next("pause");

    // Less than half left showing, at the bottom of the window
    player.style.marginTop = `${window.innerHeight - 100}px`;
    await stopped;

    const played = next("playing");

    await player.video.play();
    await played;

    const paused = next("pause");

    player.video.pause();
    await paused;
    player.style.marginTop = "0";
    await observed();
  } else {
    await started;
    muted.push(player.video.muted);
    player.video.muted = false;

    const stopped = next("pause");

    player.style.marginTop = "2000px";
    await stopped;

    const again = next("playing");

    player.style.marginTop = "0";
    await again;
    muted.push(player.video.muted);
  }

  const part = (name: string) =>
    player.shadowRoot?.querySelector(`[part=${name}]`);

  Object.assign(window, {
    snap: JSON.stringify({
      op: kind,
      muted: muted.join(","),
      src: quiet ? player.video.getAttribute("src") : null,
      paused: player.video.paused,
      cover: part("cover")?.hasAttribute("hidden") === false,
      failed: part("error")?.hasAttribute("data-failed") ?? false,
    }),
  });
};

const page = browser<void, Act, string>({
  viewport: { width: 900, height: 700 },
  act: async (tab, { op }) => {
    if (op === "alone" || op === "still" || op === "held") {
      await tab.emulateMedia({
        reducedMotion: op === "still" ? "reduce" : "no-preference",
      });
      await tab.evaluate(runAlone, [op, clip] as const);

      return;
    }

    // Addresses that are turned down, as an expired one would be
    await tab.unroute("**/clip.webm*");
    await tab.route("**/clip.webm*", async (route) => {
      await route.fulfill({ status: 403 });
    });
    await tab.evaluate(
      ([dead, data]) => {
        const root = document.querySelector("#videos");
        const player = document.createElement("gw-video");
        const asked: string[] = [];
        // Each address waits to be let through, so a test can act meanwhile
        const waiting: (() => void)[] = [];

        player.loop = true;
        player.resolveSrc = ({ reason }) => {
          asked.push(reason);

          return new Promise((resolve) => {
            const n = asked.length;

            waiting.push(() => {
              // A new address each time, though the clip is the same
              resolve(
                dead
                  ? `/clip.webm?n=${n}`
                  : data.replace(";base64", `;n=${n};base64`),
              );
            });
          });
        };

        Object.assign(window, { player, asked, waiting });
        root?.replaceChildren(player);
      },
      [op === "dead", clip] as const,
    );

    const askedEarly = await tab.evaluate(
      () => document.querySelectorAll("gw-video").length && window.asked.length,
    );

    let moved = 0;
    let muted = "";

    if (op !== "before") {
      // Pressed by keys: a click waits on animation frames, which tear holds
      await tab.locator("gw-video [part=cover]").focus();
      await tab.keyboard.press("Enter");
    }

    if (op === "changed" || op === "removed") {
      await tab.evaluate(async (change) => {
        if (change) window.player.src = "another";
        else window.player.remove();

        await Promise.resolve();

        for (const answer of window.waiting) answer();

        // A message rather than a timer, which tear holds back
        await new Promise((resolve) => {
          const channel = new MessageChannel();

          channel.port1.onmessage = resolve;
          channel.port2.postMessage(null);
        });
      }, op === "changed");
    } else if (op === "sound") {
      muted = await tab.evaluate(async () => {
        const { player, waiting } = window;
        const video = player.video;
        const samples: boolean[] = [video.muted];

        const next = (name: string) =>
          new Promise((resolve) => {
            video.addEventListener(name, resolve, { once: true });
          });

        const answer = () => {
          waiting.shift()?.();
        };

        const started = next("playing");

        answer();
        await started;
        samples.push(video.muted);

        // Visitor unmutes in the controls: pause/resume, seek and renewal keep it
        video.muted = false;

        const paused = next("pause");

        video.pause();
        await paused;

        const resumed = next("playing");

        await video.play();
        await resumed;
        samples.push(video.muted);

        const sought = next("seeked");

        video.currentTime = 2;
        await sought;
        samples.push(video.muted);

        const back = next("playing");

        video.dispatchEvent(new Event("error"));
        answer();
        await back;
        samples.push(video.muted);

        // Unrelated updates keep it too; saying muted again takes it back
        player.label = "Kept";
        player.loop = true;
        await player.updateComplete;
        samples.push(video.muted);

        for (const mute of [
          () => {
            player.muted = true;
          },
          () => {
            player.unmuted = false;
          },
          () => {
            player.setAttribute("muted", "");
          },
          // The same value written again
          () => {
            player.setAttribute("muted", "");
          },
        ]) {
          video.muted = false;
          mute();
          await player.updateComplete;
          samples.push(video.muted);
        }

        // Declarative and programmatic mute options on fresh players
        const probe = document.createElement("div");

        probe.innerHTML =
          "<gw-video muted></gw-video><gw-video unmuted></gw-video><gw-video unmuted autoplay></gw-video>" +
          "<gw-video muted></gw-video><gw-video muted unmuted></gw-video><gw-video unmuted muted></gw-video><gw-video unmuted></gw-video>";
        document.body.append(probe);

        const [
          withMuted,
          withUnmuted,
          withAutoplay,
          mutedRemoved,
          mutedFirst,
          unmutedFirst,
          unmutedRemoved,
        ] = [...probe.querySelectorAll("gw-video")];

        mutedRemoved?.removeAttribute("muted");
        unmutedRemoved?.removeAttribute("unmuted");

        const jsPlayer = document.createElement("gw-video");

        jsPlayer.muted = false;
        probe.append(jsPlayer);

        await Promise.all(
          [...probe.querySelectorAll("gw-video")].map(
            (each) => each.updateComplete,
          ),
        );

        samples.push(
          withMuted?.video.muted ?? false,
          withUnmuted?.video.muted ?? true,
          withAutoplay?.video.muted ?? false,
          jsPlayer.video.muted,
          mutedRemoved?.video.muted ?? false,
          mutedFirst?.video.muted ?? false,
          unmutedFirst?.video.muted ?? false,
          unmutedRemoved?.video.muted ?? false,
        );
        probe.remove();

        return samples.join(",");
      });
    } else if (op !== "before") {
      moved = await tab.evaluate(async (kind) => {
        const { player, waiting } = window;
        const video = player.video;

        const next = (name: string) =>
          new Promise((resolve) => {
            video.addEventListener(name, resolve, { once: true });
          });

        // Each new address is let through once it's asked for
        const answer = () => {
          waiting.shift()?.();
        };

        if (kind === "dead") {
          const failed = new Promise((resolve) => {
            player.addEventListener("gw-error", resolve, { once: true });
          });

          // After the player's own listener, which has asked again by then
          video.addEventListener("error", answer);
          answer();
          await failed;

          return 0;
        }

        const started = next("playing");

        answer();
        await started;

        if (kind === "paused") video.pause();

        const sought = next("seeked");

        video.currentTime = 2;
        await sought;

        const at = video.currentTime;
        const back = next(kind === "paused" ? "seeked" : "playing");

        video.dispatchEvent(new Event("error"));
        answer();
        await back;

        return video.currentTime - at;
      }, op);
    }

    await tab.evaluate(
      ([now, askedBefore, past, sound]) => {
        const { player, asked } = window;

        Object.assign(window, {
          snap: JSON.stringify({
            op: now,
            askedEarly: askedBefore,
            asked: asked.join(","),
            src: player.video.getAttribute("src"),
            paused: player.video.paused,
            moved: past,
            muted: sound,
            failed:
              player.shadowRoot
                ?.querySelector("[part=error]")
                ?.hasAttribute("data-failed") ?? false,
          }),
        });
      },
      [op, askedEarly, moved, muted] as const,
    );
  },
  observe: (tab) => tab.evaluate(() => window.snap),
});

/** An action for the page, routed to its node by the `ui` key. */
interface Step {
  readonly ui: Act;
}

export default test<Step, { last: Op | null }, { ui: typeof page }>({
  id: "video",
  maxSteps: 3,
  hosts: { ui: page },
  state: () => ({ last: null }),
  choices: (): Choice<Step>[] =>
    (
      [
        "before",
        "playing",
        "paused",
        "sound",
        "dead",
        "changed",
        "removed",
        "alone",
        "held",
        "still",
      ] as const
    ).map((op) => choice<Step>({ ui: { op } })),
  act(w, { ui }) {
    w.state.last = ui.op;
    w.hosts.ui.send(ui);
  },
  check(w) {
    // Tear hands a browser host's snapshot over untyped
    const raw: string | null = JSON.parse(
      JSON.stringify(w.snapshots.ui ?? null),
    );

    if (w.state.last === null || raw === null) return;

    const snap: Snap = JSON.parse(raw);

    assert(expected[snap.op](snap), snap.op, raw);
  },
});

declare global {
  interface Window {
    player: import("@timmo001/groundwork-ui").GwVideo;
    asked: string[];
    waiting: (() => void)[];
    snap: string;
  }
}

/** Runs in the page: somewhere for each step's player to go. */
export async function mount(root: HTMLElement) {
  // By the package's name, since the build moves this function elsewhere
  await import("@timmo001/groundwork-ui/define/gw-video.js");

  const videos = document.createElement("div");

  videos.id = "videos";
  videos.style.width = "600px";
  root.append(videos);
}
