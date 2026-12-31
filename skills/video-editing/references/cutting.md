# Cutting

The numbers here are starting points for speech at a normal pace. The footage wins: when a cut that follows them looks or reads wrong, move it.

## Why cut

Each cut needs a reason: new information, a reaction, a better angle, or time to skip. When two reasons compete, keep the emotion first, then the story, then the rhythm; matching the position of a hand or a cup comes last. A shot stays while it still gives something and leaves just before it stops.

## Where to cut speech

- **In:** 2–4 frames before the word starts, so its first consonant is whole. **Out:** 4–8 frames after the word ends, more when the voice trails off.
- Transcript times are approximate, often by 50 ms or more. Confirm an edge that matters with `npx hyperframes audio <file> --only silence,envelope --json` and cut in the quiet part, never inside a word.
- Cut a breath whole or leave it whole. A breath before a big line is worth keeping.
- Cut on a blink, a head turn or a gesture that is starting, not in a held pose: the movement hides the join.

## Pauses and fillers

```bash
node <SKILLS>/media-use/scripts/transcript-cut.mjs --input assets/talk.mp4 --transcript assets/transcript.json \
  --remove-fillers "um,uh" --cut-silence 0.6 --plan > plan.json
node <SKILL_DIR>/scripts/assemble.mjs --plan plan.json --src assets/talk.mp4 --fps 30 > cut.json
```

`--plan` only decides; the footage stays whole and `cut.json` stays yours to edit. Read the transcript around each removal before you accept it.

- Pauses over about 0.6 s are the usual candidates; it leaves 0.15 s on each side of the gap. Keep the pause before a payoff, after a question and after a joke.
- List the fillers in the language spoken: `"um,uh"`, `"eh,em"`, `"euh"`. Words such as "like", "so", "o sea" or "bueno" also carry meaning: remove those one by one with `--remove-words`, never as a list.
- Many transcribers leave fillers out. A gap that is not silent in `audio` may hold one: look there before calling the cut clean.
- A few fillers sound human. When removing one leaves an audible bump or a hard jump, leave it in.
- False starts and repeated lines: keep the last complete take unless an earlier one is clearly better.

## Hiding the jump

Two pieces of the same shot joined together make the person jump. In order of preference:

1. **Cutaway:** B-roll over the join, starting 0.3–1 s before it and ending well after.
2. **Another angle,** or a reaction shot.
3. **Punch-in:** `"zoom"` 1.1–1.2 on every other piece, `"focus"` on the eyes. Under 1.08 it reads as a mistake. The source must have the pixels: 1.2 on 1080p in a 1080p film is already soft; 4K footage has room.
4. **Leave it.** A bare jump cut suits a fast vlog or a short, used throughout, not once.

Don't use a dissolve to hide a jump: it reads as time passing.

## J and L cuts

Hard cuts on both picture and sound, line after line, feel like slides. Set `"sound"` on the clip that comes in:

- **J cut** (`-0.2` to `-0.6`): the next voice or place is heard before it is seen. For a new speaker, a new scene, an answer.
- **L cut** (`0.2` to `0.8`): the last sound runs on over the next picture. For a reaction, or a cutaway that shows what was just said.

The offset plays footage from beyond the trim. Read what is there: an L cut out of a line whose next word you removed brings that word back. Between two pieces of one talking head, use 0.

To hold one voice under several pictures, keep the voice clip whole and lay the B-roll over it.

## B-roll

Lay it on top; the speaker runs on underneath:

```html
<video
  id="broll-desk"
  class="clip"
  src="assets/desk.mp4"
  data-start="6.2"
  data-duration="2.8"
  data-media-start="1.4"
  data-track-index="2"
  muted
  playsinline
  style="position: absolute; left: 0; top: 0; width: 100%; height: 100%; object-fit: cover; z-index: 1"
></video>
```

- Start it on the word it shows, or a few frames before. Hold it 2–4 s, long enough to be read.
- Show the exact thing being said. A generic shot is worse than the face.
- Return to the face for the claim, the emotion and the ask.
- In a sequence, change the shot size each time (wide, medium, detail); two similar framings in a row look like a jump. Keep people on the same side of the frame and moving the same way.

## Several cameras or a separate recorder

Find each file's offset from a sound both heard, such as a clap: the difference between its times in `npx hyperframes audio <file> --only onsets --json`. Check it again near the end, since long recordings drift. Use one microphone's sound for the whole scene and mark the other angles `"silent": true` over it. Cut to whoever speaks, a little late, and to the listener when their reaction says more. `npx hyperframes measure sync` checks a speaking face against the voice.

## Pace by format

| Format                     | Average shot          | Notes                                                                   |
| -------------------------- | --------------------- | ----------------------------------------------------------------------- |
| Short, vertical            | 1–2 s                 | The first second holds the hook; tight pauses                           |
| YouTube, talking head      | 3–6 s                 | Change something on screen before attention drops; let explanations run |
| Interview, podcast         | 5–15 s                | Keep thinking pauses; cut for the speaker or a reaction                 |
| Testimonial, corporate     | 3–5 s                 | Calm; cutaways of the person at work                                    |
| Tutorial, screen recording | as long as the action | Cut the waiting and the typing, never a step                            |
| Event, travel              | 1.5–4 s               | On the music's phrase, not on every beat                                |

An even rhythm goes numb: vary it, and slow down for what matters. **The hook:** open on the strongest line or image, not on "hi, in this video". Use a line from later in the film only if the film delivers it.

## Check every join

1. `npx hyperframes snapshot --review` writes a strip across every cut. Look for a jump, a closed mid-blink eye, a black or repeated frame, a change of light, a stray hand.
2. `npx hyperframes audio --export-mix review.m4a`, then `npx hyperframes transcribe review.m4a --json` and read it as one text. Clipped words show up as wrong or missing words, and a sentence that no longer makes sense shows a bad cut. This overwrites `transcript.json` in that folder: rename the source transcripts first.
3. Compare that text with the original for meaning.
4. For each block, ask what is lost without it. Nothing: cut it.
