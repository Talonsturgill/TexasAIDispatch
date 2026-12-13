import {widthOf} from '../lib/type';
import {STAGE_LOOK} from './look';

/**
 * THE PROPS (December 9th, 2026). Objects that act, drawn in code each frame and set into the room at a
 * real size, so the camera, the focus and the room's light treat them like everything else:
 *
 *   phone      a handset whose screen lights, shows its text and rings (it shakes, rings spread)
 *   monitor    a screen on a stand that types its lines on, letter by letter, with a cursor
 *   stretcher  a gurney that rolls (its wheels turn with the distance it covers)
 *   chart      bars that fill to their values, one after another
 *   map        a Texas outline with routes that draw on and pins that drop
 *
 * HELD IN A HAND (December 10th, 2026). 46 of 75 review rounds on eleven editions marked the same thing:
 * "tweezers with no hand on them", people posing while props float. A prop a performer holds
 * (`held_by`) now rides that performer's hand, not their wrist: its grip point sits in the palm, it tilts
 * with the forearm, and the hand is drawn ON it in the holder's own skin colour (a thumb over the front,
 * the fingers' edge round the side), so a held thing always has a hand on it. Five kinds are made to be
 * held, and the first four carry words, so the words of a beat no longer have only the monitor:
 *
 *   paper      a sheet held up to show: a title and lines
 *   strip      a narrow printout or test strip pinched at its foot: one or two lines
 *   tablet     a tablet in landscape, its screen lit: a title and lines
 *   clipboard  a clip and a sheet with ticked lines
 *   tool       a hand tool, `label` names it: tweezers, wrench, screwdriver, pen, stylus, probe, scanner
 *
 * A held prop is handed on with a `pass` cue and `pass_to`: before the cue the giver holds it, after it
 * the taker does, and both reach on the cue (perform.ts `hand-over`).
 *
 * THE TEXT FLOOR (December 10th, 2026, playbook T5). Words on a prop are set so they read at 48 px or
 * more on the frame: a prop is told how many frame pixels one of its own pixels covers (`scale`), sets
 * its words at the size that clears the floor (wrapping, dropping trailing lines that no longer fit) and,
 * when even that can't fit (a monitor across the room in a two-shot), draws them greeked, as soft bars,
 * never as 10 px letters. The 12-09 judge measured that monitor at 10 to 12 px. `propText` is the one
 * layout both the drawing and the render manifest (look3/textBoxes.ts) read.
 *
 * Each is painted with soft light and shade, not flat vector fills, so it sits beside the library's
 * painted cast. A prop's state comes from its cues (film seconds), never from a timer of its own.
 */

export const HELD_KINDS = ['paper', 'strip', 'tablet', 'clipboard', 'tool'] as const;
export const PROP_KINDS = ['phone', 'monitor', 'stretcher', 'chart', 'map', ...HELD_KINDS] as const;
export type PropKind = typeof PROP_KINDS[number];

export type PropCue = {t: number; do: string};
export type PropSpec = {
  kind: PropKind;
  id?: string;
  /** where it stands (metres, its bottom centre), or which performer's hand holds it */
  at?: [number, number, number];
  held_by?: string;
  /** a held prop handed on at its `pass` cue: who takes it */
  pass_to?: string;
  /** monitor, phone, paper, strip, tablet and clipboard text, one string a line; chart values 0..1; map: route names */
  lines?: string[];
  values?: number[];
  /** a title (monitor, chart, paper, tablet, clipboard), or which tool */
  label?: string;
  /** a monitor's screen: the typed record (default) or a video call ringing out (`call`) */
  screen?: 'record' | 'call';
  cues: PropCue[];
  /** stretcher: where it rolls to (metres, x and z), and how long it takes */
  to?: [number, number];
  dur?: number;
};

/** How a prop is drawn this frame: frame px per prop px, the holder's skin and which side the hand is on. */
/**
 * How words on a prop must fit the frame. `scale` is frame px per prop px. `safe` says whether a point
 * in the prop's own px lands inside the frame's safe area (playbook T4, x 120 to 900, y 240 to 1248) at
 * this moment. A block of words with any line outside it is greeked rather than set, so every word the
 * film shows on a prop is one the gate would pass.
 */
export type TextFit = {scale?: number; safe?: (x: number, y: number) => boolean};
export type PropDraw = TextFit & {skin?: [number, number, number]; hand?: 'left' | 'right'};

export type PropFrame = {canvas: HTMLCanvasElement; size_m: [number, number]; anchor: [number, number];
  /** world offset the prop has travelled (stretcher) */
  shift: [number, number, number]; glow: number;
  /** what an insert frames: a point of the canvas (fractions) and its size in metres (default: all of it) */
  focus?: {at: [number, number]; size_m: [number, number]}};

/** A prop's fixed shape: its picture in px, its real size, the point it stands on, what an insert frames
 * (its words) and, for a prop made to be held, the point of it that sits in the palm. */
export type PropGeom = {W: number; H: number; size_m: [number, number]; anchor: [number, number];
  focus: {at: [number, number]; size_m: [number, number]}; grip?: [number, number]};

export const PROP_GEOMETRY: Record<PropKind, PropGeom> = {
  phone: {W: 360, H: 720, size_m: [0.15, 0.3], anchor: [0.5, 0.5], focus: {at: [0.5, 0.36], size_m: [0.1, 0.12]}, grip: [0.5, 0.82]},
  monitor: {W: 1000, H: 2400, size_m: [0.6, 1.44], anchor: [0.5, 1], focus: {at: [0.5, 0.138], size_m: [0.56, 0.34]}},
  stretcher: {W: 1400, H: 640, size_m: [2.1, 0.96], anchor: [0.5, 1], focus: {at: [0.5, 0.5], size_m: [2.1, 0.96]}},
  chart: {W: 1000, H: 1000, size_m: [0.9, 0.9], anchor: [0.5, 1], focus: {at: [0.5, 0.5], size_m: [0.9, 0.9]}},
  map: {W: 1100, H: 1100, size_m: [0.95, 0.95], anchor: [0.5, 1], focus: {at: [0.5, 0.5], size_m: [0.95, 0.95]}},
  // the held kinds: the picture carries a margin round the object for the hand drawn on it
  paper: {W: 760, H: 960, size_m: [0.3, 0.38], anchor: [0.5, 1], focus: {at: [0.5, 0.46], size_m: [0.2, 0.26]}, grip: [0.14, 0.64]},
  strip: {W: 360, H: 960, size_m: [0.12, 0.32], anchor: [0.5, 1], focus: {at: [0.5, 0.4], size_m: [0.08, 0.16]}, grip: [0.5, 0.86]},
  tablet: {W: 1040, H: 800, size_m: [0.32, 0.246], anchor: [0.5, 1], focus: {at: [0.5, 0.48], size_m: [0.22, 0.15]}, grip: [0.1, 0.62]},
  clipboard: {W: 760, H: 1040, size_m: [0.28, 0.383], anchor: [0.5, 1], focus: {at: [0.5, 0.54], size_m: [0.19, 0.24]}, grip: [0.12, 0.66]},
  tool: {W: 240, H: 900, size_m: [0.05, 0.19], anchor: [0.5, 1], focus: {at: [0.5, 0.4], size_m: [0.05, 0.12]}, grip: [0.5, 0.72]},
};

export const isHeldKind = (k: string) => (HELD_KINDS as readonly string[]).includes(k);

const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));
const sstep = (a: number, b: number, x: number) => {
  const t = clamp((x - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};
const inOut = (x: number) => {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
};
const cueT = (p: PropSpec, what: string) => p.cues.find((c) => c.do === what || c.do.startsWith(what + ':'))?.t;

const FONT = '"Inter", "Helvetica Neue", Arial, sans-serif';

const canvases = new Map<string, HTMLCanvasElement>();
const canvasFor = (key: string, w: number, h: number) => {
  let c = canvases.get(key);
  if (!c) {
    c = document.createElement('canvas');
    c.width = w; c.height = h;
    canvases.set(key, c);
  }
  return c;
};

/** A fine paper grain over a prop, so it reads painted. */
let grain: HTMLCanvasElement | null = null;
const grainPattern = (ctx: CanvasRenderingContext2D) => {
  if (!grain) {
    grain = document.createElement('canvas');
    grain.width = 128; grain.height = 128;
    const g = grain.getContext('2d')!;
    const img = g.createImageData(128, 128);
    let s = 12345;
    for (let i = 0; i < img.data.length; i += 4) {
      s = (Math.imul(s, 1103515245) + 12345) >>> 0;
      const v = 128 + ((s >>> 16) % 60) - 30;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
      img.data[i + 3] = 22;
    }
    g.putImageData(img, 0, 0);
  }
  return ctx.createPattern(grain, 'repeat')!;
};

const rounded = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
};

// ------------------------------------------------------------------ words on a prop

/** Frame px every word on a prop clears: T5's 48, with room for the lens's own breathing. */
export const PROP_TEXT_PX = 52;

export type Box = {x: number; y: number; w: number; h: number};
/** One line of words as set on a prop, in the prop's own px (`y` is the line's top). `line` and `from`
 * say which source line it came from and at which character, for typing it on. */
export type TextRun = {text: string; x: number; y: number; size: number; weight: number; w: number; line: number; from: number};
export type TextBlock = {runs: TextRun[]; size: number; greek: boolean; box: Box; lines: string[]; align: 'left' | 'center'};

const wrapAt = (text: string, size: number, bold: boolean, maxW: number): string[] | null => {
  const out: string[] = [];
  let line = '';
  for (const w of text.trim().split(/\s+/).filter(Boolean)) {
    if (widthOf(w, size, bold) > maxW) return null;      // a word wider than the box: it can't be set here
    const tryL = line ? `${line} ${w}` : w;
    if (line && widthOf(tryL, size, bold) > maxW) { out.push(line); line = w; } else line = tryL;
  }
  if (line) out.push(line);
  return out;
};

/**
 * Set `lines` in `box` at the size that reads at PROP_TEXT_PX on the frame (`scale` frame px per prop
 * px), never smaller than `base`. Lines wrap; trailing lines that no longer fit are left off. When not
 * one line can be set (a word too wide, the box too short), the block is greeked: the drawing shows
 * soft bars and the manifest lists no words.
 */
export const setText = (lines: string[], box: Box, base: number, fit: TextFit | undefined,
  o: {weight?: number; lead?: number; align?: 'left' | 'center'} = {}): TextBlock => {
  const weight = o.weight ?? 500, lk = o.lead ?? 1.28, align = o.align ?? 'left';
  const scale = fit?.scale;
  const size = scale && scale > 0 ? Math.max(base, Math.ceil(PROP_TEXT_PX / scale)) : base;
  const greek: TextBlock = {runs: [], size: base, greek: true, box, lines, align};
  const inside = (r: TextRun) => !fit?.safe || [[r.x, r.y], [r.x + r.w, r.y], [r.x, r.y + r.size * 1.05],
    [r.x + r.w, r.y + r.size * 1.05]].every(([x, y]) => fit.safe!(x, y));
  const done = (runs: TextRun[]): TextBlock => runs.length && runs.every(inside) ? {runs, size, greek: false, box, lines, align} : greek;
  if (!lines.some((l) => l.trim())) return {...greek, greek: false};
  if (size * 1.05 > box.h) return greek;
  const runs: TextRun[] = [];
  let y = box.y;
  for (let i = 0; i < lines.length; i++) {
    const wrapped = wrapAt(lines[i], size, weight >= 600, box.w);
    if (!wrapped) return done(runs);
    let from = 0;
    for (const piece of wrapped) {
      if (y + size * 1.05 > box.y + box.h) return done(runs);
      const w = widthOf(piece, size, weight >= 600);
      runs.push({text: piece, x: align === 'center' ? box.x + (box.w - w) / 2 : box.x, y, size, weight, w, line: i, from});
      from += piece.length + 1;
      y += size * lk;
    }
  }
  return done(runs);
};

/** Draw a set block, each run cut to `upto(run)` characters (typing), in one colour. */
const drawBlock = (ctx: CanvasRenderingContext2D, b: TextBlock, color: string, upto?: (r: TextRun) => number) => {
  if (b.greek) return drawGreek(ctx, b, color);
  ctx.save();
  ctx.textBaseline = 'top';
  ctx.textAlign = 'left';
  ctx.fillStyle = color;
  for (const r of b.runs) {
    const n = upto ? Math.max(0, Math.min(r.text.length, upto(r))) : r.text.length;
    if (!n) continue;
    ctx.font = `${r.weight} ${r.size}px ${FONT}`;
    ctx.fillText(r.text.slice(0, n), r.x, r.y);
  }
  ctx.restore();
};

/** Words too small to read, drawn as what they are at that distance: soft bars, one a line. */
const drawGreek = (ctx: CanvasRenderingContext2D, b: TextBlock, color: string) => {
  ctx.save();
  ctx.fillStyle = color;
  ctx.globalAlpha *= 0.55;
  const size = b.size, lead = size * 1.4;
  let y = b.box.y + size * 0.3;
  for (const l of b.lines) {
    if (y + size * 0.5 > b.box.y + b.box.h) break;
    const w = Math.min(b.box.w, widthOf(l, size, false) * 0.9);
    const x = b.align === 'center' ? b.box.x + (b.box.w - w) / 2 : b.box.x;
    rounded(ctx, x, y, Math.max(size, w), size * 0.42, size * 0.2);
    ctx.fill();
    y += lead;
  }
  ctx.restore();
};

// ------------------------------------------------------------------ the hand on a held prop

const shadeOf = (c: [number, number, number], k: number, a = 1) =>
  `rgba(${Math.round(Math.min(255, c[0] * k))},${Math.round(Math.min(255, c[1] * k))},${Math.round(Math.min(255, c[2] * k))},${a})`;

/**
 * The hand on a held prop, painted in the holder's skin: for a sheet or a slab held at its edge, the palm
 * and the curled fingers' backs outside the edge and the thumb lying over the front; for a strip, a tool
 * or a phone, a fist closed round it with the thumb over the top. Drawn for a hand on the prop's left;
 * the caller mirrors the canvas for a hand on its right.
 */
const drawGrip = (ctx: CanvasRenderingContext2D, g: PropGeom, skin: [number, number, number], style: 'edge' | 'fist') => {
  const k = g.W / g.size_m[0];             // prop px a metre
  const gx = g.grip![0] * g.W, gy = g.grip![1] * g.H;
  const base = shadeOf(skin, 1), dark = shadeOf(skin, 0.74), light = shadeOf(skin, 1.08), line = shadeOf(skin, 0.5, 0.55);
  ctx.save();
  ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (style === 'edge') {
    // the palm and the backs of the fingers, outside the edge, curled round it
    const pw = 0.034 * k, ph = 0.082 * k;
    rounded(ctx, gx - pw, gy - ph * 0.55, pw + 0.006 * k, ph, pw * 0.45);
    const pg = ctx.createLinearGradient(gx - pw, 0, gx, 0);
    pg.addColorStop(0, dark); pg.addColorStop(0.6, base); pg.addColorStop(1, light);
    ctx.fillStyle = pg; ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = 0.0022 * k; ctx.stroke();
    // knuckle creases where the fingers fold over the edge
    for (let i = 0; i < 3; i++) {
      const y = gy - ph * 0.3 + i * ph * 0.24;
      ctx.beginPath(); ctx.moveTo(gx - pw * 0.15, y); ctx.quadraticCurveTo(gx + 0.008 * k, y + 0.006 * k, gx + 0.012 * k, y + 0.012 * k);
      ctx.strokeStyle = line; ctx.lineWidth = 0.0018 * k; ctx.stroke();
    }
    // fingertips showing round the edge onto the front
    for (let i = 0; i < 3; i++) {
      const y = gy - ph * 0.26 + i * ph * 0.24;
      rounded(ctx, gx - 0.002 * k, y, 0.016 * k, 0.014 * k, 0.007 * k);
      ctx.fillStyle = base; ctx.fill(); ctx.strokeStyle = line; ctx.lineWidth = 0.0015 * k; ctx.stroke();
    }
    // the thumb lying over the front, pointing in and up
    ctx.save();
    ctx.translate(gx + 0.004 * k, gy + ph * 0.18);
    ctx.rotate(-0.95);
    const tl = 0.052 * k, tw = 0.019 * k;
    rounded(ctx, 0, -tw / 2, tl, tw, tw / 2);
    const tg = ctx.createLinearGradient(0, -tw / 2, 0, tw / 2);
    tg.addColorStop(0, light); tg.addColorStop(1, dark);
    ctx.fillStyle = tg; ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = 0.0018 * k; ctx.stroke();
    // the nail
    rounded(ctx, tl - tw * 0.95, -tw * 0.3, tw * 0.7, tw * 0.6, tw * 0.25);
    ctx.fillStyle = shadeOf(skin, 1.14, 0.9); ctx.fill();
    ctx.restore();
  } else {
    // a fist closed round the object: four fingers stacked across the front, the thumb over the top
    const fw = 0.05 * k, fh = 0.016 * k;
    for (let i = 0; i < 4; i++) {
      const y = gy - fh * 1.6 + i * fh * 1.02;
      rounded(ctx, gx - fw / 2 - (i === 3 ? -0.004 * k : 0), y, fw - (i === 3 ? 0.008 * k : 0), fh * 1.08, fh * 0.5);
      const fg = ctx.createLinearGradient(0, y, 0, y + fh);
      fg.addColorStop(0, light); fg.addColorStop(1, dark);
      ctx.fillStyle = fg; ctx.fill();
      ctx.strokeStyle = line; ctx.lineWidth = 0.0016 * k; ctx.stroke();
    }
    ctx.save();
    ctx.translate(gx - fw * 0.42, gy - fh * 1.9);
    ctx.rotate(0.22);
    const tl = 0.046 * k, tw = 0.017 * k;
    rounded(ctx, 0, -tw / 2, tl, tw, tw / 2);
    ctx.fillStyle = base; ctx.fill();
    ctx.strokeStyle = line; ctx.lineWidth = 0.0016 * k; ctx.stroke();
    rounded(ctx, tl - tw * 0.9, -tw * 0.3, tw * 0.65, tw * 0.6, tw * 0.25);
    ctx.fillStyle = shadeOf(skin, 1.14, 0.9); ctx.fill();
    ctx.restore();
  }
  ctx.restore();
};

/** Where a held prop's grip sits, in its own fractions, for a hand on its left or right. */
export const gripOf = (kind: PropKind, hand: 'left' | 'right' = 'left'): [number, number] => {
  const g = PROP_GEOMETRY[kind].grip ?? [0.5, 0.75];
  return hand === 'right' ? [1 - g[0], g[1]] : [g[0], g[1]];
};

const GRIP_STYLE: Partial<Record<PropKind, 'edge' | 'fist'>> = {paper: 'edge', tablet: 'edge', clipboard: 'edge',
  strip: 'fist', tool: 'fist', phone: 'fist'};

/** Draw the hand over a held prop's canvas (mirrored for a hand on its right). */
const handOn = (ctx: CanvasRenderingContext2D, kind: PropKind, d: PropDraw | undefined) => {
  if (!d?.skin || !d.hand) return;
  const g = PROP_GEOMETRY[kind];
  if (!g.grip) return;
  ctx.save();
  if (d.hand === 'right') { ctx.translate(g.W, 0); ctx.scale(-1, 1); }
  drawGrip(ctx, g, d.skin, GRIP_STYLE[kind] ?? 'edge');
  ctx.restore();
};

const finish = (ctx: CanvasRenderingContext2D, W: number, H: number) => {
  ctx.fillStyle = grainPattern(ctx);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
};

/** The glass on a screen: off in the house material (stage/look.ts), a faint reflection when turned up. */
const glass = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) => {
  if (STAGE_LOOK.sheen <= 0) return;
  ctx.save();
  rounded(ctx, x, y, w, h, r); ctx.clip();
  const gl = ctx.createLinearGradient(x, y, x + w * 0.6, y + h);
  gl.addColorStop(0, `rgba(255,245,225,${0.14 * STAGE_LOOK.sheen})`); gl.addColorStop(0.5, 'rgba(255,245,225,0)');
  ctx.fillStyle = gl; ctx.fillRect(x, y, w, h);
  ctx.restore();
};

// ------------------------------------------------------------------ phone

const PHONE_BOX: Box = {x: 74, y: 140, w: 212, h: 330};
const phoneText = (p: PropSpec, fit?: TextFit) =>
  [setText(p.lines?.length ? p.lines.slice(0, 3) : ['Interpreter', 'connecting...'], PHONE_BOX, 34, fit, {weight: 600, align: 'center'})];

const drawPhone = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const {W, H} = PROP_GEOMETRY.phone;
  const c = canvasFor(`phone:${p.id ?? ''}`, W, H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  const ring = cueT(p, 'ring'), on = cueT(p, 'light') ?? ring ?? cueT(p, 'show');
  const lit = on === undefined ? 0 : sstep(on - 0.15, on + 0.1, t);
  const ringing = ring !== undefined && t >= ring - 0.05 && t < ring + 1.6;
  const shake = ringing ? Math.sin((t - ring!) * 70) * 5 * (1 - sstep(ring! + 1.0, ring! + 1.6, t)) : 0;
  ctx.save();
  ctx.translate(W / 2 + shake, H / 2);
  ctx.rotate((shake * 0.6 * Math.PI) / 180);
  ctx.translate(-W / 2, -H / 2);
  // body: a dark rounded slab with a soft rim light
  rounded(ctx, 40, 30, W - 80, H - 60, 46);
  const body = ctx.createLinearGradient(40, 0, W - 40, 0);
  body.addColorStop(0, '#1d2026'); body.addColorStop(0.5, '#2c3038'); body.addColorStop(1, '#15171c');
  ctx.fillStyle = body;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = 'rgba(210,200,190,0.35)';
  ctx.stroke();
  // screen
  rounded(ctx, 56, 52, W - 112, H - 104, 34);
  const scr = ctx.createLinearGradient(0, 52, 0, H - 52);
  scr.addColorStop(0, `rgba(${40 + 150 * lit},${60 + 150 * lit},${80 + 160 * lit},1)`);
  scr.addColorStop(1, `rgba(${20 + 90 * lit},${30 + 120 * lit},${50 + 150 * lit},1)`);
  ctx.fillStyle = scr;
  ctx.fill();
  if (lit > 0.02) {
    ctx.globalAlpha = lit;
    drawBlock(ctx, phoneText(p, d)[0], '#ffffff');
    // answer and decline buttons pulse while it rings
    const pulse = ringing ? 1 + 0.12 * Math.sin((t - ring!) * 9) : 1;
    ctx.fillStyle = '#3bc56b';
    ctx.beginPath(); ctx.arc(W / 2 + 70, H - 160, 34 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2493d';
    ctx.beginPath(); ctx.arc(W / 2 - 70, H - 160, 34, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  glass(ctx, 56, 52, W - 112, H - 104, 34);
  ctx.restore();
  // rings spreading off it
  if (ringing) {
    for (let k = 0; k < 3; k++) {
      const u = ((t - ring!) * 1.6 + k / 3) % 1;
      ctx.strokeStyle = `rgba(255,236,190,${0.55 * (1 - u)})`;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 150 + u * 40, -0.5, 0.5);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(W / 2, H / 2, 150 + u * 40, Math.PI - 0.5, Math.PI + 0.5);
      ctx.stroke();
    }
  }
  handOn(ctx, 'phone', d);
  const g = PROP_GEOMETRY.phone;
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: lit * STAGE_LOOK.glow, focus: g.focus};
};

// ------------------------------------------------------------------ monitor

const MON = {sx: 58, sy: 58, sw: 884, sh: 544};

/** The call screen's three blocks: who is called, what, and the status line (its widest form). */
const callText = (p: PropSpec, fit?: TextFit) => {
  const {sx, sy, sw, sh} = MON;
  const lines = p.lines?.length ? p.lines : ['Interpreter', 'Spanish'];
  return [
    setText([lines[0]], {x: sx + 24, y: sy + sh * 0.47, w: sw - 48, h: sh * 0.16}, 46, fit, {weight: 700, align: 'center'}),
    setText(lines[1] ? [lines[1]] : [], {x: sx + 24, y: sy + sh * 0.64, w: sw - 48, h: sh * 0.15}, 34, fit, {align: 'center'}),
    setText(['Connected 00:00'], {x: sx + 24, y: sy + sh * 0.81, w: sw - 48, h: sh * 0.16}, 32, fit, {weight: 600, align: 'center'}),
  ];
};

/** A video call ringing out on a screen: who is being called, the rings pulsing from the cue, then the
 * line connecting with a running clock. */
const drawCall = (ctx: CanvasRenderingContext2D, p: PropSpec, t: number, lit: number, fit?: TextFit) => {
  const {sx, sy, sw, sh} = MON;
  ctx.save();
  rounded(ctx, sx, sy, sw, sh, 10); ctx.clip();
  ctx.globalAlpha = lit;
  const bg = ctx.createLinearGradient(0, sy, 0, sy + sh);
  bg.addColorStop(0, '#16324f'); bg.addColorStop(1, '#0c1b2c');
  ctx.fillStyle = bg; ctx.fillRect(sx, sy, sw, sh);
  const ring = cueT(p, 'ring') ?? 0, answer = cueT(p, 'answer');
  const connected = answer !== undefined && t >= answer;
  const cx = sx + sw / 2, cy = sy + sh * 0.24, r = sh * 0.12;
  // rings spreading from the avatar while it rings
  if (!connected && t >= ring) {
    for (let k = 0; k < 3; k++) {
      const u = ((t - ring) * 0.9 + k / 3) % 1;
      ctx.strokeStyle = `rgba(120,200,255,${0.6 * (1 - u)})`;
      ctx.lineWidth = 6;
      ctx.beginPath(); ctx.arc(cx, cy, r * (1 + u * 1.2), 0, Math.PI * 2); ctx.stroke();
    }
  }
  // the avatar: a headset on a soft disc
  const pulse = !connected && t >= ring ? 1 + 0.05 * Math.sin((t - ring) * 9) : 1;
  const disc = ctx.createRadialGradient(cx, cy - r * 0.3, r * 0.2, cx, cy, r * pulse);
  disc.addColorStop(0, '#5ea8e6'); disc.addColorStop(1, '#2e6fa8');
  ctx.fillStyle = disc;
  ctx.beginPath(); ctx.arc(cx, cy, r * pulse, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#ffffff'; ctx.lineWidth = r * 0.12; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(cx, cy + r * 0.05, r * 0.5, Math.PI * 1.05, Math.PI * 1.95); ctx.stroke();
  ctx.fillStyle = '#ffffff';
  rounded(ctx, cx - r * 0.62, cy - r * 0.02, r * 0.26, r * 0.42, r * 0.08); ctx.fill();
  rounded(ctx, cx + r * 0.36, cy - r * 0.02, r * 0.26, r * 0.42, r * 0.08); ctx.fill();
  ctx.lineWidth = r * 0.08;
  ctx.beginPath(); ctx.moveTo(cx + r * 0.49, cy + r * 0.4); ctx.quadraticCurveTo(cx + r * 0.45, cy + r * 0.7, cx + r * 0.05, cy + r * 0.72); ctx.stroke();
  // who and what, and the status
  const [who, what, stat] = callText(p, fit);
  drawBlock(ctx, who, '#ffffff');
  drawBlock(ctx, what, 'rgba(220,235,255,0.85)');
  const status = connected
    ? `Connected ${String(Math.floor((t - answer!) / 60)).padStart(2, '0')}:${String(Math.floor(t - answer!) % 60).padStart(2, '0')}`
    : 'Calling' + '.'.repeat(1 + (Math.floor(Math.max(0, t - ring) * 3) % 3));
  drawBlock(ctx, {...stat, lines: [status], runs: stat.runs.map((r) => ({...r, text: status,
    x: stat.box.x + (stat.box.w - widthOf(status, r.size, true)) / 2}))}, connected ? '#7fe0a0' : '#9fd0ff');
  ctx.restore();
};

/** The record screen: its title bar and the typed lines, both set at the floor. */
const monitorText = (p: PropSpec, fit?: TextFit) => {
  const {sx, sy, sw, sh} = MON;
  const title = setText([p.label ?? 'Patient intake'], {x: sx + 30, y: sy + 14, w: sw - 60, h: 120}, 34, fit, {weight: 600});
  const bar = Math.max(70, Math.round(title.size * 1.5));
  title.runs.forEach((r) => { r.y = sy + (bar - r.size) / 2; });
  const lines = p.lines ?? [];
  const body = setText(lines, {x: sx + 34, y: sy + bar + 36, w: sw - 68, h: sh - bar - 50}, lines.length > 3 ? 40 : 44, fit, {lead: 1.32});
  return {title, bar, body};
};

const drawMonitor = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  // a workstation on wheels, as every ER hallway has: a screen on a pole, a keyboard tray, five casters
  const {W, H} = PROP_GEOMETRY.monitor;
  const c = canvasFor(`monitor:${p.id ?? ''}`, W, H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  // a workstation's screen is on, unless the plan switches it on with a `light` cue
  const on = cueT(p, 'light') ?? -1e3;
  const lit = sstep(on - 0.3, on + 0.1, t);
  const metal = (x0: number, x1: number) => {
    const g = ctx.createLinearGradient(x0, 0, x1, 0);
    g.addColorStop(0, '#5d636c'); g.addColorStop(0.45, '#b9bec5'); g.addColorStop(1, '#3f444b');
    return g;
  };
  // pole
  ctx.fillStyle = metal(W / 2 - 30, W / 2 + 30);
  ctx.fillRect(W / 2 - 30, 600, 60, 1640);
  // keyboard tray
  rounded(ctx, 170, 1010, W - 340, 70, 16);
  ctx.fillStyle = '#2b2e34'; ctx.fill();
  rounded(ctx, 200, 980, W - 400, 50, 10);
  ctx.fillStyle = '#d8d6d1'; ctx.fill();
  ctx.fillStyle = 'rgba(60,60,60,0.35)';
  for (let r = 0; r < 3; r++) for (let k = 0; k < 14; k++) ctx.fillRect(216 + k * 41, 988 + r * 13, 34, 9);
  // a basket for wipes and gloves
  rounded(ctx, 300, 1380, W - 600, 160, 18);
  ctx.fillStyle = '#3a3f47'; ctx.fill();
  ctx.fillStyle = '#5d86b8'; rounded(ctx, 330, 1350, 150, 60, 10); ctx.fill();
  // base and casters
  ctx.fillStyle = '#2a2d33';
  ctx.beginPath(); ctx.moveTo(W / 2 - 360, 2280); ctx.lineTo(W / 2 + 360, 2280); ctx.lineTo(W / 2 + 60, 2210); ctx.lineTo(W / 2 - 60, 2210); ctx.closePath(); ctx.fill();
  for (const x of [W / 2 - 340, W / 2 - 120, W / 2 + 120, W / 2 + 340]) {
    ctx.fillStyle = '#18191c';
    ctx.beginPath(); ctx.arc(x, 2330, 46, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#6a6f77';
    ctx.beginPath(); ctx.arc(x, 2330, 14, 0, Math.PI * 2); ctx.fill();
  }
  // bezel
  rounded(ctx, 30, 30, W - 60, 600, 24);
  const bz = ctx.createLinearGradient(0, 30, 0, 630);
  bz.addColorStop(0, '#30343b'); bz.addColorStop(1, '#17191d');
  ctx.fillStyle = bz; ctx.fill();
  ctx.strokeStyle = 'rgba(230,220,210,0.25)'; ctx.lineWidth = 4; ctx.stroke();
  // screen
  const {sx, sy, sw, sh} = MON;
  rounded(ctx, sx, sy, sw, sh, 10);
  const sg = ctx.createLinearGradient(0, sy, 0, sy + sh);
  sg.addColorStop(0, `rgb(${18 + 232 * lit * 0.95},${22 + 228 * lit * 0.96},${28 + 222 * lit})`);
  sg.addColorStop(1, `rgb(${14 + 214 * lit * 0.92},${18 + 218 * lit * 0.94},${24 + 220 * lit * 0.97})`);
  ctx.fillStyle = sg; ctx.fill();
  if (lit > 0.02 && p.screen === 'call') {
    drawCall(ctx, p, t, lit, d);
  } else if (lit > 0.02) {
    ctx.save();
    rounded(ctx, sx, sy, sw, sh, 10); ctx.clip();
    ctx.globalAlpha = lit;
    const {title, bar, body} = monitorText(p, d);
    ctx.fillStyle = '#2f6fb3';
    ctx.fillRect(sx, sy, sw, bar);
    drawBlock(ctx, title, '#ffffff');
    // the lines type on: each from its own cue (type:N), or one after another from `type`
    const typeAt = cueT(p, 'type') ?? on;
    const cps = 24;
    const lines = p.lines ?? [];
    const starts: number[] = [];
    let start = typeAt;
    for (let i = 0; i < lines.length; i++) {
      const own = p.cues.find((q) => q.do === `type:${i + 1}`)?.t;
      if (own !== undefined) start = own;
      starts.push(start);
      start = start + lines[i].length / cps + 0.3;
    }
    const typed = (i: number) => Math.floor(clamp((t - starts[i]) * cps, 0, lines[i].length));
    // a question the screen asks stands out
    if (!body.greek) {
      for (let i = 0; i < lines.length; i++) {
        const runs = body.runs.filter((r) => r.line === i);
        if (!runs.length || !lines[i].trim().endsWith('?') || typed(i) <= 0) continue;
        const y0 = runs[0].y - 10, y1 = runs[runs.length - 1].y + runs[0].size * 1.1 + 10;
        ctx.fillStyle = 'rgba(217,119,43,0.16)';
        rounded(ctx, sx + 20, y0, sw - 40, y1 - y0, 12); ctx.fill();
      }
    }
    const upto = (r: TextRun) => typed(r.line) - r.from;
    if (body.greek) drawGreek(ctx, body, '#1d232b');
    else {
      ctx.save();
      ctx.textBaseline = 'top';
      for (const r of body.runs) {
        const n = Math.max(0, Math.min(r.text.length, upto(r)));
        if (!n) continue;
        const full = lines[r.line];
        const asks = full.trim().endsWith('?');
        // a short label before a colon ("Q:", "Pt:") is set bold in the screen's blue
        const colon = full.indexOf(':');
        const labelLen = r.from === 0 && colon > 0 && colon < 5 ? colon + 1 : 0;
        let x = r.x;
        if (labelLen) {
          ctx.font = `700 ${r.size}px ${FONT}`;
          ctx.fillStyle = '#2f6fb3';
          const lab = r.text.slice(0, Math.min(n, labelLen));
          ctx.fillText(lab, x, r.y);
          x += widthOf(lab, r.size, true);
        }
        ctx.font = `${asks ? 700 : 500} ${r.size}px ${FONT}`;
        ctx.fillStyle = asks ? '#a5501a' : '#1d232b';
        ctx.fillText(r.text.slice(labelLen, n), x, r.y);
      }
      // the cursor, after the last typed letter while a line is still typing
      const live = lines.findIndex((l, i) => t >= starts[i] && typed(i) < l.length);
      if (live >= 0 && Math.floor(t * 2.6) % 2 === 0) {
        const runs = body.runs.filter((r) => r.line === live);
        const k = typed(live);
        const r = [...runs].reverse().find((q) => q.from <= k) ?? runs[0];
        if (r) {
          ctx.fillStyle = '#2f6fb3';
          ctx.fillRect(r.x + widthOf(r.text.slice(0, Math.max(0, k - r.from)), r.size, false) + 4, r.y, 4, r.size * 1.05);
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  glass(ctx, sx, sy, sw, sh, 10);
  finish(ctx, W, H);
  const g = PROP_GEOMETRY.monitor;
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: lit * STAGE_LOOK.glow, focus: g.focus};
};

// ------------------------------------------------------------------ stretcher

const drawStretcher = (p: PropSpec, t: number): PropFrame => {
  const W = 1400, H = 640;
  const c = canvasFor(`stretcher:${p.id ?? ''}`, W, H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  const go = cueT(p, 'roll');
  const dur = p.dur ?? 2.2;
  // eased like a person's walk (coverage.ts walk_to), so a gurney and the nurse pushing it stay together
  const k = go === undefined ? 0 : sstep(go, go + dur, t);
  const from: [number, number] = p.at ? [p.at[0], p.at[2]] : [0, 4];
  const to = p.to ?? [from[0] + 1.8, from[1]];
  const dist = Math.hypot(to[0] - from[0], to[1] - from[1]) * k;
  const wheelAng = dist / 0.06;
  // frame
  ctx.strokeStyle = '#9aa1aa'; ctx.lineWidth = 16; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(140, 330); ctx.lineTo(1260, 330); ctx.stroke();
  ctx.lineWidth = 12;
  for (const x of [260, 1140]) { ctx.beginPath(); ctx.moveTo(x, 330); ctx.lineTo(x + (x < 700 ? 60 : -60), 540); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(200, 470); ctx.lineTo(1200, 470); ctx.stroke();
  // mattress and sheet
  rounded(ctx, 120, 220, 1160, 110, 40);
  const m = ctx.createLinearGradient(0, 220, 0, 330);
  m.addColorStop(0, '#f1ede6'); m.addColorStop(1, '#bfb7ab');
  ctx.fillStyle = m; ctx.fill();
  rounded(ctx, 150, 190, 260, 70, 34);
  ctx.fillStyle = '#e9e4dc'; ctx.fill();   // pillow
  ctx.fillStyle = 'rgba(120,150,190,0.85)';
  rounded(ctx, 520, 228, 700, 70, 26); ctx.fill();   // folded blanket
  // rails
  ctx.strokeStyle = '#c3c8cf'; ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(420, 200); ctx.lineTo(1080, 200); ctx.stroke();
  for (const x of [440, 640, 840, 1060]) { ctx.beginPath(); ctx.moveTo(x, 200); ctx.lineTo(x, 240); ctx.stroke(); }
  // wheels that turn
  for (const x of [320, 1080]) {
    ctx.save();
    ctx.translate(x, 570);
    ctx.fillStyle = '#23252a';
    ctx.beginPath(); ctx.arc(0, 0, 46, 0, Math.PI * 2); ctx.fill();
    ctx.rotate(wheelAng);
    ctx.strokeStyle = '#7c838c'; ctx.lineWidth = 6;
    for (let s = 0; s < 4; s++) { ctx.rotate(Math.PI / 2); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 36); ctx.stroke(); }
    ctx.restore();
  }
  ctx.fillStyle = grainPattern(ctx);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  return {canvas: c, size_m: [2.1, 0.96], anchor: [0.5, 1],
    shift: [(to[0] - from[0]) * k, 0, (to[1] - from[1]) * k], glow: 0};
};

// ------------------------------------------------------------------ chart

const chartText = (p: PropSpec, fit?: TextFit) => {
  const {W, H} = PROP_GEOMETRY.chart;
  const vals = p.values?.length ? p.values : [0.3, 0.55, 0.8];
  const bw = (W - 200) / vals.length;
  return [setText(p.label ? [p.label] : [], {x: 70, y: 50, w: W - 140, h: 120}, 52, fit, {weight: 700}),
    ...vals.map((_, i) => setText(p.lines?.[i] ? [p.lines[i]] : [], {x: 110 + i * bw, y: H - 128, w: bw - 10, h: 100}, 36, fit,
      {align: 'center'}))];
};

const drawChart = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const {W, H} = PROP_GEOMETRY.chart;
  const c = canvasFor(`chart:${p.id ?? ''}`, W, H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  rounded(ctx, 20, 20, W - 40, H - 40, 30);
  const bg = ctx.createLinearGradient(0, 20, 0, H);
  bg.addColorStop(0, '#f6f1e7'); bg.addColorStop(1, '#e2d9c8');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,30,0.35)'; ctx.lineWidth = 6; ctx.stroke();
  const [title, ...names] = chartText(p, d);
  drawBlock(ctx, title, '#2b2420');
  const vals = p.values?.length ? p.values : [0.3, 0.55, 0.8];
  const fill = cueT(p, 'fill') ?? 0;
  const bw = (W - 200) / vals.length;
  const top = title.runs.length ? Math.max(190, title.runs[title.runs.length - 1].y + title.size * 1.4) : 190;
  vals.forEach((v, i) => {
    const k = inOut((t - fill - i * 0.35) / 0.8);
    const h = (H - 140 - top) * v * k;
    const x = 110 + i * bw + bw * 0.15, y = H - 140 - h;
    const g = ctx.createLinearGradient(x, 0, x + bw * 0.7, 0);
    g.addColorStop(0, i === vals.length - 1 ? '#d9772b' : '#4f7fae');
    g.addColorStop(1, i === vals.length - 1 ? '#b65a1a' : '#355f8a');
    ctx.fillStyle = g;
    rounded(ctx, x, y, bw * 0.7, Math.max(2, h), 14); ctx.fill();
    drawBlock(ctx, names[i], '#2b2420');
  });
  ctx.strokeStyle = '#2b2420'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(90, H - 138); ctx.lineTo(W - 70, H - 138); ctx.stroke();
  const g = PROP_GEOMETRY.chart;
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: 0, focus: g.focus};
};

// ------------------------------------------------------------------ map

/** Texas, simplified (longitude, latitude). */
const TEXAS: [number, number][] = [[-106.6, 32.0], [-103.06, 32.0], [-103.04, 36.5], [-100.0, 36.5], [-100.0, 34.56],
  [-99.2, 34.4], [-98.1, 34.13], [-96.9, 33.9], [-95.6, 33.9], [-94.48, 33.64], [-94.04, 33.55], [-94.04, 31.0],
  [-93.6, 30.0], [-93.8, 29.7], [-94.7, 29.35], [-95.3, 28.8], [-96.4, 28.3], [-97.2, 27.6], [-97.4, 26.8],
  [-97.15, 25.95], [-97.6, 26.0], [-98.3, 26.2], [-99.1, 26.5], [-99.5, 27.5], [-100.3, 28.3], [-100.8, 29.3],
  [-101.4, 29.77], [-102.3, 29.88], [-102.7, 29.6], [-103.2, 28.98], [-104.0, 29.3], [-104.7, 30.2],
  [-105.6, 31.1], [-106.6, 31.9]];
const CITIES: Record<string, [number, number]> = {
  houston: [-95.37, 29.76], dallas: [-96.8, 32.78], austin: [-97.74, 30.27], 'san-antonio': [-98.49, 29.42],
  'el-paso': [-106.44, 31.76], lubbock: [-101.85, 33.58], amarillo: [-101.83, 35.22], laredo: [-99.5, 27.53],
  brownsville: [-97.5, 25.9], 'corpus-christi': [-97.4, 27.8], midland: [-102.08, 31.99], tyler: [-95.3, 32.35],
};

const drawMap = (p: PropSpec, t: number): PropFrame => {
  const W = 1100, H = 1100;
  const c = canvasFor(`map:${p.id ?? ''}`, W, H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  const proj = ([lon, lat]: [number, number]): [number, number] =>
    [80 + ((lon + 106.7) / 13.3) * (W - 160), 80 + ((36.6 - lat) / 10.9) * (H - 160)];
  // paper
  rounded(ctx, 10, 10, W - 20, H - 20, 26);
  const bg = ctx.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, W * 0.7);
  bg.addColorStop(0, '#f3ead8'); bg.addColorStop(1, '#d9c9a8');
  ctx.fillStyle = bg; ctx.fill();
  // the state
  ctx.beginPath();
  TEXAS.forEach((q, i) => { const [x, y] = proj(q); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
  ctx.closePath();
  ctx.fillStyle = '#e7d3a8'; ctx.fill();
  ctx.strokeStyle = '#7a5a3a'; ctx.lineWidth = 7; ctx.stroke();
  // routes draw on: lines "houston-dallas" etc., each from its own cue or one after another
  const draw = cueT(p, 'draw') ?? 0;
  (p.lines ?? []).forEach((r, i) => {
    const [a, b] = r.split('>').map((s) => s.trim().toLowerCase());
    const A = CITIES[a], B = CITIES[b];
    if (!A || !B) return;
    const k = inOut((t - draw - i * 0.6) / 0.9);
    if (k <= 0) return;
    const [x0, y0] = proj(A), [x1, y1] = proj(B);
    const mx = (x0 + x1) / 2 - (y1 - y0) * 0.18, my = (y0 + y1) / 2 + (x1 - x0) * 0.18;
    ctx.strokeStyle = '#c1442d'; ctx.lineWidth = 10; ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x0, y0);
    const N = 40;
    for (let s = 1; s <= Math.ceil(N * k); s++) {
      const u = Math.min(k, s / N);
      const x = (1 - u) * (1 - u) * x0 + 2 * (1 - u) * u * mx + u * u * x1;
      const y = (1 - u) * (1 - u) * y0 + 2 * (1 - u) * u * my + u * u * y1;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
    for (const [q, when] of [[A, 0], [B, 0.85]] as [[number, number], number][]) {
      const pk = sstep(when - 0.1, when + 0.15, k);
      if (pk <= 0) continue;
      const [x, y] = proj(q);
      ctx.fillStyle = '#c1442d';
      ctx.beginPath(); ctx.arc(x, y - 20 * (1 - pk), 16 * pk, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.fillStyle = grainPattern(ctx);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  return {canvas: c, size_m: [0.95, 0.95], anchor: [0.5, 1], shift: [0, 0, 0], glow: 0};
};

// ------------------------------------------------------------------ held: paper, strip, tablet, clipboard

/** A sheet of paper in its picture: the sheet's rectangle, px. */
const SHEET = {x: 114, y: 70, w: 532, h: 700};
const paperText = (p: PropSpec, fit?: TextFit) => {
  const head = p.label ? setText([p.label], {x: SHEET.x + 44, y: SHEET.y + 50, w: SHEET.w - 88, h: 160}, 46, fit, {weight: 700}) : null;
  const y0 = head && head.runs.length ? head.runs[head.runs.length - 1].y + head.size * 1.5 : SHEET.y + 60;
  const body = setText(p.lines ?? [], {x: SHEET.x + 44, y: y0, w: SHEET.w - 88, h: SHEET.y + SHEET.h - 40 - y0}, 38, fit);
  return head ? [head, body] : [body];
};

const paperGround = (ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, tone = '#f7f2e6') => {
  const g = ctx.createLinearGradient(x, y, x + w, y + h);
  g.addColorStop(0, tone); g.addColorStop(1, '#e6dcc8');
  ctx.save();
  ctx.shadowColor = 'rgba(40,30,20,0.25)'; ctx.shadowBlur = 10; ctx.shadowOffsetY = 4;
  ctx.fillStyle = g;
  ctx.fillRect(x, y, w, h);
  ctx.restore();
  ctx.strokeStyle = 'rgba(80,60,40,0.25)'; ctx.lineWidth = 3;
  ctx.strokeRect(x, y, w, h);
};

const drawPaper = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const g = PROP_GEOMETRY.paper;
  const c = canvasFor(`paper:${p.id ?? ''}`, g.W, g.H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, g.W, g.H);
  // a sheet held up bows a touch: a soft shade down its middle
  paperGround(ctx, SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  const bow = ctx.createLinearGradient(SHEET.x, 0, SHEET.x + SHEET.w, 0);
  bow.addColorStop(0, 'rgba(0,0,0,0.05)'); bow.addColorStop(0.5, 'rgba(0,0,0,0)'); bow.addColorStop(1, 'rgba(0,0,0,0.07)');
  ctx.fillStyle = bow; ctx.fillRect(SHEET.x, SHEET.y, SHEET.w, SHEET.h);
  const blocks = paperText(p, d);
  if (blocks.length === 2) {
    drawBlock(ctx, blocks[0], '#1f1a16');
    const r = blocks[0].runs[blocks[0].runs.length - 1];
    if (r) { ctx.fillStyle = 'rgba(193,68,45,0.8)'; ctx.fillRect(SHEET.x + 44, r.y + r.size * 1.2, 120, 5); }
  }
  drawBlock(ctx, blocks[blocks.length - 1], '#2b2420');
  finish(ctx, g.W, g.H);
  handOn(ctx, 'paper', d);
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: 0, focus: g.focus};
};

const STRIP = {x: 45, y: 40, w: 270, h: 780};
const stripText = (p: PropSpec, fit?: TextFit) =>
  [setText(p.lines?.length ? p.lines.slice(0, 3) : [], {x: STRIP.x + 14, y: STRIP.y + 70, w: STRIP.w - 28, h: STRIP.h * 0.6}, 34, fit,
    {weight: 700, align: 'center'})];

const drawStrip = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const g = PROP_GEOMETRY.strip;
  const c = canvasFor(`strip:${p.id ?? ''}`, g.W, g.H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, g.W, g.H);
  paperGround(ctx, STRIP.x, STRIP.y, STRIP.w, STRIP.h, '#fbf8f0');
  // a torn top edge
  ctx.save(); ctx.globalCompositeOperation = 'destination-out';
  ctx.fillStyle = '#000';
  ctx.beginPath(); ctx.moveTo(STRIP.x - 2, STRIP.y - 2);
  for (let i = 0; i <= 10; i++) ctx.lineTo(STRIP.x + (STRIP.w * i) / 10, STRIP.y + (i % 2 ? 14 : 2));
  ctx.lineTo(STRIP.x + STRIP.w + 2, STRIP.y - 2); ctx.closePath(); ctx.fill(); ctx.restore();
  drawBlock(ctx, stripText(p, d)[0], '#1f1a16');
  // a ruled band near the foot
  ctx.strokeStyle = 'rgba(60,40,30,0.4)'; ctx.setLineDash([8, 8]); ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(STRIP.x + 16, STRIP.y + STRIP.h * 0.78); ctx.lineTo(STRIP.x + STRIP.w - 16, STRIP.y + STRIP.h * 0.78); ctx.stroke();
  ctx.setLineDash([]);
  finish(ctx, g.W, g.H);
  handOn(ctx, 'strip', d);
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: 0, focus: g.focus};
};

const TAB = {x: 104, y: 120, w: 832, h: 520};
const tabletText = (p: PropSpec, fit?: TextFit) => {
  const title = setText([p.label ?? 'Report'], {x: TAB.x + 26, y: TAB.y + 10, w: TAB.w - 52, h: 110}, 34, fit, {weight: 600});
  const bar = Math.max(64, Math.round(title.size * 1.45));
  title.runs.forEach((r) => { r.y = TAB.y + (bar - r.size) / 2; });
  const body = setText(p.lines ?? [], {x: TAB.x + 30, y: TAB.y + bar + 28, w: TAB.w - 60, h: TAB.h - bar - 40}, 40, fit, {lead: 1.3});
  return {title, bar, body};
};

const drawTablet = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const g = PROP_GEOMETRY.tablet;
  const c = canvasFor(`tablet:${p.id ?? ''}`, g.W, g.H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, g.W, g.H);
  const on = cueT(p, 'light') ?? -1e3;
  const lit = sstep(on - 0.3, on + 0.1, t);
  rounded(ctx, 74, 90, g.W - 148, g.H - 180, 40);
  const bz = ctx.createLinearGradient(0, 90, 0, g.H - 90);
  bz.addColorStop(0, '#34383f'); bz.addColorStop(1, '#1b1d21');
  ctx.fillStyle = bz; ctx.fill();
  ctx.strokeStyle = 'rgba(210,200,190,0.3)'; ctx.lineWidth = 4; ctx.stroke();
  rounded(ctx, TAB.x, TAB.y, TAB.w, TAB.h, 12);
  ctx.fillStyle = `rgb(${24 + 222 * lit},${28 + 218 * lit},${34 + 214 * lit})`; ctx.fill();
  if (lit > 0.02) {
    ctx.save();
    rounded(ctx, TAB.x, TAB.y, TAB.w, TAB.h, 12); ctx.clip();
    ctx.globalAlpha = lit;
    const {title, bar, body} = tabletText(p, d);
    ctx.fillStyle = '#2f6fb3'; ctx.fillRect(TAB.x, TAB.y, TAB.w, bar);
    drawBlock(ctx, title, '#ffffff');
    // the lines show one by one from `show` (or the light), a quarter second apart
    const from = cueT(p, 'show') ?? on;
    drawBlock(ctx, body, '#1d232b', (r) => (t >= from + r.line * 0.25 ? r.text.length : 0));
    ctx.restore();
  }
  glass(ctx, TAB.x, TAB.y, TAB.w, TAB.h, 12);
  finish(ctx, g.W, g.H);
  handOn(ctx, 'tablet', d);
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: lit * STAGE_LOOK.glow, focus: g.focus};
};

const CLIP = {x: 126, y: 170, w: 508, h: 800};
const clipboardText = (p: PropSpec, fit?: TextFit) => {
  const head = p.label ? setText([p.label], {x: CLIP.x + 30, y: CLIP.y + 30, w: CLIP.w - 60, h: 130}, 42, fit, {weight: 700}) : null;
  const y0 = head && head.runs.length ? head.runs[head.runs.length - 1].y + head.size * 1.5 : CLIP.y + 40;
  // each line sits right of its tick box
  const body = setText(p.lines ?? [], {x: CLIP.x + 30 + 56, y: y0, w: CLIP.w - 60 - 56, h: CLIP.y + CLIP.h - 30 - y0}, 36, fit, {lead: 1.45});
  return head ? [head, body] : [body];
};

const drawClipboard = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const g = PROP_GEOMETRY.clipboard;
  const c = canvasFor(`clipboard:${p.id ?? ''}`, g.W, g.H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, g.W, g.H);
  // the board: pressed wood, worn at the corners
  rounded(ctx, 96, 96, g.W - 192, g.H - 140, 22);
  const wood = ctx.createLinearGradient(96, 0, g.W - 96, 0);
  wood.addColorStop(0, '#9a6e43'); wood.addColorStop(0.5, '#b4855a'); wood.addColorStop(1, '#8c623a');
  ctx.fillStyle = wood; ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.45)'; ctx.lineWidth = 4; ctx.stroke();
  paperGround(ctx, CLIP.x, CLIP.y, CLIP.w, CLIP.h);
  // the clip
  rounded(ctx, g.W / 2 - 130, 70, 260, 120, 20);
  const metal = ctx.createLinearGradient(0, 70, 0, 190);
  metal.addColorStop(0, '#d9dde2'); metal.addColorStop(0.5, '#9aa1aa'); metal.addColorStop(1, '#6d737b');
  ctx.fillStyle = metal; ctx.fill();
  ctx.strokeStyle = 'rgba(40,40,40,0.4)'; ctx.lineWidth = 3; ctx.stroke();
  const blocks = clipboardText(p, d);
  if (blocks.length === 2) drawBlock(ctx, blocks[0], '#1f1a16');
  const body = blocks[blocks.length - 1];
  // ticks land one by one from `tick` (or `show`), 0.35 s apart
  const from = cueT(p, 'tick') ?? cueT(p, 'show');
  const firstRuns = body.runs.filter((r) => r.from === 0);
  for (const r of firstRuns) {
    const bx = CLIP.x + 30, by = r.y + r.size * 0.08, bs = r.size * 0.9;
    ctx.strokeStyle = '#2b2420'; ctx.lineWidth = 4; ctx.strokeRect(bx, by, bs, bs);
    if (from !== undefined) {
      const k = sstep(from + r.line * 0.35, from + r.line * 0.35 + 0.18, t);
      if (k > 0) {
        ctx.strokeStyle = '#c1442d'; ctx.lineWidth = 7; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(bx + bs * 0.15, by + bs * 0.55);
        ctx.lineTo(bx + bs * 0.4, by + bs * 0.55 + bs * 0.3 * Math.min(1, k * 2));
        if (k > 0.5) ctx.lineTo(bx + bs * 0.4 + bs * 0.6 * (k - 0.5) * 2, by + bs * 0.85 - bs * 0.85 * (k - 0.5) * 2);
        ctx.stroke();
      }
    }
  }
  drawBlock(ctx, body, '#2b2420');
  finish(ctx, g.W, g.H);
  handOn(ctx, 'clipboard', d);
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: 0, focus: g.focus};
};

// ------------------------------------------------------------------ held: tool

export const TOOLS = ['tweezers', 'wrench', 'screwdriver', 'pen', 'stylus', 'probe', 'scanner'] as const;

const drawTool = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  const g = PROP_GEOMETRY.tool;
  const c = canvasFor(`tool:${p.id ?? ''}`, g.W, g.H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, g.W, g.H);
  const cx = g.W / 2;
  const which = String(p.label ?? 'tweezers').toLowerCase();
  const steel = (x0: number, x1: number) => {
    const s = ctx.createLinearGradient(x0, 0, x1, 0);
    s.addColorStop(0, '#6c737c'); s.addColorStop(0.5, '#c9ced4'); s.addColorStop(1, '#5a6068');
    return s;
  };
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // the tool's tip points up; a `use` cue squeezes tweezers and tilts the rest a touch
  const use = cueT(p, 'use') ?? cueT(p, 'tap');
  const squeeze = use === undefined ? 0 : Math.max(0, Math.sin(Math.min(1, Math.max(0, (t - use + 0.2) / 0.5)) * Math.PI));
  if (which === 'tweezers') {
    const open = 26 * (1 - squeeze * 0.85);
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(cx + s * 16, 760); ctx.lineTo(cx + s * (open + 6), 300); ctx.lineTo(cx + s * 4, 60);
      ctx.lineWidth = 22; ctx.strokeStyle = steel(cx - 40, cx + 40); ctx.stroke();
    }
    ctx.fillStyle = '#7d848d'; rounded(ctx, cx - 26, 740, 52, 90, 20); ctx.fill();
  } else if (which === 'wrench') {
    ctx.lineWidth = 46; ctx.strokeStyle = steel(cx - 30, cx + 30);
    ctx.beginPath(); ctx.moveTo(cx, 840); ctx.lineTo(cx, 200); ctx.stroke();
    ctx.fillStyle = steel(cx - 90, cx + 90);
    ctx.beginPath(); ctx.arc(cx, 140, 88, 0, Math.PI * 2); ctx.fill();
    ctx.save(); ctx.globalCompositeOperation = 'destination-out';
    ctx.fillRect(cx - 34, 30, 68, 120); ctx.restore();
  } else if (which === 'screwdriver' || which === 'probe') {
    ctx.fillStyle = which === 'probe' ? '#d8452f' : '#e0a12b';
    rounded(ctx, cx - 40, 460, 80, 400, 30); ctx.fill();
    ctx.lineWidth = which === 'probe' ? 10 : 18; ctx.strokeStyle = steel(cx - 10, cx + 10);
    ctx.beginPath(); ctx.moveTo(cx, 470); ctx.lineTo(cx, 60); ctx.stroke();
  } else if (which === 'scanner') {
    ctx.fillStyle = '#2d3137'; rounded(ctx, cx - 60, 380, 120, 470, 30); ctx.fill();
    ctx.fillStyle = '#f2b233'; rounded(ctx, cx - 90, 120, 180, 280, 34); ctx.fill();
    ctx.fillStyle = `rgba(255,70,60,${0.4 + 0.6 * squeeze})`; ctx.fillRect(cx - 70, 118, 140, 12);
  } else {
    // pen or stylus
    ctx.fillStyle = which === 'stylus' ? '#c9ced4' : '#23304a';
    rounded(ctx, cx - 22, 120, 44, 740, 20); ctx.fill();
    ctx.fillStyle = '#8b939c';
    ctx.beginPath(); ctx.moveTo(cx - 22, 130); ctx.lineTo(cx, 40); ctx.lineTo(cx + 22, 130); ctx.closePath(); ctx.fill();
  }
  finish(ctx, g.W, g.H);
  handOn(ctx, 'tool', d);
  return {canvas: c, size_m: g.size_m, anchor: g.anchor, shift: [0, 0, 0], glow: 0, focus: g.focus};
};

// ------------------------------------------------------------------ the words a prop sets, for the manifest

/**
 * Every block of words a prop sets at a scale (frame px per prop px), in the prop's own px. The drawing
 * sets exactly these blocks, and look3/textBoxes.ts projects them onto the frame for the render manifest.
 */
export const propText = (p: PropSpec, fit?: TextFit): TextBlock[] => {
  switch (p.kind) {
    case 'phone': return phoneText(p, fit);
    case 'monitor': {
      if (p.screen === 'call') return callText(p, fit);
      const {title, body} = monitorText(p, fit);
      return [title, body];
    }
    case 'chart': return chartText(p, fit);
    case 'paper': return paperText(p, fit);
    case 'strip': return stripText(p, fit);
    case 'tablet': { const {title, body} = tabletText(p, fit); return [title, body]; }
    case 'clipboard': return clipboardText(p, fit);
    default: return [];
  }
};

export const drawProp = (p: PropSpec, t: number, d?: PropDraw): PropFrame => {
  switch (p.kind) {
    case 'phone': return drawPhone(p, t, d);
    case 'monitor': return drawMonitor(p, t, d);
    case 'stretcher': return drawStretcher(p, t);
    case 'chart': return drawChart(p, t, d);
    case 'map': return drawMap(p, t);
    case 'paper': return drawPaper(p, t, d);
    case 'strip': return drawStrip(p, t, d);
    case 'tablet': return drawTablet(p, t, d);
    case 'clipboard': return drawClipboard(p, t, d);
    case 'tool': return drawTool(p, t, d);
    default: throw new Error(`stage: no prop "${(p as {kind: string}).kind}". Props: ${PROP_KINDS.join(', ')}.`);
  }
};
