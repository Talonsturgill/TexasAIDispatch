import landmarksJson from './landmarks.json';
import type {DrawCall, Tex} from './gl';

/**
 * THE PUPPET (December 9th, 2026). One painted library piece, cut into a rig in code.
 *
 * The owner, December 9th, 2026: "Our moat is the coding ability. It's the taste. It's the agency. It's
 * the design." The library paints each Texan once (five body poses, five faces). A puppet turns one of
 * those paintings into a character that acts, with nothing new painted:
 *
 *  - a mesh over the whole picture, skinned to bones: the chest breathes, the head turns, nods and tilts
 *    on its neck, each arm bends at the shoulder and the elbow (MediaPipe Pose found the joints);
 *  - the face as its own fine mesh (MediaPipe Face Mesh, 478 points with depth), so the head turns in
 *    three dimensions: the nose travels further than the cheeks, the far cheek narrows;
 *  - eyelids that close over the painted eye (the lid's own skin and lashes slide down), eyes whose
 *    pictures slide inside their openings to look somewhere;
 *  - the same person's other paintings used as morph targets: the talking face's open mouth, the
 *    surprised face's round mouth, the worried face's brows. Their shapes are fitted onto this face
 *    point for point and their pixels are blended in, graded to this painting's skin, so the mouth opens
 *    and shuts on the voice's syllables and an expression changes as a move, not a cut.
 *
 * scripts/rig_landmarks.py measured the points once (video-engine/src/stage/landmarks.json). Every
 * frame is a pure function of the controls (perform.ts) passed in.
 */

type PieceRec = {w: number; h: number; kind: 'pose' | 'face'; char: string; bbox: number[];
  pose: Record<string, [number, number, number]>; face: number[][] | null; yaw?: number; skin?: number[];
  skin_mouth?: number[]};
const LM = landmarksJson as unknown as {triangles: number[][]; pieces: Record<string, PieceRec>};

export const EXPRESSIONS = ['neutral', 'talking', 'smile', 'surprised', 'worried'] as const;
export type Expr = typeof EXPRESSIONS[number];

export type Controls = {
  head: {yaw: number; pitch: number; roll: number};
  gaze: [number, number];
  blink: number;
  exprA: Expr; exprB: Expr; exprMix: number;
  /** mouth open 0..1 and how round 0..1 */
  open: number; round: number;
  breath: number;
  /** degrees raise at the shoulder and the elbow, the arm on the frame's left and on its right */
  armL: [number, number]; armR: [number, number];
  /** whole-body lean (degrees) and lift (fraction of height) */
  lean: number; lift: number;
  /** how much of the face's own motion (expression, mouth, lids) plays, 0..1; the face governor sets it */
  faceScale?: number;
};

export const restControls = (): Controls => ({head: {yaw: 0, pitch: 0, roll: 0}, gaze: [0, 0], blink: 0,
  exprA: 'neutral', exprB: 'neutral', exprMix: 0, open: 0, round: 0, breath: 0, armL: [0, 0], armR: [0, 0], lean: 0, lift: 0});

export const pieceRec = (id: string): PieceRec | undefined => LM.pieces[id];
export const hasPiece = (id: string) => !!LM.pieces[id];

const OVAL = [10, 338, 297, 332, 284, 251, 389, 356, 454, 323, 361, 288, 397, 365, 379, 378, 400, 377, 152, 148, 176, 149,
  150, 136, 172, 58, 132, 93, 234, 127, 162, 21, 54, 103, 67, 109];
const STABLE = [33, 133, 263, 362, 168, 6, 197, 195, 5, 4, 1, 234, 454, 10, 151, 9, 8, 127, 356];
const EYE_U = [[33, 246, 161, 160, 159, 158, 157, 173, 133], [263, 466, 388, 387, 386, 385, 384, 398, 362]];
const EYE_L = [[33, 7, 163, 144, 145, 153, 154, 155, 133], [263, 249, 390, 373, 374, 380, 381, 382, 362]];
const RING1_U = [[247, 30, 29, 27, 28, 56, 190], [467, 260, 259, 257, 258, 286, 414]];
const RING2_U = [[113, 225, 224, 223, 222, 221, 189], [342, 445, 444, 443, 442, 441, 413]];
const IRIS = [[468, 469, 470, 471, 472], [473, 474, 475, 476, 477]];
const MOUTH_U = [78, 191, 80, 81, 82, 13, 312, 311, 310, 415, 308];
const MOUTH_L = [78, 95, 88, 178, 87, 14, 317, 402, 318, 324, 308];

const sstep = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};

/** Least-squares affine map taking points `src` onto `dst` (2x3, row major). */
const fitAffine = (src: number[][], dst: number[][]): number[] => {
  // normal equations for [a b c; d e f]
  let sxx = 0, sxy = 0, sx = 0, syy = 0, sy = 0, n = 0;
  let bx0 = 0, bx1 = 0, bx2 = 0, by0 = 0, by1 = 0, by2 = 0;
  for (let i = 0; i < src.length; i++) {
    const [x, y] = src[i], [u, v] = dst[i];
    sxx += x * x; sxy += x * y; sx += x; syy += y * y; sy += y; n += 1;
    bx0 += x * u; bx1 += y * u; bx2 += u; by0 += x * v; by1 += y * v; by2 += v;
  }
  const M = [[sxx, sxy, sx], [sxy, syy, sy], [sx, sy, n]];
  const solve = (b: number[]) => {
    const m = M.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < 3; c++) {
      let p = c;
      for (let r = c + 1; r < 3; r++) if (Math.abs(m[r][c]) > Math.abs(m[p][c])) p = r;
      [m[c], m[p]] = [m[p], m[c]];
      for (let r = 0; r < 3; r++) {
        if (r === c) continue;
        const f = m[r][c] / (m[c][c] || 1e-9);
        for (let k = c; k < 4; k++) m[r][k] -= f * m[c][k];
      }
    }
    return [m[0][3] / (m[0][0] || 1e-9), m[1][3] / (m[1][1] || 1e-9), m[2][3] / (m[2][2] || 1e-9)];
  };
  const [a, b, c] = solve([bx0, bx1, bx2]);
  const [d, e, f] = solve([by0, by1, by2]);
  return [a, b, c, d, e, f];
};

type Bone = {px: number; py: number};

export type Rig = {
  id: string; char: string; kind: 'pose' | 'face'; W: number; H: number; src: string;
  face: Float32Array | null;        // 478 x 3, px (z toward the viewer)
  grid: {pos: Float32Array; uv: Float32Array; index: Uint32Array; n: number;
    wHead: Float32Array; z: Float32Array; armUp: Float32Array[]; armLo: Float32Array[];
    exprIdx: Int32Array; exprW: Float32Array};
  jaw: Float32Array;
  faceDraw: {index: Uint32Array; skin: Uint32Array; mouth: Uint32Array; n: number; kind: Float32Array; map: Int32Array; map2: Int32Array; rim: Float32Array; mouthMask: Float32Array;
    wHead: Float32Array; z: Float32Array; armUp: Float32Array[]; armLo: Float32Array[]};
  pivot: [number, number, number]; faceW: number; faceH: number;
  /** the head's depth at a point of the piece, where that point is this frame (a smooth field: a feature
   * the expression moves takes the depth of where it went, so a squeezed triangle cannot turn steep) */
  depthAt: (x: number, y: number) => number;
  arms: {shoulder: Bone; elbow: Bone; wrist: Bone; side: 1 | -1;
    /** the painting holds this arm down at the side (a raised or bent one gestures smaller) */
    hanging: boolean}[];   // [frame-left arm, frame-right arm]
  /** a body painting cut off above the feet: it cannot stand on a floor in frame */
  cropped: boolean;
  top: number; bottom: number; feet: [number, number]; nose: [number, number]; yaw: number; skin: [number, number, number];
  /** each expression's face shape fitted onto this face, px x 2, and its picture */
  targets: Partial<Record<Expr, {shape: Float32Array; src: string; gain: [number, number, number];
    gainMouth: [number, number, number]; uvs: Float32Array;
    /** the eye's width in this painting's texture coordinates, across and down */
    eyeUV: [number, number];
    /** the face triangles this painting can lend without a fold, with and without the mouth's inside */
    index: Uint32Array; skinIndex: Uint32Array;
    /** how far the borrowed picture must be stretched to sit on this face (p90 of each triangle's
     * long-over-short axis), over the skin and over the mouth */
    stretch: number; stretchMouth: number}>>;
  base: Expr;
};

const rigs = new Map<string, Rig>();

const fileOf = (id: string) => `library/${id}.png`;
/** the inside of a mouth: a flat dark red (stage/StageShot draws it as a texture of its own) */
export const CAVITY = 'stage:cavity';

const pointInTri = (p: [number, number], a: number[], b: number[], c: number[]) => {
  const v0x = c[0] - a[0], v0y = c[1] - a[1], v1x = b[0] - a[0], v1y = b[1] - a[1], v2x = p[0] - a[0], v2y = p[1] - a[1];
  const d00 = v0x * v0x + v0y * v0y, d01 = v0x * v1x + v0y * v1y, d11 = v1x * v1x + v1y * v1y;
  const d20 = v2x * v0x + v2y * v0y, d21 = v2x * v1x + v2y * v1y;
  const den = d00 * d11 - d01 * d01;
  if (Math.abs(den) < 1e-9) return null;
  const v = (d11 * d20 - d01 * d21) / den, w = (d00 * d21 - d01 * d20) / den, u = 1 - v - w;
  return u >= -1e-4 && v >= -1e-4 && w >= -1e-4 ? [u, w, v] : null;   // weights for a, b, c
};

const segDist = (p: [number, number], a: Bone, b: Bone) => {
  const dx = b.px - a.px, dy = b.py - a.py;
  const t = Math.max(0, Math.min(1, ((p[0] - a.px) * dx + (p[1] - a.py) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(p[0] - (a.px + t * dx), p[1] - (a.py + t * dy));
};

/** The depth dome's slope at the face's rim, and the nose's rise and spread (shares of the face's width).
 * The skin folds once tan(turn) passes 1 / (steepest slope), so these keep it whole to about 35 degrees. */
const DOME_SLOPE = 1.0, NOSE_RISE = 0.1, NOSE_SPREAD = 0.14;
/** A borrowed face is laid over this one only if it needs at most this much stretch: the same person's
 * close-ups borrow from each other at 1.3 to 3.5, a frontal close-up pasted on a turned body's face needs
 * 4 to 20 and lands its eyes and nose doubled. The mouth alone is small and only shows open, so it may
 * stretch further before its lips double. */
export const MAX_BORROW_STRETCH = 3.6, MAX_MOUTH_STRETCH = 5.0;

/** Long axis over short axis of the affine map taking triangle (a, b, c) onto (p, q, r). */
const triStretch = (a: number[], b: number[], c: number[], p: number[], q: number[], r: number[]) => {
  const e1 = [b[0] - a[0], b[1] - a[1]], e2 = [c[0] - a[0], c[1] - a[1]];
  const f1 = [q[0] - p[0], q[1] - p[1]], f2 = [r[0] - p[0], r[1] - p[1]];
  const det = e1[0] * e2[1] - e2[0] * e1[1];
  if (Math.abs(det) < 1e-9) return NaN;
  const i0 = e2[1] / det, i1 = -e2[0] / det, i2 = -e1[1] / det, i3 = e1[0] / det;
  const A = f1[0] * i0 + f2[0] * i2, B = f1[0] * i1 + f2[0] * i3, C = f1[1] * i0 + f2[1] * i2, D = f1[1] * i1 + f2[1] * i3;
  const s1 = A * A + B * B + C * C + D * D, s2 = Math.sqrt((A * A + B * B - C * C - D * D) ** 2 + 4 * (A * C + B * D) ** 2);
  return Math.sqrt((s1 + s2) / 2) / Math.max(1e-9, Math.sqrt(Math.max(0, (s1 - s2) / 2)));
};
const p90 = (v: number[]) => {
  if (!v.length) return 1;
  const s = [...v].sort((x, y) => x - y);
  return s[Math.floor(0.9 * (s.length - 1))];
};

export const buildRig = (id: string): Rig => {
  const have = rigs.get(id);
  if (have) return have;
  const rec = LM.pieces[id];
  if (!rec) throw new Error(`stage: "${id}" has no landmarks. Run scripts/rig_landmarks.py --build.`);
  const W = rec.w, H = rec.h;
  const face = rec.face ? new Float32Array(rec.face.length * 3) : null;
  if (rec.face && face) {
    let zOval = 0;
    for (const i of OVAL) zOval += rec.face[i][2];
    zOval /= OVAL.length;
    rec.face.forEach((p, i) => { face[i * 3] = p[0] * W; face[i * 3 + 1] = p[1] * H; face[i * 3 + 2] = -(p[2] - zOval) * W; });
  }
  const F = (i: number): [number, number] => face ? [face[i * 3], face[i * 3 + 1]] : [0, 0];
  const faceW = face ? Math.hypot(F(454)[0] - F(234)[0], F(454)[1] - F(234)[1]) : W * 0.2;
  const faceH = face ? Math.hypot(F(152)[0] - F(10)[0], F(152)[1] - F(10)[1]) : H * 0.1;
  const chin = F(152);
  const headC = face ? OVAL.reduce((a, i) => [a[0] + F(i)[0] / OVAL.length, a[1] + F(i)[1] / OVAL.length], [0, 0]) : [W / 2, H * 0.1];
  const pivot: [number, number, number] = [chin[0], chin[1] + 0.4 * faceH, -0.55 * faceW];
  // the depth the head turns about. The detector's own depth runs nearly edge-on at the cheeks, the jaw
  // and the nostrils' sides, so even a few degrees of turn folded those triangles over and tore the face
  // (Dec 17: a sliced cheek and a doubled eye). A smooth dome over the face's outline with a soft nose
  // has a bounded slope, so the turn never folds the skin inside the range a performer uses.
  const zAt = (() => {
    if (!face) return (_p: [number, number]) => 0;
    const xs = OVAL.map((i) => F(i)[0]), ys = OVAL.map((i) => F(i)[1]);
    const cx = (Math.min(...xs) + Math.max(...xs)) / 2, cy = (Math.min(...ys) + Math.max(...ys)) / 2;
    const ax = Math.max(1, (Math.max(...xs) - Math.min(...xs)) / 2), ay = Math.max(1, (Math.max(...ys) - Math.min(...ys)) / 2);
    const D = 0.5 * DOME_SLOPE * Math.min(ax, ay);            // the dome's slope at its rim is DOME_SLOPE
    const nz = F(1), nA = NOSE_RISE * faceW, nS = NOSE_SPREAD * faceW;
    return (p: [number, number]) => {
      const u = (p[0] - cx) / ax, v = (p[1] - cy) / ay;
      const dn = ((p[0] - nz[0]) ** 2 + (p[1] - nz[1]) ** 2) / (nS * nS);
      return D * Math.max(0, 1 - u * u - v * v) + nA * Math.exp(-dn / 2);
    };
  })();

  const J = (n: string): Bone | null => {
    const j = rec.pose?.[n];
    return j && j[2] > 0.3 ? {px: j[0] * W, py: j[1] * H} : null;
  };
  // arms only on full bodies, where both joints are clearly found
  const arms: Rig['arms'] = [];
  if (rec.kind === 'pose') {
    const midX = ((J('shoulder_l')?.px ?? W / 2) + (J('shoulder_r')?.px ?? W / 2)) / 2;
    for (const s of ['l', 'r']) {
      const sh = J(`shoulder_${s}`), el = J(`elbow_${s}`), wr = J(`wrist_${s}`);
      if (sh && el && wr) {
        const upLen = Math.hypot(el.px - sh.px, el.py - sh.py);
        const hanging = el.py > sh.py + 0.6 * upLen && wr.py > el.py + 0.3 * upLen;
        arms.push({shoulder: sh, elbow: el, wrist: wr, side: el.px >= midX ? 1 : -1, hanging});
      }
    }
    arms.sort((a, b) => a.shoulder.px - b.shoulder.px);
  }
  const shoulderSpan = (() => {
    const a = J('shoulder_l'), b = J('shoulder_r');
    return a && b ? Math.abs(a.px - b.px) : W * 0.4;
  })();
  const armR = shoulderSpan * 0.24;

  // the triangles of the face, the eye openings and the mouth
  const tris: number[] = [];
  let mouthFrom = -1;
  if (face) for (const t of LM.triangles) tris.push(t[0], t[1], t[2]);
  const nBase = face ? 478 : 0;
  // face draw vertices: a face point, or the midpoint of two (the eyes' inner row). `kinds` carries which
  // eye a vertex belongs to and how much of the gaze slide it takes: 2e + w, w = 0 on the lids (they stay)
  // and 1 in the middle of the opening (the iris slides), 0 for skin.
  const map: number[] = [], map2: number[] = [];
  const kinds: number[] = [];
  for (let i = 0; i < nBase; i++) { map.push(i); map2.push(i); kinds.push(0); }
  if (face) {
    for (let e = 0; e < 2; e++) {
      const U = EYE_U[e], L = EYE_L[e], nU = U.length;
      const lid = new Map<number, number>();
      // the slide is the same up and down the opening (no shear across the iris) and tapers to the corners
      const wcol = (k: number) => Math.pow(Math.sin((Math.PI * k) / (nU - 1)), 1.5);
      const v = (i: number, k: number) => {
        if (!lid.has(i)) { lid.set(i, map.length); map.push(i); map2.push(i); kinds.push(2 * e + 0.999 * wcol(k)); }
        return lid.get(i)!;
      };
      const mid: number[] = [v(U[0], 0)];
      for (let k = 1; k < nU - 1; k++) { mid.push(map.length); map.push(U[k]); map2.push(L[k]); kinds.push(2 * e + 0.999 * wcol(k)); }
      mid.push(v(U[nU - 1], nU - 1));
      for (const row of [U, L]) {
        for (let k = 0; k < nU - 1; k++) {
          const a = v(row[k], k), b = v(row[k + 1], k + 1), c = mid[k + 1], d = mid[k];
          if (b !== c) tris.push(a, b, c);
          if (a !== d && c !== d) tris.push(a, c, d);
        }
      }
    }
    mouthFrom = tris.length;
    for (let k = 0; k < MOUTH_U.length - 1; k++) {
      tris.push(MOUTH_U[k], MOUTH_U[k + 1], MOUTH_L[k + 1]);
      tris.push(MOUTH_U[k], MOUTH_L[k + 1], MOUTH_L[k]);
    }
  }
  const fn = map.length;
  // a soft rim, so the face pass melts into the painting under it; and the mouth's own region
  const rim = new Float32Array(fn), mouthMask = new Float32Array(fn);
  const mouthC = face ? [(F(61)[0] + F(291)[0]) / 2, (F(13)[1] + F(14)[1]) / 2] : [0, 0];
  const mouthW = face ? Math.hypot(F(291)[0] - F(61)[0], F(291)[1] - F(61)[1]) : 1;
  // the mouth's reach: a little up toward the nose, well down over the chin (the jaw drops)
  const jawR = (p: [number, number]) => {
    const dx = (p[0] - mouthC[0]) / mouthW, dy = (p[1] - mouthC[1]) / mouthW;
    return dy < 0 ? Math.hypot(dx / 1.1, dy / 0.55) : Math.hypot(dx / 1.15, dy / 1.7);
  };
  // nothing above the nose's base: a borrowed nostril never lines up with this painting's
  const noseY = face ? F(2)[1] : 0;
  const belowNose = (p: [number, number]) => sstep(noseY, noseY + 0.3 * Math.max(1, mouthC[1] - noseY), p[1]);
  const jaw = new Float32Array(478);
  if (face) for (let i = 0; i < 478; i++) jaw[i] = (1 - sstep(0.7, 1.25, jawR(F(i)))) * belowNose(F(i));
  const ovalPts = OVAL.map(F);
  const distToOval = (p: [number, number]) => {
    let d = Infinity;
    for (let k = 0; k < ovalPts.length; k++) {
      const a = ovalPts[k], b = ovalPts[(k + 1) % ovalPts.length];
      d = Math.min(d, segDist(p, {px: a[0], py: a[1]}, {px: b[0], py: b[1]}));
    }
    return d;
  };
  const FP = (k: number): [number, number] => {
    const a = F(map[k]), b = F(map2[k]);
    return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  };
  for (let k = 0; k < fn; k++) {
    const p = FP(k);
    rim[k] = sstep(0, 0.09 * faceW, distToOval(p));
    mouthMask[k] = (1 - sstep(0.5, 0.95, jawR(p))) * belowNose(p);   // the lips and teeth, not the cheeks: a borrowed cheek brings its own shadow
  }

  // the picture's grid
  const cell = rec.kind === 'pose' ? W / 18 : W / 30;
  const cols = Math.max(4, Math.round(W / cell)), rows = Math.max(4, Math.round(H / cell));
  const n = (cols + 1) * (rows + 1);
  const gpos = new Float32Array(n * 2), guv = new Float32Array(n * 2);
  for (let j = 0; j <= rows; j++) for (let i = 0; i <= cols; i++) {
    const k = j * (cols + 1) + i;
    gpos[k * 2] = (i / cols) * W; gpos[k * 2 + 1] = (j / rows) * H;
    guv[k * 2] = i / cols; guv[k * 2 + 1] = j / rows;
  }
  const gidx: number[] = [];
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
    gidx.push(a, b, d, a, d, c);
  }

  const weightsAt = (p: [number, number], zFace: number | null) => {
    // head: above the neck, inside a generous ellipse around the head (hair included)
    const yN = pivot[1], yC = chin[1] - 0.05 * faceH;
    const vert = 1 - sstep(yC, yN, p[1]);
    const ell = Math.hypot((p[0] - headC[0]) / (faceW * 0.95), (p[1] - headC[1]) / (faceH * 1.25));
    const wHead = face ? vert * (1 - sstep(1.15, 1.75, ell)) : 0;
    const up: number[] = [], lo: number[] = [];
    for (const a of arms) {
      const hand: Bone = {px: a.wrist.px + (a.wrist.px - a.elbow.px) * 0.8, py: a.wrist.py + (a.wrist.py - a.elbow.py) * 0.8};
      const dU = segDist(p, a.shoulder, a.elbow), dL = segDist(p, a.elbow, hand);
      // the shoulder joint itself stays with the body; the arm takes over past it
      const fromSh = Math.hypot(p[0] - a.shoulder.px, p[1] - a.shoulder.py);
      const inU = (1 - sstep(armR * 0.9, armR * 1.6, dU)) * sstep(armR * 0.3, armR * 1.3, fromSh);
      const inL = 1 - sstep(armR * 0.9, armR * 1.7, dL);
      const tot = Math.max(inU, inL);
      const split = sstep(-armR * 0.5, armR * 0.6, dU - dL);   // nearer the forearm: forearm
      up.push(tot * (1 - split));
      lo.push(tot * split);
    }
    return {wHead, up, lo, z: zFace ?? 0};
  };

  // grid vertices inside the face take their depth and their expression motion from the face mesh
  const exprIdx = new Int32Array(n * 3).fill(-1), exprW = new Float32Array(n * 3);
  const gHead = new Float32Array(n), gz = new Float32Array(n);
  const gUp = arms.map(() => new Float32Array(n)), gLo = arms.map(() => new Float32Array(n));
  const triPts = face ? LM.triangles.map((t) => [F(t[0]), F(t[1]), F(t[2])]) : [];
  for (let k = 0; k < n; k++) {
    const p: [number, number] = [gpos[k * 2], gpos[k * 2 + 1]];
    let zf: number | null = null;
    if (face) {
      for (let t = 0; t < triPts.length; t++) {
        const b = pointInTri(p, triPts[t][0], triPts[t][1], triPts[t][2]);
        if (b) {
          const tri = LM.triangles[t];
          for (let q = 0; q < 3; q++) { exprIdx[k * 3 + q] = tri[q]; exprW[k * 3 + q] = b[q]; }
          zf = b[0] * face[tri[0] * 3 + 2] + b[1] * face[tri[1] * 3 + 2] + b[2] * face[tri[2] * 3 + 2];
          break;
        }
      }
      if (zf === null) {
        // outside the face: follow the nearest rim point, fading out with distance (the jaw pulls the neck)
        let best = 0, bd = Infinity;
        ovalPts.forEach((o, q) => { const d = Math.hypot(p[0] - o[0], p[1] - o[1]); if (d < bd) { bd = d; best = q; } });
        const fall = 1 - sstep(0, 0.35 * faceW, bd);
        if (fall > 0) { exprIdx[k * 3] = OVAL[best]; exprW[k * 3] = fall; }
      }
    }
    const w = weightsAt(p, zf === null ? null : zAt(p));
    gHead[k] = w.wHead; gz[k] = w.z;
    w.up.forEach((v, a) => { gUp[a][k] = v; });
    w.lo.forEach((v, a) => { gLo[a][k] = v; });
  }
  const fHead = new Float32Array(fn), fz = new Float32Array(fn);
  const fUp = arms.map(() => new Float32Array(fn)), fLo = arms.map(() => new Float32Array(fn));
  for (let k = 0; k < fn; k++) {
    const w = weightsAt(FP(k), face ? zAt(FP(k)) : 0);
    fHead[k] = w.wHead; fz[k] = w.z;
    w.up.forEach((v, a) => { fUp[a][k] = v; });
    w.lo.forEach((v, a) => { fLo[a][k] = v; });
  }

  const bb = rec.bbox;
  const rig: Rig = {
    id, char: rec.char, kind: rec.kind, W, H, src: fileOf(id), face, jaw,
    grid: {pos: gpos, uv: guv, index: new Uint32Array(gidx), n, wHead: gHead, z: gz, armUp: gUp, armLo: gLo, exprIdx, exprW},
    faceDraw: {index: new Uint32Array(tris), skin: new Uint32Array(mouthFrom < 0 ? tris : tris.slice(0, mouthFrom)),
      mouth: new Uint32Array(mouthFrom < 0 ? [] : tris.slice(mouthFrom)), n: fn, kind: new Float32Array(kinds), map: new Int32Array(map), map2: new Int32Array(map2), rim, mouthMask,
      wHead: fHead, z: fz, armUp: fUp, armLo: fLo},
    pivot, faceW, faceH, depthAt: (x, y) => zAt([x, y]), arms, cropped: rec.kind === 'pose' && Math.max(rec.pose?.ankle_l?.[2] ?? 0, rec.pose?.ankle_r?.[2] ?? 0) < 0.5,
    top: bb[1] * H, bottom: bb[3] * H, feet: [((bb[0] + bb[2]) / 2) * W, bb[3] * H],
    nose: face ? F(1) : [W / 2, H * 0.1], yaw: rec.yaw ?? 0,
    skin: (rec.skin ?? [200, 160, 130]) as [number, number, number],
    targets: {}, base: rec.kind === 'face' ? ((id.split('--face-')[1] as Expr) ?? 'neutral') : 'neutral',
  };
  // fit the same person's five faces onto this one
  if (face) {
    const mine = STABLE.map((i) => [face[i * 3], face[i * 3 + 1]]);
    for (const e of EXPRESSIONS) {
      const sid = `${rec.char}--face-${e}`;
      const s = LM.pieces[sid];
      if (!s?.face) continue;
      const sp = s.face.map((q) => [q[0] * s.w, q[1] * s.h]);
      const A = fitAffine(STABLE.map((i) => sp[i]), mine);
      const shape = new Float32Array(478 * 2);
      sp.forEach((q, i) => { shape[i * 2] = A[0] * q[0] + A[1] * q[1] + A[2]; shape[i * 2 + 1] = A[3] * q[0] + A[4] * q[1] + A[5]; });
      const uvs = new Float32Array(fn * 2);
      for (let k = 0; k < fn; k++) { uvs[k * 2] = (s.face[map[k]][0] + s.face[map2[k]][0]) / 2; uvs[k * 2 + 1] = (s.face[map[k]][1] + s.face[map2[k]][1]) / 2; }
      // grade the borrowed picture to this one's light: by the skin round the mouth for the mouth, by
      // that and the whole face's for an expression
      const ratio = (mine: number[] | undefined, theirs: number[] | undefined, c: number) =>
        mine && theirs ? mine[c] / Math.max(1, theirs[c]) : 1;
      const gainMouth = [0, 1, 2].map((c) => Math.min(1.3, Math.max(0.75, ratio(rec.skin_mouth, s.skin_mouth, c)))) as [number, number, number];
      const gain = [0, 1, 2].map((c) => Math.min(1.3, Math.max(0.75,
        0.5 * ratio(rec.skin_mouth, s.skin_mouth, c) + 0.5 * ratio(rec.skin, s.skin, c)))) as [number, number, number];
      const ew = Math.hypot((s.face[133][0] - s.face[33][0]) * s.w, (s.face[133][1] - s.face[33][1]) * s.h);
      // a triangle the detector folded in that painting (a nostril, a lid corner) would paste a wrong
      // patch: keep only triangles that face the same way, at a like size, in both paintings
      const keep: number[] = [];
      const fi = rig.faceDraw.index;
      const mouthFirst = rig.faceDraw.index.length - rig.faceDraw.mouth.length;
      const keepSkin: number[] = [];
      const area = (P: (k: number) => [number, number], a: number, b: number, c: number) => {
        const [ax, ay] = P(a), [bx, by] = P(b), [cx, cy] = P(c);
        return (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
      };
      const mineP = (k: number): [number, number] => FP(k);
      const theirsP = (k: number): [number, number] => [uvs[k * 2] * s.w, uvs[k * 2 + 1] * s.h];
      for (let q = 0; q < fi.length; q += 3) {
        const am = area(mineP, fi[q], fi[q + 1], fi[q + 2]);
        const at = area(theirsP, fi[q], fi[q + 1], fi[q + 2]);
        const isMouth = q >= mouthFirst;
        if (isMouth || Math.sign(am) === Math.sign(at) || (Math.abs(am) < 1e-3 && Math.abs(at) < 1e-3)) {
          keep.push(fi[q], fi[q + 1], fi[q + 2]);
          if (!isMouth) keepSkin.push(fi[q], fi[q + 1], fi[q + 2]);
        }
      }
      // how far each of its triangles is stretched onto ours: a frontal face pasted onto a turned one
      // smears its features (Dec 17: a doubled eye, a smeared mouth)
      const skinS: number[] = [], mouthS: number[] = [];
      const skin = rig.faceDraw.skin;
      for (let q = 0; q < skin.length; q += 3) {
        const a = skin[q], b = skin[q + 1], c = skin[q + 2];
        if (Math.min(rim[a], rim[b], rim[c]) < 0.5) continue;
        const k = triStretch(theirsP(a), theirsP(b), theirsP(c), mineP(a), mineP(b), mineP(c));
        if (!Number.isFinite(k)) continue;
        if (Math.min(mouthMask[a], mouthMask[b], mouthMask[c]) > 0.5) mouthS.push(k); else skinS.push(k);
      }
      rig.targets[e] = {shape, src: fileOf(sid), gain, gainMouth, uvs, eyeUV: [ew / s.w, ew / s.h], index: new Uint32Array(keep),
        skinIndex: new Uint32Array(keepSkin), stretch: e === rig.base ? 1 : p90(skinS), stretchMouth: e === rig.base ? 1 : p90(mouthS)};
    }
  }
  rigs.set(id, rig);
  return rig;
};

const rad = Math.PI / 180;
/** How much of the lid's drop the skin above it follows, the first ring and the second */
const RING1_FOLLOW = 0.5, RING2_FOLLOW = 0.15;

/** A borrowed shape is another painting's detector points: round the eyes' corners, the nostrils and the
 * jaw it can push a small triangle through its neighbour, which tears the face pass there (talking
 * folded up to 0.8% of a face, most of it at the eyes' corners). Pull only those points back toward
 * the painting's own until nothing is turned over; the rest of the expression plays in full. */
const meshSignCache = new Map<string, Int8Array>();
const untangle = (rig: Rig, off: Float32Array) => {
  const f = rig.face!;
  const T = LM.triangles;
  let rs = meshSignCache.get(rig.id);
  if (!rs) {
    rs = new Int8Array(T.length);
    const tiny = SLIVER * rig.faceW * rig.faceW;
    T.forEach(([a, b, d], t) => {
      const ar = (f[b * 3] - f[a * 3]) * (f[d * 3 + 1] - f[a * 3 + 1]) - (f[d * 3] - f[a * 3]) * (f[b * 3 + 1] - f[a * 3 + 1]);
      rs![t] = Math.abs(ar) < tiny ? 0 : (Math.sign(ar) as -1 | 1);
    });
    meshSignCache.set(rig.id, rs);
  }
  const hit = new Uint8Array(478);
  for (let it = 0; it < 24; it++) {
    hit.fill(0);
    let any = false;
    for (let t = 0; t < T.length; t++) {
      if (!rs[t]) continue;
      const [a, b, d] = T[t];
      const ax = f[a * 3] + off[a * 2], ay = f[a * 3 + 1] + off[a * 2 + 1];
      const ar = (f[b * 3] + off[b * 2] - ax) * (f[d * 3 + 1] + off[d * 2 + 1] - ay) - (f[d * 3] + off[d * 2] - ax) * (f[b * 3 + 1] + off[b * 2 + 1] - ay);
      if (Math.sign(ar) !== rs[t]) { hit[a] = hit[b] = hit[d] = 1; any = true; }
    }
    if (!any) return;
    for (let i = 0; i < 478; i++) if (hit[i]) { off[i * 2] *= 0.7; off[i * 2 + 1] *= 0.7; }
  }
  // still tangled after the pulls: those points keep the painting's own place
  for (let i = 0; i < 478; i++) if (hit[i]) { off[i * 2] = 0; off[i * 2 + 1] = 0; }
};

/** The face's points this frame, before the head and arms move them: the expression, the mouth, the
 * lids and the eyes, as offsets in the piece's pixels. */
const faceOffsets = (rig: Rig, c: Controls): Float32Array => {
  const off = new Float32Array(478 * 2);
  const face = rig.face;
  if (!face) return off;
  const T = rig.targets;
  const base = T[rig.base]?.shape;
  const shapeOf = (e: Expr) => T[e]?.shape ?? base;
  if (base) {
    const a = shapeOf(c.exprA)!, b = shapeOf(c.exprB)!;
    const cur = new Float32Array(478 * 2);
    for (let i = 0; i < 478 * 2; i++) cur[i] = a[i] * (1 - c.exprMix) + b[i] * c.exprMix;
    // the expression: the borrowed face's shape, smoothed (another painting's points carry the
    // detector's noise, and a nostril or a lid corner would fold), its eye outlines damped (the
    // picture's own dissolve carries a different eye; moving the outline as well doubles it)
    const lim = rig.faceW * 0.2;
    for (let i = 0; i < 478 * 2; i++) off[i] = Math.max(-lim, Math.min(lim, cur[i] - base[i]));
    smoothOffsets(off, 3);
    for (const i of EYE_DAMP) { off[i * 2] *= 0.3; off[i * 2 + 1] *= 0.3; }
    // the mouth: from the current expression's closed mouth toward the talking (or surprised) one,
    // inside the jaw's reach only
    const open = T.talking?.shape, round = T.surprised?.shape;
    if (open && c.open > 0.001) {
      const mo = new Float32Array(478 * 2);
      // keep the head's own turn out of the borrowed mouth: centre its sideways motion on the nose
      const tg = (i: number) => open[i] * (1 - c.round) + (round ? round[i] : open[i]) * c.round;
      const nose = tg(2) - cur[2];
      for (let i = 0; i < 478; i++) {
        const m = rig.jaw[i];
        if (m <= 0) continue;
        mo[i * 2] = Math.max(-lim, Math.min(lim, (tg(i * 2) - cur[i * 2] - nose) * 0.45)) * c.open * m;
        mo[i * 2 + 1] = Math.max(-lim, Math.min(lim, tg(i * 2 + 1) - cur[i * 2 + 1])) * c.open * m;
      }
      smoothOffsets(mo, 2);
      for (let i = 0; i < 478 * 2; i++) off[i] += mo[i];
    }
  }
  // lids: the upper lid comes down to the lower; the skin above follows part way
  if (c.blink > 0.001) {
    const P = (i: number) => [face[i * 3] + off[i * 2], face[i * 3 + 1] + off[i * 2 + 1]];
    for (let e = 0; e < 2; e++) {
      const U = EYE_U[e], L = EYE_L[e];
      const drop: number[] = [];
      for (let k = 1; k < U.length - 1; k++) {
        const u = P(U[k]), l = P(L[k]);
        // the lid closes a little above the lower lid's line
        const dy = (l[1] - u[1]) * 0.94, dx = (l[0] - u[0]) * 0.5;
        off[U[k] * 2] += dx * c.blink;
        off[U[k] * 2 + 1] += dy * c.blink;
        off[L[k] * 2 + 1] -= (l[1] - u[1]) * 0.05 * c.blink;
        drop.push(dy);
      }
      const mean = drop.reduce((s, v) => s + v, 0) / Math.max(1, drop.length);
      // each point of the skin above follows the lid point under it (the lid drops least at the corners:
      // a ring point following the whole lid's mean dropped past the lid there and folded the skin)
      RING1_U[e].forEach((i, k) => { off[i * 2 + 1] += (drop[k] ?? mean) * RING1_FOLLOW * c.blink; });
      RING2_U[e].forEach((i, k) => { off[i * 2 + 1] += (drop[k] ?? mean) * RING2_FOLLOW * c.blink; });
      for (const i of IRIS[e]) off[i * 2 + 1] += mean * 0.25 * c.blink;
    }
  }
  untangle(rig, off);
  const fs = c.faceScale ?? 1;
  if (fs < 1) for (let i = 0; i < off.length; i++) off[i] *= Math.max(0, fs);
  return off;
};

/** A face triangle smaller than this share of the face's width squared is a sliver: it has no side to
 * turn over, and drawing it either way shows nothing. */
const SLIVER = 2e-5;
/** Which way each face triangle turns at rest, in the piece's own pixels. */
const signCache = new Map<string, Map<string, number>>();
const restSigns = (rig: Rig) => {
  let m = signCache.get(rig.id);
  if (m) return m;
  m = new Map();
  const fd = rig.faceDraw, f = rig.face!;
  const P = (k: number) => [(f[fd.map[k] * 3] + f[fd.map2[k] * 3]) / 2, (f[fd.map[k] * 3 + 1] + f[fd.map2[k] * 3 + 1]) / 2];
  for (let q = 0; q < fd.index.length; q += 3) {
    const a = fd.index[q], b = fd.index[q + 1], c = fd.index[q + 2];
    const [ax, ay] = P(a), [bx, by] = P(b), [cx, cy] = P(c);
    const ar = (bx - ax) * (cy - ay) - (cx - ax) * (by - ay);
    // the eye openings' own triangles close to a line on a blink: drawn either way they show the lash line
    const opening = fd.kind[a] > 0 || fd.kind[b] > 0 || fd.kind[c] > 0 || a >= 478 || b >= 478 || c >= 478;
    m.set(`${a},${b},${c}`, opening || Math.abs(ar) < SLIVER * rig.faceW * rig.faceW ? 0 : Math.sign(ar));
  }
  signCache.set(rig.id, m);
  return m;
};

const mouthKeyCache = new Map<string, Set<string>>();
const mouthKeys = (rig: Rig) => {
  let m = mouthKeyCache.get(rig.id);
  if (!m) {
    m = new Set();
    const t = rig.faceDraw.mouth;
    for (let q = 0; q < t.length; q += 3) m.add(`${t[q]},${t[q + 1]},${t[q + 2]}`);
    mouthKeyCache.set(rig.id, m);
  }
  return m;
};

let NEIGH: number[][] | null = null;
const KEEP = new Set([...MOUTH_U, ...MOUTH_L]);
const EYE_DAMP = [...EYE_U[0], ...EYE_U[1], ...EYE_L[0], ...EYE_L[1], ...IRIS[0], ...IRIS[1]];
const smoothOffsets = (off: Float32Array, iters: number) => {
  if (!NEIGH) {
    const nb: Set<number>[] = Array.from({length: 478}, () => new Set<number>());
    for (const [a, b, c] of LM.triangles) { nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
    NEIGH = nb.map((x) => [...x]);
  }
  const tmp = new Float32Array(off.length);
  for (let it = 0; it < iters; it++) {
    for (let i = 0; i < 478; i++) {
      const nb = NEIGH[i];
      if (KEEP.has(i) || !nb.length) { tmp[i * 2] = off[i * 2]; tmp[i * 2 + 1] = off[i * 2 + 1]; continue; }
      let sx = 0, sy = 0;
      for (const j of nb) { sx += off[j * 2]; sy += off[j * 2 + 1]; }
      tmp[i * 2] = 0.45 * off[i * 2] + 0.55 * sx / nb.length;
      tmp[i * 2 + 1] = 0.45 * off[i * 2 + 1] + 0.55 * sy / nb.length;
    }
    off.set(tmp);
  }
};


/** Head, arms, breath and lean, on one point of the piece. */
const deformPoint = (rig: Rig, c: Controls, x: number, y: number, z: number, wHead: number,
  up: number[], lo: number[]): [number, number] => {
  let px = x, py = y;
  // arms first (they hang from the body), as linear blend skinning of two bones
  for (let a = 0; a < rig.arms.length; a++) {
    const wu = up[a], wl = lo[a];
    if (wu + wl < 1e-4) continue;
    const arm = rig.arms[a];
    const ctl = arm.shoulder.px < rig.W / 2 ? c.armL : c.armR;
    const out = arm.side;   // raising moves the hand away from the body and up
    // the shoulder swings the arm out from the side; the elbow brings the hand up in front, toward the
    // body's middle (a front view of a forearm folding up)
    // an arm the painting already raised beats small: a lift at the shoulder, the elbow opening a touch
    const s0 = arm.hanging ? ctl[0] : ctl[0] * 0.45;
    const s1 = arm.hanging ? Math.min(70, ctl[1]) : -ctl[1] * 0.22;
    const ts = -out * s0 * rad, te = ts + out * s1 * rad;
    const rot = (qx: number, qy: number, ox: number, oy: number, t: number): [number, number] => {
      const dx = qx - ox, dy = qy - oy;
      return [ox + dx * Math.cos(t) - dy * Math.sin(t), oy + dx * Math.sin(t) + dy * Math.cos(t)];
    };
    const pu = rot(x, y, arm.shoulder.px, arm.shoulder.py, ts);
    const pl = rot(x, y, arm.elbow.px, arm.elbow.py, te - ts);
    // the forearm bends about its own elbow, then rides along with the upper arm's swing
    const pl3 = rot(pl[0], pl[1], arm.shoulder.px, arm.shoulder.py, ts);
    px += wu * (pu[0] - x) + wl * (pl3[0] - x);
    py += wu * (pu[1] - y) + wl * (pl3[1] - y);
  }
  if (wHead > 1e-4) {
    const [ox, oy, oz] = rig.pivot;
    let dx = px - ox, dy = py - oy, dz = z - oz;
    const yw = c.head.yaw * rad, pt = c.head.pitch * rad, rl = c.head.roll * rad;
    [dx, dz] = [dx * Math.cos(yw) + dz * Math.sin(yw), -dx * Math.sin(yw) + dz * Math.cos(yw)];
    [dy, dz] = [dy * Math.cos(pt) + dz * Math.sin(pt), -dy * Math.sin(pt) + dz * Math.cos(pt)];
    [dx, dy] = [dx * Math.cos(rl) - dy * Math.sin(rl), dx * Math.sin(rl) + dy * Math.cos(rl)];
    // an axis behind the face swings the whole face sideways; keep half of that swing (it reads as a turn)
    const swing = -oz * Math.sin(yw) * 0.5;
    px = px + wHead * (ox + dx - swing - px);
    py = py + wHead * (oy + dy - py);
  }
  // breath: the body grows a touch from its bottom edge, the shoulders rise
  const b = c.breath;
  if (b !== 0) {
    const s = 1 + 0.006 * b;
    py = rig.bottom - (rig.bottom - py) * s;
    px = rig.W / 2 + (px - rig.W / 2) * (1 + 0.003 * b);
  }
  // lean about the feet (or the cut edge of a bust)
  if (c.lean !== 0) {
    const t = c.lean * rad, fx = rig.feet[0], fy = rig.feet[1];
    const dx = px - fx, dy = py - fy;
    px = fx + dx * Math.cos(t) - dy * Math.sin(t);
    py = fy + dx * Math.sin(t) + dy * Math.cos(t);
  }
  py -= c.lift * rig.H;
  return [px, py];
};

/** How much of the face this frame is turned over relative to the painting, as a share of the face's
 * box (a fold tears the face: the face pass leaves it out and the coarse body grid shows through with
 * its own eye and lips). A lid closing to a line turns over nothing that shows. */
export const faceFolds = (rig: Rig, c: Controls): number => {
  if (!rig.face) return 0;
  const off = faceOffsets(rig, c);
  const fd = rig.faceDraw, f = rig.face;
  const up = rig.arms.map(() => 0), lo = rig.arms.map(() => 0);
  const P = new Float32Array(fd.n * 2);
  for (let k = 0; k < fd.n; k++) {
    const i = fd.map[k], j = fd.map2[k];
    const x = (f[i * 3] + off[i * 2] + f[j * 3] + off[j * 2]) / 2, y = (f[i * 3 + 1] + off[i * 2 + 1] + f[j * 3 + 1] + off[j * 2 + 1]) / 2;
    for (let a = 0; a < rig.arms.length; a++) { up[a] = fd.armUp[a][k]; lo[a] = fd.armLo[a][k]; }
    const p = deformPoint(rig, c, x, y, rig.depthAt(x, y), fd.wHead[k], up, lo);
    P[k * 2] = p[0]; P[k * 2 + 1] = p[1];
  }
  const rest = restSigns(rig);
  let n = 0;
  for (let q = 0; q < fd.skin.length; q += 3) {
    const a = fd.skin[q], b = fd.skin[q + 1], d = fd.skin[q + 2];
    const rs = rest.get(`${a},${b},${d}`) ?? 0;
    if (rs === 0) continue;
    const ar = (P[b * 2] - P[a * 2]) * (P[d * 2 + 1] - P[a * 2 + 1]) - (P[d * 2] - P[a * 2]) * (P[b * 2 + 1] - P[a * 2 + 1]);
    if (Math.sign(ar) !== rs) n += Math.abs(ar) / 2;
  }
  return n / (rig.faceW * rig.faceH);
};
/** The most of the face that may be turned over in a frame: a hundredth of a percent, under a pixel on
 * any shot the stage frames */
export const FOLD_LIMIT = 1e-4;

/** The largest share of the head's turn and of the face's own motion that keeps every skin triangle
 * the right way round. A whole face is never traded for motion: past the fold the motion gives. */
export const governFace = (rig: Rig, c: Controls): Controls => {
  if (!rig.face || faceFolds(rig, c) <= FOLD_LIMIT) return c;
  const at = (head: number, fs: number): Controls => ({...c, faceScale: (c.faceScale ?? 1) * fs,
    head: {yaw: c.head.yaw * head, pitch: c.head.pitch * head, roll: c.head.roll}});
  // the largest s in [0, 1] with ok(s), given ok(0)
  const most = (ok: (s: number) => boolean) => {
    if (ok(1)) return 1;
    let lo = 0, hi = 1;
    for (let it = 0; it < 8; it++) { const m = (lo + hi) / 2; if (ok(m)) lo = m; else hi = m; }
    return lo;
  };
  // the face's own motion first, with the head still (a still face never folds), then the turn on top
  const fs = most((s) => faceFolds(rig, at(0, s)) <= FOLD_LIMIT);
  const hs = most((s) => faceFolds(rig, at(s, fs)) <= FOLD_LIMIT);
  return at(hs, fs);
};

export type Placement = (x: number, y: number) => [number, number];
/** Reads a painting's blurred colour at texture coordinates (0..1); null until the picture is loaded. */
export type Sampler = (src: string) => ((u: number, v: number) => [number, number, number]) | null;

const ratioCache = new Map<string, Float32Array>();
/** Per face vertex: this painting's soft colour over the borrowed one's, at the same feature. The
 * borrowed face is graded by it, so its own shading (a darker cheek, a warmer chin) does not come with
 * it. The ratio is smoothed over the mesh and kept within reason. */
const lightRatio = (rig: Rig, src: string, uvs: Float32Array, ownUV: Float32Array, sample?: Sampler) => {
  const key = `${rig.id}|${src}`;
  const have = ratioCache.get(key);
  if (have) return have;
  const mine = sample?.(rig.src), theirs = sample?.(src);
  if (!mine || !theirs) return undefined;
  const n = rig.faceDraw.n;
  const out = new Float32Array(n * 3);
  for (let k = 0; k < n; k++) {
    const a = mine(ownUV[k * 2], ownUV[k * 2 + 1]), b = theirs(uvs[k * 2], uvs[k * 2 + 1]);
    for (let c = 0; c < 3; c++) out[k * 3 + c] = Math.min(1.5, Math.max(0.65, (a[c] + 6) / (b[c] + 6)));
  }
  ratioCache.set(key, out);
  return out;
};

/** This frame's draw calls for one puppet. `place` takes a point of the piece (its pixels) to the frame. */
export const drawPuppet = (rig: Rig, c: Controls, place: Placement, tex: (src: string) => Tex | null,
  look: {tint: [number, number, number]; wrap: [number, number, number, number]; blur: number; opacity?: number;
    flip: boolean; sample?: Sampler}): DrawCall[] => {
  const base = tex(rig.src);
  if (!base) return [];
  if (!(globalThis as {STAGE_DEBUG?: string[]}).STAGE_DEBUG?.includes('no-govern')) c = governFace(rig, c);
  const off = ((globalThis as {STAGE_DEBUG?: string[]}).STAGE_DEBUG ?? []).includes('no-offsets')
    ? new Float32Array(478 * 2) : faceOffsets(rig, c);
  const g = rig.grid;
  const pos = new Float32Array(g.n * 2);
  const up: number[] = new Array(rig.arms.length).fill(0), lo: number[] = new Array(rig.arms.length).fill(0);
  for (let k = 0; k < g.n; k++) {
    let x = g.pos[k * 2], y = g.pos[k * 2 + 1];
    for (let q = 0; q < 3; q++) {
      const i = g.exprIdx[k * 3 + q];
      if (i < 0) continue;
      const w = g.exprW[k * 3 + q];
      x += off[i * 2] * w;
      y += off[i * 2 + 1] * w;
    }
    for (let a = 0; a < rig.arms.length; a++) { up[a] = g.armUp[a][k]; lo[a] = g.armLo[a][k]; }
    const p = deformPoint(rig, c, x, y, g.wHead[k] > 1e-4 ? rig.depthAt(x, y) : 0, g.wHead[k], up, lo);
    const s = place(p[0], p[1]);
    pos[k * 2] = s[0]; pos[k * 2 + 1] = s[1];
  }
  const alpha1 = new Float32Array(g.n).fill(1);
  const calls: DrawCall[] = [{tex: base, pos, uv: g.uv, alpha: alpha1, index: g.index, tint: look.tint, wrap: look.wrap,
    blur: look.blur, opacity: look.opacity}];
  if (!rig.face) return calls;

  const fd = rig.faceDraw;
  const fpos = new Float32Array(fd.n * 2);
  for (let k = 0; k < fd.n; k++) {
    const i = fd.map[k], j = fd.map2[k];
    const x = (rig.face[i * 3] + off[i * 2] + rig.face[j * 3] + off[j * 2]) / 2;
    const y = (rig.face[i * 3 + 1] + off[i * 2 + 1] + rig.face[j * 3 + 1] + off[j * 2 + 1]) / 2;
    for (let a = 0; a < rig.arms.length; a++) { up[a] = fd.armUp[a][k]; lo[a] = fd.armLo[a][k]; }
    const p = deformPoint(rig, c, x, y, rig.depthAt(x, y), fd.wHead[k], up, lo);
    const s = place(p[0], p[1]);
    fpos[k * 2] = s[0]; fpos[k * 2 + 1] = s[1];
  }
  // the eyes look by sliding their pictures inside the openings; the slide is a share of the eye's width
  const eyeW = Math.hypot(rig.face[133 * 3] - rig.face[33 * 3], rig.face[133 * 3 + 1] - rig.face[33 * 3 + 1]);
  const gx = Math.max(-1, Math.min(1, c.gaze[0])), gy = Math.max(-1, Math.min(1, c.gaze[1]));
  const own = rig.targets[rig.base];
  const ownUV = own && own.src === rig.src ? own.uvs : (() => {
    const u = new Float32Array(fd.n * 2);
    for (let k = 0; k < fd.n; k++) {
      const i = fd.map[k], j = fd.map2[k];
      u[k * 2] = (rig.face![i * 3] + rig.face![j * 3]) / 2 / rig.W;
      u[k * 2 + 1] = (rig.face![i * 3 + 1] + rig.face![j * 3 + 1]) / 2 / rig.H;
    }
    return u;
  })();
  // the slide is a share of the eye's width in each painting's own texture coordinates
  const gaze = (eu: [number, number]): [number, number] => [gx * eu[0] * 0.15, gy * eu[1] * 0.06];
  const ownEye: [number, number] = [eyeW / rig.W, eyeW / rig.H];
  // triangles turned over this frame (a borrowed shape pushed a small feature through itself) are left
  // out of the face passes; the body grid under them still draws that skin
  const flipS = look.flip ? -1 : 1;
  const restSign = restSigns(rig);
  const mouthSet = mouthKeys(rig);
  const live = (idx: Uint32Array) => {
    const out: number[] = [];
    for (let q = 0; q < idx.length; q += 3) {
      const a = idx[q], b = idx[q + 1], c2 = idx[q + 2];
      const ar = (fpos[b * 2] - fpos[a * 2]) * (fpos[c2 * 2 + 1] - fpos[a * 2 + 1]) - (fpos[c2 * 2] - fpos[a * 2]) * (fpos[b * 2 + 1] - fpos[a * 2 + 1]);
      const rs = mouthSet.has(`${a},${b},${c2}`) ? 0 : restSign.get(`${a},${b},${c2}`) ?? 0;
      if (rs === 0 || Math.sign(ar) * flipS === rs) out.push(a, b, c2);
    }
    return new Uint32Array(out);
  };
  const faceCall = (src: string, uvs: Float32Array, alphaOf: (k: number) => number, gain: [number, number, number],
    eu: [number, number], index: Uint32Array = fd.index) => {
    const t = tex(src);
    if (!t) return;
    // a borrowed painting was lit a little differently: grade it, vertex by vertex, to this one's light
    const color = src === rig.src ? undefined : lightRatio(rig, src, uvs, ownUV, look.sample);
    const alpha = new Float32Array(fd.n);
    let any = false;
    for (let k = 0; k < fd.n; k++) { alpha[k] = alphaOf(k); if (alpha[k] > 0.003) any = true; }
    if (!any) return;
    // the per-vertex grade already carries the painting-to-painting light; the flat gain is the fallback
    const g3 = color ? [1, 1, 1] : gain;
    const tint: [number, number, number] = [look.tint[0] * g3[0], look.tint[1] * g3[1], look.tint[2] * g3[2]];
    calls.push({tex: t, pos: fpos, uv: uvs, alpha, kind: fd.kind, index: live(index), tint, color, wrap: [0, 0, 0, 0],
      blur: look.blur, opacity: look.opacity, gaze0: gaze(eu), gaze1: gaze(eu)});
  };
  const dbg = ((globalThis as {STAGE_DEBUG?: string[]}).STAGE_DEBUG ?? []);
  if (dbg.includes('no-face')) return calls;
  // the painting's own face, carrying the lids, the eyes and the fine shape
  faceCall(rig.src, ownUV, (k) => fd.rim[k], [1, 1, 1], ownEye, fd.skin);
  // an open mouth is dark inside before any borrowed mouth is laid over it: never the lips' own pixels
  // stretched across the gap
  if (c.open > 0.02 && fd.mouth.length) {
    const cav = tex(CAVITY);
    if (cav) {
      calls.push({tex: cav, pos: fpos, uv: new Float32Array(fd.n * 2).fill(0.5), alpha: new Float32Array(fd.n).fill(1),
        index: fd.mouth, tint: look.tint, blur: look.blur, opacity: look.opacity});
    }
  }
  if (dbg.includes('no-overlay')) return calls;
  // the expression we are leaving and the one we are going to
  const tA = rig.targets[c.exprA], tB = rig.targets[c.exprB];
  const fits = (t: {stretch: number} | undefined) => !!t && t.stretch <= MAX_BORROW_STRETCH;
  const fitsMouth = (t: {stretchMouth: number} | undefined) => !!t && t.stretchMouth <= MAX_MOUTH_STRETCH;
  if (tA && fits(tA) && c.exprA !== rig.base && c.exprMix < 0.999) faceCall(tA.src, tA.uvs, (k) => fd.rim[k], tA.gain, tA.eyeUV, tA.skinIndex);
  if (tB && fits(tB) && c.exprB !== rig.base && c.exprMix > 0.001) faceCall(tB.src, tB.uvs, (k) => fd.rim[k] * c.exprMix, tB.gain, tB.eyeUV, tB.skinIndex);
  // the mouth: the talking face's open mouth (rounder from the surprised face), over the lips and the jaw
  if (c.open > 0.02) {
    const tk = rig.targets.talking, sp = rig.targets.surprised;
    const strength = Math.min(1, c.open * 2.4);
    if (tk && fitsMouth(tk)) faceCall(tk.src, tk.uvs, (k) => fd.mouthMask[k] * fd.rim[k] * strength * (1 - c.round), tk.gainMouth, tk.eyeUV, tk.index);
    if (sp && fitsMouth(sp) && c.round > 0.02) faceCall(sp.src, sp.uvs, (k) => fd.mouthMask[k] * fd.rim[k] * strength * c.round, sp.gainMouth, sp.eyeUV, sp.index);
  }
  return calls;
};

/**
 * The head's box this frame, in the piece's pixels (December 17th, 2026), for keeping type off a person:
 * `face` is the landmark oval (brow to chin, cheek to cheek) and `head` adds the hair, from the
 * painting's top edge over the head down to the chin, a third of a face wider on each side for hair, a
 * headwrap or a hat. Both ride the head's turn, nod and the breath, as the face is drawn.
 */
export const headBox = (rig: Rig, c: Controls): {head: {x0: number; y0: number; x1: number; y1: number};
  face: {x0: number; y0: number; x1: number; y1: number}} => {
  const none = rig.arms.map(() => 0);
  const at = (x: number, y: number, z = 0) => deformPoint(rig, c, x, y, z, 1, none, none);
  if (!rig.face) {
    const [nx, ny] = at(rig.nose[0], rig.nose[1]);
    const r = rig.faceW > 0 ? rig.faceW / 2 : rig.W * 0.08;
    const face = {x0: nx - r, x1: nx + r, y0: ny - r * 1.2, y1: ny + r * 1.1};
    return {face, head: {x0: face.x0 - r * 0.66, x1: face.x1 + r * 0.66, y0: Math.min(face.y0 - r * 0.6, at(rig.pivot[0], rig.top)[1]), y1: face.y1}};
  }
  const f = rig.face;
  const pts = OVAL.map((i) => at(f[i * 3], f[i * 3 + 1], f[i * 3 + 2]));
  const xs = pts.map((p) => p[0]), ys = pts.map((p) => p[1]);
  const face = {x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys)};
  const w = face.x1 - face.x0;
  const top = at(rig.pivot[0], rig.top)[1];
  // a body painting's top edge may be a raised hand, not the hair: the hair (a wrap, a puff) sits within
  // about a face's height above the brow
  const hair = rig.kind === 'face' ? top : Math.max(top, face.y0 - (face.y1 - face.y0) * 1.1);
  return {face, head: {x0: face.x0 - w / 3, x1: face.x1 + w / 3, y0: Math.min(face.y0, hair), y1: face.y1}};
};

/** Where a named point of the piece is this frame (in the piece's pixels), for props and eyelines. */
export const locate = (rig: Rig, c: Controls, what: 'head' | 'eyes' | 'mouth' | 'wrist-left' | 'wrist-right' | 'feet' | 'top'): [number, number] => {
  const F = (i: number): [number, number] => rig.face ? [rig.face[i * 3], rig.face[i * 3 + 1]] : rig.nose;
  const none = rig.arms.map(() => 0);
  const head = (p: [number, number], z: number) => deformPoint(rig, c, p[0], p[1], z, 1, none, none);
  if (what === 'head') return head(rig.face ? [rig.pivot[0], (F(10)[1] + F(152)[1]) / 2] : rig.nose, 0);
  if (what === 'eyes') return head([(F(33)[0] + F(263)[0]) / 2, (F(33)[1] + F(263)[1]) / 2], 0);
  if (what === 'mouth') return head(F(13), 0);
  if (what === 'top') return head([rig.pivot[0], rig.top], 0);
  if (what === 'feet') return deformPoint(rig, c, rig.feet[0], rig.feet[1], 0, 0, none, none);
  const a = what === 'wrist-left' ? rig.arms[0] : rig.arms[rig.arms.length - 1];
  if (!a) return [rig.W / 2, rig.H * 0.55];
  const w = rig.arms.map((_, i) => (rig.arms[i] === a ? 1 : 0));
  const z = rig.arms.map(() => 0);
  return deformPoint(rig, c, a.wrist.px, a.wrist.py, 0, 0, z, w);
};
