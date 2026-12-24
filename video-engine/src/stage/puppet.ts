import landmarksJson from './landmarks.json';
import type {DrawCall, Tex} from './gl';

/**
 * A PERSON ON THE STAGE IS A WHOLE PAINTING (December 24th, 2026).
 *
 * The owner, December 24th, 2026: "their eyes pop out of place, their face gets distorted, their body
 * becomes misshaped ... I had somebody comment and ask if the AI was possessed."
 *
 * WHAT WAS HERE. A mesh stretched over one flat painting: a head turned in false depth, arms bent by
 * skinning the jacket along with them, eyelids and irises slid across the eye, and the mouth, brows and
 * eyes of the person's other paintings laid over this one. A flat painting holds no other side of a face
 * and nothing behind an arm, so every one of those moves had to stretch or smear painted skin. December
 * 17th's repair kept the mesh from folding over and its test passed, and the December 24th film still
 * shipped a split lip, eyes that did not match, blinks smeared to black and a jacket pulled out like
 * dough. Unfolded is not undistorted. The method was the defect, so it is gone, not tuned.
 *
 * WHAT IS HERE. One rule: a painting is only ever moved, turned and scaled AS A WHOLE, by the same
 * amount in both directions. No point of a person moves relative to any other point of them, so a face
 * is exactly the face that was painted, in every frame. A person changes expression or gesture by
 * changing to another of their finished paintings on the word (coverage.ts paintingAt), never by a blend:
 * two faces dissolved together is a doubled face. tests/face_integrity.mjs holds this.
 *
 * Do not bring back a mesh, a warp, a borrowed mouth, a drawn-over blink or a bent arm on a painting.
 */

type PieceRec = {w: number; h: number; kind: 'pose' | 'face'; char: string; bbox: number[];
  pose: Record<string, [number, number, number]>; face: number[][] | null; yaw?: number};
const LM = landmarksJson as unknown as {pieces: Record<string, PieceRec>};

export const EXPRESSIONS = ['neutral', 'talking', 'smile', 'surprised', 'worried'] as const;
export type Expr = typeof EXPRESSIONS[number];

/** How a whole painting is carried this frame. */
export type Controls = {
  /** degrees turned about the feet (or the cut edge of a bust) */
  lean: number;
  /** raised by this share of the painting's height */
  lift: number;
  /** size, the same across and down, grown from the feet */
  scale: number;
};

export const restControls = (): Controls => ({lean: 0, lift: 0, scale: 1});

export const hasPiece = (id: string) => !!LM.pieces[id];

const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
  150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];

export type Rig = {
  id: string; char: string; kind: 'pose' | 'face'; W: number; H: number; src: string;
  /** the face's landmarks in the painting's pixels, for framing and labels only: nothing is moved by them */
  face: Float32Array | null;
  faceW: number;
  /** a body painting cut off above the feet: it cannot stand on a floor in frame */
  cropped: boolean;
  top: number; bottom: number; feet: [number, number]; nose: [number, number]; yaw: number;
  /** the painted wrists, the frame's left one first, for a prop held in a hand */
  wrists: [number, number][];
};

const rigs = new Map<string, Rig>();

export const buildRig = (id: string): Rig => {
  const have = rigs.get(id);
  if (have) return have;
  const rec = LM.pieces[id];
  if (!rec) throw new Error(`stage: "${id}" has no landmarks. Run scripts/rig_landmarks.py --build.`);
  const W = rec.w, H = rec.h;
  let face: Float32Array | null = null;
  if (rec.face) {
    face = new Float32Array(rec.face.length * 3);
    for (let i = 0; i < rec.face.length; i++) { face[i * 3] = rec.face[i][0] * W; face[i * 3 + 1] = rec.face[i][1] * H; }
  }
  const F = (i: number): [number, number] => face ? [face[i * 3], face[i * 3 + 1]] : [0, 0];
  const wrists = ['wrist_l', 'wrist_r'].map((k) => rec.pose?.[k]).filter((j) => j && j[2] > 0.3)
    .map((j) => [j[0] * W, j[1] * H] as [number, number]).sort((a, b) => a[0] - b[0]);
  const bb = rec.bbox;
  const rig: Rig = {
    id, char: rec.char, kind: rec.kind, W, H, src: `library/${id}.png`, face,
    faceW: face ? Math.hypot(F(454)[0] - F(234)[0], F(454)[1] - F(234)[1]) : W * 0.2,
    cropped: rec.kind === 'pose' && Math.max(rec.pose?.ankle_l?.[2] ?? 0, rec.pose?.ankle_r?.[2] ?? 0) < 0.5,
    top: bb[1] * H, bottom: bb[3] * H, feet: [((bb[0] + bb[2]) / 2) * W, bb[3] * H],
    nose: face ? F(1) : [W / 2, H * 0.1], yaw: rec.yaw ?? 0, wrists,
  };
  rigs.set(id, rig);
  return rig;
};

const rad = Math.PI / 180;

/** Where a point of the painting is this frame, in the painting's pixels: one turn, one scale and one
 * lift about the feet, the same for every point. */
export const carry = (rig: Rig, c: Controls, x: number, y: number): [number, number] => {
  const [fx, fy] = rig.feet;
  const t = c.lean * rad, k = c.scale;
  const dx = (x - fx) * k, dy = (y - fy) * k;
  return [fx + dx * Math.cos(t) - dy * Math.sin(t), fy + dx * Math.sin(t) + dy * Math.cos(t) - c.lift * rig.H];
};

export type Placement = (x: number, y: number) => [number, number];

/** This frame's draw call for one person: their whole painting on one rectangle. */
export const drawPuppet = (rig: Rig, c: Controls, place: Placement, tex: (src: string) => Tex | null,
  look: {tint: [number, number, number]; wrap: [number, number, number, number]; blur: number; opacity?: number}): DrawCall[] => {
  const base = tex(rig.src);
  if (!base) return [];
  const pos = new Float32Array(8);
  [[0, 0], [rig.W, 0], [rig.W, rig.H], [0, rig.H]].forEach(([x, y], i) => {
    const s = place(...carry(rig, c, x, y));
    pos[i * 2] = s[0]; pos[i * 2 + 1] = s[1];
  });
  return [{tex: base, pos, uv: new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), alpha: new Float32Array([1, 1, 1, 1]),
    index: new Uint32Array([0, 1, 2, 0, 2, 3]), tint: look.tint, wrap: look.wrap, blur: look.blur, opacity: look.opacity}];
};

type Box = {x0: number; y0: number; x1: number; y1: number};

/**
 * The head's box this frame, in the piece's pixels (December 17th, 2026), for keeping type off a person:
 * `face` is the landmark oval (brow to chin, cheek to cheek) and `head` adds the hair, from the
 * painting's top edge over the head down to the chin, a third of a face wider on each side for hair, a
 * headwrap or a hat.
 */
export const headBox = (rig: Rig, c: Controls): {head: Box; face: Box} => {
  const at = (x: number, y: number) => carry(rig, c, x, y);
  if (!rig.face) {
    const [nx, ny] = at(rig.nose[0], rig.nose[1]);
    const r = rig.faceW > 0 ? rig.faceW / 2 : rig.W * 0.08;
    const face = {x0: nx - r, x1: nx + r, y0: ny - r * 1.2, y1: ny + r * 1.1};
    return {face, head: {x0: face.x0 - r * 0.66, x1: face.x1 + r * 0.66, y0: Math.min(face.y0 - r * 0.6, at(rig.nose[0], rig.top)[1]), y1: face.y1}};
  }
  const f = rig.face;
  const pts = OVAL.map((i) => at(f[i * 3], f[i * 3 + 1]));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const face = {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
  const w = face.x1 - face.x0;
  const top = at(f[152 * 3], rig.top)[1];
  // a body painting's top edge may be a raised hand, not the hair: the hair (a wrap, a puff) sits within
  // about a face's height above the brow
  const hair = rig.kind === 'face' ? top : Math.max(top, face.y0 - (face.y1 - face.y0) * 1.1);
  return {face, head: {x0: face.x0 - w / 3, x1: face.x1 + w / 3, y0: Math.min(face.y0, hair), y1: face.y1}};
};

/** Where the painted hand on the frame's left or right is this frame, for a prop held in it. */
export const handOf = (rig: Rig, c: Controls, side: 'left' | 'right'): [number, number] => {
  const w = side === 'left' ? rig.wrists[0] : rig.wrists[rig.wrists.length - 1];
  return w ? carry(rig, c, w[0], w[1]) : [rig.W / 2, rig.H * 0.55];
};
