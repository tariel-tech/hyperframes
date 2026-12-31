import assert from "node:assert/strict";
import { test } from "node:test";
import { cutFromPlan, cutMarkup, insertCut, parseFps, planCut } from "./assemble.mjs";

const near = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-9, `${actual}`);
const a = { src: "a.mp4", in: 1, out: 3 };
const b = { src: "b.mp4", in: 2, out: 5 };
const source = () => ({ duration: 10, hasAudio: true });

test("picture joins land on frames and never drift", () => {
  const clips = Array.from({ length: 50 }, (_, i) => ({ src: "a.mp4", in: i, out: i + 0.51 }));
  const plan = planCut({ fps: "30000/1001", clips });
  const fps = parseFps("30000/1001");
  for (const shot of plan.shots) near(shot.start * fps, Math.round(shot.start * fps));
  near(plan.duration, (50 * 15) / fps);
});

test("a J cut is heard early and an L cut lets the last sound run on, meeting exactly", () => {
  for (const sound of [-0.4, 0.4]) {
    const [first, second] = planCut({ fps: 30, clips: [a, { ...b, sound }] }, source).shots;
    near(second.start, 2);
    near(second.audio.start, 2 + sound);
    near(second.audio.mediaStart, 2 + sound);
    near(first.audio.start + first.audio.duration, second.audio.start);
    near(second.audio.start + second.audio.duration, 5);
  }
});

test("only a split join separates sound from picture", () => {
  const straight = cutMarkup(planCut({ fps: 30, clips: [a, b] }));
  assert.equal(straight.match(/data-has-audio="true"/g).length, 2);
  assert.ok(!straight.includes("<audio"));
  const split = cutMarkup(planCut({ fps: 30, clips: [a, { ...b, sound: -0.4 }] }));
  assert.equal(split.match(/<audio /g).length, 2);
  assert.equal(split.match(/ muted /g).length, 2);
});

test("a punch-in inside one take has no gap and no fade at the join", () => {
  const clips = [
    { src: "a.mp4", in: 1, out: 2.01 },
    { src: "a.mp4", in: 2.01, out: 3, zoom: 1.12 },
  ];
  const plan = planCut({ fps: 30, clips });
  near(plan.shots[1].mediaStart, 2);
  assert.equal(plan.shots[0].audio.fadeOut, false);
  assert.equal(plan.shots[1].audio.fadeIn, false);
  assert.match(cutMarkup(plan), /transform: scale\(1\.12\)/);
});

test("a source with no sound gets none", () => {
  const plan = planCut({ fps: 30, clips: [a] }, () => ({ duration: 10, hasAudio: false }));
  assert.equal(plan.shots[0].audio, null);
});

test("refuses cuts the sources cannot supply", () => {
  const refuse = (clips, message) =>
    assert.throws(() => planCut({ fps: 30, clips }, source), message);
  refuse([], /empty/);
  refuse([{ ...a, out: 1 }], /after in/);
  refuse([{ ...a, out: 12 }], /past the source's end/);
  refuse([{ ...a, sound: 0.2 }], /first clip/);
  refuse([a, { ...b, in: 0.1, sound: -0.4 }], /before the source/);
  refuse(
    [
      { ...a, out: 10 },
      { ...b, sound: 0.4 },
    ],
    /runs past/,
  );
  refuse([a, { ...b, sound: -2 }], /no sound/);
  refuse(
    [
      { ...a, id: "x" },
      { ...b, id: "x" },
    ],
    /twice/,
  );
});

test("inserts once, so a rerun cannot overwrite later edits", () => {
  const html = insertCut('<div><div id="cut"></div></div>', "$& <video>");
  assert.equal(html, "<div>$& <video></div>");
  assert.throws(() => insertCut(html, "x"), /found 0/);
});

test("reads a transcript-cut plan", () => {
  const cut = cutFromPlan([{ start: 0.5, end: 2 }], "a.mp4", "30");
  assert.deepEqual(cut, { fps: "30", clips: [{ src: "a.mp4", in: 0.5, out: 2 }] });
});

test("source names are escaped", () => {
  const markup = cutMarkup(planCut({ fps: 30, clips: [{ ...a, src: 'x" onerror="y.mp4' }] }));
  assert.ok(markup.includes('src="x&quot; onerror=&quot;y.mp4"'));
});
