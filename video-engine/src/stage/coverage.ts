import {type Frame} from './camera';
import {buildRig, EXPRESSIONS, hasPiece, type Rig} from './puppet';
import {F0, FRAME_H, FRAME_W, type Place, project, restCamera} from './set';

/**
 * COVERAGE (December 9th, 2026). How a film crew shoots one scene several ways: the set is blocked once
 * (who stands where, who faces whom) and each shot is a LOOK at that blocking. A look picks the lens,
 * the distance and the composition, and which painting of a person reads at that size (the full body
 * in a wide or a medium, the head-and-shoulders painting in a close-up), so the planner names a look
 * and a subject and never places a picture by hand.
 *
 *   wide      the whole set from the painter's own eye: where we are and who is here
 *   two       both people, closer: the relationship
 *   medium    one person waist up: what they do with their hands
 *   close     one face: what they feel, what they say
 *   insert    an object filling the frame: what the words are about (a screen, a phone, a map)
 *   ots       over one person's shoulder onto the other: a conversation
 *   reverse   the other side of the room (the plate read mirrored), screen direction kept
 *
 * Screen direction: the set's people keep their sides of the frame in every look (the 180 degree
 * rule), the first on the left facing right and the second on the right facing left, unless the
 * blocking says otherwise, so a cut between looks never flips who is where.
 */

export const LOOKS = ['wide', 'two', 'medium', 'close', 'insert', 'ots', 'reverse'] as const;
export type Look = typeof LOOKS[number];

export type StagePerformer = {
  char: string;
  /** the body painting for wide and medium looks */
  pose?: string;
  /** where they stand: metres across and into the room (defaults spread them over the visible floor) */
  mark?: [number, number];
  faces?: 'left' | 'right';
  speaks?: {start: number; end: number}[];
  cues?: {t: number; do: string; hold?: number}[];
  expr?: string;
  /** the walk: from the mark to here (metres), over [t0, t1] film seconds */
  walk_to?: [number, number]; walk_t?: [number, number];
};

export const HEIGHT_M = 1.72;
const A = FRAME_W / FRAME_H;

/** A person's painting for a look: busts for close looks, bodies otherwise. */
export const pieceFor = (p: StagePerformer, look: Look, isSubject: boolean): string => {
  const close = look === 'close' || (look === 'ots' && isSubject);
  if (close) {
    const face = `${p.char}--face-${(p.expr && p.expr !== 'talking') ? p.expr : 'neutral'}`;
    return hasPiece(face) ? face : `${p.char}--face-neutral`;
  }
  const want = `${p.char}--${p.pose ?? 'stand'}`;
  // a wide shows the feet: a painting cut off at the knees only serves a medium
  const usable = (id: string) => hasPiece(id) && (look === 'medium' || look === 'reverse' || !buildRig(id).cropped);
  if (usable(want)) return want;
  for (const alt of ['stand', 'present', 'walk', 'device', 'think']) if (usable(`${p.char}--${alt}`)) return `${p.char}--${alt}`;
  return want;
};

/** Gestures a painting already holds: the person changes to their `present` painting on the word. */
const GESTURES = ['gesture', 'explain', 'raise', 'hold-up', 'show', 'open', 'welcome'];
const isGesture = (what: string) => GESTURES.includes(what) || what.startsWith('point');
/** A change of painting this close to a cut is made at the cut (a pop just after one reads as a glitch),
 * and none is made with less than this left in the shot. */
export const SWAP_CLEAR_S = 0.4;

/**
 * The finished painting a person wears at film second t (December 24th, 2026). A close look changes face
 * on an `expr:` cue. A body look changes once a shot, to the `present` painting on the first gesture, and
 * holds it. Always one whole painting, never two mixed. With `t` left out, the shot's first painting.
 */
export const paintingAt = (p: StagePerformer, look: Look, isSubject: boolean, shot: {t0: number; t1: number}, t = shot.t0): string => {
  const due = (at: number) => (at < shot.t0 + SWAP_CLEAR_S ? t >= shot.t0 - 1e-6 && at > shot.t0 - 1.5
    : at <= shot.t1 - SWAP_CLEAR_S && t >= at - 1e-6);
  const cues = [...(p.cues ?? [])].sort((a, b) => a.t - b.t);
  const first = pieceFor(p, look, isSubject);
  if (buildRig(first).kind === 'face') {
    let face = first;
    for (const q of cues) {
      if (!q.do.startsWith('expr:') || !due(q.t)) continue;
      const e = q.do.slice(5);
      const id = `${p.char}--face-${e}`;
      if (e !== 'talking' && (EXPRESSIONS as readonly string[]).includes(e) && hasPiece(id)) face = id;
    }
    return face;
  }
  if (p.walk_to) return first;
  return cues.some((q) => isGesture(q.do) && due(q.t)) ? pieceFor({...p, pose: 'present'}, look, isSubject) : first;
};

/** Metres per pixel of a piece, calibrated from the person's standing painting: the standing body is
 * HEIGHT_M tall, and every other painting's face is the same size as that body's face. */
const scales = new Map<string, {mpp: number; faceM: number; noseUp: number; eyeUp: number}>();
export const scaleOf = (char: string) => {
  const have = scales.get(char);
  if (have) return have;
  // the first full-length painting of them sets their scale
  const id = ['stand', 'walk', 'present', 'device', 'think'].map((p) => `${char}--${p}`)
    .find((p) => hasPiece(p) && !buildRig(p).cropped) ?? `${char}--stand`;
  const stand = buildRig(id);
  const mpp = HEIGHT_M / Math.max(1, stand.bottom - stand.top);
  const s = {mpp, faceM: stand.faceW * mpp, noseUp: (stand.bottom - stand.nose[1]) * mpp,
    eyeUp: (stand.bottom - (stand.face ? (stand.face[33 * 3 + 1] + stand.face[263 * 3 + 1]) / 2 : stand.nose[1])) * mpp};
  scales.set(char, s);
  return s;
};

/** The piece's own metres per pixel. */
export const mppOf = (rig: Rig) => {
  const s = scaleOf(rig.char);
  if (rig.kind === 'face') return s.faceM / Math.max(1, rig.faceW);
  // The body paintings were not all painted at one size (Wright's `present` is 84% of his `stand`), so each
  // full-length one is its own HEIGHT_M tall: a person who changes painting on a word never shrinks.
  return rig.cropped ? s.mpp : HEIGHT_M / Math.max(1, rig.bottom - rig.top);
};

/** Default marks: spread the people over the floor the painter's own camera sees, a little in. */
export const blockSet = (pl: Place, cast: StagePerformer[]): {mark: [number, number]; faces: 'left' | 'right'}[] => {
  const n = cast.length;
  const zNear = pl.eye_m * F0 / Math.max(0.05, 1 - pl.vp[1]);   // where the plate's floor starts
  const z = zNear + 0.9;
  const rc = restCamera(pl);
  // the visible floor at that depth, inset from the frame's edges
  const xAt = (u: number) => ((u - rc.cu) * A * z) / rc.f;
  const x0 = xAt(0.22), x1 = xAt(0.78);
  return cast.map((p, i) => ({
    mark: p.mark ?? [n === 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (n - 1), z + (n > 2 ? (i % 2) * 0.5 : 0)],
    faces: p.faces ?? (n === 1 ? 'right' : i < n / 2 ? 'right' : 'left'),
  }));
};

/** Where someone's eyes are in the world. */
export const eyesOf = (pl: Place, char: string, mark: [number, number]): [number, number, number] =>
  [mark[0], pl.floorY + scaleOf(char).eyeUp, mark[1]];

/** The frame a look puts on its subject. `at` is the subject's eyes or the prop's centre. */
export const lookFrame = (look: Look, at: [number, number, number], faces: 'left' | 'right', opts: {
  size_m?: number; mirror?: boolean; faceH_m?: number} = {}): Frame => {
  // look room: a face looking right sits left of centre
  const side = faces === 'right' ? -1 : 1;
  const fh = opts.faceH_m ?? 0.26;
  switch (look) {
    case 'close':
      return {at, size_m: fh, fill: 0.27, u: 0.5 + side * 0.07, v: 0.34, f: 2.1, aperture: 0.62, mirror: opts.mirror};
    case 'ots':
      return {at, size_m: fh, fill: 0.22, u: 0.5 + side * 0.12, v: 0.36, f: 2.0, aperture: 0.7, mirror: opts.mirror};
    case 'medium':
      return {at, size_m: 1.3, fill: 1.0, u: 0.5 + side * 0.08, v: 0.3, f: 1.5, aperture: 0.4, mirror: opts.mirror};
    case 'two':
      return {at, size_m: opts.size_m ?? 2.0, fill: 1.0, u: 0.5, v: 0.36, f: 1.3, aperture: 0.3, mirror: opts.mirror};
    case 'insert':
      return {at, size_m: opts.size_m ?? 0.6, fill: 0.62, u: 0.5, v: 0.46, f: 1.9, aperture: 0.75, mirror: opts.mirror};
    case 'reverse':
      return {at, size_m: 1.3, fill: 1.0, u: 0.5 + side * 0.08, v: 0.3, f: 1.5, aperture: 0.4, mirror: true};
    default:
      return {at, size_m: 1, fill: 1, u: 0.5, v: 0.5, f: F0, aperture: 0.15};
  }
};

/** Does the frame see this world point (with a margin)? For placing an over-the-shoulder edge. */
export const onScreen = (cam: ReturnType<typeof restCamera>, p: [number, number, number]) => {
  const s = project(cam, p);
  return s[2] > 0.1 && s[0] > -200 && s[0] < FRAME_W + 200 && s[1] > -200 && s[1] < FRAME_H + 200;
};
