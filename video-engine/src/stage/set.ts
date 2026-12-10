import {STAGE_LOOK} from './look';
import placesJson from './places.json';

/**
 * THE SET AND THE CAMERA (December 9th, 2026). A painted backdrop is a flat picture. Here it becomes a
 * room: every pixel gets a depth from a box model of the painting (the back wall, the floor, the
 * ceiling and the side walls meeting at the painter's vanishing point, after Horry, Anjyo and Arai's
 * "Tour into the picture"), and a camera with a position, a heading and a lens looks through it. A
 * dolly moves the camera into the room, so the near floor and the people standing on it slide past
 * the far wall at their own speeds: parallax that comes from geometry, not from layers sliding at
 * made-up rates. Pan and tilt turn the camera. A push changes the lens. People stand on the same floor
 * the plate shows and are scaled by the same perspective.
 *
 * Units are metres. The painting was "shot" by a reference camera at the origin looking down +z, with
 * its principal point on the vanishing point (a shift lens, so verticals stay vertical, as painters
 * draw them). The frame is 1080 by 1920.
 */

export const FRAME_W = 1080, FRAME_H = 1920;
/** focal length in frame heights (about a 45 degree vertical field of view) */
export const F0 = 1.2;
const A = FRAME_W / FRAME_H;

type PlaceSpec = {kind: 'interior' | 'exterior'; vp: [number, number]; back?: [number, number, number, number];
  far_m?: number; eye_m: number};
const PLACES = (placesJson as unknown as {places: Record<string, PlaceSpec>; ambient: Record<string, [number, number, number]>});

export type Place = PlaceSpec & {id: string; ambient: [number, number, number];
  /** box planes, metres: floor y, ceiling y, left x, right x, back z */
  floorY: number; ceilY: number; leftX: number; rightX: number; backZ: number};

export const place = (id: string): Place => {
  const p = PLACES.places[id];
  if (!p) throw new Error(`stage: no set geometry for place "${id}". Add it to video-engine/src/stage/places.json.`);
  const ambient = (PLACES.ambient[id] ?? [150, 140, 130]) as [number, number, number];
  const [vu, vv] = p.vp;
  if (p.kind === 'interior' && p.back) {
    const [u0, v0, u1, v1] = p.back;
    // the floor meets the back wall at its bottom edge, eye_m below the eye: that fixes the wall's distance
    const backZ = (p.eye_m * F0) / Math.max(0.02, v1 - vv);
    return {...p, id, ambient, backZ, floorY: -p.eye_m, ceilY: ((vv - v0) * backZ) / F0,
      leftX: ((u0 - vu) * A * backZ) / F0, rightX: ((u1 - vu) * A * backZ) / F0};
  }
  return {...p, id, ambient, backZ: p.far_m ?? 300, floorY: -p.eye_m, ceilY: Infinity, leftX: -Infinity, rightX: Infinity};
};

export const placeIds = (): string[] => Object.keys(PLACES.places);

/** Depth of the painting at (u, v): where the reference camera's ray through it meets the box. */
export const plateDepth = (pl: Place, u: number, v: number): number => {
  const [vu, vv] = pl.vp;
  const dx = ((u - vu) * A) / F0, dy = (vv - v) / F0;   // ray (dx, dy, 1)
  let t = pl.backZ;
  if (dy < -1e-6) t = Math.min(t, pl.floorY / dy);
  if (dy > 1e-6 && Number.isFinite(pl.ceilY)) t = Math.min(t, pl.ceilY / dy);
  if (dx < -1e-6 && Number.isFinite(pl.leftX)) t = Math.min(t, pl.leftX / dx);
  if (dx > 1e-6 && Number.isFinite(pl.rightX)) t = Math.min(t, pl.rightX / dx);
  return Math.max(0.35, t);
};

/** The world point a plate pixel stands for. */
export const platePoint = (pl: Place, u: number, v: number): [number, number, number] => {
  const z = plateDepth(pl, u, v);
  return [((u - pl.vp[0]) * A * z) / F0, ((pl.vp[1] - v) * z) / F0, z];
};

export type Camera = {
  /** position, metres */
  x: number; y: number; z: number;
  /** heading, degrees: yaw turns right, pitch tilts up, roll turns clockwise */
  yaw: number; pitch: number; roll: number;
  /** lens: focal length in frame heights */
  f: number;
  /** where the optical axis meets the frame, in fractions (a shift lens) */
  cu: number; cv: number;
  /** focus distance (metres) and aperture (0 pinhole to 1 very shallow) */
  focus: number; aperture: number;
  /** a mirrored plate: the reverse side of the room */
  mirror: boolean;
};

export const restCamera = (pl: Place): Camera => ({x: 0, y: 0, z: 0, yaw: 0, pitch: 0, roll: 0, f: F0,
  cu: pl.vp[0], cv: pl.vp[1], focus: 4, aperture: 0.2, mirror: false});

const rad = Math.PI / 180;

/** World point to frame pixels (and the camera-space depth). */
export const project = (cam: Camera, p: [number, number, number]): [number, number, number] => {
  let x = p[0] - cam.x, y = p[1] - cam.y, z = p[2] - cam.z;
  // undo the camera's heading: yaw about y, then pitch about x, then roll about z
  const cy = Math.cos(-cam.yaw * rad), sy = Math.sin(-cam.yaw * rad);
  [x, z] = [x * cy + z * sy, -x * sy + z * cy];
  const cp = Math.cos(-cam.pitch * rad), sp = Math.sin(-cam.pitch * rad);
  [y, z] = [y * cp - z * sp, y * sp + z * cp];
  const cr = Math.cos(cam.roll * rad), sr = Math.sin(cam.roll * rad);
  [x, y] = [x * cr - y * sr, x * sr + y * cr];
  const zz = Math.max(0.05, z);
  const u = cam.cu + (x * cam.f) / (A * zz);
  const v = cam.cv - (y * cam.f) / zz;
  return [u * FRAME_W, v * FRAME_H, z];
};

/** The plate as a mesh: grid vertices on the painting, each carried to its world point. */
export type PlateMesh = {cols: number; rows: number; world: Float32Array; uv: Float32Array; index: Uint32Array; depth: Float32Array};
const meshes = new Map<string, PlateMesh>();
export const APRON_U = 0.22, APRON_V = 0.18;
export const plateMesh = (pl: Place): PlateMesh => {
  const have = meshes.get(pl.id);
  if (have) return have;
  // the mesh runs past the painting by an apron on every side, read mirrored (gl.ts), so a camera that
  // moves into the room or sideways still has a room at the frame's edge: soft, out of focus, and far
  // better than the painting's hard border or a zoom that hides it
  const cols = 60, rows = 104;
  const n = (cols + 1) * (rows + 1);
  const world = new Float32Array(n * 3), uv = new Float32Array(n * 2), depth = new Float32Array(n);
  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= cols; i++) {
      const k = j * (cols + 1) + i;
      const u = -APRON_U + (i / cols) * (1 + 2 * APRON_U), v = -APRON_V + (j / rows) * (1 + 2 * APRON_V);
      const w = platePoint(pl, u, v);
      world.set(w, k * 3);
      uv.set([u, v], k * 2);
      depth[k] = w[2];
    }
  }
  const index: number[] = [];
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const a = j * (cols + 1) + i, b = a + 1, c = a + cols + 1, d = c + 1;
      index.push(a, b, d, a, d, c);
    }
  }
  const m = {cols, rows, world, uv, index: new Uint32Array(index), depth};
  meshes.set(pl.id, m);
  return m;
};

/** Circle of confusion in frame pixels for something at camera-space depth z. */
export const defocus = (cam: Camera, z: number): number => {
  const k = Math.abs(1 - cam.focus / Math.max(0.1, z));
  // the house material keeps only a share of the lens's depth of field (stage/look.ts: painted, not bokeh)
  return Math.min(26, FRAME_H * 0.0055 * cam.aperture * (cam.f / F0) * k) * STAGE_LOOK.depth;
};

/** Project the plate. With `mirror` the painting is read right to left: the far side of the same room. */
export const projectPlate = (pl: Place, cam: Camera) => {
  const m = plateMesh(pl);
  const n = m.depth.length;
  const pos = new Float32Array(n * 2);
  let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
  for (let k = 0; k < n; k++) {
    const w: [number, number, number] = [m.world[k * 3] * (cam.mirror ? -1 : 1), m.world[k * 3 + 1], m.world[k * 3 + 2]];
    const s = project(cam, w);
    pos[k * 2] = s[0];
    pos[k * 2 + 1] = s[1];
  }
  // how much of the frame the plate's outer edge leaves uncovered, by side
  const edge = (k: number) => [pos[k * 2], pos[k * 2 + 1]];
  for (let i = 0; i <= m.cols; i++) {
    const top = edge(i), bot = edge(m.rows * (m.cols + 1) + i);
    minY = Math.min(minY, top[1]);
    maxY = Math.max(maxY, bot[1]);
  }
  for (let j = 0; j <= m.rows; j++) {
    const l = edge(j * (m.cols + 1)), r = edge(j * (m.cols + 1) + m.cols);
    minX = Math.min(minX, cam.mirror ? r[0] : l[0]);
    maxX = Math.max(maxX, cam.mirror ? l[0] : r[0]);
  }
  // the inner bound of each edge matters, not the outer: use the worst row and column
  let leftWorst = -Infinity, rightWorst = Infinity, topWorst = -Infinity, botWorst = Infinity;
  for (let j = 0; j <= m.rows; j++) {
    const l = edge(j * (m.cols + 1))[0], r = edge(j * (m.cols + 1) + m.cols)[0];
    leftWorst = Math.max(leftWorst, cam.mirror ? r : l);
    rightWorst = Math.min(rightWorst, cam.mirror ? l : r);
  }
  for (let i = 0; i <= m.cols; i++) {
    topWorst = Math.max(topWorst, edge(i)[1]);
    botWorst = Math.min(botWorst, edge(m.rows * (m.cols + 1) + i)[1]);
  }
  const uv = m.uv;
  return {pos, uv, index: m.index, depth: m.depth, gaps: {left: leftWorst, right: FRAME_W - rightWorst, top: topWorst,
    bottom: FRAME_H - botWorst}, bounds: {minX, maxX, minY, maxY}};
};

/** Grow the lens until the painting covers the whole frame (never show past its edge). The zoom is
 * about `pivot` (frame fractions), the subject, so the composition holds. */
export const coverFrame = (pl: Place, cam: Camera, pivot: [number, number] = [0.5, 0.5]): Camera => {
  let c = {...cam};
  const pu = Math.min(0.7, Math.max(0.3, pivot[0])), pv = Math.min(0.7, Math.max(0.3, pivot[1]));
  for (let i = 0; i < 8; i++) {
    const {gaps} = projectPlate(pl, c);
    const need = Math.max(gaps.left / (pu * FRAME_W), gaps.right / ((1 - pu) * FRAME_W),
      gaps.top / (pv * FRAME_H), gaps.bottom / ((1 - pv) * FRAME_H));
    if (need <= 0.0004) break;
    const k = Math.min(1.35, 1 + need + 0.004);
    c = {...c, f: c.f * k, cu: pu + (c.cu - pu) * k, cv: pv + (c.cv - pv) * k};
  }
  return c;
};
