import React, {useId} from 'react';
import {mix} from '../look/color';
import {ActingContext, actedBlend, takeFor} from '../look/studio';
import {CAST} from '../lib/Character';
import {CAST_V2} from '../look/Figure';
import type {FigureEmotion, FigureHair, FigureHat, FigurePose, FigureProps, FigureTop} from '../look/Figure';
import {useArtV3} from './art';

/**
 * FIGURE V3, the look v3 person (December 2nd, 2026).
 *
 * The owner: "a lot of it is just these same characters every single time." The v2 rig drew every
 * person as the same big-headed chibi, front-on, with the same round catchlight eyes and open mouth.
 * The Alaska film the owner loves draws small adults in editorial illustration: varied builds and
 * hair, three-quarter and side views, calm faces.
 *
 *  ADULT PROPORTIONS. The head is about a seventh of the height, with a real neck, shoulders, and
 *    hands at the end of the arms. Limbs stay attached the v2 way (outline first, shoulder cap, then
 *    fill) and elbow and wrist come from the same two-bone solve and the same pose table.
 *  A SPECIFIC FACE. A FaceSpec picks head shape, jaw, nose, eyes, brows, ears, facial hair, age marks
 *    and hairline. A BodySpec picks height, build, posture and shoulders. `faceFor(id)` derives both
 *    from a string, so every named person gets a stable, distinct look. The choices are drawn evenly
 *    for everyone: skin is only a fill and never changes a line (the second law in CLAUDE.md).
 *  THREE-QUARTER BY DEFAULT. Features sit on a turned head (a cheap sphere projection), `turn`
 *    swings the view toward profile, and front-on only happens when `body.view` is 'front'. The rig
 *    is drawn facing screen right and mirrored for screen left.
 *  CALM ACTING. Emotion reads through brows, lids, a small mouth and head tilt. The studio acting
 *    context (weight shift, beat nod, takes) is reused from look/studio.tsx exactly as v2 uses it.
 *  THE FILM'S COLOUR. Every line is the film's ink. Each form gets one flat shade shape mixed toward
 *    the palette's shade, lit from screen left. No gradients, rim light, blush or catchlights. Clothes
 *    are toned a little toward the palette so v2 chroma does not shout; skin is never touched.
 *
 * Draw space matches Figure: feet at (0, 0), about 560 units tall at scale 1 and height 1.
 */

// ------------------------------------------------------------------------------------------------
// SPECS
// ------------------------------------------------------------------------------------------------
export type HeadShape = 'oval' | 'round' | 'long' | 'square' | 'heart';
export type JawShape = 'soft' | 'defined' | 'strong';
export type NoseShape = 'button' | 'straight' | 'broad' | 'aquiline';
export type EyeShape = 'dot' | 'almond' | 'tired';
export type GlassesShape = 'none' | 'round' | 'rect';
export type BrowShape = 'thin' | 'thick' | 'arched' | 'straight';
export type EarSize = 'small' | 'medium' | 'large';
export type FacialHair = 'none' | 'stubble' | 'mustache' | 'beard' | 'goatee';
export type AgeMarks = 'none' | 'smile' | 'greyTemples' | 'wrinkles';
export type Hairline = 'low' | 'mid' | 'high' | 'receding';
export type BuildV3 = 'slim' | 'average' | 'broad' | 'heavy';
export type Posture = 'upright' | 'slouch' | 'lean';
export type ShoulderWidth = 'narrow' | 'average' | 'wide';
export type ViewV3 = 'auto' | 'front' | 'three-quarter' | 'profile';

export interface FaceSpec {
  head: HeadShape;
  jaw: JawShape;
  nose: NoseShape;
  eyes: EyeShape;
  glasses: GlassesShape;
  brows: BrowShape;
  ears: EarSize;
  facialHair: FacialHair;
  age: AgeMarks;
  hairline: Hairline;
  /** -1 close-set to 1 wide-set */
  eyeSpacing: number;
  /** -1 narrow to 1 wide */
  mouthWidth: number;
}

export interface BodySpec {
  /** 0.88 to 1.12; 1 is 560 units */
  height: number;
  build: BuildV3;
  posture: Posture;
  shoulders: ShoulderWidth;
  /** 'auto' is three-quarter swung toward profile by |turn|; 'front' is the only front-on view */
  view?: ViewV3;
}

export type FigureV3Props = FigureProps & {
  /** any part of the face; the rest is derived from `id` (or from the props when there is no id) */
  face?: Partial<FaceSpec>;
  body?: Partial<BodySpec>;
  /** the person's stable id, e.g. "maria-ochoa-ag-scientist"; it seeds the derived face and body */
  id?: string;
};

export const HEAD_SHAPES: HeadShape[] = ['oval', 'round', 'long', 'square', 'heart'];
export const JAW_SHAPES: JawShape[] = ['soft', 'defined', 'strong'];
export const NOSE_SHAPES: NoseShape[] = ['button', 'straight', 'broad', 'aquiline'];
export const EYE_SHAPES: EyeShape[] = ['dot', 'almond', 'tired'];
export const BROW_SHAPES: BrowShape[] = ['thin', 'thick', 'arched', 'straight'];
export const EAR_SIZES: EarSize[] = ['small', 'medium', 'large'];
export const BUILDS_V3: BuildV3[] = ['slim', 'average', 'broad', 'heavy'];
export const SHOULDER_WIDTHS: ShoulderWidth[] = ['narrow', 'average', 'wide'];

/** the same eight skin values as the v2 roster (S8), so a roster person keeps their skin */
export const SKIN_V3 = ['#f6d9c0', '#eec39f', '#e0a97e', '#c98c5e', '#a96f45', '#8c5733', '#6f4326', '#54321c'];
/** the v2 hair values (H7); the last is grey */
export const HAIR_V3 = ['#1c1512', '#2b1f18', '#3d2c1e', '#5a4028', '#7c5a34', '#9a7a4a', '#b9b2a6'];
/** neutral workwear: denim, chambray, khaki, olive, rust, charcoal, oxblood, navy, cream, sage, mustard, slate */
export const WORKWEAR_SHIRTS = ['#5b7393', '#8fa3b8', '#b59f74', '#6b6f4a', '#a0583a', '#4a4b50', '#7a3b3b', '#2f3e5c',
  '#e6dcc6', '#8a9a7b', '#c49a3a', '#5d6b73'];
export const WORKWEAR_PANTS = ['#3b4252', '#2f3a4a', '#6b5b45', '#4a4a48', '#7a6a50', '#2c3440', '#55524a'];

// ------------------------------------------------------------------------------------------------
// DETERMINISM: a string hash and a small seeded generator (no Math.random, no Date)
// ------------------------------------------------------------------------------------------------
const hash = (s: string): number => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
};
const rng = (seed: number) => {
  let a = seed >>> 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
const pick = <T,>(r: () => number, xs: readonly T[]): T => xs[Math.min(xs.length - 1, Math.floor(r() * xs.length))];
const wpick = <T,>(r: () => number, xs: readonly [T, number][]): T => {
  const total = xs.reduce((s, [, w]) => s + w, 0);
  let v = r() * total;
  for (const [x, w] of xs) { v -= w; if (v <= 0) return x; }
  return xs[xs.length - 1][0];
};

/**
 * A distinct, stable face and body from any id (or a number). Every option is drawn with the same
 * odds for everyone; nothing here looks at skin.
 */
export const faceFor = (id: string | number): {face: FaceSpec; body: BodySpec} => {
  const r = rng(hash(`face:${id}`));
  const face: FaceSpec = {
    head: pick(r, HEAD_SHAPES),
    jaw: pick(r, JAW_SHAPES),
    nose: pick(r, NOSE_SHAPES),
    eyes: pick(r, EYE_SHAPES),
    glasses: wpick<GlassesShape>(r, [['none', 0.7], ['round', 0.15], ['rect', 0.15]]),
    brows: pick(r, BROW_SHAPES),
    ears: pick(r, EAR_SIZES),
    facialHair: wpick<FacialHair>(r, [['none', 0.52], ['stubble', 0.14], ['mustache', 0.11], ['beard', 0.12], ['goatee', 0.11]]),
    age: wpick<AgeMarks>(r, [['none', 0.4], ['smile', 0.25], ['greyTemples', 0.15], ['wrinkles', 0.2]]),
    hairline: wpick<Hairline>(r, [['low', 0.28], ['mid', 0.34], ['high', 0.24], ['receding', 0.14]]),
    eyeSpacing: r() * 2 - 1,
    mouthWidth: r() * 2 - 1,
  };
  const body: BodySpec = {
    height: 0.89 + (r() + r()) * 0.11,
    build: pick(r, BUILDS_V3),
    posture: wpick<Posture>(r, [['upright', 0.5], ['slouch', 0.25], ['lean', 0.25]]),
    shoulders: pick(r, SHOULDER_WIDTHS),
  };
  return {face, body};
};

/** v2's `build` number (0 slight to 1 heavy) as a v3 build */
export const buildFromLegacy = (b: number): BuildV3 => b < 0.47 ? 'slim' : b < 0.58 ? 'average' : b < 0.65 ? 'broad' : 'heavy';

/** what the roster notes in lib/Character.tsx state about a person, applied over the derived face */
const rosterTraits = (id: string): Partial<FaceSpec> => {
  const m = CAST.find((c) => c.id === id);
  if (!m) return {};
  const t: Partial<FaceSpec> = {};
  if (/\bwoman\b/i.test(m.note)) t.facialHair = 'none';
  if (m.age >= 0.75) t.age = 'wrinkles';
  return t;
};

/** the roster id whose v2 clothes and skin these props carry (CharacterV2 passes them through) */
const rosterIdFor = (p: FigureProps): string | undefined => {
  if (!p.shirt || !p.top) return undefined;
  for (const [id, m] of Object.entries(CAST_V2)) {
    if (m.top === p.top && m.shirt === p.shirt && m.skin === p.skin) return id;
  }
  return undefined;
};

/** the face and body a FigureV3 call draws: derived from the id (or the props), then overridden */
export const lookFor = (p: FigureV3Props): {face: FaceSpec; body: BodySpec} => {
  const rid = p.id ?? rosterIdFor(p);
  const key = rid ?? `anon:${p.seed ?? 1}:${p.skin}:${p.hair}:${p.hairColor}:${p.top}:${p.shirt}:${p.pants}:${p.hat}`;
  const d = faceFor(key);
  const face: FaceSpec = {...d.face, ...(rid ? rosterTraits(rid) : {})};
  if (p.glasses === true && face.glasses === 'none') face.glasses = 'rect';
  if (p.glasses === false) face.glasses = 'none';
  const body: BodySpec = {...d.body, ...(p.build !== undefined ? {build: buildFromLegacy(p.build)} : {})};
  return {face: {...face, ...p.face}, body: {...body, ...p.body}};
};

/**
 * A person by id, ready to spread into <FigureV3 />. For the 18 CAST_V2 roster ids this is the
 * roster's clothes, skin and hat with a face and body derived from the id. Any other id builds a
 * plausible person deterministically (skin evenly across all eight values, hair, neutral workwear,
 * no hat). It never throws. `over` sets anything known about the real person.
 */
export const castV3 = (id: string, over: {face?: Partial<FaceSpec>; body?: Partial<BodySpec>} = {}): Partial<FigureV3Props> => {
  const d = faceFor(id);
  const roster = (CAST_V2 as Record<string, Partial<FigureProps>>)[id];
  const seed = (hash(id) % 89) + 1;
  if (roster) {
    const face: FaceSpec = {...d.face, ...rosterTraits(id), ...over.face};
    if (roster.glasses && face.glasses === 'none' && !over.face?.glasses) face.glasses = 'rect';
    const body: BodySpec = {...d.body, ...(roster.build !== undefined ? {build: buildFromLegacy(roster.build)} : {}), ...over.body};
    return {...roster, id, face, body, seed};
  }
  const r = rng(hash(`dress:${id}`));
  const face: FaceSpec = {...d.face, ...over.face};
  const body: BodySpec = {...d.body, ...over.body};
  const grey = (face.age === 'greyTemples' || face.age === 'wrinkles') && r() < 0.6;
  const hair = wpick<FigureHair>(r, [['short', 0.22], ['curly', 0.14], ['bun', 0.12], ['long', 0.16], ['bald', 0.08],
    ['afro', 0.1], ['buzz', 0.18]]);
  const hairColor = grey ? HAIR_V3[6] : wpick(r, [[HAIR_V3[0], 0.3], [HAIR_V3[1], 0.25], [HAIR_V3[2], 0.18], [HAIR_V3[3], 0.12],
    [HAIR_V3[4], 0.09], [HAIR_V3[5], 0.06]] as [string, number][]);
  const top = wpick<FigureTop>(r, [['tee', 0.22], ['snap', 0.22], ['polo', 0.2], ['jacket', 0.2], ['blazer', 0.16]]);
  return {
    id, face, body, seed,
    skin: SKIN_V3[hash(`skin:${id}`) % SKIN_V3.length],
    hair, hairColor, hat: 'none', top,
    shirt: pick(r, WORKWEAR_SHIRTS), pants: pick(r, WORKWEAR_PANTS), trim: pick(r, ['#e8e4da', '#d9cfb8', '#c8d2da', '#b8a58a']),
  };
};

/**
 * personFromSpec: how an episode casts a person in look v3.
 *
 * Cast the story's real people as NEW ids named by their role in the story ("maria-ochoa-ag-scientist",
 * "reeves-county-commissioner", "ercot-control-room-lead"), not by reusing a roster id. A new id is a
 * new, stable face and body, so two days' films do not show the same eighteen people. Pass what is
 * known about the real person (a beard, glasses, grey hair, their work clothes, a hat only where it is
 * real) and the rest is derived. Roster ids remain for continuity with v2 films only.
 *
 *   <FigureV3 frame={frame} x={420} y={1500} {...personFromSpec('maria-ochoa-ag-scientist',
 *     {top: 'labcoat', face: {glasses: 'round', facialHair: 'none'}})} pose="point" />
 */
export const personFromSpec = (id: string, spec: Partial<FigureV3Props> = {}): Partial<FigureV3Props> => {
  const base = castV3(id, {face: spec.face, body: spec.body});
  return {...base, ...spec, face: {...base.face, ...spec.face}, body: {...base.body, ...spec.body}};
};

// ------------------------------------------------------------------------------------------------
// GEOMETRY
// ------------------------------------------------------------------------------------------------
type P = [number, number];
const D2R = Math.PI / 180;
const clamp = (v: number, lo = 0, hi = 1) => Math.max(lo, Math.min(hi, v));
const n1 = (v: number) => (Math.round(v * 10) / 10).toString();

/** a smooth curve through points (Catmull-Rom as cubic beziers), closed by default */
const smooth = (pts: P[], closed = true): string => {
  const n = pts.length;
  if (n < 2) return '';
  const g = (i: number) => closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))];
  let d = `M${n1(pts[0][0])} ${n1(pts[0][1])}`;
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = g(i - 1), p1 = g(i), p2 = g(i + 1), p3 = g(i + 2);
    d += ` C${n1(p1[0] + (p2[0] - p0[0]) / 6)} ${n1(p1[1] + (p2[1] - p0[1]) / 6)} ${n1(p2[0] - (p3[0] - p1[0]) / 6)}` +
      ` ${n1(p2[1] - (p3[1] - p1[1]) / 6)} ${n1(p2[0])} ${n1(p2[1])}`;
  }
  return closed ? d + ' Z' : d;
};
const ellipseD = (cx: number, cy: number, rx: number, ry: number) =>
  `M${n1(cx - rx)} ${n1(cy)} A${n1(rx)} ${n1(ry)} 0 1 0 ${n1(cx + rx)} ${n1(cy)} A${n1(rx)} ${n1(ry)} 0 1 0 ${n1(cx - rx)} ${n1(cy)} Z`;

const HEX = /^#[0-9a-fA-F]{6}$/;
const hexOr = (c: string | undefined, d: string) => (c && HEX.test(c) ? c : d);
const greyOf = (c: string) => {
  const v = [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  const l = Math.round(0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]).toString(16).padStart(2, '0');
  return `#${l}${l}${l}`;
};
const desat = (c: string, t: number) => mix(c, greyOf(c), t);

/** arm angles per pose, [upper, fore] in degrees, 0 straight down, positive swings outward (as v2) */
const ARMS: Record<FigurePose, {l: [number, number]; r: [number, number]}> = {
  stand: {l: [8, 6], r: [8, 6]},
  wave: {l: [8, 6], r: [140, 35]},
  point: {l: [10, 8], r: [88, 2]},
  cheer: {l: [158, 12], r: [158, 12]},
  think: {l: [12, 8], r: [-35, 205]},
  hold: {l: [16, -86], r: [16, -86]},
  shrug: {l: [44, -110], r: [44, -110]},
  reach: {l: [52, -40], r: [52, -40]},
  hips: {l: [46, -78], r: [46, -78]},
  crossed: {l: [6, -112], r: [10, -104]},
  panic: {l: [128, 52], r: [128, 52]},
  raise: {l: [8, 6], r: [172, 6]},
};
/** an upper arm swung toward the camera reads shorter; per pose and side */
const UPPER_K: Partial<Record<FigurePose, {l?: number; r?: number}>> = {think: {r: 0.6}};
/** poses whose far arm comes in front of the body */
const FAR_ARM_FRONT = new Set<FigurePose>(['hold', 'reach', 'hips', 'shrug', 'crossed', 'panic', 'think']);
const SHORT_SLEEVES = new Set<FigureTop>(['tee', 'polo', 'scrubs']);

const HEADS: Record<HeadShape, {w: number; hh: number; jaw: number; chin: number}> = {
  oval: {w: 33, hh: 44, jaw: 0, chin: 0},
  round: {w: 36, hh: 42, jaw: 0.05, chin: 0.08},
  long: {w: 31, hh: 47, jaw: -0.02, chin: 0},
  square: {w: 34, hh: 44, jaw: 0.1, chin: 0.08},
  heart: {w: 34, hh: 44, jaw: -0.12, chin: -0.1},
};
const JAWS: Record<JawShape, [number, number]> = {soft: [0.74, 0.34], defined: [0.8, 0.38], strong: [0.88, 0.46]};
type BuildDims = {sw: number; chest: number; waist: number; hip: number; depth: number; belly: number; arm: number;
  thigh: number; calf: number; neck: number};
const BUILDS: Record<BuildV3, BuildDims> = {
  slim: {sw: 50, chest: 44, waist: 36, hip: 40, depth: 28, belly: 0, arm: 18, thigh: 42, calf: 29, neck: 12},
  average: {sw: 56, chest: 50, waist: 43, hip: 45, depth: 32, belly: 3, arm: 20, thigh: 47, calf: 32, neck: 13},
  broad: {sw: 64, chest: 58, waist: 48, hip: 48, depth: 36, belly: 4, arm: 23, thigh: 50, calf: 35, neck: 15},
  heavy: {sw: 62, chest: 60, waist: 60, hip: 56, depth: 44, belly: 14, arm: 24, thigh: 56, calf: 39, neck: 15},
};
const SHOULDER_K: Record<ShoulderWidth, number> = {narrow: 0.92, average: 1, wide: 1.08};

/** the rig's fixed measurements for a body, a head and a yaw (0 front to 1 profile) */
const rigFor = (body: BodySpec, face: FaceSpec, yaw: number) => {
  const k = clamp(body.height, 0.85, 1.15);
  const H = 560 * k;
  const hd = HEADS[face.head] ?? HEADS.oval;
  const a = clamp(yaw) * 84 * D2R, s = Math.sin(a), c = Math.cos(a);
  const b = BUILDS[body.build] ?? BUILDS.average;
  const shw = b.sw * (SHOULDER_K[body.shoulders] ?? 1);
  const slouch = body.posture === 'slouch';
  const headDX = (slouch ? 8 : 0) + s * 3, headDY = slouch ? 5 : 0, shDX = slouch ? 4 : 0, shDY = slouch ? 2 : 0;
  const hh = hd.hh, W = hd.w;
  const headCY = -H + hh + headDY;
  const chinY = headCY + hh;
  const shTop = chinY + 10 + shDY;
  const SY = shTop + 25;
  const hipY = -0.49 * H;
  const pw = (v: number, d: number) => v * c + d * s;
  const swp = pw(shw, b.depth * 0.5);
  return {
    H, a, s, c, b, W, hh, hd, headDX, headCY, chinY, shTop, SY, shDX, hipY,
    waistY: hipY - 0.075 * H, crotchY: hipY + 22, kneeY: -0.265 * H, ankleY: -20,
    UPL: 0.18 * H, FL: 0.16 * H, swp, pw, fL: 0.55 + 0.45 * c,
    shL: {x: -swp + b.arm * 0.55 + shDX, y: SY}, shR: {x: swp - b.arm * 0.55 + shDX, y: SY},
  };
};

type Arm = {sx: number; sy: number; ex: number; ey: number; wx: number; wy: number};
const solveArm = (side: 1 | -1, up: number, fore: number, sx: number, sy: number, upl: number, fl: number, fx: number): Arm => {
  const a1 = side * up * D2R;
  const ex = sx + Math.sin(a1) * upl * fx, ey = sy + Math.cos(a1) * upl;
  const a2 = side * (up + fore) * D2R;
  return {sx, sy, ex, ey, wx: ex + Math.sin(a2) * fl * fx, wy: ey + Math.cos(a2) * fl};
};

const yawFor = (view: ViewV3 | undefined, turn: number) =>
  view === 'front' ? 0 : view === 'profile' ? 1 : view === 'three-quarter' ? 0.36 : clamp(0.36 + 0.64 * Math.abs(turn));

/**
 * Where the hands are for a pose, in figure space at scale 1 (feet at 0,0), so an episode can put a
 * prop in them. The v2 `figureHands` is for the v2 rig only. `dir` is the facing (1 screen right).
 */
export const figureHandsV3 = (pose: FigurePose, opts: {body?: Partial<BodySpec>; face?: Partial<FaceSpec>; turn?: number;
  dir?: 1 | -1} = {}) => {
  const body: BodySpec = {height: 1, build: 'average', posture: 'upright', shoulders: 'average', ...opts.body};
  const face = {...faceFor('hands').face, head: 'oval' as HeadShape, ...opts.face};
  const G = rigFor(body, face, yawFor(body.view, opts.turn ?? 0));
  const dir = opts.dir ?? 1;
  const a = ARMS[pose];
  const l = solveArm(-1, a.l[0], a.l[1], G.shL.x, G.shL.y, G.UPL * (UPPER_K[pose]?.l ?? 1), G.FL, G.fL);
  const r = solveArm(1, a.r[0], a.r[1], G.shR.x, G.shR.y, G.UPL * (UPPER_K[pose]?.r ?? 1), G.FL, 1);
  return {l: {x: l.wx * dir, y: l.wy}, r: {x: r.wx * dir, y: r.wy}};
};

const blinkAt = (frame: number, seed: number) => {
  const period = 96 + (seed % 5) * 11;
  const k = (frame + seed * 17) % period;
  return k < 4 ? [1, 0.25, 0.1, 0.5][k] : 1;
};

// emotion, read calmly: [brow inner lift, brow outer lift, brow height], lid droop, head tilt in degrees
const BROW: Record<FigureEmotion, [number, number, number]> = {
  neutral: [0, 0, 0], happy: [0.6, 1.2, 1.2], excited: [2, 2, 3], worried: [3.5, -1.5, 1.2], surprised: [3, 3, 4.5],
  thinking: [-1, 2.2, 0.8], proud: [-0.5, 0.6, 0.8], determined: [-3, 1.2, -0.8], angry: [-4.5, 2.2, -1.2], smug: [-1, 1.6, 0],
};
const DROOP: Record<FigureEmotion, number> = {
  neutral: 0.05, happy: 0.12, excited: 0, worried: 0.08, surprised: -0.2, thinking: 0.2, proud: 0.3, determined: 0.28,
  angry: 0.32, smug: 0.45,
};
const TILT: Record<FigureEmotion, number> = {
  neutral: 0, happy: 2, excited: -3, worried: 4, surprised: -3, thinking: -5, proud: -4, determined: 3, angry: 4, smug: -3,
};

// line weights: body outline, face marks, head outline
const LW = 3.2, LWF = 1.9, LWH = 2.6;

// ------------------------------------------------------------------------------------------------
// THE RIG
// ------------------------------------------------------------------------------------------------
export const FigureV3: React.FC<FigureV3Props> = (p) => {
  const art = useArtV3();
  const uid = 'f3' + useId().replace(/[^a-zA-Z0-9]/g, '');
  const act = React.useContext(ActingContext);
  const {frame, x, y, scale = 1, pose = 'stand', emotion = 'neutral', seed = 1, holding, walk, poseBlend = 1, fromPose} = p;
  const {face, body} = lookFor(p);

  // colour: one ink for every person, one shade colour, clothes toned toward the palette, skin untouched
  const pal = art?.palette;
  const ink = pal?.ink ?? '#2a2420';
  const shadeTo = pal?.shade ?? '#4b4760';
  const paper = pal?.paper ?? '#f2ede2';
  const sh = (c: string, t = 0.3) => mix(c, shadeTo, t);
  const tame = (c: string) => mix(desat(c, 0.3), paper, 0.06);
  const skin = hexOr(p.skin, SKIN_V3[3]);
  const skinS = sh(skin, 0.26);
  const hairStyle: FigureHair = p.hair ?? 'short';
  const hairColor = hexOr(p.hairColor, HAIR_V3[1]);
  const hat: FigureHat = p.hat ?? 'none';
  const top: FigureTop = p.top ?? 'tee';
  const shirtIn = tame(hexOr(p.shirt, '#5b7393'));
  const shirt = top === 'labcoat' ? mix('#f3f1ea', paper, 0.35) : shirtIn;
  const pants = tame(hexOr(p.pants, '#3b4252'));
  const trim = tame(hexOr(p.trim, '#e8e4da'));
  const hatColor = tame(hexOr(p.hatColor, '#c9a45c'));
  const shoe = mix(ink, ['#5a4634', '#3a302a', '#2f3136', '#6b4a32'][hash(`${p.id ?? p.skin}${seed}`) % 4], 0.45);

  // facing: turn's sign, else toward the middle of a 1080 frame; yaw from the view
  const turn = p.turn ?? 0;
  const dir: 1 | -1 = turn > 0 ? 1 : turn < 0 ? -1 : (x <= 540 ? 1 : -1);
  const G = rigFor(body, face, yawFor(body.view, turn));
  const {s, c, b, W, hh} = G;
  const sd = dir; // shade side in drawing space: light from screen left

  // life and acting, as v2
  const t = frame / 30;
  const take = takeFor(act, seed, pose === 'hold' || pose === 'reach' || !!holding);
  const breath = Math.sin(t * 2 * Math.PI / 3.6 + seed) * 0.006;
  const bob = Math.sin(t * 2 * Math.PI / 3.6 + seed) * 1.6 + take.bob * 0.6;
  const sway = Math.sin(t * 2 * Math.PI / 4.4 + seed * 1.3) * 3;
  const blink = blinkAt(frame, seed);
  const walking = walk !== undefined;
  const phase = walking ? (walk as number) * 2 * Math.PI * 1.6 : 0;
  const step = walking ? Math.sin(phase) : 0;

  const lerpArm = (side: 'l' | 'r') => {
    const to = ARMS[pose][side], from = ARMS[fromPose ?? pose][side];
    const bl = clamp(poseBlend);
    const e = bl < 1 ? (act ? actedBlend(bl) : 1 - Math.pow(1 - bl, 3)) : 1;
    let up = from[0] + (to[0] - from[0]) * e;
    let fore = from[1] + (to[1] - from[1]) * e;
    if (pose === 'wave' && side === 'r') fore += Math.sin(t * 2 * Math.PI * 1.8) * 20;
    if (pose === 'cheer') up += Math.sin(t * 2 * Math.PI * 1.4 + (side === 'l' ? 0 : 1)) * 5;
    if (pose === 'stand' || pose === 'point') up += (side === 'l' ? 1 : -1) * sway * 0.4;
    if (walking && pose === 'stand') up += (side === 'l' ? step : -step) * 16;
    return [up, fore] as const;
  };
  const [lu, lf] = lerpArm('l');
  const [ru, rf] = lerpArm('r');
  // L is the near arm (screen left in drawing space, which faces right); its sideways swing foreshortens
  const uk = (side: 'l' | 'r') => {
    const to = UPPER_K[pose]?.[side] ?? 1, from = UPPER_K[fromPose ?? pose]?.[side] ?? 1;
    return from + (to - from) * clamp(poseBlend);
  };
  const L = solveArm(-1, lu, lf, G.shL.x, G.shL.y, G.UPL * uk('l'), G.FL, G.fL);
  const R = solveArm(1, ru, rf, G.shR.x, G.shR.y, G.UPL * uk('r'), G.FL, 1);

  // ---------------------------------------------------------------- body measurements
  const {shTop, SY, hipY, waistY, crotchY, kneeY, ankleY, pw, swp, shDX} = G;
  const chestW = pw(b.chest, b.depth), waistW = pw(b.waist, b.depth), hipW = pw(b.hip, b.depth * 0.9);
  const longHem = top === 'blazer' || top === 'suit' || top === 'jacket' ? 12 : 0;
  const hemY = hipY + 6 + longHem;
  const nx = G.headDX * 0.45 - 3 * s, nw = b.neck;
  const fcx = b.depth * s * 0.85 + shDX; // front centre of the chest
  const collarX = nx + b.depth * s * 0.45;
  const torsoPts: P[] = [
    [nx - nw - 3, shTop - 1], [-swp * 0.66 + shDX, shTop + 4], [-swp + shDX, shTop + 20],
    [-chestW - (body.posture === 'slouch' ? 3 : 0), SY + 36], [-waistW + b.belly * 0.3 * s, waistY], [-hipW, hipY - 2],
    [-hipW + 3, hemY], [hipW - 3, hemY], [hipW, hipY - 2], [waistW + b.belly * s, waistY],
    [chestW + 3 * s + shDX * 0.5, SY + 36], [swp + shDX, shTop + 20], [swp * 0.66 + shDX, shTop + 4], [nx + nw + 3, shTop - 1],
  ];
  const torsoD = smooth(torsoPts);
  const upperT = `translate(0 ${n1(bob * 0.5)})` + (body.posture === 'lean' ? ` rotate(-3 0 ${n1(hipY)})` : '') +
    ` translate(0 ${n1(hemY)}) scale(1 ${(1 + breath).toFixed(4)}) translate(0 ${n1(-hemY)})`;

  // ---------------------------------------------------------------- limbs
  // a limb is in shade when it is on the screen-right side of the body (light from screen left)
  const shaded = (side: 1 | -1) => side * dir === 1;
  const arm = (A: Arm, front: boolean, side: 1 | -1) => {
    const long = !SHORT_SLEEVES.has(top);
    const dark = shaded(side);
    const sl = dark ? sh(shirt, 0.24) : shirt;
    const sk = dark ? skinS : skin;
    const cap = dark ? sh(shirt, 0.24) : shirt;
    const aw = b.arm, fw = b.arm - 3;
    const up = `M${n1(A.sx)} ${n1(A.sy)} L${n1(A.ex)} ${n1(A.ey)}`;
    const fo = `M${n1(A.ex)} ${n1(A.ey)} L${n1(A.wx)} ${n1(A.wy)}`;
    const se = 0.55; // a short sleeve ends this far down the upper arm
    const sx2 = A.sx + (A.ex - A.sx) * se, sy2 = A.sy + (A.ey - A.sy) * se;
    const sleeve = `M${n1(A.sx)} ${n1(A.sy)} L${n1(sx2)} ${n1(sy2)}`;
    const ang = Math.atan2(A.wy - A.ey, A.wx - A.ex);
    const hx = A.wx + Math.cos(ang) * 7, hy = A.wy + Math.sin(ang) * 7;
    const hs = aw / 20;
    const pointing = pose === 'point' && side === 1;
    return (
      <g>
        <path d={up} stroke={ink} strokeWidth={aw + 2 * LW} strokeLinecap="round" fill="none" />
        <path d={fo} stroke={ink} strokeWidth={fw + 2 * LW} strokeLinecap="round" fill="none" />
        {front && <circle cx={A.sx} cy={A.sy} r={aw / 2 + LW + 0.5} fill={cap} />}
        <path d={fo} stroke={long ? sl : sk} strokeWidth={fw} strokeLinecap="round" fill="none" />
        <path d={up} stroke={long ? sl : sk} strokeWidth={aw} strokeLinecap="round" fill="none" />
        {!long && <>
          <path d={sleeve} stroke={ink} strokeWidth={aw + 3 + 2 * LW} strokeLinecap="round" fill="none" />
          {front && <circle cx={A.sx} cy={A.sy} r={aw / 2 + LW + 1} fill={cap} />}
          <path d={sleeve} stroke={sl} strokeWidth={aw + 3} strokeLinecap="round" fill="none" />
        </>}
        <g transform={`rotate(${n1(ang / D2R)} ${n1(hx)} ${n1(hy)})`}>
          {pointing && <path d={`M${n1(hx)} ${n1(hy)} l${n1(17 * hs)} 0`} stroke={ink} strokeWidth={5 + 2 * LW * 0.6}
            strokeLinecap="round" />}
          {pointing && <path d={`M${n1(hx)} ${n1(hy)} l${n1(17 * hs)} 0`} stroke={sk} strokeWidth={5} strokeLinecap="round" />}
          <ellipse cx={hx} cy={hy} rx={9.5 * hs} ry={7 * hs} fill={sk} stroke={ink} strokeWidth={LW * 0.75} />
          <ellipse cx={hx - 2} cy={hy - 6 * hs} rx={4.2 * hs} ry={3 * hs} fill={sk} stroke={ink} strokeWidth={LW * 0.6} />
        </g>
      </g>
    );
  };

  const leg = (side: 1 | -1, near: boolean) => {
    const dark = shaded(side);
    const hx0 = side * b.hip * 0.46 * c;
    const swing = (near ? 1 : -1) * step * 26 * (0.35 + 0.65 * s);
    const lift = walking ? Math.max(0, (near ? 1 : -1) * Math.cos(phase)) * 6 : 0;
    const kx = hx0 + swing * 0.55 + 3 * s, ax = hx0 + swing, ay = ankleY - lift;
    const col = dark ? sh(pants, 0.24) : pants;
    const thigh = `M${n1(hx0)} ${n1(hipY)} L${n1(kx)} ${n1(kneeY)}`;
    const calf = `M${n1(kx)} ${n1(kneeY)} L${n1(ax)} ${n1(ay)}`;
    const tw = b.thigh, cw = b.calf;
    // a shoe points where the person faces; front-on, each foot turns out a little
    const fdir = s < 0.15 ? side : 1;
    const toe = 8 + 14 * Math.max(s, 0.3), heel = 9;
    const shoeD = smooth([[ax - fdir * heel, ay + 18], [ax - fdir * heel, ay + 4], [ax + fdir * 2, ay - 2],
      [ax + fdir * toe * 0.7, ay + 6], [ax + fdir * toe, ay + 14], [ax + fdir * toe * 0.8, ay + 19], [ax, ay + 20]]);
    return (
      <g>
        <path d={thigh} stroke={ink} strokeWidth={tw + 2 * LW} strokeLinecap="round" />
        <path d={calf} stroke={ink} strokeWidth={cw + 2 * LW} strokeLinecap="round" />
        <path d={calf} stroke={col} strokeWidth={cw} strokeLinecap="round" />
        <path d={thigh} stroke={col} strokeWidth={tw} strokeLinecap="round" />
        {top === 'coveralls' && <path d={`M${n1(kx - cw / 2)} ${n1(kneeY + 30)} L${n1(kx + cw / 2)} ${n1(kneeY + 30)}`}
          stroke={trim} strokeWidth={6} />}
        <path d={shoeD} fill={dark ? sh(shoe, 0.2) : shoe} stroke={ink} strokeWidth={LW} strokeLinejoin="round" />
      </g>
    );
  };

  // ---------------------------------------------------------------- the head (head space: centre 0,0, crown -hh, chin +hh)
  const a = G.a;
  const px = (u: number) => {
    const th = Math.asin(clamp(u, -1, 1)) + a;
    return {x: W * Math.sin(Math.min(th, Math.PI / 2)), vis: Math.cos(th)};
  };
  const ccx = -4 * s, ccy = -0.15 * hh, crx = W * (1 + 0.12 * s), cry = 0.85 * hh;
  const [jawU0, chinU0] = JAWS[face.jaw] ?? JAWS.defined;
  const jawU = clamp(jawU0 + G.hd.jaw, 0.5, 0.97), chinU = clamp(chinU0 + G.hd.chin, 0.2, 0.6);
  const jawPts: P[] = ([[-0.99, -0.1], [-0.95, 0.25], [-jawU, 0.62], [-chinU, 0.9], [0, 1], [chinU, 0.9], [jawU, 0.62],
    [0.95, 0.25], [0.97, -0.1]] as P[]).map(([u, v]) => [px(u).x + (v >= 0.85 ? 3 * s : 0), v * hh] as P);
  jawPts.push([ccx + W * s * 0.3, -0.55 * hh]);
  const jawD = smooth(jawPts);
  const craniumD = ellipseD(ccx, ccy, crx, cry);

  const earY = 0.12 * hh, erx = 3.6 + 3 * s, ery = {small: 7, medium: 8.5, large: 10}[face.ears] ?? 8.5;
  const earXn = -W * c + 1.5, earXf = W * c - 1.5;
  const hooded = hat === 'hood';
  const ear = (ex: number, flip: number) => hooded ? null : (
    <g>
      <ellipse cx={ex} cy={earY} rx={erx} ry={ery} fill={skin} stroke={ink} strokeWidth={LWF} />
      <path d={`M${n1(ex + flip * erx * 0.2)} ${n1(earY - ery * 0.5)} Q${n1(ex - flip * erx * 0.5)} ${n1(earY)} ` +
        `${n1(ex + flip * erx * 0.1)} ${n1(earY + ery * 0.45)}`} stroke={ink} strokeWidth={LWF * 0.75} fill="none" />
    </g>
  );

  // features
  const eyeU = 0.36 + 0.035 * clamp(face.eyeSpacing, -1, 1), eyeY = 0.05 * hh, browY = -0.2 * hh;
  const nose = px(0).x * 0.97, noseY = 0.38 * hh;
  const xm = px(0).x * 0.95 - 0.5 * s, ym = 0.62 * hh;
  const mw = (8.5 + 2 * clamp(face.mouthWidth, -1, 1)) * (0.5 + 0.5 * c);
  const droop = clamp(DROOP[emotion] + (face.eyes === 'tired' ? 0.2 : 0), -0.25, 0.7);
  const gaze: P = emotion === 'thinking' ? [0.8, -1] : emotion === 'worried' ? [0, 0.6] : emotion === 'smug' ? [1, 0] : [0.5 * s, 0];
  const browCol = hairStyle === 'bald' ? mix(skin, ink, 0.55) : mix(hairColor, ink, 0.35);
  const [bi, bo, bh0] = BROW[emotion];
  const bh = bh0 + take.brow * 0.35;
  const browW = {thin: 1.7, thick: 3.4, arched: 2.2, straight: 2.6}[face.brows] ?? 2.2;
  const arch = {thin: 1.2, thick: 0.8, arched: 2.6, straight: 0.3}[face.brows] ?? 1;
  const smileEyes = emotion === 'happy' || emotion === 'proud' || emotion === 'excited';

  const eye = (u0: number) => {
    const P0 = px(u0 * 0.97);
    if (P0.vis < 0.12) return null;
    const wf = Math.pow(P0.vis, 0.7), ex = P0.x, ey = eyeY;
    const inner = u0 < 0 ? 1 : -1; // toward the face's centre
    const r0 = 2.7;
    let mark: React.ReactNode;
    if (blink < 0.45) {
      mark = <path d={`M${n1(ex - 4 * wf)} ${n1(ey + 0.6)} Q${n1(ex)} ${n1(ey + 2)} ${n1(ex + 4 * wf)} ${n1(ey + 0.6)}`}
        stroke={ink} strokeWidth={LWF} fill="none" strokeLinecap="round" />;
    } else if (face.eyes === 'almond') {
      const ly = ey - 4.6 * (1 - Math.max(0, droop));
      mark = <>
        <path d={`M${n1(ex - 5 * wf)} ${n1(ey + 0.3)} Q${n1(ex)} ${n1(ly)} ${n1(ex + 5 * wf)} ${n1(ey + 0.3)}`} stroke={ink}
          strokeWidth={LWF} fill="none" strokeLinecap="round" />
        <ellipse cx={ex + gaze[0]} cy={ey + 0.4 + gaze[1]} rx={2.2 * (0.75 + 0.25 * wf)} ry={2.2 * blink} fill={ink} />
      </>;
    } else {
      const ry = r0 * (1 - Math.max(0, droop) * 0.5) * (droop < 0 ? 1.12 : 1) * blink;
      const lidY = ey - r0 * 0.7 + Math.max(0, droop) * 2;
      const tilt = emotion === 'angry' || emotion === 'determined' ? 1.3 : emotion === 'worried' ? -1.1 : 0;
      mark = <>
        <ellipse cx={ex + gaze[0]} cy={ey + gaze[1] + Math.max(0, droop) * 1.2} rx={r0 * (0.7 + 0.3 * wf)} ry={ry} fill={ink} />
        {droop > 0.22 && <path d={`M${n1(ex - inner * 4.4 * wf)} ${n1(lidY)} L${n1(ex + inner * 4.4 * wf)} ${n1(lidY + tilt)}`}
          stroke={ink} strokeWidth={LWF} strokeLinecap="round" />}
        {face.eyes === 'tired' && <path d={`M${n1(ex - 3.5 * wf)} ${n1(ey + 4.4)} Q${n1(ex)} ${n1(ey + 5.6)} ${n1(ex + 3.5 * wf)} ` +
          `${n1(ey + 4.4)}`} stroke={ink} strokeWidth={1.1} fill="none" opacity={0.6} />}
      </>;
    }
    // brow over this eye: inner end toward the centre, outer end past the eye
    const pin = px(u0 * 0.42), pmid = px(u0 * 1.02), pout = px(clamp(u0 * 1.5, -0.98, 0.98));
    const extra = emotion === 'thinking' && u0 > 0 ? 1.5 : 0;
    const yin = browY - (bi + bh), yout = browY - (bo + bh + extra), ymid = browY - (bh + arch + (bi + bo) * 0.25 + extra);
    const cxq = 2 * pmid.x - (pin.x + pout.x) / 2, cyq = 2 * ymid - (yin + yout) / 2;
    return (
      <g key={u0}>
        {mark}
        {smileEyes && blink >= 0.45 && <path d={`M${n1(ex - 3.4 * wf)} ${n1(ey + 3.8)} Q${n1(ex)} ${n1(ey + 2.4)} ` +
          `${n1(ex + 3.4 * wf)} ${n1(ey + 3.8)}`} stroke={ink} strokeWidth={1.2} fill="none" strokeLinecap="round" />}
        <path d={`M${n1(pin.x)} ${n1(yin)} Q${n1(cxq)} ${n1(cyq)} ${n1(pout.x)} ${n1(yout)}`} stroke={browCol}
          strokeWidth={browW} fill="none" strokeLinecap="round" />
        {face.age === 'wrinkles' && u0 < 0 && s > 0.2 && <path d={`M${n1(ex - 6.5 * wf)} ${n1(ey - 1.5)} l-3 -1.5 M${n1(ex - 6.5 * wf)} ` +
          `${n1(ey + 1.5)} l-3 1.5`} stroke={ink} strokeWidth={0.9} opacity={0.5} strokeLinecap="round" />}
      </g>
    );
  };

  const noseMark = () => {
    const nd = {button: 3, straight: 5, broad: 4, aquiline: 6}[face.nose] ?? 4;
    const nwid = {button: 3.5, straight: 3.5, broad: 6, aquiline: 4}[face.nose] ?? 4;
    const by = noseY;
    if (s < 0.2) {
      return <g>
        <path d={`M${n1(nose - nwid)} ${n1(by - 1.5)} Q${n1(nose)} ${n1(by + 2)} ${n1(nose + nwid)} ${n1(by - 1.5)}`} stroke={ink}
          strokeWidth={LWF} fill="none" strokeLinecap="round" />
        {face.nose !== 'button' && <path d={`M${n1(nose + 2 * sd)} ${n1(by - 10)} L${n1(nose + 3 * sd)} ${n1(by - 3)}`} stroke={ink}
          strokeWidth={LWF * 0.8} strokeLinecap="round" opacity={0.7} />}
      </g>;
    }
    const tipX = nose + nd * s + 1, top0 = face.nose === 'button' ? by - 7 : -0.05 * hh;
    const bridge = face.nose === 'aquiline' ? `Q${n1(nose + nd * s * 1.1)} ${n1(by - 9)} ` : `Q${n1(nose + nd * s * 0.4)} ${n1(by - 6)} `;
    const d = `M${n1(nose + 0.5)} ${n1(top0)} ${bridge}${n1(tipX)} ${n1(by - 1)} Q${n1(tipX + 0.5)} ${n1(by + 2.5)} ` +
      `${n1(nose - 1 - nwid * 0.4 * c)} ${n1(by + 2.5)}`;
    return <g>
      {s > 0.55 && <path d={`M${n1(nose - 3)} ${n1(top0)} ${bridge}${n1(tipX)} ${n1(by - 1)} Q${n1(tipX + 0.5)} ${n1(by + 2.5)} ` +
        `${n1(nose - 3)} ${n1(by + 2.5)} Z`} fill={skin} />}
      <path d={d} stroke={ink} strokeWidth={LWF} fill="none" strokeLinecap="round" strokeLinejoin="round" />
      {face.nose === 'broad' && <path d={`M${n1(nose - nwid * c - 1)} ${n1(by - 2)} Q${n1(nose - nwid * c - 2.2)} ${n1(by + 2)} ` +
        `${n1(nose - nwid * c * 0.4)} ${n1(by + 2.5)}`} stroke={ink} strokeWidth={LWF * 0.8} fill="none" strokeLinecap="round" />}
    </g>;
  };

  const mouthMark = () => {
    const l = xm - mw / 2, r = xm + mw / 2;
    const st = {stroke: ink, strokeWidth: LWF + 0.1, fill: 'none', strokeLinecap: 'round' as const};
    const dark = mix(ink, '#7a3434', 0.35);
    switch (emotion) {
      case 'happy': case 'proud':
        return <path d={`M${n1(l)} ${n1(ym - 1)} Q${n1(xm)} ${n1(ym + 4.5)} ${n1(r)} ${n1(ym - 1.4)}`} {...st} />;
      case 'excited':
        return <path d={`M${n1(l)} ${n1(ym - 1)} Q${n1(xm)} ${n1(ym + 7)} ${n1(r)} ${n1(ym - 1.4)} Z`} fill={dark} stroke={ink}
          strokeWidth={LWF * 0.85} strokeLinejoin="round" />;
      case 'surprised':
        return <ellipse cx={xm} cy={ym + 1} rx={2.6 * (0.6 + 0.4 * c)} ry={3.4} fill={dark} stroke={ink} strokeWidth={LWF * 0.8} />;
      case 'worried':
        return <path d={`M${n1(l)} ${n1(ym + 1.2)} Q${n1(xm - 1)} ${n1(ym - 2)} ${n1(r)} ${n1(ym + 0.6)}`} {...st} />;
      case 'thinking':
        return <path d={`M${n1(l + mw * 0.2)} ${n1(ym + 0.8)} L${n1(r + 1)} ${n1(ym - 0.6)}`} {...st} />;
      case 'angry':
        return <path d={`M${n1(l + 1)} ${n1(ym + 2)} Q${n1(xm)} ${n1(ym - 2.6)} ${n1(r - 1)} ${n1(ym + 2)}`} {...st} />;
      case 'smug':
        return <path d={`M${n1(l)} ${n1(ym + 0.6)} Q${n1(xm)} ${n1(ym + 1.8)} ${n1(r + 0.5)} ${n1(ym - 2.4)}`} {...st} />;
      case 'determined':
        return <path d={`M${n1(l + 1)} ${n1(ym + 0.8)} L${n1(r - 1)} ${n1(ym + 0.8)}`} {...st} />;
      default:
        return <path d={`M${n1(l)} ${n1(ym)} Q${n1(xm)} ${n1(ym + 1.6)} ${n1(r)} ${n1(ym - 0.2)}`} {...st} />;
    }
  };

  // hair: a cap from the far sideburn over the crown to the nape, behind the near ear, then the hairline
  const hairY = ({low: -0.46, mid: -0.56, high: -0.68, receding: -0.62}[face.hairline] ?? -0.56) * hh;
  const templeY = face.hairline === 'receding' ? -0.8 * hh : hairY + 0.12 * hh;
  const hairFill = hairStyle === 'buzz' ? mix(skin, hairColor, 0.65) : hairColor;
  const hairPath = (): string | null => {
    const cfg = {
      short: {e: 2.5, bump: 0, freq: 0, nape: 0.75}, buzz: {e: 0.8, bump: 0, freq: 0, nape: 0.7},
      curly: {e: 7, bump: 3, freq: 9, nape: 0.9}, afro: {e: 14, bump: 2.5, freq: 11, nape: 0.9},
      bun: {e: 2, bump: 0, freq: 0, nape: 0.55}, long: {e: 4, bump: 0, freq: 0, nape: 0.45}, bald: {e: 2, bump: 0, freq: 0, nape: 0.75},
    }[hairStyle];
    if (!cfg) return null;
    const ex = ccx, ey = ccy - (hairStyle === 'afro' ? 5 : 0), rx = crx + cfg.e, ry = cry + cfg.e;
    const at = (th: number): P => {
      const m = cfg.bump ? 1 + cfg.bump * Math.abs(Math.sin(th * cfg.freq)) / rx : 1;
      return [ex + rx * m * Math.cos(th), ey + ry * m * Math.sin(th)];
    };
    const line: P[] = ([[-0.93, 0.15 * hh], [-0.8, templeY], [-0.42, hairY + 0.03 * hh], [0, hairY], [0.42, hairY + 0.03 * hh],
      [0.8, templeY], [0.93, 0.15 * hh]] as P[]).map(([u, v]) => {
      const q = px(u);
      return [q.vis < 0.05 ? q.x + 1 : q.x, v] as P;
    });
    const far = line[line.length - 1];
    const thF = Math.atan2((far[1] - ey) / ry, (far[0] - ex) / rx);
    const thN = -Math.PI - cfg.nape * s;
    const behindEar: P[] = hooded ? [] : [[earXn - erx - 1.5, -0.1 * hh + 0.4 * hh * s], [earXn - 1, earY - ery - 3]];
    if (hairStyle === 'bald') {
      // a fringe round the back and over the near ear
      const outer: P[] = [];
      for (let i = 0; i <= 8; i++) outer.push(at(-Math.PI + 0.55 - (0.55 + cfg.nape * s) * i / 8));
      return smooth([...outer, ...behindEar, [earXn + erx + 1.5, -0.04 * hh], [ccx - crx * 0.78, -0.3 * hh]]);
    }
    const outer: P[] = [];
    const n = cfg.bump ? 28 : 14;
    for (let i = 0; i <= n; i++) outer.push(at(thF + (thN - thF) * i / n));
    return smooth([...outer, ...behindEar, ...line]);
  };
  const hairD = hooded ? null : hairPath();

  const facialHair = () => {
    const fh = face.facialHair;
    if (fh === 'none' || hooded) return null;
    const col = fh === 'stubble' ? mix(skin, hairColor, 0.28) : hairColor;
    const upper = `M${n1(earXn + erx * 0.5)} ${n1(0.05 * hh)} L${n1(earXn + erx + 1)} ${n1(0.1 * hh)} ` +
      `Q${n1(xm - mw - 4)} ${n1(0.25 * hh)} ${n1(xm - mw * 0.8)} ${n1(0.45 * hh)} L${n1(xm + mw * 0.9)} ${n1(0.45 * hh)} ` +
      `Q${n1(xm + mw + 6)} ${n1(0.25 * hh)} ${n1(2 * W)} ${n1(0.2 * hh)} L${n1(2 * W)} ${n1(2 * hh)} L${n1(earXn + erx * 0.5)} ${n1(2 * hh)} Z`;
    const hole = ellipseD(xm, ym + 0.5, mw * 0.62, 2.6);
    const mus = smooth([[xm - mw * 0.66, ym - 0.8], [xm - mw * 0.3, ym - 5], [xm + mw * 0.3, ym - 5.2], [xm + mw * 0.68, ym - 0.8],
      [xm + mw * 0.2, ym - 2.4], [xm - mw * 0.2, ym - 2.4]]);
    const c0 = px(0).x + 2 * s, f = 0.6 + 0.4 * c;
    const goat = smooth([[c0 - 5 * f, ym + 3.5], [c0 + 5 * f, ym + 3.5], [c0 + 6 * f, ym + 10], [c0 + 1, hh + 1], [c0 - 6 * f, ym + 10]]);
    return (
      <g clipPath={`url(#${uid}-head)`}>
        {(fh === 'stubble' || fh === 'beard') && <path d={fh === 'beard' ? `${upper} ${hole}` : upper} fill={col}
          fillRule="evenodd" opacity={fh === 'stubble' ? 0.75 : 1} />}
        {fh === 'beard' && <path d={upper} fill={sh(col, 0.25)} clipPath={`url(#${uid}-shade)`} />}
        {(fh === 'mustache' || fh === 'goatee') && <path d={mus} fill={col} stroke={ink} strokeWidth={LWF * 0.6} />}
        {fh === 'goatee' && <path d={goat} fill={col} stroke={ink} strokeWidth={LWF * 0.6} />}
      </g>
    );
  };

  // hats sit on the cranium; `dome` is the cranium grown by e, cut level at yb
  const dome = (e: number, yb: number, peak = 0) => {
    const rx = crx + e, ry = cry + e + peak;
    const dx = rx * Math.sqrt(Math.max(0, 1 - ((yb - ccy) / ry) ** 2));
    return `M${n1(ccx - dx)} ${n1(yb)} A${n1(rx)} ${n1(ry)} 0 ${yb > ccy ? 1 : 0} 1 ${n1(ccx + dx)} ${n1(yb)} ` +
      `Q${n1(ccx)} ${n1(yb + 4)} ${n1(ccx - dx)} ${n1(yb)} Z`;
  };
  const hatShade = sh(hatColor, 0.28);
  const withShade = (d: string, fill: string) => <>
    <path d={d} fill={fill} />
    <path d={d} fill={sh(fill, 0.26)} clipPath={`url(#${uid}-shade)`} />
    <path d={d} fill="none" stroke={ink} strokeWidth={LWH} strokeLinejoin="round" />
  </>;
  const hatShape = () => {
    switch (hat) {
      case 'cap': case 'mesh': {
        const yb = -0.3 * hh, crown = dome(3, yb);
        const fc = px(0).x * 0.9;
        return <g>
          {hat === 'mesh' ? <>
            <path d={crown} fill={mix(hatColor, paper, 0.55)} />
            <g clipPath={`url(#${uid}-crown)`}><ellipse cx={fc + 2} cy={yb} rx={W * (0.45 + 0.35 * c)} ry={cry * 1.1} fill={hatColor} /></g>
            <path d={crown} fill={sh(hatColor, 0.2)} clipPath={`url(#${uid}-shade)`} opacity={0.5} />
            <path d={crown} fill="none" stroke={ink} strokeWidth={LWH} />
          </> : withShade(crown, hatColor)}
          <path d={`M${n1(fc)} ${n1(yb + 1)} Q${n1(fc - 2 - 6 * s)} ${n1(ccy - cry * 0.7)} ${n1(ccx)} ${n1(ccy - cry - 3)}`}
            stroke={ink} strokeWidth={1.1} fill="none" opacity={0.55} />
          <circle cx={ccx} cy={ccy - cry - 3} r={2.4} fill={hatShade} stroke={ink} strokeWidth={1.2} />
          <ellipse cx={W * 0.62 * s + 1} cy={yb + 2} rx={W * (0.95 - 0.3 * s) + 20 * s} ry={5 * (1 - 0.35 * s) + 1} fill={hatShade}
            stroke={ink} strokeWidth={LWH} />
        </g>;
      }
      case 'hardhat': case 'hood': {
        const yb = -0.3 * hh;
        return <g>
          <ellipse cx={3 * s + W * 0.25 * s} cy={yb + 1} rx={W + 9 + 6 * s} ry={4.5} fill={hatShade} stroke={ink} strokeWidth={LWH} />
          {withShade(dome(6, yb, 4), hatColor)}
          <path d={`M${n1(px(0).x * 0.85)} ${n1(yb - 2)} Q${n1(ccx + 4 * s)} ${n1(ccy - cry - 12)} ${n1(ccx - crx * 0.7 * c - 4 * s)} ` +
            `${n1(ccy - cry * 0.7)}`} stroke={hatShade} strokeWidth={4} fill="none" strokeLinecap="round" />
        </g>;
      }
      case 'straw': case 'felt': case 'palm': {
        const palm = hat === 'palm', felt = hat === 'felt';
        const y0 = -0.5 * hh, B = W + (palm ? 30 : felt ? 42 : 40), bx = 4 * s;
        const cl = palm ? 2 : 5, cr = palm ? 3 : 8; // the brim rolls up unevenly
        const brim = `M${n1(bx - B)} ${n1(y0 - cl)} Q${n1(bx - B * 0.55)} ${n1(y0 + 5)} ${n1(bx)} ${n1(y0 + 5.5)} ` +
          `Q${n1(bx + B * 0.55)} ${n1(y0 + 5)} ${n1(bx + B)} ${n1(y0 - cr)} Q${n1(bx + B * 0.6)} ${n1(y0 - 1)} ${n1(bx)} ${n1(y0 - 1.5)} ` +
          `Q${n1(bx - B * 0.6)} ${n1(y0 - 1)} ${n1(bx - B)} ${n1(y0 - cl)} Z`;
        const cw = crx * (palm ? 0.88 : 0.95) + 1, ch = hh * (palm ? 0.98 : 0.8), hx = -3 * s;
        const crown = smooth(([[-cw, 0], [-cw * 0.96, -ch * 0.75], [-cw * 0.55, -ch], [-cw * 0.12, -ch + 4.5], [cw * 0.2, -ch - 0.5],
          [cw * 0.62, -ch + 1.5], [cw * 0.98, -ch * 0.7], [cw, 0], [0, 2]] as P[]).map(([u, v]) => [u + hx, v + y0] as P));
        const band = palm ? sh(hatColor, 0.45) : felt ? mix(ink, '#3a2a20', 0.4) : mix('#8a3b2e', paper, 0.1);
        return <g>
          {withShade(crown, hatColor)}
          <path d={`M${n1(hx - cw + 1)} ${n1(y0 - 4)} Q${n1(hx)} ${n1(y0 - 1)} ${n1(hx + cw - 1)} ${n1(y0 - 4)}`} stroke={band}
            strokeWidth={palm ? 2.5 : 4} fill="none" />
          {palm && [0.3, 0.55, 0.8].map((q) => <path key={q} d={`M${n1(hx - cw + 3)} ${n1(y0 - ch * q)} Q${n1(hx)} ${n1(y0 - ch * q + 3)} ` +
            `${n1(hx + cw - 3)} ${n1(y0 - ch * q)}`} stroke={sh(hatColor, 0.3)} strokeWidth={1} fill="none" opacity={0.6} />)}
          <path d={brim} fill={sh(hatColor, 0.12)} stroke={ink} strokeWidth={LWH} strokeLinejoin="round" />
        </g>;
      }
      case 'beanie': {
        const yb = -0.38 * hh;
        const dx = (crx + 5) * Math.sqrt(Math.max(0, 1 - ((yb - 4 - ccy) / (cry + 10)) ** 2));
        return <g>
          {withShade(dome(5, yb, 5), hatColor)}
          <rect x={ccx - dx} y={yb - 8} width={dx * 2} height={10} rx={4} fill={hatShade} stroke={ink} strokeWidth={LWH} />
        </g>;
      }
      case 'scrubcap': {
        const yb = -0.42 * hh;
        return <g>
          <path d={`M${n1(ccx - crx - 1)} ${n1(yb)} q-6 6 -8 14 M${n1(ccx - crx - 1)} ${n1(yb)} q-9 2 -12 8`} stroke={hatColor}
            strokeWidth={3} fill="none" strokeLinecap="round" />
          {withShade(dome(2.5, yb, 1), hatColor)}
          <g clipPath={`url(#${uid}-crown)`}>
            {[[-14, -30], [0, -36], [12, -28], [-6, -22], [8, -20], [20, -18]].map(([dx, dy], i) =>
              <circle key={i} cx={ccx + dx} cy={dy} r={1.6} fill={mix(hatColor, paper, 0.6)} />)}
          </g>
        </g>;
      }
      default: return null;
    }
  };
  const crownClip = hat === 'scrubcap' ? dome(2.5, -0.42 * hh, 1) : dome(3, -0.3 * hh);

  const tilt = TILT[emotion] + Math.sin(t * 0.9 + seed) * 0.8;
  const headX = G.headDX, headY = G.headCY + bob * 0.5;
  const sideFront = s <= 0.25;

  const head = (
    <g transform={`translate(${n1(headX)} ${n1(headY)}) rotate(${n1(tilt)} 0 ${n1(hh * 0.9)})`}>
      {hairStyle === 'bun' && !hooded && <circle cx={-6 - 14 * s} cy={-0.95 * hh + 4 * s} r={0.32 * hh} fill={hairColor} stroke={ink}
        strokeWidth={LWH} />}
      {s < 0.3 && ear(earXf, -1)}
      {sideFront && ear(earXn, 1)}
      {/* the head: cranium and jaw outlined as one shape, then filled */}
      <path d={craniumD} fill={ink} stroke={ink} strokeWidth={LWH * 2} />
      <path d={jawD} fill={ink} stroke={ink} strokeWidth={LWH * 2} strokeLinejoin="round" />
      <path d={craniumD} fill={skin} />
      <path d={jawD} fill={skin} />
      <g clipPath={`url(#${uid}-head)`}>
        <ellipse cx={sd * W * 1.45} cy={-0.1 * hh} rx={W * 0.72} ry={hh * 1.5} fill={skinS} />
      </g>
      {face.age === 'wrinkles' && <path d={`M${n1(px(-0.3).x)} ${n1(-0.42 * hh)} Q${n1(px(0).x)} ${n1(-0.46 * hh)} ${n1(px(0.3).x)} ` +
        `${n1(-0.42 * hh)} M${n1(px(-0.22).x)} ${n1(-0.33 * hh)} Q${n1(px(0).x)} ${n1(-0.36 * hh)} ${n1(px(0.22).x)} ${n1(-0.33 * hh)}`}
        stroke={ink} strokeWidth={0.9} fill="none" opacity={0.45} />}
      {facialHair()}
      {hairD && <>
        <path d={hairD} fill={hairFill} />
        <path d={hairD} fill={sh(hairFill, 0.28)} clipPath={`url(#${uid}-shade)`} />
        {face.age === 'greyTemples' && <g clipPath={`url(#${uid}-hair)`}>
          <ellipse cx={px(-0.86).x + 1} cy={-0.12 * hh} rx={6} ry={9} fill={mix(hairColor, '#d4cfc6', 0.75)} />
          {s < 0.3 && <ellipse cx={px(0.86).x - 1} cy={-0.12 * hh} rx={6} ry={9} fill={mix(hairColor, '#d4cfc6', 0.75)} />}
        </g>}
        <path d={hairD} fill="none" stroke={ink} strokeWidth={hairStyle === 'buzz' ? 1.4 : LWH * 0.9} strokeLinejoin="round" />
      </>}
      {hooded && <path d={`${ellipseD(ccx, ccy + 6, crx + 7, cry + 16)} ${ellipseD(px(0).x * 0.62, 0.18 * hh, W * 0.66 * (0.62 + 0.38 * c),
        0.62 * hh)}`} fill={sh(tame(hexOr(p.shirt, '#3a4660')), 0.15)} fillRule="evenodd" stroke={ink} strokeWidth={LWH} />}
      {!sideFront && hairStyle !== 'long' && ear(earXn, 1)}
      {eye(-eyeU)}{eye(eyeU)}
      {noseMark()}
      {mouthMark()}
      {(face.age === 'smile' || face.age === 'wrinkles') && <path d={`M${n1(xm - mw / 2 - 3.5)} ${n1(ym - 7)} ` +
        `Q${n1(xm - mw / 2 - 5)} ${n1(ym - 1)} ${n1(xm - mw / 2 - 2.5)} ${n1(ym + 3)}`} stroke={ink} strokeWidth={1.1} fill="none"
        opacity={0.5} strokeLinecap="round" />}
      {face.glasses !== 'none' && (() => {
        const lens = (u0: number) => {
          const q = px(u0 * 0.97);
          if (q.vis < 0.12) return null;
          const wf = 0.55 + 0.45 * q.vis;
          return face.glasses === 'round'
            ? <ellipse key={u0} cx={q.x} cy={eyeY} rx={6.4 * wf} ry={6.4} fill={paper} fillOpacity={0.15} stroke={ink} strokeWidth={LWF} />
            : <rect key={u0} x={q.x - 7 * wf} y={eyeY - 5} width={14 * wf} height={10} rx={2.5} fill={paper} fillOpacity={0.15}
              stroke={ink} strokeWidth={LWF} />;
        };
        const qn = px(-eyeU * 0.97), qf = px(eyeU * 0.97);
        const wn = 0.55 + 0.45 * qn.vis;
        return <g>
          {lens(-eyeU)}{lens(eyeU)}
          {qf.vis >= 0.12 && <path d={`M${n1(qn.x + 6.4 * wn)} ${n1(eyeY - 1)} Q${n1((qn.x + qf.x) / 2)} ${n1(eyeY - 3)} ` +
            `${n1(qf.x - 6.4 * (0.55 + 0.45 * qf.vis))} ${n1(eyeY - 1)}`} stroke={ink} strokeWidth={LWF} fill="none" />}
          {s > 0.15 && <path d={`M${n1(qn.x - 6.4 * wn)} ${n1(eyeY - 1)} L${n1(earXn + 1)} ${n1(earY - 3)}`} stroke={ink}
            strokeWidth={LWF} />}
        </g>;
      })()}
      {hatShape()}
    </g>
  );

  // long hair falls behind the neck and shoulders
  const longHair = hairStyle === 'long' && !hooded ? smooth(([[-crx - 6 - 8 * s, -0.3 * hh], [-W - 8 - 10 * s, 0.8 * hh],
    [-W - 4 - 12 * s, 1.9 * hh], [-W * 0.2 - 14 * s, 2.2 * hh], [W * (1 - s) + 4, 1.9 * hh], [W * (1 - 0.6 * s) + 6, 0.8 * hh],
    [W * (1 - 0.3 * s) + 4, -0.3 * hh], [ccx, -hh - 4]] as P[]).map(([u, v]) => [u + headX, v + headY] as P)) : null;

  // ---------------------------------------------------------------- the outfit, drawn inside the torso
  const outfit = () => {
    const plk = sh(shirt, 0.35);
    const vPanels = (col: string) => <>
      <path d={`M${n1(-swp - 12)} ${n1(shTop)} L${n1(fcx - 10)} ${n1(shTop)} L${n1(fcx - 8)} ${n1(hemY + 4)} L${n1(-hipW - 8)} ${n1(hemY + 4)} Z ` +
        `M${n1(swp + 12)} ${n1(shTop)} L${n1(fcx + 10)} ${n1(shTop)} L${n1(fcx + 8)} ${n1(hemY + 4)} L${n1(hipW + 8)} ${n1(hemY + 4)} Z`}
        fill={col} />
      {[SY + 58, waistY + 14].map((yy) => <rect key={yy} x={-swp - 14} y={yy} width={swp * 2 + 28} height={7} fill={trim} />)}
      <path d={`M${n1(fcx)} ${n1(shTop + 10)} L${n1(fcx)} ${n1(hemY)}`} stroke={shirt} strokeWidth={14} />
    </>;
    const collar = <path d={`M${n1(collarX - nw - 5)} ${n1(shTop - 3)} L${n1(collarX - 2)} ${n1(shTop + 14)} L${n1(collarX - nw)} ${n1(shTop + 16)} Z ` +
      `M${n1(collarX + nw + 5)} ${n1(shTop - 3)} L${n1(collarX + 2)} ${n1(shTop + 14)} L${n1(collarX + nw)} ${n1(shTop + 16)} Z`}
      fill={mix(shirt, paper, 0.12)} stroke={ink} strokeWidth={LW * 0.6} strokeLinejoin="round" />;
    const vneck = (col: string, depth: number) => <path d={`M${n1(collarX - nw - 3)} ${n1(shTop - 2)} L${n1(collarX + nw + 3)} ${n1(shTop - 2)} ` +
      `L${n1(collarX + 1)} ${n1(shTop + depth)} Z`} fill={col} stroke={ink} strokeWidth={LW * 0.6} strokeLinejoin="round" />;
    switch (top) {
      case 'snap': return <>
        <path d={`M${n1(-swp - 6)} ${n1(SY + 12)} Q${n1(fcx)} ${n1(SY + 26)} ${n1(swp + 6)} ${n1(SY + 12)}`} stroke={ink} strokeWidth={1.3}
          fill="none" opacity={0.55} />
        <path d={`M${n1(fcx)} ${n1(shTop + 8)} L${n1(fcx - 1)} ${n1(hemY)}`} stroke={plk} strokeWidth={2} />
        {[0, 1, 2, 3].map((i) => <circle key={i} cx={fcx - i * 0.3} cy={shTop + 26 + i * ((hemY - shTop - 40) / 3)} r={2.4}
          fill={mix(paper, shirt, 0.15)} stroke={ink} strokeWidth={1} />)}
        {collar}
      </>;
      case 'polo': return <>
        <path d={`M${n1(fcx)} ${n1(shTop + 6)} L${n1(fcx)} ${n1(shTop + 40)}`} stroke={plk} strokeWidth={2} />
        {[0, 1].map((i) => <circle key={i} cx={fcx} cy={shTop + 18 + i * 14} r={1.8} fill={mix(paper, shirt, 0.2)} />)}
        <rect x={fcx - 30 * c - 8} y={SY + 34} width={13} height={17} rx={2} fill={mix(paper, '#ffffff', 0.4)} stroke={ink} strokeWidth={1} />
        <rect x={fcx - 30 * c - 8} y={SY + 34} width={13} height={5} rx={1} fill={trim} />
        {collar}
      </>;
      case 'jacket': return <>
        <path d={`M${n1(fcx)} ${n1(shTop + 4)} L${n1(fcx - 1)} ${n1(hemY)}`} stroke={ink} strokeWidth={1.6} />
        <path d={`M${n1(fcx - 30 * c - 14)} ${n1(waistY + 6)} l14 -3 M${n1(fcx + 18 * c + 2)} ${n1(waistY + 3)} l12 3`} stroke={ink}
          strokeWidth={1.3} opacity={0.6} />
        <path d={`M${n1(collarX - nw - 6)} ${n1(shTop - 4)} Q${n1(collarX)} ${n1(shTop + 12)} ${n1(collarX + nw + 6)} ${n1(shTop - 4)}`}
          stroke={plk} strokeWidth={6} fill="none" />
      </>;
      case 'vest': return vPanels(tame('#e07b2a'));
      case 'hivis': return vPanels(tame('#c9d94a'));
      case 'coveralls': return <>
        <path d={`M${n1(fcx)} ${n1(shTop + 4)} L${n1(fcx - 1)} ${n1(hemY)}`} stroke={ink} strokeWidth={1.5} />
        {[SY + 58, waistY + 16].map((yy) => <rect key={yy} x={-swp - 14} y={yy} width={swp * 2 + 28} height={7} fill={trim} />)}
        {collar}
      </>;
      case 'linefr': return <>
        <path d={`M${n1(-swp * 0.55)} ${n1(shTop)} L${n1(fcx + 14)} ${n1(waistY)} M${n1(swp * 0.55)} ${n1(shTop)} L${n1(fcx - 14)} ${n1(waistY)}`}
          stroke={trim} strokeWidth={6} strokeLinecap="round" />
        <rect x={-hipW - 4} y={waistY + 2} width={hipW * 2 + 8} height={12} rx={3} fill={trim} stroke={ink} strokeWidth={1.2} />
        <circle cx={fcx} cy={waistY + 8} r={5} fill="none" stroke={mix(paper, ink, 0.3)} strokeWidth={2.4} />
        {collar}
      </>;
      case 'scrubs': return <>
        {vneck(skin, 24)}
        <path d={`M${n1(fcx - 28 * c - 10)} ${n1(SY + 34)} l16 0`} stroke={ink} strokeWidth={1.2} opacity={0.55} />
      </>;
      case 'blazer': case 'suit': case 'labcoat': {
        const inner = top === 'labcoat' ? tame(hexOr(p.trim, '#7d8fa3')) : trim;
        const depth = top === 'labcoat' ? 44 : 60;
        return <>
          {vneck(inner, depth)}
          {top === 'suit' && <path d={`M${n1(collarX)} ${n1(shTop + 2)} L${n1(collarX - 4)} ${n1(shTop + 12)} L${n1(collarX + 1)} ` +
            `${n1(shTop + depth - 4)} L${n1(collarX + 5)} ${n1(shTop + 12)} Z`} fill={tame('#8c2f2f')} stroke={ink} strokeWidth={1} />}
          <path d={`M${n1(collarX - nw - 3)} ${n1(shTop - 2)} L${n1(collarX - nw - 12)} ${n1(shTop + 26)} L${n1(collarX + 1)} ${n1(shTop + depth)} ` +
            `M${n1(collarX + nw + 3)} ${n1(shTop - 2)} L${n1(collarX + nw + 12)} ${n1(shTop + 26)} L${n1(collarX + 1)} ${n1(shTop + depth)}`}
            stroke={ink} strokeWidth={1.4} fill="none" strokeLinejoin="round" />
          <path d={`M${n1(collarX + 1)} ${n1(shTop + depth)} L${n1(fcx)} ${n1(hemY)}`} stroke={ink} strokeWidth={1.3} />
          {top !== 'labcoat' && [0, 1].map((i) => <circle key={i} cx={fcx + 3} cy={shTop + depth + 12 + i * 22} r={2} fill={plk} />)}
          {top === 'labcoat' && <path d={`M${n1(fcx - 30 * c - 12)} ${n1(SY + 40)} l16 0`} stroke={ink} strokeWidth={1.2} opacity={0.6} />}
        </>;
      }
      case 'apron': return <path d={`M${n1(collarX - 10)} ${n1(shTop + 2)} L${n1(collarX - 15)} ${n1(SY + 22)} ` +
        `M${n1(collarX + 10)} ${n1(shTop + 2)} L${n1(collarX + 15)} ${n1(SY + 22)}`} stroke={trim} strokeWidth={4} />;
      default: // tee: a crew neck
        return <path d={`M${n1(collarX - nw - 4)} ${n1(shTop - 2)} Q${n1(collarX)} ${n1(shTop + 9)} ${n1(collarX + nw + 4)} ${n1(shTop - 2)}`}
          stroke={ink} strokeWidth={1.4} fill="none" />;
    }
  };

  // the coat skirt of a lab coat hangs over the legs
  const coatSkirt = top === 'labcoat' ? `M${n1(-waistW - 1)} ${n1(waistY)} L${n1(waistW + 1 + b.belly * s)} ${n1(waistY)} ` +
    `L${n1(hipW + 6)} ${n1(kneeY + 8)} Q${n1(fcx)} ${n1(kneeY + 11)} ${n1(-hipW - 5)} ${n1(kneeY + 8)} Z` : null;
  const pelvisD = smooth([[-waistW + 1, waistY], [waistW - 1 + b.belly * s * 0.5, waistY], [hipW, hipY + 2],
    [b.hip * 0.46 * c + b.thigh / 2, hipY + 26], [0, G.crotchY + 6], [-b.hip * 0.46 * c - b.thigh / 2, hipY + 26], [-hipW, hipY + 2]]);

  const neckD = `M${n1(nx - nw)} ${n1(G.chinY - 14)} L${n1(nx - nw - 1)} ${n1(shTop + 6)} L${n1(nx + nw + 1)} ${n1(shTop + 6)} ` +
    `L${n1(nx + nw)} ${n1(G.chinY - 14)} Z`;
  const holdAt = {x: ((L.wx + R.wx) / 2) * dir, y: Math.min(L.wy, R.wy) - 10 + bob * 0.5};
  const farFront = FAR_ARM_FRONT.has(pose);
  const shadeCx = sd * (chestW * 1.3), shadeCy = (shTop + hemY) / 2;
  const mirror = `scale(${dir} 1)`;

  return (
    <g transform={`translate(${x} ${y}) scale(${scale})`}>
      <defs>
        {/* shade clip: the far half of every form, in head space for the head (the body uses its own) */}
        <clipPath id={`${uid}-shade`}><ellipse cx={sd * W * 1.45} cy={-0.1 * hh} rx={W * 0.72 + 4} ry={hh * 1.6} /></clipPath>
        <clipPath id={`${uid}-bshade`}><ellipse cx={shadeCx} cy={shadeCy} rx={chestW * 0.85} ry={(hemY - shTop) * 0.9} /></clipPath>
        <clipPath id={`${uid}-head`}><path d={craniumD} /><path d={jawD} /></clipPath>
        <clipPath id={`${uid}-torso`}><path d={torsoD} /></clipPath>
        <clipPath id={`${uid}-neck`}><path d={neckD} /></clipPath>
        <clipPath id={`${uid}-crown`}><path d={crownClip} /></clipPath>
        {hairD && <clipPath id={`${uid}-hair`}><path d={hairD} /></clipPath>}
      </defs>
      {/* contact shadow, flat */}
      <ellipse cx={0} cy={3} rx={b.hip + 34} ry={9} fill={shadeTo} opacity={0.24} />
      <g transform={act ? `translate(${take.shiftX.toFixed(2)} 0) rotate(${take.lean.toFixed(3)}) scale(${take.sx.toFixed(4)} ${take.sy.toFixed(4)})` : undefined}>
        <g transform={mirror}>
          <g transform={upperT}>
            {longHair && <>
              <path d={longHair} fill={hairColor} stroke={ink} strokeWidth={LWH} strokeLinejoin="round" />
            </>}
          </g>
          {leg(1, false)}{leg(-1, true)}
          {!farFront && <g transform={upperT}>{arm(R, false, 1)}</g>}
          <path d={pelvisD} fill={pants} stroke={ink} strokeWidth={LW} strokeLinejoin="round" />
          <g transform={upperT}>
            <path d={neckD} fill={skin} stroke={ink} strokeWidth={LW} strokeLinejoin="round" />
            <g clipPath={`url(#${uid}-neck)`}>
              <ellipse cx={headX + 0.3 * s * W} cy={G.chinY - 2 + bob * 0.5} rx={16} ry={10} fill={skinS} />
            </g>
            <path d={torsoD} fill={shirt} stroke={ink} strokeWidth={LW} strokeLinejoin="round" />
            <g clipPath={`url(#${uid}-torso)`}>
              <path d={torsoD} fill={sh(shirt, 0.24)} clipPath={`url(#${uid}-bshade)`} />
              {outfit()}
            </g>
            <path d={torsoD} fill="none" stroke={ink} strokeWidth={LW} strokeLinejoin="round" />
            {coatSkirt && <>
              <path d={coatSkirt} fill={shirt} stroke={ink} strokeWidth={LW} strokeLinejoin="round" />
              <path d={`M${n1(fcx)} ${n1(waistY + 4)} L${n1(fcx + 2)} ${n1(kneeY + 9)}`} stroke={ink} strokeWidth={1.4} />
            </>}
            {top === 'apron' && (() => {
              const k3 = 0.6 + 0.4 * c;
              return <>
                <path d={`M${n1(fcx - 21 * k3)} ${n1(SY + 18)} L${n1(fcx + 21 * k3)} ${n1(SY + 18)} L${n1(fcx + 24 * k3)} ${n1(waistY)} ` +
                  `L${n1(fcx + 31 * k3)} ${n1(hemY + 56)} L${n1(fcx - 31 * k3)} ${n1(hemY + 56)} L${n1(fcx - 24 * k3)} ${n1(waistY)} Z`}
                  fill={trim} stroke={ink} strokeWidth={LW * 0.7} strokeLinejoin="round" />
                <path d={`M${n1(fcx - 15 * k3)} ${n1(hipY + 4)} l${n1(30 * k3)} 0`} stroke={ink} strokeWidth={1.1} opacity={0.5} />
              </>;
            })()}
            {head}
          </g>
        </g>
        {holding && (pose === 'hold' || pose === 'reach') && <g transform={`translate(${n1(holdAt.x)} ${n1(holdAt.y)})`}>{holding}</g>}
        <g transform={mirror}>
          <g transform={upperT}>
            {farFront && arm(R, true, 1)}
            {arm(L, true, -1)}
          </g>
        </g>
      </g>
    </g>
  );
};
