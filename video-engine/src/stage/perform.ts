import {restControls, type Controls} from './puppet';

/**
 * THE PERFORMANCE (rebuilt December 24th, 2026). How a person's whole painting is carried at a moment of
 * the film, as a pure function of the film's clock and the shot plan's cues. A person is never bent,
 * stretched or redrawn (puppet.ts says why): they breathe, sway, lean, dip and hop as one piece, and
 * which painting they wear is coverage.ts paintingAt's. Nobody mouths the narrator's words.
 *
 * Performance runs on film time, not shot time, so a move that starts before a cut is still in the air
 * after it.
 */

export type Word = {word: string; start: number; end: number};

/** A cue from the shot plan, already timed by lean.py time: `t` is the PEAK of the action, film seconds. */
export type Cue = {t: number; do: string; hold?: number};

export type Performer = {
  char: string;
  cues: Cue[];
  /** which way they face on screen: -1 left, +1 right. A lean forward goes this way */
  facing: number;
  /** drawn mirrored */
  flip: boolean;
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967295;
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

/** The shape of an action that peaks at `peak`: a rise with a little overshoot, a hold, a soft return. */
export const actionCurve = (t: number, peak: number, hold = 1.0, rise = 0.24, back = 0.42) => {
  const start = peak - rise;
  if (t < start || t > peak + hold + back) return 0;
  if (t < peak) return outBack((t - start) / rise, 1.2);
  if (t < peak + hold) return 1;
  return 1 - inOut((t - peak - hold) / back);
};

/** The most a painting leans (degrees): past this a standing figure reads as a tipping cutout. */
export const MAX_LEAN = 2.5;

export const perform = (p: Performer, t: number): Controls => {
  const c = restControls();
  const seed = hash(p.char);
  // breath and weight: small, slow and the same over the whole painting
  c.scale = 1 + 0.005 * Math.sin((2 * Math.PI * t) / 3.6 + seed * 6.28);
  let lean = 0.28 * Math.sin(t * 0.9 + seed * 5), forward = 0, lift = 0;
  for (const q of p.cues) {
    const what = q.do;
    const k = actionCurve(t, q.t, q.hold ?? 0.6);
    const since = Math.max(0, t - q.t + 0.24);
    if (k === 0) continue;
    if (what === 'nod' || what === 'beat') {
      const n = actionCurve(t, q.t, 0.05, 0.16, 0.3);
      forward += 0.7 * n; lift -= 0.003 * n;
    } else if (what === 'shake') {
      lean += 0.7 * k * Math.sin(since * 13) * Math.exp(-since * 2.2);
    } else if (what === 'lean-in' || what === 'lean') {
      forward += 2.0 * k;
    } else if (what === 'lean-back') {
      forward -= 1.6 * k;
    } else if (what === 'react' || what === 'startle') {
      const n = actionCurve(t, q.t, 0.05, 0.12, 0.3);
      lift += 0.007 * n; forward -= 0.8 * n;
    } else if (what === 'shrug') {
      lift += 0.005 * k;
    } else if (what === 'walk') {
      const ph = (t - q.t) * 2 * Math.PI * 1.7;
      lift += 0.005 * Math.abs(Math.sin(ph)) * k;
      lean += 0.6 * Math.sin(ph) * k;
      forward += 1.0 * k;
    } else if (!what.startsWith('look:') && !what.startsWith('expr:')) {
      forward += 0.8 * k;      // a gesture: the weight goes with the new painting
    }
  }
  const side = p.facing < 0 ? -1 : 1, mirrored = p.flip ? -1 : 1;
  c.lean = clamp(lean + forward * side, -MAX_LEAN, MAX_LEAN) * mirrored;
  c.lift = lift;
  return c;
};
