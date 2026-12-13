import {restControls, type Controls, type Expr, EXPRESSIONS} from './puppet';

/**
 * THE PERFORMANCE (December 9th, 2026). What a puppet does at a moment of the film, as a pure function
 * of the film's clock, the voice's words and the shot plan's cues. Nothing here runs on a timer of its
 * own: a gesture peaks on the word the plan named, the mouth opens on the syllables of the words the
 * performer speaks (shaped by the voice's own loudness, which lean.py time measures from vo.wav), the
 * eyes land on what the line is about and the head follows them. Performance runs on film time, not
 * shot time, so a gesture that starts before a cut is still in the air after it.
 *
 * The craft, from the cut-out tradition (docs/engine.md): anticipation before every move, overshoot and
 * settle after it, eyes before head before body, blinks on changes of thought, mouth on twos with a
 * one-frame lead, nothing perfectly still and nothing on a linear ease.
 */

export type Word = {word: string; start: number; end: number};

/** A cue from the shot plan, already timed by lean.py time: `t` is the PEAK of the action, film seconds. */
export type Cue = {t: number; do: string; hold?: number};

export type Performer = {
  char: string;
  /** this performer's lines (film seconds): the mouth moves only inside them */
  says: {start: number; end: number}[];
  cues: Cue[];
  /** the direction their attention rests in, in screen terms: -1 hard left, +1 hard right, 0 the lens */
  rest_look: number;
  /** the painted head's own turn (landmarks yaw, about -1..1) */
  painted_yaw: number;
  /** mirrored on screen: the puppet's own left is the screen's right */
  flip: boolean;
  expr?: Expr;
  /** loudness of the voice at 30 frames a second from film second `env_t0` (0..1) */
  env?: number[]; env_t0?: number;
  /** extra accents (film seconds) for nods: the stressed words */
  accents?: number[];
  /** holds a prop in the hand on this side of the screen for the shot: that arm carries it in front of
   * the body (forearm up, the prop at chest height) instead of hanging, and every hand action is that arm's */
  holding?: 'left' | 'right';
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
};
const rng = (seed: number) => {
  let s = Math.floor(seed * 4294967295) >>> 0 || 1;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
};

/** easeOutBack: arrive, overshoot a little, settle. */
const outBack = (x: number, k = 1.6) => {
  const t = clamp(x, 0, 1) - 1;
  return 1 + (k + 1) * t * t * t + k * t * t;
};
const inOut = (x: number) => {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};

/** The shape of an action that peaks at `peak`: anticipation, a fast rise with overshoot, a hold, a
 * soft return. Returns -0.12..1.08 or so. */
export const actionCurve = (t: number, peak: number, hold = 1.0, rise = 0.24, back = 0.42) => {
  const start = peak - rise;
  if (t < start - 0.12 || t > peak + hold + back) return 0;
  if (t < start) return -0.12 * Math.sin((Math.PI * (t - (start - 0.12))) / 0.12 / 2);   // the dip before
  if (t < peak) return -0.12 + 1.12 * outBack((t - start) / rise, 1.2);
  if (t < peak + hold) return 1 + 0.06 * Math.exp(-(t - peak) * 7) * Math.cos((t - peak) * 18);
  return 1 - inOut((t - peak - hold) / back);
};

// ---------------------------------------------------------------- the mouth

const VOWELS = /[aeiouy]+/g;

type Syl = {start: number; end: number; amp: number; round: number; closedStart: boolean};

const syllables = (w: Word): Syl[] => {
  const clean = w.word.toLowerCase().replace(/[^a-z']/g, '');
  const groups = [...clean.matchAll(VOWELS)].map((m) => m[0]);
  // a silent final e is not a syllable ("came", "here")
  if (groups.length > 1 && clean.endsWith('e') && !clean.endsWith('le') && groups[groups.length - 1] === 'e') groups.pop();
  const n = Math.max(1, groups.length);
  const d = (w.end - w.start) / n;
  const closed = /^[mbp]/.test(clean);
  return Array.from({length: n}, (_, i) => {
    const g = groups[i] ?? 'a';
    const amp = /a/.test(g) ? 1 : /o/.test(g) ? 0.85 : /u/.test(g) ? 0.62 : /e/.test(g) ? 0.72 : /i/.test(g) ? 0.58 : 0.5;
    const round = /oo|ou|u|w/.test(g) ? 0.9 : /o/.test(g) ? 0.55 : 0;
    return {start: w.start + i * d, end: w.start + (i + 1) * d, amp, round, closedStart: i === 0 && closed};
  });
};

const sylCache = new WeakMap<Word[], Syl[]>();
const allSyl = (words: Word[]) => {
  let s = sylCache.get(words);
  if (!s) {
    s = words.flatMap(syllables);
    sylCache.set(words, s);
  }
  return s;
};

export const mouthAt = (words: Word[], p: Performer, t: number): {open: number; round: number} => {
  if (!p.says.some((s) => t >= s.start - 0.1 && t <= s.end + 0.15)) return {open: 0, round: 0};
  let open = 0, round = 0;
  for (const s of allSyl(words)) {
    if (s.end < t - 0.2 || s.start > t + 0.2) continue;
    if (!p.says.some((r) => s.start >= r.start - 0.05 && s.end <= r.end + 0.05)) continue;
    const span = Math.max(0.06, s.end - s.start);
    const u = (t - s.start) / span;
    if (u < -0.15 || u > 1.25) continue;
    // a fast opening (the consonant releases) and a longer close into the next
    let v = u < 0.3 ? sstep(-0.15, 0.3, u) : 1 - sstep(0.3, 1.25, u) * 0.92;
    if (s.closedStart && u < 0.18) v *= sstep(0.02, 0.18, u);   // m, b, p: the lips start shut
    v *= s.amp;
    if (v > open) { open = v; round = s.round; }
  }
  if (p.env && p.env.length) {
    const i = Math.round((t - (p.env_t0 ?? 0)) * 30);
    const e = i >= 0 && i < p.env.length ? p.env[i] : 0;
    open *= 0.4 + 0.75 * clamp(e, 0, 1);
  }
  return {open: clamp(open, 0, 1), round};
};

// ---------------------------------------------------------------- the whole performance

const LOOK = /^look:(.+)$/;
const EXPR = /^expr:(.+)$/;

/** Where the attention points at time t, -1..1 in screen terms, eased between cues. */
const attention = (p: Performer, t: number) => {
  const looks = p.cues.filter((c) => LOOK.test(c.do)).map((c) => {
    const what = c.do.match(LOOK)![1];
    const v = what === 'left' ? -1 : what === 'right' ? 1 : what === 'camera' || what === 'lens' ? 0
      : what === 'down' ? p.rest_look * 0.4 : what === 'away' ? -p.rest_look : Number.isFinite(Number(what)) ? Number(what) : p.rest_look;
    const down = what === 'down' ? 1 : what === 'up' ? -1 : 0;
    return {t: c.t, v, down, hold: c.hold};
  }).sort((a, b) => a.t - b.t);
  let v = p.rest_look, down = 0, from = p.rest_look, fromDown = 0, since = 99;
  for (const l of looks) {
    // the eyes arrive at the cue; they leave 0.12 s before it
    if (t < l.t - 0.12) break;
    from = v; fromDown = down;
    v = l.v; down = l.down;
    since = t - (l.t - 0.12);
    if (l.hold !== undefined && t > l.t + l.hold) { from = v; fromDown = down; v = p.rest_look; down = 0; since = t - (l.t + l.hold); }
  }
  return {v, down, from, fromDown, since};
};

export const perform = (p: Performer, words: Word[], t: number, fps = 30): Controls => {
  const c = restControls();
  const seed = hash(p.char);
  const flipSign = p.flip ? -1 : 1;

  // breath: about one every 3.4 s, a little faster while speaking
  const speaking = p.says.some((s) => t >= s.start && t <= s.end);
  c.breath = Math.sin((2 * Math.PI * t) / (speaking ? 2.9 : 3.6) + seed * 6.28);

  // attention: eyes first, the head follows them a beat later and takes most of the turn
  const a = attention(p, t);
  const eyeK = sstep(0, 0.07, a.since), headK = inOut((a.since - 0.06) / 0.4);
  const eyeTarget = a.from + (a.v - a.from) * eyeK;
  const headTarget = a.from + (a.v - a.from) * headK;
  const downEyes = a.fromDown + (a.down - a.fromDown) * eyeK, downHead = a.fromDown + (a.down - a.fromDown) * headK;
  // screen attention -1..1 is about 30 degrees; the painting is already turned by its own yaw
  const paintedDeg = p.painted_yaw * 38;
  let yaw = clamp(headTarget * 30 * 0.7 - paintedDeg * 0.5, -16, 16);
  let pitch = downHead * 9;
  let roll = 0;
  // idle drift: nothing alive is perfectly still
  yaw += 1.4 * Math.sin(t * 1.45 + seed * 9) + 0.6 * Math.sin(t * 3.1 + seed * 4);
  pitch += 0.9 * Math.sin(t * 1.1 + seed * 7) + (speaking ? 0 : 0.4 * Math.sin(t * 2.3 + seed));
  roll += 0.9 * Math.sin(t * 0.8 + seed * 5);

  // nods on the stressed words while speaking: a small lift before, down on the word, settle
  for (const at of p.accents ?? []) {
    if (!p.says.some((s) => at >= s.start - 0.05 && at <= s.end + 0.05)) continue;
    const k = actionCurve(t, at + 0.04, 0.05, 0.14, 0.35);
    pitch += 4.2 * k;
  }

  // the eyes take what the head has not: residual attention, plus small saccades between thoughts
  const r = rng(seed);
  let sacc = 0, saccY = 0;
  for (let s = r() * 1.2; s < t + 0.01; s += 0.9 + r() * 1.6) {
    const dx = (r() - 0.5) * 0.36, dy = (r() - 0.5) * 0.22;
    if (s <= t) { sacc = dx; saccY = dy; }
  }
  const gx = clamp((eyeTarget * 30 - (yaw + paintedDeg * 0.5)) / 14 + sacc, -1, 1);
  c.gaze = [gx, clamp(downEyes * 0.7 + saccY, -1, 1)];

  // blinks: every 2.6 to 4.8 s, and on each change of thought (a look or an expression)
  const rb = rng(seed * 0.77 + 0.1);
  const blinks: number[] = [];
  for (let s = 0.4 + rb() * 1.5; s < t + 1; s += 2.6 + rb() * 2.2) blinks.push(s);
  for (const cue of p.cues) if (LOOK.test(cue.do) || EXPR.test(cue.do)) blinks.push(cue.t - 0.1);
  let blink = 0;
  for (const b of blinks) {
    const d = t - b;
    if (d < 0 || d > 0.26) continue;
    blink = Math.max(blink, d < 0.07 ? sstep(0, 0.07, d) : d < 0.11 ? 1 : 1 - sstep(0.11, 0.26, d));
  }
  c.blink = blink;

  // expressions: a cue changes the face over 0.22 s with a little anticipation
  const exprs = p.cues.filter((q) => EXPR.test(q.do)).map((q) => ({t: q.t, e: q.do.match(EXPR)![1] as Expr}))
    .filter((q) => (EXPRESSIONS as readonly string[]).includes(q.e)).sort((x, y) => x.t - y.t);
  let ea: Expr = p.expr ?? 'neutral', eb: Expr = ea, mix = 0;
  for (const q of exprs) {
    if (t < q.t - 0.2) break;
    ea = mix > 0.5 ? eb : ea;
    eb = q.e;
    mix = sstep(q.t - 0.2, q.t + 0.04, t);
  }
  if (mix >= 1) { ea = eb; mix = 0; }
  c.exprA = ea; c.exprB = eb; c.exprMix = mix;

  // the mouth: on twos (the animator's rhythm), one frame ahead of the sound
  const onTwos = Math.floor((t * fps) / 2) * 2 / fps + 1 / fps;
  const m = mouthAt(words, p, onTwos);
  c.open = m.open; c.round = m.round;
  pitch += m.open * 1.2;   // the jaw's weight nods the head a touch

  // gestures and body: each peaks on its cue
  let armNear: [number, number] = [0, 0], armFar: [number, number] = [0, 0];
  let lean = 0, lift = 0;
  const add = (arm: [number, number], s: number, e: number, k: number) => { arm[0] += s * k; arm[1] += e * k; };
  for (const q of p.cues) {
    const what = q.do;
    if (LOOK.test(what) || EXPR.test(what)) continue;
    const hold = q.hold ?? 1.1;
    const k = actionCurve(t, q.t, hold);
    if (k === 0) continue;
    if (what === 'gesture' || what === 'explain' || what === 'beat') {
      add(armNear, 12, 55, k);
      // the hand beats on stressed words while it is up
      for (const at of p.accents ?? []) if (at > q.t && at < q.t + hold) add(armNear, 2, 10, actionCurve(t, at, 0.02, 0.1, 0.22) * k);
      yaw += 3 * k * Math.sign(p.rest_look || 1);
    } else if (what.startsWith('point')) {
      add(armNear, 58, 6, k);
      lean += 1.5 * k;
    } else if (what === 'raise' || what === 'hold-up' || what === 'show') {
      add(armNear, 18, 70, k);
    } else if (what === 'hand-over' || what === 'give' || what === 'hand' || what === 'pass' || what === 'take') {
      // the arm reaches out toward the other person, the body leaning into it
      add(armNear, 42, 30, k);
      lean += 2.5 * k;
      yaw += 4 * k * Math.sign(p.rest_look || 1);
    } else if (what === 'tap') {
      // the hand comes up to the screen or the page and taps it: small quick beats of the forearm
      add(armNear, 14, 50, k);
      if (k > 0.6) {
        const ph = (t - q.t) / 0.3;
        if (ph >= 0 && ph < hold / 0.3) add(armNear, 0, -9 * Math.max(0, Math.sin(Math.PI * (ph % 1))), 1);
      }
      pitch += 3 * k;
    } else if (what === 'open' || what === 'welcome') {
      add(armNear, 26, 52, k);
      add(armFar, 22, 46, k);
    } else if (what === 'shrug') {
      add(armNear, 10, 38, k); add(armFar, 10, 38, k);
      roll += 5 * k; lift += 0.004 * k;
    } else if (what === 'nod') {
      pitch += 7 * k * Math.sin(Math.max(0, t - q.t + 0.24) * 14) * Math.exp(-Math.max(0, t - q.t) * 3);
    } else if (what === 'shake') {
      yaw += 7 * k * Math.sin(Math.max(0, t - q.t + 0.24) * 13) * Math.exp(-Math.max(0, t - q.t) * 2.5);
    } else if (what === 'lean-in' || what === 'lean') {
      lean += 3.2 * k; pitch += 3 * k;
    } else if (what === 'lean-back') {
      lean -= 2.6 * k; pitch -= 3 * k;
    } else if (what === 'turn') {
      yaw += 12 * k * Math.sign(p.rest_look || 1);
    } else if (what === 'react' || what === 'startle') {
      lift += 0.006 * k; pitch -= 5 * k; c.blink = Math.max(c.blink, 0);
    } else if (what === 'walk') {
      const ph = (t - q.t) * 2 * Math.PI * 1.7;
      lift += 0.005 * Math.abs(Math.sin(ph)) * Math.min(1, k);
      roll += 1.4 * Math.sin(ph) * Math.min(1, k);
      lean += 2 * Math.min(1, k);
    }
  }
  // a held prop is carried in front of the body for the whole shot: the forearm up, never hanging
  if (p.holding) { armNear[0] = Math.max(armNear[0], 8); armNear[1] = Math.max(armNear[1], 44); }
  // the near arm is the one on the side the performer faces (on screen), or the one that holds the prop
  const facesRight = p.holding ? p.holding === 'right' : (p.rest_look || 1) > 0;
  const screenRight = facesRight ? armNear : armFar, screenLeft = facesRight ? armFar : armNear;
  // the puppet's own left and right: mirrored if the puppet is flipped
  c.armR = p.flip ? screenLeft : screenRight;
  c.armL = p.flip ? screenRight : screenLeft;
  // a resting arm still lives a little
  c.armL[1] += 2 * Math.sin(t * 0.9 + seed * 3);
  c.armR[1] += 2 * Math.sin(t * 0.95 + seed * 2);

  c.head = {yaw: yaw * flipSign, pitch, roll: roll * flipSign};
  c.gaze = [c.gaze[0] * flipSign, c.gaze[1]];
  c.lean = lean * (p.rest_look >= 0 ? 1 : -1) * flipSign;
  c.lift = lift;
  return c;
};
