import {frameCamera, moveCamera} from './camera';
import {actingLook, blockSet, eyesOf, type Look, lookFrame, mppOf, pieceFor, scaleOf, type StagePerformer} from './coverage';
import {perform, type Word} from './perform';
import {gripOf, isHeldKind, PROP_GEOMETRY, type PropSpec, type TextFit} from './props';
import {CAPTION_TOP_MIN} from '../look3/CaptionBar';
import {buildRig, type Controls, forearmTurn, locate, type Rig} from './puppet';
import {type Camera, coverFrame, FRAME_H, FRAME_W, place, type Place, project, restCamera} from './set';
import type {StageSpec} from './StageShot';

/**
 * THE STAGE LAYOUT (December 10th, 2026). Everything about a stage shot at a moment that is not paint:
 * the look it is taken as, the camera, where each person stands and what their body does, and where each
 * prop is, at what tilt, how many frame pixels one of its own pixels covers and whose hand is on it.
 * A pure function of the spec, the clock and the words, so StageShot draws from it and the render
 * manifest (look3/textBoxes.ts) measures the same frame without a browser.
 */

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const A = FRAME_W / FRAME_H;

export type PlacedPerson = {perf: StagePerformer; rig: Rig; mark: [number, number]; faces: 'left' | 'right'; flip: boolean;
  near?: boolean; controls?: Controls; toWorld?: (x: number, y: number) => [number, number, number]; depth?: number;
  /** drawn in this look */
  shown: boolean};

export type PlacedProp = {prop: PropSpec; held: boolean;
  /** the world point its `anchor` (fractions of its picture) is set on */
  world: [number, number, number]; anchor: [number, number];
  /** its tilt in the frame's plane (radians, clockwise) and its camera depth */
  rot: number; z: number;
  /** frame px one of its own px covers, at its depth */
  scale: number;
  /** the holder's skin and the side of the prop their hand is on */
  skin?: [number, number, number]; hand?: 'left' | 'right'};

export type StageLayout = {pl: Place; look: Look; subject?: string; cam: Camera; at: [number, number, number];
  people: PlacedPerson[]; props: PlacedProp[]};

/** Unproject a frame point at a camera depth (the camera's small heading ignored). */
export const unproject = (cam: Camera, u: number, v: number, z: number): [number, number, number] =>
  [cam.x + ((u - cam.cu) * A * z) / cam.f, cam.y + ((cam.cv - v) * z) / cam.f, cam.z + z];

/** Who holds a prop at film time t: the giver until its `pass` cue, the taker after. */
export const holderAt = (q: PropSpec, t: number): string | undefined => {
  if (!q.held_by) return undefined;
  const pass = q.cues.find((c) => c.do === 'pass')?.t;
  return q.pass_to && pass !== undefined && t >= pass ? q.pass_to : q.held_by;
};

/** The cues a performer acts in this shot: their own, and the reach of a hand-over they give or take. */
const cuesOf = (spec: StageSpec, p: StagePerformer) => {
  const cues = [...(p.cues ?? [])];
  for (const q of spec.props ?? []) {
    const pass = q.cues.find((c) => c.do === 'pass')?.t;
    if (pass === undefined || !q.pass_to) continue;
    if (q.held_by === p.char) cues.push({t: pass, do: 'hand-over', hold: 0.35});
    if (q.pass_to === p.char) cues.push({t: pass, do: 'take', hold: 0.5});
  }
  return cues;
};

export const stageLayout = (spec: StageSpec, t: number, words: Word[]): StageLayout => {
  const pl = place(spec.place);
  const props = spec.props ?? [];
  const look = actingLook(spec.look, spec.cast, props, spec.t0, spec.t1);
  const blocking = blockSet(pl, spec.cast);
  const marks = spec.cast.map((p, i) => {
    let m = blocking[i].mark;
    if (p.walk_to && p.walk_t) {
      const k = clamp((t - p.walk_t[0]) / Math.max(0.1, p.walk_t[1] - p.walk_t[0]), 0, 1);
      const e = k * k * (3 - 2 * k);
      m = [m[0] + (p.walk_to[0] - m[0]) * e, m[1] + (p.walk_to[1] - m[1]) * e];
    }
    return m;
  });
  // a wide taken as a medium for its acting needs a subject: the one whose hands act
  let subject = spec.subject;
  if (look !== spec.look && look === 'medium' && !spec.cast.some((p) => p.char === subject)) subject = spec.cast[0]?.char;
  const subjIdx = spec.cast.findIndex((p) => p.char === subject);
  const subjProp = props.find((q) => q.id === subject || q.kind === subject);

  const people: PlacedPerson[] = spec.cast.map((p, i) => {
    const rig = buildRig(pieceFor(p, look, i === subjIdx));
    const faces = blocking[i].faces;
    const flip = (faces === 'right' && rig.yaw < -0.1) || (faces === 'left' && rig.yaw > 0.1);
    return {perf: p, rig, mark: marks[i], faces, flip, shown: false};
  });

  // what a person holding a prop does with that arm, and where the hand is, at a moment (piece px)
  const holdSide = (pp: PlacedPerson): 'left' | 'right' => pp.faces;   // the hand on the side they face
  const performer = (pp: PlacedPerson, others: PlacedPerson[], tt: number) => {
    const restLook = others.length ? clamp(Math.sign(others[0].mark[0] - pp.mark[0]) * 0.75, -0.75, 0.75)
      : (pp.faces === 'right' ? 0.5 : -0.5);
    const cues = cuesOf(spec, pp.perf).map((c) => {
      const m = c.do.match(/^look:(.+)$/);
      if (!m) return c;
      const target = m[1];
      const who = people.find((q) => q.perf.char === target);
      const prop = props.find((q) => q.id === target || q.kind === target);
      const tx = who ? who.mark[0] : prop ? (prop.at?.[0] ?? pp.mark[0]) : null;
      if (tx === null) return c;
      const dir = clamp((tx - pp.mark[0]) * 0.9, -1, 1);
      return {...c, do: `look:${(Math.abs(dir) < 0.15 ? Math.sign(dir || 1) * 0.15 : dir).toFixed(3)}`};
    });
    const holds = props.some((q) => holderAt(q, tt) === pp.perf.char);
    return perform({char: pp.perf.char, says: pp.perf.speaks ?? [], cues, rest_look: restLook,
      painted_yaw: pp.rig.yaw, flip: pp.flip, expr: (pp.perf.expr as never) ?? 'neutral', env: spec.env, env_t0: spec.env_t0,
      accents: spec.accents, holding: holds ? holdSide(pp) : undefined}, words, tt);
  };
  /** the painting's own arm that is on the screen side `side` */
  const armFor = (pp: PlacedPerson, side: 'left' | 'right'): 'left' | 'right' =>
    side === 'right' ? (pp.flip ? 'left' : 'right') : (pp.flip ? 'right' : 'left');
  const toWorldOf = (pp: PlacedPerson) => {
    const mpp = mppOf(pp.rig), fs = pp.flip ? -1 : 1;
    const [fx, fy] = pp.rig.feet;
    return (x: number, y: number): [number, number, number] =>
      [pp.mark[0] + (x - fx) * mpp * fs, pl.floorY + (fy - y) * mpp, pp.mark[1]];
  };

  // the subject's point and the frame built on it
  let at: [number, number, number];
  let size: number | undefined;
  let focusM: [number, number] | undefined;
  let facing: 'left' | 'right' = 'right';
  if (subjProp) {
    const g = PROP_GEOMETRY[subjProp.kind];
    const tm = (spec.t0 + spec.t1) / 2;
    const holder = people.find((q) => q.perf.char === holderAt(subjProp, tm));
    if (holder && holder.rig.kind === 'pose') {
      // a held prop is framed where the hand holds it at the middle of the shot
      const side = holdSide(holder);
      const c = performer(holder, people.filter((q) => q !== holder), tm);
      const hand = toWorldOf(holder)(...locate(holder.rig, c, armFor(holder, side) === 'left' ? 'hand-left' : 'hand-right'));
      const grip = gripOf(subjProp.kind, side === 'right' ? 'left' : 'right');
      const left = hand[0] - grip[0] * g.size_m[0], top = hand[1] + grip[1] * g.size_m[1];
      at = [left + g.focus.at[0] * g.size_m[0], top - g.focus.at[1] * g.size_m[1], hand[2] - 0.08];
    } else {
      const base = subjProp.at ?? [0, pl.floorY, 4];
      const left = base[0] - g.size_m[0] * g.anchor[0];
      const top = base[1] + g.size_m[1] * g.anchor[1];
      at = [left + g.focus.at[0] * g.size_m[0], top - g.focus.at[1] * g.size_m[1], base[2]];
    }
    focusM = g.focus.size_m;
    size = g.focus.size_m[1];
  } else if (subjIdx >= 0) {
    at = eyesOf(pl, spec.cast[subjIdx].char, marks[subjIdx]);
    facing = people[subjIdx].faces;
  } else {
    // no subject: the middle of the set
    const xs = marks.map((m) => m[0]), zs = marks.map((m) => m[1]);
    at = [xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), pl.floorY + 1.5, zs.reduce((a, b) => a + b, 0) / Math.max(1, zs.length)];
  }
  if (look === 'two' && subjIdx < 0) facing = 'right';
  const faceH = subjIdx >= 0 ? scaleOf(spec.cast[subjIdx].char).faceM * 1.25 : 0.26;
  if (look === 'two') {
    // a portrait frame is narrow: hold everyone across it, with a little air; the eyes' height is the subject's
    const xs = marks.map((m) => m[0]);
    const spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    size = Math.max(2.0, (spread + 1.1) * (FRAME_H / FRAME_W) * 0.92);
    const eyeY = subjIdx >= 0 ? at[1] : pl.floorY + (spec.cast[0] ? scaleOf(spec.cast[0].char).eyeUp : 1.6);
    at = [(Math.max(...xs) + Math.min(...xs)) / 2, eyeY, at[2]];
  }
  let base: Camera;
  let pivot: [number, number] = [0.5, 0.45];
  if (look === 'wide') {
    base = coverFrame(pl, {...restCamera(pl), mirror: !!spec.mirror, aperture: 0.12, focus: at[2]});
  } else {
    const fr = lookFrame(look, at, facing, {size_m: size, mirror: spec.mirror || look === 'reverse', faceH_m: faceH, focus_m: focusM});
    base = frameCamera(pl, fr);
    pivot = [fr.u, fr.v];
  }
  const cam = moveCamera(pl, base, spec.camera ?? {move: 'hold'}, t, spec.t0, spec.t1, at, pivot);

  // over the shoulder: the other person, near the lens, dark and soft at the frame's edge
  if (look === 'ots' && spec.over) {
    const oi = spec.cast.findIndex((p) => p.char === spec.over);
    if (oi >= 0) {
      const p = people[oi];
      p.rig = buildRig(`${p.perf.char}--face-neutral`);
      p.flip = (p.faces === 'right' && p.rig.yaw < -0.1) || (p.faces === 'left' && p.rig.yaw > 0.1);
      p.near = true;
    }
  }

  const placedProps: PlacedProp[] = [];
  const ppm = (z: number) => (cam.f * FRAME_H) / Math.max(0.05, z);   // frame px a metre at depth z
  for (const p of people) {
    const isSubj = p.perf.char === subject;
    // a close look shows only its subject (and the shoulder in an ots); a body look shows everyone
    if ((look === 'close' || look === 'ots') && !isSubj && !p.near) continue;
    if (p.rig.kind === 'face' && !isSubj && !p.near) continue;
    const s = scaleOf(p.perf.char);
    const mpp = mppOf(p.rig);
    const fs = p.flip ? -1 : 1;
    let toWorld: (x: number, y: number) => [number, number, number];
    let depth: number;
    if (p.near) {
      // the shoulder sits a third of the way to the subject, at the frame's edge opposite the subject
      const d = Math.hypot(at[0] - cam.x, at[2] - cam.z);
      const zc = d * 0.36;
      const u = p.faces === 'right' ? 0.08 : 0.92;
      const w = unproject(cam, u, 0.7, zc);
      const nose = p.rig.nose;
      toWorld = (x, y) => [w[0] + (x - nose[0]) * mpp * fs, w[1] + (nose[1] - y) * mpp, w[2]];
      depth = zc;
    } else if (p.rig.kind === 'face') {
      const nose = p.rig.nose;
      const ny = pl.floorY + s.noseUp;
      toWorld = (x, y) => [p.mark[0] + (x - nose[0]) * mpp * fs, ny + (nose[1] - y) * mpp, p.mark[1]];
      depth = project(cam, [p.mark[0], ny, p.mark[1]])[2];
    } else {
      toWorld = toWorldOf(p);
      depth = project(cam, [p.mark[0], pl.floorY + 1, p.mark[1]])[2];
    }
    if (depth < 0.15) continue;
    p.controls = performer(p, people.filter((q) => q !== p), t);
    p.toWorld = toWorld;
    p.depth = depth;
    p.shown = true;
    // props this performer holds ride on their hand: the grip in the palm, tilted with the forearm
    if (p.rig.kind !== 'pose' || p.near) continue;
    for (const prop of props.filter((q) => holderAt(q, t) === p.perf.char)) {
      const side = holdSide(p);
      const arm = armFor(p, side);
      const hp = locate(p.rig, p.controls, arm === 'left' ? 'hand-left' : 'hand-right');
      const hw = toWorld(hp[0], hp[1]);
      const w: [number, number, number] = [hw[0], hw[1], hw[2] - 0.08];
      const z = project(cam, w)[2];
      if (z < 0.1) continue;
      const g = PROP_GEOMETRY[prop.kind];
      // the hand is on the prop's side nearer the body: a person facing right holds it by its left edge
      const hand = side === 'right' ? 'left' : 'right';
      const turn = forearmTurn(p.rig, p.controls, arm) * (p.flip ? -1 : 1);
      placedProps.push({prop, held: true, world: w, anchor: gripOf(prop.kind, hand), rot: clamp(turn * (prop.kind === 'tool' ? 0.6 : 0.3), -0.35, 0.35),
        z, scale: ppm(z) * g.size_m[0] / g.W, skin: p.rig.skin, hand});
    }
  }
  for (const prop of props) {
    if (holderAt(prop, t)) continue;
    const g = PROP_GEOMETRY[prop.kind];
    const base = prop.at ?? [0, pl.floorY, 4];
    const z = project(cam, base)[2];
    if (z < 0.1) continue;
    placedProps.push({prop, held: false, world: [base[0], base[1], base[2]], anchor: g.anchor, rot: 0, z,
      scale: ppm(z) * g.size_m[0] / g.W});
  }
  return {pl, look, subject, cam, at, people, props: placedProps};
};

/** A point of a placed prop's picture (its own px) to frame px, with the prop's travel (a stretcher). */
export const propPointToFrame = (lay: StageLayout, pp: PlacedProp, x: number, y: number,
  shift: [number, number, number] = [0, 0, 0]): [number, number] => {
  const g = PROP_GEOMETRY[pp.prop.kind];
  const dx = (x / g.W - pp.anchor[0]) * g.size_m[0], dy = (pp.anchor[1] - y / g.H) * g.size_m[1];
  const c = Math.cos(pp.rot), s = Math.sin(pp.rot);
  const wx = pp.world[0] + shift[0] + dx * c + dy * s, wy = pp.world[1] + shift[1] - dx * s + dy * c;
  const q = project(lay.cam, [wx, wy, pp.world[2] + shift[2]]);
  return [q[0], q[1]];
};

/** Where a prop's words may sit on the frame: the playbook's safe area (T4, x 120 to 900, y 240 to 1248),
 * and above the caption bar's tallest band, so no word is set where a caption would cover it. */
export const PROP_TEXT_SAFE = {x0: 120, x1: 900, y0: 240, y1: CAPTION_TOP_MIN} as const;

/** How a placed prop's words must fit this frame: its scale, and which of its own points land inside
 * PROP_TEXT_SAFE. Drawing and the manifest both set words through this, so they agree. */
export const propFit = (lay: StageLayout, pp: PlacedProp): TextFit => ({
  scale: pp.scale,
  safe: (x, y) => {
    const [fx, fy] = propPointToFrame(lay, pp, x, y);
    return fx >= PROP_TEXT_SAFE.x0 && fx <= PROP_TEXT_SAFE.x1 && fy >= PROP_TEXT_SAFE.y0 && fy <= PROP_TEXT_SAFE.y1;
  },
});

export {isHeldKind};
