import {type Camera, coverFrame, F0, FRAME_H, FRAME_W, type Place, restCamera} from './set';

/**
 * THE CAMERA (December 9th, 2026). A shot's camera is framed on its subject the way an operator frames
 * one (coverage.ts says where the subject is and how big), then moved by the shot plan's `camera.move`:
 *
 *   push-in / pull-out   the camera travels toward or away from the subject (a dolly, so the room's
 *                        near and far parts slide at different speeds) and the lens tightens a touch
 *   dolly-in / dolly-out pure travel
 *   truck-left / -right  sideways travel, the subject held: the background slides behind them
 *   pan-left / -right    the camera turns; pan-to follows the action from one mark to another
 *   tilt-up / -down      the camera tilts
 *   crane-up / -down     it rises or sinks and tilts to keep the subject
 *   arc-left / -right    travel round the subject, turning to hold them
 *   rack                 focus pulls from one depth to another
 *   hold                 a locked frame that still breathes (a slow 3% creep), never dead still
 *   handheld             hold, plus an operator's small unsteadiness
 *
 * Every move eases (no linear motion, playbook M1) and, when the plan names the word that motivates
 * it, lands on that word instead of drifting the length of the shot.
 */

export type Move = {
  move: string;
  /** film seconds the move lands (its motivating word); omitted: the move spans the shot */
  land_s?: number;
  /** how far: 1 is the house amount */
  amount?: number;
  /** rack focus: the distance (metres) it pulls to */
  focus_to?: number;
};

export type Frame = {
  /** world point the frame is built on (the subject's eyes, or a prop's centre) */
  at: [number, number, number];
  /** how tall the subject reads, metres, and what share of the frame height that should fill */
  size_m: number; fill: number;
  /** where the point sits in frame */
  u: number; v: number;
  /** lens: focal length in frame heights */
  f: number;
  /** aperture 0..1 */
  aperture: number;
  /** the camera's own height above the reference eye line (metres) and a heading */
  rise?: number; yaw?: number;
  mirror?: boolean;
};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const inOut = (x: number) => {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
/** Material's emphasized decelerate: fast off the mark, long settle. */
const decel = (x: number) => {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3.2);
};

const A = FRAME_W / FRAME_H;

/** Build the camera that frames `fr`: distance from the size, shift lens from the composition. */
export const frameCamera = (pl: Place, fr: Frame): Camera => {
  const d = (fr.size_m * fr.f) / Math.max(0.05, fr.fill);
  const yaw = fr.yaw ?? 0;
  const rad = (yaw * Math.PI) / 180;
  const [ax, ay, az] = fr.at;
  // the camera sits back along its heading from the point
  const cam: Camera = {...restCamera(pl), x: ax - Math.sin(rad) * d, y: (fr.rise ?? 0), z: az - Math.cos(rad) * d,
    yaw, f: fr.f, focus: d, aperture: fr.aperture, mirror: !!fr.mirror};
  // shift the lens so the point lands at (u, v): solve the projection for cu, cv
  const ay2 = ay - cam.y;
  cam.cu = fr.u;
  cam.cv = fr.v + (ay2 * fr.f) / d;
  // a shift lens may look past the painting: hold the composition by trading a little shift for lens
  return coverFrame(pl, cam, [fr.u, fr.v]);
};

export const restOf = (pl: Place): Camera => restCamera(pl);

const noise = (t: number, seed: number) =>
  Math.sin(t * 1.7 + seed) * 0.5 + Math.sin(t * 2.9 + seed * 2.3) * 0.3 + Math.sin(t * 5.3 + seed * 4.1) * 0.2;

/** The camera at film time t for a shot that runs [t0, t1], framed by `base` (built on `subjectZ`). */
export const moveCamera = (pl: Place, base: Camera, mv: Move, t: number, t0: number, t1: number,
  subject: [number, number, number], pivot: [number, number] = [0.5, 0.45]): Camera => {
  const amt = mv.amount ?? 1;
  const dur = Math.max(0.3, t1 - t0);
  // the move either spans the shot or lands on its word with a quick start
  const land = mv.land_s !== undefined ? clamp(mv.land_s, t0 + 0.25, t1) : t1;
  const k = mv.land_s !== undefined ? decel((t - t0) / Math.max(0.25, land - t0)) : inOut((t - t0) / dur);
  const c = {...base};
  const dist = Math.hypot(subject[0] - base.x, subject[2] - base.z);
  const toward = (m: number) => {
    const dx = (subject[0] - base.x) / dist, dz = (subject[2] - base.z) / dist;
    c.x += dx * m; c.z += dz * m;
  };
  const m = mv.move;
  if (m === 'push-in' || m === 'push') { toward(dist * 0.2 * amt * k); c.f = base.f * (1 + 0.06 * amt * k); }
  else if (m === 'pull-out' || m === 'pull') { toward(dist * 0.2 * amt * (k - 1)); c.f = base.f * (1 + 0.06 * amt * (1 - k)); }
  else if (m === 'dolly-in') toward(dist * 0.24 * amt * k);
  else if (m === 'dolly-out') toward(dist * 0.24 * amt * (k - 1));
  else if (m === 'truck-left' || m === 'truck-right') {
    const s = m === 'truck-left' ? -1 : 1;
    const off = s * 0.14 * dist * amt * (k - 0.5);
    c.x += off;
    // hold the subject nearly where it was framed (it drifts a fifth of its slide): the room behind
    // slides past at its own depth
    c.cu = base.cu - (0.8 * off * c.f) / (A * dist);
  } else if (m === 'pan-left' || m === 'pan-right') c.yaw += (m === 'pan-left' ? -1 : 1) * 5 * amt * (k - 0.5);
  else if (m === 'tilt-up' || m === 'tilt-down') c.pitch += (m === 'tilt-up' ? 1 : -1) * 4 * amt * (k - 0.5);
  else if (m === 'crane-up' || m === 'crane-down') {
    const s = m === 'crane-up' ? 1 : -1;
    const dy = s * 0.4 * amt * (k - 0.5);
    c.y += dy;
    c.cv = base.cv - (dy * c.f) / dist;
  } else if (m === 'arc-left' || m === 'arc-right') {
    const s = m === 'arc-left' ? -1 : 1;
    const ang = s * 9 * amt * (k - 0.5);
    const r = (ang * Math.PI) / 180;
    const ox = base.x - subject[0], oz = base.z - subject[2];
    c.x = subject[0] + ox * Math.cos(r) - oz * Math.sin(r);
    c.z = subject[2] + ox * Math.sin(r) + oz * Math.cos(r);
    c.yaw = base.yaw - ang;
  } else if (m === 'rack') {
    const to = mv.focus_to ?? base.focus * 2.5;
    c.focus = base.focus + (to - base.focus) * k;
    c.aperture = Math.max(base.aperture, 0.7);
  } else if (m === 'hold' || m === 'handheld' || m === 'lock') {
    if (m !== 'lock') toward(dist * 0.03 * inOut((t - t0) / dur));
  } else if (m === 'pan-to') {
    // pan-to: the subject list's first mark to its second, carried by coverage as base.yaw..yaw+amount
    c.yaw += (mv.amount ?? 0) * k;
  }
  if (m === 'handheld') {
    c.yaw += 0.35 * noise(t, 1.3);
    c.pitch += 0.25 * noise(t, 4.2);
    c.roll += 0.3 * noise(t * 0.8, 7.7);
  } else if (m !== 'lock') {
    // a camera on a fluid head still breathes
    c.yaw += 0.08 * noise(t * 0.6, 2.1);
    c.pitch += 0.06 * noise(t * 0.6, 5.5);
  }
  return coverFrame(pl, c, pivot);
};

export const F_WIDE = F0;
