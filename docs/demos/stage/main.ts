/**
 * The demo on the Landing pages page's stage, at `/embeds/stage/`: a made-up
 * desk lamp. Two frames of it stay in step through `joinStage`, and it works
 * by itself too.
 *
 * @module
 */
import "@timmo001/groundwork-tokens/themes.css";
import "./page.css";
import "@timmo001/groundwork-ui";
import { themeChoices } from "@timmo001/groundwork-tokens/choices";
import { pageTheme } from "@timmo001/groundwork-tokens/page";
import { joinStage } from "@timmo001/groundwork-tokens/stage";

interface Lamp {
  readonly on: boolean;
  readonly level: number;
  /** When it last came on, in milliseconds. */
  readonly since: number;
}

pageTheme({
  // Its own keys, since the docs share the site's storage
  key: "groundwork-stage-demo:theme",
  defaultTheme: "base",
  themes: themeChoices({ id: "base" }),
  followHost: true,
});

const button = (id: string) => {
  const found = [...document.querySelectorAll("gw-button")].find(
    (candidate) => candidate.id === id,
  );

  if (!found) throw new Error(`No #${id} button`);

  return found;
};

const power = button("power");
const dimmer = button("dimmer");
const brighter = button("brighter");
const state = document.querySelector("#state");
const used = document.querySelector("#used");

// The page starts the same in every frame: off, and nothing moving
let lamp: Lamp = { on: false, level: 60, since: 0 };
let tick: ReturnType<typeof setTimeout> | undefined;

const render = () => {
  clearTimeout(tick);
  power.textContent = lamp.on ? "Turn off" : "Turn on";
  dimmer.disabled = !lamp.on || lamp.level <= 20;
  brighter.disabled = !lamp.on || lamp.level >= 100;

  if (state) state.textContent = lamp.on ? `On at ${lamp.level}%` : "Off";

  if (!used || !lamp.on) return;

  const now = Date.now();

  used.textContent = `On for ${Math.max(0, Math.floor((now - lamp.since) / 1000))} s.`;
  // At the same moments in every frame, so they show the same figure
  tick = setTimeout(render, 1000 - ((now - lamp.since) % 1000));
};

// The button itself is inside the element, drawn a moment after it
const inner = async (host: typeof power) => {
  await host.updateComplete;

  return host.shadowRoot?.querySelector("button") ?? host;
};

const stage = joinStage<Lamp>({
  apply: (given, { at }) => {
    // It came from outside, so its shape is checked
    if (!Number.isFinite(given?.level)) return;

    // A quick jump on the page can't know when it'll be pressed
    const next = Number.isFinite(given.since)
      ? given
      : { ...given, since: at };

    const changed =
      next.on !== lamp.on
        ? power
        : next.level > lamp.level
          ? brighter
          : dimmer;

    lamp = next;
    render();

    return inner(changed);
  },
  first: () => inner(power),
});

const change = (next: Lamp, said: string) => {
  const at = Date.now();

  lamp = next;
  render();
  stage?.changed(next, `${said}, from the ${stage.name}.`, at);
};

power.addEventListener("click", () =>
  change(
    { ...lamp, on: !lamp.on, since: Date.now() },
    lamp.on ? "Lamp off" : "Lamp on",
  ),
);

dimmer.addEventListener("click", () =>
  change({ ...lamp, level: lamp.level - 20 }, `Dimmed to ${lamp.level - 20}%`),
);

brighter.addEventListener("click", () =>
  change(
    { ...lamp, level: lamp.level + 20 },
    `Brightened to ${lamp.level + 20}%`,
  ),
);

render();

stage?.ready();
