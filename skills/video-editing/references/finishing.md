# Finishing

Start when the picture is locked: the person has accepted the cut, or asked for no stops.

## Sound

Viewers forgive a soft picture sooner than bad sound. In this order:

1. **Dialogue.** Clean before you boost: `highpass` at 80 Hz for rumble, then the fixes in `../../media-use/references/mixing.md` "It sounds like". Put every clip of one speaker in the same `data-audio-group` so one chain treats them all.
2. **Even levels.** `npx hyperframes normalize-audio --target <id> --lufs -16` measures one clip and prints its gain; `--write` saves it. Measure one long, typical piece per speaker or source and give its other pieces the same `data-volume`: levelling each short piece alone flattens the performance.
3. **Room tone.** A gap of pure silence between two lines is heard as a hole. Fill it with quiet background from the same recording, on its own lane under the voice.
4. **Music.** Pick it for the edit's feeling, bring it in on a cut, and duck it under speech (`../../media-use/references/mixing.md` "Music under a voice"). End it on a phrase or a fade, never cut off by the last frame.
5. **Effects.** Few, and tied to something seen.

Loudness of the finished file: about -14 LUFS for social platforms and YouTube, -16 for podcasts, peaks under -1 dBTP; a broadcaster gives its own number. Measure the render with `npx hyperframes audio out.mp4 --only loudness --json`. To hit a target exactly, use the two-pass `loudnorm` in `../../media-use/references/operations.md` "Publish loudness" on the rendered file's sound.

## Colour

Match first, style second.

1. Choose the shot that looks best as the reference. Compare the rest to it with `npx hyperframes measure look <file> --compare <reference>`, on the same kind of subject, and look at the frames: numbers from a white wall and a dark street should differ.
2. Correct exposure, then white balance, then contrast, through `npx hyperframes media-treatment` (`../../media-use/references/grading.md`). Give every clip of one setup the same correction. Skin decides: it should look like the same person in every shot.
3. Then one look over all of it, only if asked for or if the brief needs it.

LOG and HDR footage needs converting first; the grade path is Rec.709 (`../../media-use/references/media-treatments.md`). Phones often record HDR: `measure probe` says so, and `render --sdr` keeps the output plain.

## Graphics

- A lower third the first time a person speaks: name and role, 3–5 s, clear of the face and the captions.
- Text on screen adds a number, a name or a term. It does not repeat the voice; captions do that.
- Titles, cards and transitions come from the registry before you draw one (`/hyperframes-registry`). Hard cuts for most joins; a transition marks a change of place, time or chapter.

## QC

Before you say it is done:

- `npx hyperframes check --json` passes, and you have read every warning.
- First frame: a real image, not black. Last frame: the film ends where it means to, with no black tail and no sound cut off.
- Every join checked (`cutting.md` "Check every join").
- Names, figures and captions spelled right, checked against the source or the person.
- Nothing private in frame: screens, documents, plates, other people's messages. Report what you find.
- Music and footage the person may use: name any source you are unsure of.
- For a vertical version, each shot reframed on its subject, not one centre crop for all.

## Export

`npx hyperframes render --quality delivery -o out.mp4`, at the frame rate most of the footage was shot in. Then check the file itself: `ffprobe` for length, size and a sound stream, frames from the start, middle and end, and the loudness above. Keep `EDIT.md` and `cut.json` with the project, so the next version starts from the decisions already made.
