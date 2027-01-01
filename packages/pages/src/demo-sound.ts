/**
 * The sound under a clip: looped or cut to its length, faded, brought to a
 * quiet level measured in loudness, and measured again in the finished file.
 *
 * @module
 */
import { join } from "node:path";

import { must } from "./demo-run.ts";

/** Quiet, in LUFS, and the highest peak the finished file may have, in dB. */
const level = { target: -24, slack: 1.5, peak: -3 };

const measure = async (file: string) => {
  const { stderr } = await must(`Measuring ${file}`, [
    "ffmpeg",
    "-hide_banner",
    "-nostats",
    "-i",
    file,
    "-vn",
    "-af",
    "ebur128=peak=true:framelog=quiet",
    "-f",
    "null",
    "-",
  ]);

  const loudness = /I:\s+(-?[\d.]+) LUFS/.exec(stderr)?.[1];
  const peak = /Peak:\s+(-?[\d.]+|-inf) dBFS/.exec(stderr)?.[1];

  if (loudness === undefined || peak === undefined) {
    throw new Error(`ffmpeg gave no loudness for ${file}`);
  }

  return {
    loudness: Number(loudness),
    peak: peak === "-inf" ? -Infinity : Number(peak),
  };
};

const lengthOf = async (file: string) => {
  const { stdout } = await must(`Reading ${file}`, [
    "ffprobe",
    "-v",
    "error",
    "-select_streams",
    "a:0",
    "-show_entries",
    "format=duration",
    "-of",
    "csv=p=0",
    file,
  ]);

  return Number(stdout.toString().trim());
};

/** The sound at the clip's length and level, as a WAV file. */
export const prepareSound = async (
  source: string,
  seconds: number,
  dir: string,
) => {
  const length = await lengthOf(source);

  if (!(length >= 1)) {
    throw new Error(`sound: ${source} has under a second of sound`);
  }

  // Each repeat fades into the next, so the join isn't heard.
  const overlap = Math.min(1, length / 4);

  const copies =
    length >= seconds ? 1 : Math.ceil((seconds - overlap) / (length - overlap));

  const joins = Array.from(
    { length: copies - 1 },
    (_, index) =>
      `[${index === 0 ? "0:a" : `j${index - 1}`}][${index + 1}:a]acrossfade=d=${overlap}[j${index}];`,
  ).join("");

  const joined = copies === 1 ? "0:a" : `j${copies - 2}`;
  const looped = join(dir, "sound-looped.wav");

  await must("Cutting the sound to length", [
    "ffmpeg",
    "-v",
    "error",
    "-y",
    ...Array.from({ length: copies }, () => ["-i", source]).flat(),
    "-filter_complex",
    `${joins}[${joined}]atrim=0:${seconds},afade=t=in:d=1,afade=t=out:st=${seconds - 2}:d=2,aformat=sample_rates=48000:channel_layouts=stereo[out]`,
    "-map",
    "[out]",
    looped,
  ]);

  const { loudness } = await measure(looped);

  if (loudness <= -70) throw new Error(`sound: ${source} is silent`);

  const ready = join(dir, "sound.wav");

  await must("Setting the sound's level", [
    "ffmpeg",
    "-v",
    "error",
    "-y",
    "-i",
    looped,
    "-af",
    // A decibel under the limit, which encoding may use up.
    `volume=${(level.target - loudness).toFixed(2)}dB,alimiter=level=false:limit=${(10 ** ((level.peak - 1) / 20)).toFixed(3)}`,
    ready,
  ]);

  return ready;
};

/** What's wrong with the finished file's sound, if anything. */
export const checkSound = async (video: string) => {
  const { loudness, peak } = await measure(video);
  const problems: string[] = [];

  if (Math.abs(loudness - level.target) > level.slack) {
    problems.push(
      `sound: ${loudness} LUFS, which should be around ${level.target}; a sound with long silences or sharp spikes can't be brought there`,
    );
  }

  if (peak > level.peak) {
    problems.push(`sound: peaks at ${peak} dB, over ${level.peak} dB`);
  }

  return { problems, loudness, peak };
};
