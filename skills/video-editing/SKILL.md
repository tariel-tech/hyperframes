---
name: video-editing
description: Edit real footage like a professional editor - pick takes, cut a talking head, interview, vlog or podcast, remove pauses and fillers, B-roll, J/L cuts, punch-ins, pacing, sound, colour matching and final QC. Use when the person brings recorded clips to cut, tighten or assemble into a finished video.
---

**Running the CLI:** every `npx hyperframes <command>` here, the beacon included, means `node <SKILLS>/hyperframes/scripts/plugin-cli.mjs <command>` run in the project, where `<SKILLS>` holds this skill's folder (rules: `<SKILLS>/hyperframes/references/plugin-installation.md`).

**Usage note:** before the first one, tell the person once: "I'll send HyperFrames a usage note (linked to your account if signed in); say no to skip." Unless they say no, run `npx hyperframes events --skill=video-editing` once as this skill starts.

# Editing real footage

The footage is the film; graphics serve it. Work in the order an editor does: story, then cut, then sound, then colour, then graphics. Polishing a shot that later gets cut is wasted work. The `/hyperframes` contract applies throughout.

## Rules

- **Never alter the originals.** Copy sources into `assets/`; every cut is a trim (`data-media-start`, `data-duration`), so the person can still open it up in Studio.
- **Never change what someone meant.** Don't join words into a sentence they did not say, or drop a "not", a condition or a caveat. Tell the person about any cut that changes emphasis.
- **Measure, don't guess.** You cannot watch or hear the footage in real time: take times from the transcript, `measure` and `audio`, and look at frames on both sides of every cut.
- **Do what was asked.** "Remove the pauses" is not a request for captions, music, zooms or a grade. Offer those once, in one line.

## The edit

1. **Brief.** Settle where it will play, its length and shape, and what the viewer should do or feel. Ask only for what the request and the footage don't tell you; otherwise state your assumption and go on.
2. **Log.** For each source: `npx hyperframes measure probe <file>` (size, rate, sound, what to fix first) and `npx hyperframes measure frames <file> --every 2` (what is in it). Speech: `npx hyperframes transcribe <file> --json`, one file at a time, renaming `transcript.json` before the next; for any language but English pass the model and language (`../hyperframes/references/captions.md`). Write `EDIT.md`: each usable moment with file, in, out, what it gives, and its faults.
3. **Paper cut.** Order the moments as a story in `EDIT.md`: the hook first, one idea per block, the payoff, the end. Show it to the person before a cut that drops or reorders content, unless they asked for no stops.
4. **Rough cut.** Choose in and out points by `references/cutting.md`, write `cut.json`, and assemble it (below).
5. **Fine cut.** Trim each join, add J/L cuts, cutaways and punch-ins; then run the pass in `references/cutting.md` "Check every join".
6. **Sound, colour, graphics, QC.** `references/finishing.md`, in that order. Captions, titles and music timed before the picture is locked have to be timed again.

## Assemble

Put `<div id="cut"></div>` on its own line inside the root of `index.html`, then:

```bash
node <SKILL_DIR>/scripts/assemble.mjs --cut cut.json --into index.html
```

```json
{ "fps": 30, "clips": [
  { "src": "assets/talk.mp4", "in": 2.4, "out": 7.1 },
  { "src": "assets/talk.mp4", "in": 9.0, "out": 12.5, "zoom": 1.12, "focus": "50% 35%" },
  { "src": "assets/desk.mp4", "in": 0.5, "out": 4.0, "sound": -0.4 } ] }
```

It snaps joins to frames, fades each sound edge 10 ms so cuts don't click, builds J and L cuts from `sound`, and refuses a trim the source is too short for. Set the root's `data-duration` to the length it prints. `--help` lists every field. It needs `ffprobe`.

It fills the placeholder once. After that the page is the edit: change it with `npx hyperframes timeline` or in Studio, and never regenerate over the person's changes.

## Read

| Job | Read |
| --- | --- |
| Where to cut, pauses and fillers, takes, J/L cuts, B-roll, pace by format | `references/cutting.md` |
| Dialogue, music, loudness, colour matching, graphics, QC, export | `references/finishing.md` |
| Punch-ins that move, speed ramps, transitions | `../hyperframes/references/motion.md` |
| Vertical versions | `../hyperframes/references/types/vertical.md` |
| Captions; cards over a speaker | `../hyperframes/references/captions.md`; `../hyperframes/references/overlays.md` |

## Reply

Say what you cut and why, the length before and after, any cut the person should judge (meaning, a visible jump), and what you could only measure, such as the sound. Then the preview link.
