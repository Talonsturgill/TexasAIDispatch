import {CAPTION_TOP_MIN} from '../look3/CaptionBar';
import {PLATE_Y} from '../look3/Plate';
import {type Frame} from './camera';
import {buildRig, hasPiece, type Rig} from './puppet';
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

/**
 * THE ACTING BAND (December 10th, 2026). 33 of 75 review rounds on eleven editions marked the caption bar
 * hiding the action: the medium put the eyes at 30 percent of the frame with 1.3 m of height in it, which
 * set the hands and anything they held at chest height, right inside the bar (about y 1054 to 1234). The
 * plate band runs from y 262 down to about 470. So the looks that show hands are framed from the band
 * between them: the crown under the plate band, the hands acting (eyes plus HANDS_M) above the bar's
 * highest edge, and an insert sets the words it frames inside the band and the safe width.
 */
export const ACT_TOP_PX = PLATE_Y + 208;
export const ACT_BOTTOM_PX = CAPTION_TOP_MIN - 14;
/** the safe width (playbook T4) an insert's words are framed inside */
export const SAFE_LEFT_PX = 120, SAFE_RIGHT_PX = 900;
/** metres from the eyes up to the crown, and down to where the hands act (a held prop, a gesture, a tap) */
export const CROWN_M = 0.14, HANDS_M = 0.5;

/** The frame height (metres) and the eyes' row (fraction) that hold crown to hands inside the band. */
export const actingFrame = (minH: number): {H: number; v: number} => {
  const band = (ACT_BOTTOM_PX - ACT_TOP_PX) / FRAME_H;
  const H = Math.max(minH, (CROWN_M + HANDS_M) / band);
  return {H, v: ACT_TOP_PX / FRAME_H + CROWN_M / H};
};

/** An insert: the frame height (metres) that sets the focus (its words) inside the band and the safe
 * width, and the row its middle sits on. */
export const insertFrame = (focus_m: [number, number]): {H: number; v: number} => {
  const band = (ACT_BOTTOM_PX - ACT_TOP_PX) / FRAME_H, safe = (SAFE_RIGHT_PX - SAFE_LEFT_PX) / FRAME_W;
  const H = Math.max(focus_m[1] / (band * 0.94), (focus_m[0] / (safe * 0.94)) / A);
  return {H, v: (ACT_TOP_PX + ACT_BOTTOM_PX) / 2 / FRAME_H};
};

/** The hand actions (perform.ts) a cue can start. */
export const HAND_CUE = /^(gesture|explain|beat|point|raise|hold-up|show|open|welcome|shrug|hand-over|give|hand|pass|take|tap)\b/;

/**
 * The look that shows a shot's acting. A wide is kept for a room where nobody's hands act; when someone
 * in a wide gestures, taps, shows or hands over, or holds a prop, the hands would act a few dozen pixels
 * tall at the foot of the frame, so the shot is taken as a two-shot (or a medium on the one person).
 */
export const actingLook = (look: Look, cast: StagePerformer[], props: {held_by?: string}[], t0: number, t1: number): Look => {
  if (look !== 'wide') return look;
  const acts = cast.some((p) => (p.cues ?? []).some((c) => HAND_CUE.test(c.do) && c.t >= t0 - 0.3 && c.t <= t1))
    || props.some((q) => !!q.held_by);
  if (!acts) return look;
  return cast.length > 1 ? 'two' : 'medium';
};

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
  return rig.kind === 'face' ? s.faceM / Math.max(1, rig.faceW) : s.mpp;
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
  size_m?: number; mirror?: boolean; faceH_m?: number; focus_m?: [number, number]} = {}): Frame => {
  // look room: a face looking right sits left of centre
  const side = faces === 'right' ? -1 : 1;
  const fh = opts.faceH_m ?? 0.26;
  switch (look) {
    case 'close':
      return {at, size_m: fh, fill: 0.27, u: 0.5 + side * 0.07, v: 0.34, f: 2.1, aperture: 0.62, mirror: opts.mirror};
    case 'ots':
      return {at, size_m: fh, fill: 0.22, u: 0.5 + side * 0.12, v: 0.36, f: 2.0, aperture: 0.7, mirror: opts.mirror};
    case 'medium': {
      // crown to hands inside the acting band (the hands clear the caption bar)
      const {H, v} = actingFrame(1.3);
      return {at, size_m: H, fill: 1.0, u: 0.5 + side * 0.08, v, f: 1.5, aperture: 0.4, mirror: opts.mirror};
    }
    case 'two': {
      const {H, v} = actingFrame(opts.size_m ?? 2.0);
      return {at, size_m: H, fill: 1.0, u: 0.5, v, f: 1.3, aperture: 0.3, mirror: opts.mirror};
    }
    case 'insert': {
      // `size_m` here is the focus's height; `focus_m` (both sides) frames its words inside the band
      const fr = insertFrame(opts.focus_m ?? [opts.size_m ?? 0.6, opts.size_m ?? 0.6]);
      return {at, size_m: fr.H, fill: 1.0, u: 0.5, v: fr.v, f: 1.9, aperture: 0.75, mirror: opts.mirror};
    }
    case 'reverse': {
      const {H, v} = actingFrame(1.3);
      return {at, size_m: H, fill: 1.0, u: 0.5 + side * 0.08, v, f: 1.5, aperture: 0.4, mirror: true};
    }
    default:
      return {at, size_m: 1, fill: 1, u: 0.5, v: 0.5, f: F0, aperture: 0.15};
  }
};

/** Does the frame see this world point (with a margin)? For placing an over-the-shoulder edge. */
export const onScreen = (cam: ReturnType<typeof restCamera>, p: [number, number, number]) => {
  const s = project(cam, p);
  return s[2] > 0.1 && s[0] > -200 && s[0] < FRAME_W + 200 && s[1] > -200 && s[1] < FRAME_H + 200;
};
