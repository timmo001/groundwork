/**
 * A `recording` demo's take: footage the project made itself, by hand or by a
 * script, with `marks.json` saying when each step happened, or a `video
 * perform` take folder. Its cuts are taken out here, it's fitted to the room a
 * clip gets without ever being scaled up, and it becomes the same take the web
 * and terminal recorders make.
 *
 * @module
 */
import { access, constants, mkdir, stat } from "node:fs/promises";
import { join, resolve } from "node:path";

import type { RecordingDemo } from "./demo-file.ts";
import { parseMarks, performMarks, planRecording, rate } from "./demo-marks.ts";
import { takeFiles } from "./demo-outputs.ts";
import { edgeShades, footageRoom, type Take } from "./demo-record.ts";
import { must, run } from "./demo-run.ts";
import { parseEventsJsonl, parseTakeMetaText } from "./video-perform-types.ts";

/** Minutes a `make` script gets, since it may build and start services. */
const makeLimit = 30;

/** Seconds a stopped script gets to clean up before it's killed. */
const cleanUp = 30;

const colorFlags = "flags=lanczos+accurate_rnd+full_chroma_int";

const encoded = [
  "-an",
  "-c:v",
  "libx264",
  "-crf",
  "10",
  "-colorspace",
  "bt709",
  "-color_primaries",
  "bt709",
  "-color_trc",
  "bt709",
];

const probe = async (video: string) =>
  (
    await must(`Reading ${video}`, [
      "ffprobe",
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,nb_frames",
      "-of",
      "default=noprint_wrappers=1:nokey=1",
      video,
    ])
  ).stdout
    .toString()
    .trim()
    .split("\n")
    .map(Number);

/** Runs the demo's script, which leaves its clip and marks in `folder`. */
const make = async (root: string, path: string, folder: string) => {
  const script = resolve(root, path);

  if (!(await Bun.file(script).exists())) {
    throw new Error(`recording: make: there's no file at ${path}`);
  }

  await access(script, constants.X_OK).catch(() => {
    throw new Error(
      `recording: make: ${path} isn't executable; from the repository's root, run: chmod +x ${path}`,
    );
  });

  await mkdir(folder, { recursive: true });
  console.log(`recording: make: ${path}`);

  const from = Date.now();

  // Run as itself, so its first line says what runs it.
  const ran = await run([script], {
    cwd: root,
    env: { ...process.env, GW_DEMO_TAKE: folder },
    echo: true,
    limit: makeLimit * 60,
    grace: cleanUp,
  }).catch((error: Error) => {
    throw new Error(
      `recording: make: ${path} couldn't be run: ${error.message}\nIts first line has to say what runs it, such as #!/usr/bin/env bash`,
      { cause: error },
    );
  });

  if (ran.code !== 0) {
    const why =
      Date.now() - from >= makeLimit * 60_000
        ? `ran longer than ${makeLimit} minutes and was stopped`
        : "failed";

    throw new Error(
      `recording: make: ${path} ${why}:\n${`${ran.stdout.toString()}\n${ran.stderr}`.trim().slice(-2_000)}`,
    );
  }
};

export const recordFootage = async (
  demo: RecordingDemo,
  options: { readonly root: string; readonly parts: string },
): Promise<Take> => {
  const { recording } = demo;
  let folder: string;
  let field: string;

  if ("make" in recording) {
    field = "recording: make";
    folder = join(options.parts, "take");
    await make(options.root, recording.make, folder);
  } else {
    field = "recording: take";
    folder = resolve(options.root, recording.take);

    if (!(await stat(folder).catch(() => undefined))?.isDirectory()) {
      throw new Error(`${field}: there's no folder at ${recording.take}`);
    }
  }

  const { perform, clip } = await takeFiles(folder, field);
  const footage = join(folder, clip);
  const first = join(options.parts, "first.png");

  // A picture of it, since a phone's video may be stored on its side.
  await must(`${field}: reading ${clip}`, [
    "ffmpeg",
    "-v",
    "error",
    "-y",
    "-i",
    footage,
    "-frames:v",
    "1",
    first,
  ]);

  const [sourceWidth = 0, sourceHeight = 0] = await probe(first);

  const scale = Math.min(
    1,
    footageRoom.width / sourceWidth,
    footageRoom.height / sourceHeight,
  );

  const even = (value: number) => Math.floor((value + 1e-6) / 2) * 2;
  const width = even(sourceWidth * scale);
  const height = even(sourceHeight * scale);
  const fitted = join(options.parts, "fitted.mp4");

  await must(`${field}: fitting ${clip}`, [
    "ffmpeg",
    "-v",
    "error",
    "-y",
    "-i",
    footage,
    "-map",
    "0:v:0",
    "-vf",
    `setpts=PTS-STARTPTS,fps=${rate},crop=${even(sourceWidth)}:${even(sourceHeight)}:0:0,scale=${width}:${height}:${colorFlags}:out_color_matrix=bt709:out_range=tv,format=yuv420p`,
    ...encoded,
    fitted,
  ]);

  const [, , count = 0] = await probe(fitted);

  const marks = perform
    ? performMarks(
        demo.steps,
        parseEventsJsonl(await Bun.file(join(folder, "events.jsonl")).text()),
        parseTakeMetaText(await Bun.file(join(folder, "take.json")).text())
          .captureRect,
        {
          duration: count / rate,
          width: sourceWidth,
          height: sourceHeight,
        },
      )
    : parseMarks(await Bun.file(join(folder, "marks.json")).text());

  const plan = planRecording(demo.steps, marks, {
    frames: count,
    width: sourceWidth,
    height: sourceHeight,
    scale: width / even(sourceWidth),
  });

  let video = fitted;

  // A cut and a hold of the same length leave the count as it was.
  const asFilmed = plan.pieces.every(
    ({ from, to, hold }) => to - from === count && hold === 0,
  );

  if (!asFilmed) {
    video = join(options.parts, "recording.mp4");

    let at = 0;

    // Each hold repeats one frame, at its place after the holds before it.
    const holds = plan.pieces.flatMap(({ from, to, hold }) => {
      at += to - from + hold;

      return hold === 0
        ? []
        : [`loop=loop=${hold}:size=1:start=${at - hold - 1}`];
    });

    const keep = plan.pieces
      .map(({ from, to }) => `between(n,${from},${to - 1})`)
      .join("+");

    await must(`${field}: cutting ${clip}`, [
      "ffmpeg",
      "-v",
      "error",
      "-y",
      "-i",
      fitted,
      "-vf",
      [
        `select='${keep}'`,
        `setpts=N/${rate}/TB`,
        ...holds,
        `setpts=N/${rate}/TB`,
      ].join(","),
      "-r",
      String(rate),
      ...encoded,
      video,
    ]);
  }

  return {
    id: "recording",
    view: "recording",
    video,
    width,
    height,
    duration: plan.frames / rate,
    touch: false,
    background: (await edgeShades(video, width, height, [])).slice(0, 1),
    pointer: plan.pointer,
    steps: plan.steps,
  };
};
