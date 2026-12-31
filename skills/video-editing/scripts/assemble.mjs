#!/usr/bin/env node
// Turns a cut list into HyperFrames clips: frame-exact, back to back, with J/L cuts and punch-ins.
// The footage is never re-encoded, so every cut stays adjustable in Studio.

import "./lib/windows-exe-search.mjs";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { parseArgs } from "node:util";
import { selfContainedInput } from "./lib/literal-media-input.mjs";
import { isMainModule } from "./lib/main-module.mjs";

const PLACEHOLDER = '<div id="cut"></div>';
// Long enough to hide the click where two waveforms meet, too short to hear.
const JOIN_FADE = 0.01;
const EPSILON = 1e-6;

const HELP = `Turn a cut list into HyperFrames <video>/<audio> clips.

Usage:
  node assemble.mjs --cut cut.json                      print the clips
  node assemble.mjs --cut cut.json --into index.html    put them in place of ${PLACEHOLDER}
  node assemble.mjs --plan plan.json --src assets/talk.mp4 --fps 30 > cut.json
                                                        cut list from transcript-cut --plan

cut.json:
  { "fps": 30, "clips": [
    { "src": "assets/talk.mp4", "in": 2.4, "out": 7.1 },
    { "src": "assets/talk.mp4", "in": 9.0, "out": 12.5, "zoom": 1.12, "focus": "50% 35%" },
    { "src": "assets/desk.mp4", "in": 0.5, "out": 4.0, "sound": -0.4 } ] }

  fps     the project's frame rate, a number or "30000/1001"
  in/out  seconds in the source file
  sound   when this clip's sound starts against its picture, in seconds:
          -0.4 = J cut (heard 0.4 s before it is seen), 0.4 = L cut (the previous sound runs on)
  zoom    static punch-in, 1 or more; focus is its transform-origin
  silent  true leaves the clip's own sound out
  fit     "contain" (default) or "cover"
  id      default cut-01, cut-02, …`;

const round = (seconds) => Number(seconds.toFixed(6));

/** @param {number | string} value */
export function parseFps(value) {
  const [num, den = "1"] = String(value ?? "").split("/");
  const fps = Number(num) / Number(den);
  if (!Number.isFinite(fps) || fps <= 0) throw new Error(`fps must be a frame rate, got ${value}`);
  return fps;
}

function checkClip(clip, index, media) {
  const where = `clip ${index + 1} (${clip.src ?? "no src"})`;
  if (typeof clip.src !== "string" || !clip.src) throw new Error(`${where}: src is required`);
  if (!Number.isFinite(clip.in) || !Number.isFinite(clip.out) || clip.in < 0)
    throw new Error(`${where}: in and out must be seconds in the source`);
  if (clip.out <= clip.in) throw new Error(`${where}: out must be after in`);
  if (clip.sound !== undefined && !Number.isFinite(clip.sound))
    throw new Error(`${where}: sound must be seconds`);
  if (clip.zoom !== undefined && !(clip.zoom >= 1)) throw new Error(`${where}: zoom starts at 1`);
  if (clip.fit !== undefined && !["contain", "cover"].includes(clip.fit))
    throw new Error(`${where}: fit is contain or cover`);
  if (index === 0 && clip.sound) throw new Error(`${where}: the first clip has no cut to offset`);
  if (media?.duration && clip.out > media.duration + 0.05)
    throw new Error(`${where}: out ${clip.out} is past the source's end (${media.duration} s)`);
}

/**
 * Picture and sound windows in film seconds. Picture joins land on frames; a join's sound can lead
 * or trail its picture, and the two sounds still meet exactly.
 * @param {{ fps: number | string, clips: object[] }} cut
 * @param {(src: string) => { duration?: number, hasAudio?: boolean } | undefined} probe
 */
export function planCut(cut, probe = () => undefined) {
  const fps = parseFps(cut.fps);
  if (!Array.isArray(cut.clips) || cut.clips.length === 0) throw new Error("clips is empty");
  let frame = 0;
  const shots = [];
  for (const [index, clip] of cut.clips.entries()) {
    const media = probe(clip.src);
    checkClip(clip, index, media);
    const frames = Math.round((clip.out - clip.in) * fps);
    if (frames < 1) throw new Error(`clip ${index + 1} is shorter than a frame`);
    const last = shots.at(-1);
    // The take runs on through this join (a punch-in, not a cut): keep it gapless and unfaded.
    const continues =
      last?.src === clip.src && Math.abs(last.out - clip.in) < EPSILON && !clip.sound;
    const mediaStart = continues ? last.mediaStart + last.frames / fps : clip.in;
    shots.push({
      ...clip,
      id: clip.id ?? `cut-${String(index + 1).padStart(2, "0")}`,
      frames,
      start: frame / fps,
      duration: frames / fps,
      mediaStart,
      continues,
      audible: !clip.silent && media?.hasAudio !== false,
      sourceEnd: media?.duration,
    });
    frame += frames;
  }
  const ids = shots.map((shot) => shot.id);
  const repeated = ids.find((id, i) => ids.indexOf(id) !== i);
  if (repeated) throw new Error(`id ${repeated} is used twice`);
  return { duration: frame / fps, shots: shots.map((shot, i) => withSound(shot, shots[i + 1])) };
}

function withSound(shot, next) {
  const lead = shot.sound ?? 0;
  const tail = next?.sound ?? 0;
  if (!shot.audible) return { ...shot, audio: null };
  const audio = {
    start: shot.start + lead,
    duration: shot.duration + tail - lead,
    mediaStart: shot.mediaStart + lead,
    split: lead !== 0 || tail !== 0,
    fadeIn: !shot.continues,
    // A take that runs on only keeps its level if the sound on the far side is there to meet it.
    fadeOut: !(next?.continues && next.audible),
  };
  if (audio.duration <= 0) throw new Error(`${shot.id}: its sound offsets leave no sound`);
  if (audio.mediaStart < 0)
    throw new Error(`${shot.id}: sound ${lead} starts before the source does (in ${shot.in})`);
  if (shot.sourceEnd && audio.mediaStart + audio.duration > shot.sourceEnd + 0.05)
    throw new Error(`${shot.id}: the next clip's sound ${tail} runs past this source's end`);
  return { ...shot, audio };
}

const escapeAttribute = (value) =>
  String(value).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;");

const timing = ({ start, duration, mediaStart }) =>
  `data-start="${round(start)}" data-duration="${round(duration)}" data-media-start="${round(mediaStart)}"`;

const fades = ({ fadeIn, fadeOut }) =>
  (fadeIn ? ` data-fade-in="${JOIN_FADE}"` : "") + (fadeOut ? ` data-fade-out="${JOIN_FADE}"` : "");

function shotMarkup(shot) {
  const src = escapeAttribute(shot.src);
  const id = escapeAttribute(shot.id);
  const ownSound = shot.audio && !shot.audio.split;
  const sound = ownSound ? `data-has-audio="true"${fades(shot.audio)}` : "muted";
  const video = `<video id="${id}" class="clip" src="${src}" ${timing(shot)} data-track-index="0" playsinline ${sound} style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: ${shot.fit ?? "contain"}"></video>`;
  const zoomed = shot.zoom > 1;
  const lines = [
    zoomed
      ? `<div style="position: absolute; inset: 0; transform: scale(${shot.zoom}); transform-origin: ${escapeAttribute(shot.focus ?? "50% 50%")}">${video}</div>`
      : video,
  ];
  if (shot.audio?.split)
    lines.push(
      `<audio id="${id}-sound" class="clip" src="${src}" ${timing(shot.audio)} data-track-index="1" data-volume="1"${fades(shot.audio)}></audio>`,
    );
  return lines;
}

/** @param {ReturnType<typeof planCut>} plan */
export const cutMarkup = (plan) => plan.shots.flatMap(shotMarkup).join("\n");

/** @param {string} html @param {string} markup */
export function insertCut(html, markup) {
  const parts = html.split(PLACEHOLDER);
  if (parts.length !== 2)
    throw new Error(
      `expected one ${PLACEHOLDER} in the file, found ${parts.length - 1}. Once the cut is in, change it with \`hyperframes timeline\` or in Studio.`,
    );
  return parts.join(markup);
}

/** @param {{ start: number, end: number }[]} segments */
export function cutFromPlan(segments, src, fps) {
  if (!Array.isArray(segments) || segments.length === 0) throw new Error("the plan keeps nothing");
  parseFps(fps);
  return { fps, clips: segments.map(({ start, end }) => ({ src, in: start, out: end })) };
}

function probeFrom(folder) {
  const seen = new Map();
  return (src) => {
    if (typeof src !== "string") return undefined;
    if (!seen.has(src)) seen.set(src, probeFile(resolve(folder, src)));
    return seen.get(src);
  };
}

function probeFile(path) {
  let output;
  try {
    output = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        ...selfContainedInput(path),
        "-show_entries",
        "format=duration:stream=codec_type",
        "-of",
        "json",
        path,
      ],
      { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] },
    );
  } catch (error) {
    if (error.code === "ENOENT") throw new Error("ffprobe is not installed: it checks the sources");
    throw new Error(`cannot read ${path}: ${String(error.stderr ?? error.message).trim()}`);
  }
  const { format, streams = [] } = JSON.parse(output);
  return {
    duration: Number(format?.duration) || undefined,
    hasAudio: streams.some((stream) => stream.codec_type === "audio"),
  };
}

function main() {
  const { values: args } = parseArgs({
    options: {
      cut: { type: "string" },
      into: { type: "string" },
      plan: { type: "string" },
      src: { type: "string" },
      fps: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  if (args.help) return console.log(HELP);
  const readJson = (path) => JSON.parse(readFileSync(path, "utf8"));
  if (args.plan) {
    if (!args.src || !args.fps) throw new Error("--plan needs --src and --fps");
    const cut = cutFromPlan(readJson(args.plan), args.src, args.fps);
    return console.log(JSON.stringify(cut, null, 2));
  }
  if (!args.cut) throw new Error("--cut is required (--help shows the format)");
  // Sources are written as the page names them, so they resolve from the page's folder.
  const folder = args.into ? dirname(resolve(args.into)) : process.cwd();
  const plan = planCut(readJson(args.cut), probeFrom(folder));
  const markup = cutMarkup(plan);
  if (args.into) writeFileSync(args.into, insertCut(readFileSync(args.into, "utf8"), markup));
  else console.log(markup);
  console.error(
    `${plan.shots.length} clips, ${round(plan.duration)} s: set the root's data-duration to at least that`,
  );
}

if (isMainModule(import.meta.url)) {
  try {
    main();
  } catch (error) {
    console.error(`error: ${error.message}`);
    process.exit(1);
  }
}
