#!/usr/bin/env bun
/**
 * Films the featured clip's desktop part: the Omarchy panel template as its
 * desktop's theme goes from Tokyo Night to Catppuccin Latte. Writes panel.mp4
 * and panel.json to docs/demos/.out/featured/. Needs Omarchy, Quickshell and
 * ffmpeg.
 *
 * The panel is drawn offscreen, as scripts/omarchy-panel-look.sh draws it, in a
 * home folder of its own, so nothing opens on the screen and the desktop's own
 * theme isn't touched. It's grabbed in real time and recolored by the calls
 * Omarchy's applyTheme makes.
 */
import { $ } from "bun";
import { existsSync } from "node:fs";
import { chmod, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const root = join(import.meta.dir, "..", "..");
const out = join(root, "docs/demos/.out/featured");
const omarchy = process.env.OMARCHY_PATH ?? "/usr/share/omarchy";

const fps = 30;
const seconds = 3.6;
/** When the theme is applied, just ahead of the 1.5 s it shows by. */
const changeAt = 1.47;
/** The panel's width and the space around it, as the look script draws them. */
const content = 440;
const margin = 20;
/** Drawn well over the video's size, then shrunk, so text stays sharp. */
const density = 3;
const video = { width: 728, height: 800 };

const work = await mkdtemp(join(tmpdir(), "featured-panel-"));
const home = join(work, "home");
const current = join(home, ".local/state/omarchy/current/theme");
const runtime = join(work, "runtime");
const config = join(work, "config");
const panel = join(work, "panel");
const grabs = join(work, "grabs");
const sequence = join(work, "sequence");

/** A theme's files, as `omarchy theme set` would lay them out. */
const theme = async (name: string) => {
  const colors = await Bun.file(
    join(omarchy, "themes", name, "colors.toml"),
  ).text();
  const values = Object.fromEntries(
    [...colors.matchAll(/^(\w+)\s*=\s*"([^"]+)"/gm)].map((match) => [
      match[1],
      match[2],
    ]),
  );
  const template = await Bun.file(
    join(omarchy, "default/themed/shell.toml.tpl"),
  ).text();
  // The template's functions only color Hyprland's border and the lock screen,
  // so one of their colors will do.
  const shell = template.replace(
    /\{\{\s*([^}]+?)\s*\}\}/g,
    (_, expression: string) => {
      const [first, second, third] = expression.split(/\s+/);
      const key =
        first === "shell_gradient" ? third : first === "mix" ? second : first;

      return values[key!] ?? values.foreground!;
    },
  );
  const dir = join(work, "themes", name);

  await Bun.write(join(dir, "colors.toml"), colors);
  await Bun.write(join(dir, "shell.toml"), shell);

  return { dir, colors, shell };
};

try {
  for (const dir of [current, runtime, config, panel, grabs, sequence]) {
    await mkdir(dir, { recursive: true });
  }
  await chmod(runtime, 0o700);

  const from = await theme("tokyo-night");
  const to = await theme("catppuccin-latte");

  await $`cp ${from.dir}/colors.toml ${from.dir}/shell.toml ${current}/`;

  // Only read, for the desktop's monospace font
  const fontconfig = join(homedir(), ".config/fontconfig");

  if (existsSync(fontconfig)) {
    await mkdir(join(home, ".config"), { recursive: true });
    await symlink(fontconfig, join(home, ".config/fontconfig"));
  }

  for await (const item of new Bun.Glob("*").scan({
    cwd: join(omarchy, "shell"),
    onlyFiles: false,
  })) {
    if (item !== "shell.qml")
      await symlink(join(omarchy, "shell", item), join(config, item));
  }

  // Groundwork's components first, so the panel's own copies win
  for (const source of ["qml", "templates/omarchy-panel"]) {
    for await (const file of new Bun.Glob("*.qml").scan(join(root, source))) {
      await Bun.write(join(panel, file), Bun.file(join(root, source, file)));
    }
  }

  await Bun.write(
    join(config, "shell.qml"),
    `import QtQuick
import Quickshell
import Quickshell.Io
import qs.Commons as Commons

ShellRoot {
  id: root
  property var content
  property double start: 0
  property double next: 0
  property int taken: 0
  property bool busy: false
  property bool changed: false

  FloatingWindow {
    implicitWidth: ${content + 2 * margin}
    implicitHeight: 1600
    color: Commons.Color.background

    Rectangle {
      id: frame
      width: ${content + 2 * margin}
      height: (root.content ? root.content.implicitHeight : 0) + ${2 * margin}
      color: Commons.Color.background
      Item { id: host; x: ${margin}; y: ${margin}; width: ${content}; height: root.content ? root.content.implicitHeight : 0 }
    }
  }

  // The new theme's files are in place before it's applied, as on a desktop
  Process {
    id: swap
    command: ${JSON.stringify(["cp", `${to.dir}/colors.toml`, `${to.dir}/shell.toml`, `${current}/`])}
    onExited: {
      // What the shell's applyTheme runs, in Background.applyPendingTheme
      Commons.Color.loadColors(${JSON.stringify(to.colors)})
      Commons.Color.loadShell(${JSON.stringify(to.shell)})
      Commons.Style.scheduleRefresh()
      console.log("FILM_CHANGED " + (Date.now() - root.start))
    }
  }

  Timer {
    interval: 400
    running: true
    onTriggered: {
      var component = Qt.createComponent(${JSON.stringify(pathToFileURL(join(panel, "PanelContent.qml")).href)})
      if (component.status === Component.Ready)
        root.content = component.createObject(host, { width: ${content} })
      if (!root.content) {
        console.log("FILM_ERROR " + component.errorString())
        Qt.quit()
        return
      }
      root.content.reset()
      settle.start()
    }
  }

  Timer {
    id: settle
    interval: 1500
    onTriggered: {
      root.start = Date.now()
      camera.start()
    }
  }

  Timer {
    id: camera
    interval: 2
    repeat: true
    onTriggered: {
      var t = Date.now() - root.start
      if (!root.changed && t >= ${changeAt * 1000}) {
        root.changed = true
        swap.running = true
      }
      if (root.busy || t < root.next) return
      if (t > ${seconds * 1000}) {
        Qt.quit()
        return
      }
      root.next = (Math.floor(t * ${fps} / 1000) + 1) * 1000 / ${fps}
      root.busy = true
      var index = root.taken++
      frame.grabToImage(function(result) {
        // Stamped as it comes back, when it was drawn, not when it was asked for
        var drawn = Date.now() - root.start
        result.saveToFile(${JSON.stringify(`${grabs}/`)} + index + ".ppm")
        console.log("FILM_FRAME " + index + " " + drawn)
        root.busy = false
      })
    }
  }
}
`,
  );

  // Nothing of the desktop's session is passed on
  const run = await $`timeout 60 quickshell -p ${config} --no-color`
    .env({
      PATH: process.env.PATH!,
      LANG: process.env.LANG ?? "C.UTF-8",
      HOME: home,
      XDG_CONFIG_HOME: join(home, ".config"),
      XDG_STATE_HOME: join(home, ".local/state"),
      XDG_CACHE_HOME: join(home, ".cache"),
      XDG_RUNTIME_DIR: runtime,
      QT_QPA_PLATFORM: "offscreen",
      QT_QUICK_BACKEND: "software",
      QT_QPA_PLATFORMTHEME: "",
      QT_STYLE_OVERRIDE: "",
      QT_SCALE_FACTOR: String(density),
    })
    .nothrow()
    .quiet();
  const log = `${run.stdout}${run.stderr}`;

  const problems = log
    .split("\n")
    .filter(
      (line) =>
        line.includes("FILM_ERROR") ||
        (/WARN|ERROR/.test(line) && line.includes(panel)),
    );

  if (problems.length > 0) throw new Error(problems.join("\n"));

  const taken = [...log.matchAll(/FILM_FRAME (\d+) (\d+)/g)].map((match) => ({
    index: Number(match[1]),
    t: Number(match[2]),
  }));
  const changed = log.match(/FILM_CHANGED (\d+)/)?.[1];
  const gap = Math.max(
    ...taken.slice(1).map((grab, index) => grab.t - taken[index]!.t),
  );

  // A frame missed here and there repeats the one before; more would stutter
  if (!changed || taken.length < seconds * fps * 0.95 || gap > 2500 / fps)
    throw new Error(
      `The panel wasn't filmed in real time: ${taken.length} frames, a ${gap} ms gap, changed at ${changed} ms`,
    );

  for (let frame = 0; frame < Math.round(seconds * fps); frame++) {
    const at = (frame * 1000) / fps;
    const nearest = taken.reduce((best, grab) =>
      Math.abs(grab.t - at) < Math.abs(best.t - at) ? grab : best,
    );

    await symlink(
      join(grabs, `${nearest.index}.ppm`),
      join(sequence, `${String(frame).padStart(4, "0")}.ppm`),
    );
  }

  await mkdir(out, { recursive: true });
  await $`ffmpeg -v error -y -framerate ${fps} -i ${join(sequence, "%04d.ppm")} -vf ${
    `scale=${video.width}:${video.height}:out_color_matrix=bt709:out_range=tv:flags=lanczos+accurate_rnd+full_chroma_int,format=yuv420p,` +
    "setparams=color_primaries=bt709:color_trc=bt709:colorspace=bt709:range=tv"
  } -an -c:v libx264 -crf 14 -pix_fmt yuv420p -colorspace bt709 -color_primaries bt709 -color_trc bt709 ${join(out, "panel.mp4")}`;
  // Nothing in this part is pressed: the theme is the desktop's
  await Bun.write(join(out, "panel.json"), `{ "presses": [] }\n`);

  console.log(
    `panel.mp4: ${taken.length} frames grabbed, longest gap ${gap} ms, theme applied at ${changed} ms`,
  );
} finally {
  await rm(work, { recursive: true, force: true });
}
