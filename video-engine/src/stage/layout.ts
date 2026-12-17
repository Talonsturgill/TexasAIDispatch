import {frameCamera, type Move, moveCamera} from './camera';
import {blockSet, eyesOf, type Look, lookFrame, mppOf, pieceFor, scaleOf, type StagePerformer} from './coverage';
import {perform, type Word} from './perform';
import {drawProp, type PropSpec} from './props';
import {buildRig, type Controls, headBox, restControls, type Rig} from './puppet';
import {type Camera, coverFrame, FRAME_H, FRAME_W, place, type Place, plateUV, project, restCamera} from './set';

/**
 * THE STAGE'S LAYOUT (December 17th, 2026). Where everything in a stage shot is, as geometry only: the
 * camera, every person's painting, mark and placement in the room, and the box their head fills on the
 * frame. StageShot draws from it, and the film's type (the label plate) reads it, so a label is placed
 * against the heads the shot really shows and never over them.
 *
 * WHY THE FRAMING IS FITTED. A close look was a constant: the eyes at 0.34 of the frame and the face
 * filling 0.27 of its height. That put the chin at about y 980 at rest, and a painting's cover zoom or a
 * push-in grows the face about the eyes, so on December 17th the caption bar (top edge y 1064 on a
 * 1080x1920 frame) sat over Banks's chin and mouth at s4-b and s9-b, and the label plate at y 262 sat on
 * her headwrap at s1-c, s1-d, s5-a and s9-b. Every face look is now fitted on the rig's own landmarks over
 * the whole shot, camera move included: the hair's top stays under the label band and the chin above the
 * caption band in every frame of the shot.
 */

/** The caption bar's highest top edge: two lines at 60 px over the 1234 bottom (look3/CaptionBar.tsx). */
export const CAPTION_TOP = 1064;
/** The label band: the plate lands at y 262 and a two-line tag with its source line ends near y 410. */
export const LABEL_BAND_BOTTOM = 420;
/** Air between a head and the type bands. */
export const TYPE_GAP = 24;
/** Looks whose subject's face is the picture: these are fitted between the type bands. */
export const FACE_LOOKS: Look[] = ['close', 'ots', 'medium', 'reverse'];
/** Looks shot from the people's own eye line (a two-shot too: two people seen from a ladder is a void). */
export const EYE_LINE_LOOKS: Look[] = [...FACE_LOOKS, 'two'];

export type StageSpecLike = {
  place: string; look: Look; subject?: string; over?: string; mirror?: boolean;
  cast: StagePerformer[]; props?: PropSpec[]; camera?: Move; t0: number; t1: number;
  env?: number[]; env_t0?: number; accents?: number[];
};

export type Placed = {perf: StagePerformer; rig: Rig; mark: [number, number]; faces: 'left' | 'right'; flip: boolean;
  near?: boolean};

export type Box = {x0: number; y0: number; x1: number; y1: number};
export type HeadOnFrame = {char: string; subject: boolean; edge?: number | null;
  /** hair top to chin, ear to ear, with the hair's spread */
  head: Box;
  /** the face alone: brow to chin, the oval's sides */
  face: Box;
  chin: number};

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const A = FRAME_W / FRAME_H;

/** Unproject a frame point at a camera depth (the camera's small heading ignored). */
export const unproject = (cam: Camera, u: number, v: number, z: number): [number, number, number] =>
  [cam.x + ((u - cam.cu) * A * z) / cam.f, cam.y + ((cam.cv - v) * z) / cam.f, cam.z + z];

const marksAt = (spec: StageSpecLike, pl: Place, t: number) => {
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
  return {blocking, marks};
};

/** The people a look shows, each in the painting that reads at this size. */
const placePeople = (spec: StageSpecLike, blocking: ReturnType<typeof blockSet>, marks: [number, number][]): Placed[] => {
  const subjIdx = spec.cast.findIndex((p) => p.char === spec.subject);
  const placed = spec.cast.map((p, i) => {
    const rig = buildRig(pieceFor(p, spec.look, i === subjIdx));
    const faces = blocking[i].faces;
    const flip = (faces === 'right' && rig.yaw < -0.1) || (faces === 'left' && rig.yaw > 0.1);
    return {perf: p, rig, mark: marks[i], faces, flip} as Placed;
  });
  // over the shoulder: the other person, near the lens, dark and soft at the frame's edge
  if (spec.look === 'ots' && spec.over) {
    const oi = spec.cast.findIndex((p) => p.char === spec.over);
    if (oi >= 0) {
      const p = placed[oi];
      p.rig = buildRig(`${p.perf.char}--face-neutral`);
      p.flip = (p.faces === 'right' && p.rig.yaw < -0.1) || (p.faces === 'left' && p.rig.yaw > 0.1);
      p.near = true;
    }
  }
  return placed;
};

/** The subject's point, the size a frame holds and the side the subject faces. */
const subjectOf = (spec: StageSpecLike, pl: Place, placed: Placed[], marks: [number, number][], t: number) => {
  const look = spec.look;
  const subjIdx = spec.cast.findIndex((p) => p.char === spec.subject);
  const subjProp = (spec.props ?? []).find((q) => q.id === spec.subject || q.kind === spec.subject);
  let at: [number, number, number];
  let size: number | undefined;
  let facing: 'left' | 'right' = 'right';
  if (subjProp) {
    const pf = drawProp(subjProp, t);
    const base = subjProp.at ?? [0, pl.floorY, 4];
    const fo = pf.focus ?? {at: [0.5, 0.5] as [number, number], size_m: pf.size_m};
    const left = base[0] + pf.shift[0] - pf.size_m[0] * pf.anchor[0];
    const top = base[1] + pf.shift[1] + pf.size_m[1] * pf.anchor[1];
    at = [left + fo.at[0] * pf.size_m[0], top - fo.at[1] * pf.size_m[1], base[2] + pf.shift[2]];
    if (subjProp.held_by) {
      const holder = placed.find((q) => q.perf.char === subjProp.held_by);
      if (holder) at = [holder.mark[0], pl.floorY + scaleOf(holder.perf.char).eyeUp * 0.72, holder.mark[1]];
    }
    // fill the frame's height unless the width would spill: a portrait frame is narrow
    size = Math.max(fo.size_m[1], fo.size_m[0] * 1.38);
  } else if (subjIdx >= 0) {
    at = eyesOf(pl, spec.cast[subjIdx].char, marks[subjIdx]);
    facing = placed[subjIdx].faces;
  } else {
    const xs = marks.map((m) => m[0]), zs = marks.map((m) => m[1]);
    at = [xs.reduce((a, b) => a + b, 0) / Math.max(1, xs.length), pl.floorY + 1.5, zs.reduce((a, b) => a + b, 0) / Math.max(1, zs.length)];
  }
  if (look === 'two' && subjIdx < 0) facing = 'right';
  const faceH = subjIdx >= 0 ? scaleOf(spec.cast[subjIdx].char).faceM * 1.25 : 0.26;
  if (look === 'two') {
    const xs = marks.map((m) => m[0]);
    const spread = xs.length ? Math.max(...xs) - Math.min(...xs) : 0;
    size = Math.max(2.0, (spread + 1.1) * (FRAME_H / FRAME_W) * 0.92);
    at = [(Math.max(...xs) + Math.min(...xs)) / 2, at[1], at[2]];
  }
  return {at, size, facing, faceH, subjIdx};
};

/** A person's painting to world metres, and its depth from the lens. */
export const toWorldOf = (p: Placed, pl: Place, cam: Camera, at: [number, number, number]) => {
  const s = scaleOf(p.perf.char);
  const mpp = mppOf(p.rig);
  const fs = p.flip ? -1 : 1;
  if (p.near) {
    // the shoulder sits a third of the way to the subject, at the frame's edge opposite the subject
    const d = Math.hypot(at[0] - cam.x, at[2] - cam.z);
    const zc = d * 0.36;
    const u = p.faces === 'right' ? 0.08 : 0.92;
    const w = unproject(cam, u, 0.7, zc);
    const nose = p.rig.nose;
    return {toWorld: (x: number, y: number): [number, number, number] => [w[0] + (x - nose[0]) * mpp * fs, w[1] + (nose[1] - y) * mpp, w[2]],
      depth: zc};
  }
  if (p.rig.kind === 'face') {
    const nose = p.rig.nose;
    const ny = pl.floorY + s.noseUp;
    return {toWorld: (x: number, y: number): [number, number, number] => [p.mark[0] + (x - nose[0]) * mpp * fs, ny + (nose[1] - y) * mpp, p.mark[1]],
      depth: project(cam, [p.mark[0], ny, p.mark[1]])[2]};
  }
  const [fx, fy] = p.rig.feet;
  return {toWorld: (x: number, y: number): [number, number, number] => [p.mark[0] + (x - fx) * mpp * fs, pl.floorY + (fy - y) * mpp, p.mark[1]],
    depth: project(cam, [p.mark[0], pl.floorY + 1, p.mark[1]])[2]};
};

/** Is this person drawn in this look? A close look shows its subject (and the shoulder in an ots). */
export const shownIn = (spec: StageSpecLike, p: Placed) => {
  const isSubj = p.perf.char === spec.subject;
  if ((spec.look === 'close' || spec.look === 'ots') && !isSubj && !p.near) return false;
  if (p.rig.kind === 'face' && !isSubj && !p.near) return false;
  return true;
};

/** A head box in frame pixels: the rig's head box (hair top to chin) carried through its placement. */
const headOnFrame = (p: Placed, c: Controls, toWorld: (x: number, y: number) => [number, number, number], cam: Camera) => {
  const hb = headBox(p.rig, c);
  const proj = (x: number, y: number) => project(cam, toWorld(x, y));
  const pts = (b: Box) => [proj(b.x0, b.y0), proj(b.x1, b.y0), proj(b.x0, b.y1), proj(b.x1, b.y1)];
  const box = (q: number[][]): Box => ({x0: Math.min(...q.map((v) => v[0])), x1: Math.max(...q.map((v) => v[0])),
    y0: Math.min(...q.map((v) => v[1])), y1: Math.max(...q.map((v) => v[1]))});
  const head = box(pts(hb.head));
  const face = box(pts(hb.face));
  return {head, face, chin: face.y1};
};

/** Where a painting's cut bottom edge lands on the frame: its highest point, across the canvas. */
const cutEdgeOnFrame = (p: Placed, toWorld: (x: number, y: number) => [number, number, number], cam: Camera) => {
  const r = p.rig;
  let y = Infinity;
  for (const k of [0.15, 0.5, 0.85]) y = Math.min(y, project(cam, toWorld(r.W * k, r.bottom))[1]);
  return y;
};
/** The lane a narrow label takes beside a head: its card, its eyelet and the gaps (look3/Plate.tsx). */
export const LABEL_LANE = 340 + 40 + 20 + 24;
/** The cut edge stays this far under the frame's bottom. */
export const EDGE_BELOW = FRAME_H + 8;

const REST: Controls = restControls();

/**
 * The frame for a face look, fitted on the subject's landmarks over the whole shot. Starting from the
 * look's composition, the eyes move up the frame and the face gets smaller (never larger) until, at every
 * sampled moment of the move, the subject's hair stays under the label band and the chin, with room for
 * an open jaw and a nod, stays above the caption band.
 */
const fittedCamera = (spec: StageSpecLike, pl: Place, placed: Placed[], at: [number, number, number],
  facing: 'left' | 'right', size: number | undefined, faceH: number, subjIdx: number) => {
  const look = spec.look;
  const fr0 = lookFrame(look, at, facing, {size_m: size, mirror: spec.mirror || look === 'reverse', faceH_m: faceH});
  const fits = subjIdx >= 0 && FACE_LOOKS.includes(look);
  const subj = fits ? placed[subjIdx] : null;
  const samples = 9;
  const lo = LABEL_BAND_BOTTOM + TYPE_GAP, hi = CAPTION_TOP - TYPE_GAP;
  const fitAt = (rise: number | undefined) => {
    let fr = rise === undefined ? fr0 : {...fr0, rise};
    const build = () => ({base: frameCamera(pl, fr), pivot: [fr.u, fr.v] as [number, number]});
    let {base, pivot} = build();
    let fill0 = fr.fill;
    // A bust (a face painting) or a body painted off at the knees has a cut edge where the canvas stops.
    // That edge is never in frame: on December 17th, 2026 the first fitted closes floated Banks's bust
    // in the air with a straight cut across her chest. Its lowest point stays under the frame.
    const edged = !!subj && (subj.rig.kind === 'face' || subj.rig.cropped);
    const worst = (who: Placed) => {
      let top = Infinity, chin = -Infinity, faceTall = 0, edge = Infinity, x0 = Infinity, x1 = -Infinity;
      for (let i = 0; i < samples; i++) {
        const t = spec.t0 + ((spec.t1 - spec.t0) * i) / (samples - 1);
        const cam = moveCamera(pl, base, spec.camera ?? {move: 'hold'}, t, spec.t0, spec.t1, at, pivot);
        const {toWorld} = toWorldOf(who, pl, cam, at);
        const h = headOnFrame(who, REST, toWorld, cam);
        top = Math.min(top, h.head.y0);
        chin = Math.max(chin, h.chin);
        faceTall = Math.max(faceTall, h.face.y1 - h.face.y0);
        if (edged) edge = Math.min(edge, cutEdgeOnFrame(who, toWorld, cam));
        x0 = Math.min(x0, h.head.x0);
        x1 = Math.max(x1, h.head.x1);
      }
      // a nod and an open jaw move the chin by up to about a sixth of the face
      return {top, chin: chin + faceTall * 0.16, edge, x0, x1};
    };
    const fitEdge = (who: Placed) => {
      // the chin above the captions and the cut edge below the frame: hold the face as large as that
      // takes, cropping the crown before showing the cut (a close-up cropped at the hair is a close-up)
      for (let it = 0; it < 24; it++) {
        const w = worst(who);
        const overChin = w.chin - hi, short = EDGE_BELOW - w.edge;
        if (overChin <= 0.5 && short <= 0.5) {
          // room to spare below: bring a cropped crown back into frame, as far as the edge allows
          const back = Math.min(lo - w.top, w.edge - EDGE_BELOW, hi - w.chin);
          if (back > 2) { fr = {...fr, v: fr.v + back / FRAME_H}; ({base, pivot} = build()); continue; }
          break;
        }
        if (overChin > 0.5) {
          fr = {...fr, v: fr.v - (overChin + 1) / FRAME_H};
        } else if (hi - w.chin > 2) {
          fr = {...fr, v: fr.v + Math.min(short, hi - w.chin - 1) / FRAME_H};
        } else {
          // the chin is at the captions and the edge still shows: a closer lens, about the chin
          const k = clamp((EDGE_BELOW - w.chin) / Math.max(1, w.edge - w.chin), 1.01, 1.6);
          fr = {...fr, fill: Math.min(fill0 * 4, fr.fill * k)};
        }
        ({base, pivot} = build());
      }
    };
    const fitBands = (who: Placed) => {
      for (let it = 0; it < 14; it++) {
        const w = worst(who);
        const overChin = w.chin - hi, underTop = lo - w.top;
        if (overChin <= 0.5 && underTop <= 0.5) break;
        const span = w.chin - w.top;
        if (span > hi - lo || (overChin > 0 && underTop > 0)) {
          // the head is taller than the room between the bands: hold a smaller face, centred in the room
          const k = clamp(((hi - lo) / Math.max(1, span)) * 0.98, 0.5, 0.98);
          fr = {...fr, fill: Math.max(fill0 * 0.45, fr.fill * k)};
        } else if (overChin > 0) {
          fr = {...fr, v: fr.v - (overChin + 2) / FRAME_H};
        } else {
          fr = {...fr, v: fr.v + (underTop + 2) / FRAME_H};
        }
        ({base, pivot} = build());
      }
    };
    // LOOK ROOM THAT HOLDS A LABEL. The space the face looks into is where the scene's label stands
    // (look3/Plate.tsx placePlate), so a face look keeps a lane of it, as wide as a narrow plate, clear of
    // the head over the whole move, when the head is small enough to leave one.
    const leadRoom = (who: Placed) => {
      const w = worst(who);
      const lane = LABEL_LANE;
      const dx = facing === 'right' ? Math.min(0, FRAME_W - 24 - lane - w.x1) : Math.max(0, 24 + lane - w.x0);
      const fitIn = facing === 'right' ? Math.max(dx, 24 - w.x0) : Math.min(dx, FRAME_W - 24 - w.x1);
      const move = clamp(fitIn, -0.12 * FRAME_W, 0.12 * FRAME_W);
      if (Math.abs(move) < 2) return;
      fr = {...fr, u: fr.u + move / FRAME_W};
      ({base, pivot} = build());
    };
    // a frame that would show a spot of the painting magnified widens until the place is behind the people
    const voidAt = () => [spec.t0, spec.t1].some((t) =>
      isVoid(backdropSpan({pl, cam: moveCamera(pl, base, spec.camera ?? {move: 'hold'}, t, spec.t0, spec.t1, at, pivot), at, placed})));
    for (let widen = 0; widen < 7; widen++) {
      if (subj) (edged ? fitEdge : fitBands)(subj);
      if (subj) leadRoom(subj);
      if (look === 'insert' || edged || !voidAt()) break;
      fill0 *= 0.8;
      fr = {...fr, fill: fr.fill * 0.8};
      ({base, pivot} = build());
    }
    return {base, pivot, fr};
  };
  // An operator shoots a face from its own height. The painter's eye can stand metres up (4 m on the
  // refinery quay), and a lens that high looks down on the face: the ground behind the head fills the
  // frame as a blurred void, and any travel toward the subject slides the face down the frame. So a
  // face look's camera stands at the subject's eye line, and the place's skyline is behind the head.
  // (A mark nearer than the painted ground's near edge has no painting under it at any height; the
  // shot plan refuses it, scripts/shot_plan.py.)
  return fitAt(subjIdx >= 0 && EYE_LINE_LOOKS.includes(look) ? at[1] : undefined);
};

const camCache = new Map<string, {base: Camera; pivot: [number, number]}>();
const camKey = (spec: StageSpecLike) => JSON.stringify([spec.place, spec.look, spec.subject, spec.over, spec.mirror,
  spec.cast.map((c) => [c.char, c.pose, c.mark, c.faces, c.walk_to, c.walk_t, c.expr]), spec.camera, spec.t0, spec.t1,
  (spec.props ?? []).map((p) => [p.kind, p.id, p.at, p.held_by])]);

export type Layout = {pl: Place; cam: Camera; at: [number, number, number]; placed: Placed[]};

/** The camera and the people of a stage shot at film second t. */
export const stageLayout = (spec: StageSpecLike, t: number): Layout => {
  const pl = place(spec.place);
  const {blocking, marks} = marksAt(spec, pl, t);
  const placed = placePeople(spec, blocking, marks);
  const {at, size, facing, faceH, subjIdx} = subjectOf(spec, pl, placed, marks, t);
  let base: Camera;
  let pivot: [number, number] = [0.5, 0.45];
  if (spec.look === 'wide') {
    base = coverFrame(pl, {...restCamera(pl), mirror: !!spec.mirror, aperture: 0.12, focus: at[2]});
  } else {
    // a walk moves the marks, so only a shot whose people stand still can keep its fitted frame
    const walking = spec.cast.some((c) => c.walk_to);
    const key = walking ? '' : camKey(spec);
    const have = key ? camCache.get(key) : undefined;
    if (have) ({base, pivot} = have);
    else {
      ({base, pivot} = fittedCamera(spec, pl, placed, at, facing, size, faceH, subjIdx));
      if (key) camCache.set(key, {base, pivot});
    }
  }
  const cam = moveCamera(pl, base, spec.camera ?? {move: 'hold'}, t, spec.t0, spec.t1, at, pivot);
  return {pl, cam, at, placed};
};

/** The controls a performer plays this frame (stage/perform.ts), with cue targets resolved to directions. */
export const controlsOf = (spec: StageSpecLike, layout: Layout, p: Placed, words: Word[], t: number): Controls => {
  const {placed} = layout;
  const others = placed.filter((q) => q !== p);
  const restLook = others.length
    ? clamp(Math.sign(others[0].mark[0] - p.mark[0]) * 0.75, -0.75, 0.75)
    : (p.faces === 'right' ? 0.5 : -0.5);
  const cues = (p.perf.cues ?? []).map((c) => {
    const m = c.do.match(/^look:(.+)$/);
    if (!m) return c;
    const target = m[1];
    const who = placed.find((q) => q.perf.char === target);
    const prop = (spec.props ?? []).find((q) => q.id === target || q.kind === target);
    const tx = who ? who.mark[0] : prop ? (prop.at?.[0] ?? p.mark[0]) : null;
    if (tx === null) return c;
    const dir = clamp((tx - p.mark[0]) * 0.9, -1, 1);
    return {...c, do: `look:${(Math.abs(dir) < 0.15 ? Math.sign(dir || 1) * 0.15 : dir).toFixed(3)}`};
  });
  return perform({char: p.perf.char, says: p.perf.speaks ?? [], cues, rest_look: restLook,
    painted_yaw: p.rig.yaw, flip: p.flip, expr: (p.perf.expr as never) ?? 'neutral', env: spec.env, env_t0: spec.env_t0,
    accents: spec.accents}, words, t);
};

/** Every head the shot shows at film second t, in frame pixels, for placing type clear of them. */
export const stageHeads = (spec: StageSpecLike, t: number, words: Word[] = []): HeadOnFrame[] => {
  const layout = stageLayout(spec, t);
  const out: HeadOnFrame[] = [];
  for (const p of layout.placed) {
    if (!shownIn(spec, p)) continue;
    const {toWorld, depth} = toWorldOf(p, layout.pl, layout.cam, layout.at);
    if (depth < 0.15) continue;
    const c = controlsOf(spec, layout, p, words, t);
    const h = headOnFrame(p, c, toWorld, layout.cam);
    // the cut bottom edge of a bust or a body painted off at the knees, where it lands (null: feet on the floor)
    const edge = p.rig.kind === 'face' || p.rig.cropped ? cutEdgeOnFrame(p, toWorld, layout.cam) : null;
    out.push({char: p.perf.char, subject: p.perf.char === spec.subject, ...h, edge});
  }
  return out;
};

/**
 * HOW MUCH OF THE PLACE THE FRAME SHOWS (December 17th, 2026). A ray through each point of a 5 by 9 grid
 * over the frame is followed from the lens into the painting's room (the same box stage/set.ts builds) and
 * read back as a point of the painting. The spread of those points is how much of the place is behind
 * the people. On December 17th every stage close and medium read one spot of the quay's ground, two to
 * five metres behind the subject, magnified to fill the frame: 0.00 to 0.12 of the painting's width and
 * 0.01 of its height. Three judges called it a purple curtain and a blurred void. A frame that shows less
 * than VOID_SPAN of the painting in either direction is a void, and the engine does not shoot it.
 */
export const VOID_SPAN = {u: 0.14, v: 0.1};
export const backdropSpan = (layout: Layout): {u: number; v: number} => {
  const {pl, cam} = layout;
  const us: number[] = [], vs: number[] = [];
  for (let a = 0; a < 5; a++) {
    for (let b = 0; b < 9; b++) {
      const q = plateUV(pl, cam, 0.06 + 0.22 * a, 0.04 + 0.115 * b);
      if (!q) continue;
      us.push(Math.min(1, Math.max(0, q[0])));
      vs.push(Math.min(1, Math.max(0, q[1])));
    }
  }
  if (us.length < 2) return {u: 0, v: 0};
  return {u: Math.max(...us) - Math.min(...us), v: Math.max(...vs) - Math.min(...vs)};
};

/** A void: the frame shows a spot of the painting magnified, not the place. */
export const isVoid = (span: {u: number; v: number}) => span.u < VOID_SPAN.u || span.v < VOID_SPAN.v;

/**
 * Every head a shot shows across its whole length (each person's boxes joined over the shot, every
 * nod and camera move included), so the type is placed once per shot and holds still while the people
 * move under it.
 */
const overCache = new WeakMap<object, HeadOnFrame[]>();
export const stageHeadsOver = (shot: StageSpecLike, words: Word[] = [], voice: {env?: number[]; accents?: number[]} = {}):
  HeadOnFrame[] => {
  const have = overCache.get(shot);
  if (have) return have;
  // the voice the film carries once on the board, as StageFilm hands it to the shot
  const spec = {...shot, env: shot.env ?? voice.env, env_t0: shot.env ? shot.env_t0 : 0, accents: shot.accents ?? voice.accents};
  const by = new Map<string, HeadOnFrame>();
  const n = 9;
  for (let i = 0; i < n; i++) {
    const t = spec.t0 + ((spec.t1 - spec.t0) * i) / (n - 1) - (i === n - 1 ? 1e-3 : 0);
    for (const h of stageHeads(spec, t, words)) {
      const o = by.get(h.char);
      if (!o) { by.set(h.char, {...h, head: {...h.head}, face: {...h.face}}); continue; }
      for (const k of ['head', 'face'] as const) {
        o[k] = {x0: Math.min(o[k].x0, h[k].x0), y0: Math.min(o[k].y0, h[k].y0), x1: Math.max(o[k].x1, h[k].x1), y1: Math.max(o[k].y1, h[k].y1)};
      }
      o.chin = Math.max(o.chin, h.chin);
    }
  }
  const out = [...by.values()];
  overCache.set(shot, out);
  return out;
};
