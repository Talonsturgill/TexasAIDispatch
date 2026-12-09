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
 * Each is painted with soft light and shade, not flat vector fills, so it sits beside the library's
 * painted cast. A prop's state comes from its cues (film seconds), never from a timer of its own.
 */

export type PropCue = {t: number; do: string};
export type PropSpec = {
  kind: 'phone' | 'monitor' | 'stretcher' | 'chart' | 'map';
  id?: string;
  /** where it stands (metres, its bottom centre), or which performer's hand holds it */
  at?: [number, number, number];
  held_by?: string;
  /** monitor and phone text, one string a line; chart values 0..1; map: route names */
  lines?: string[];
  values?: number[];
  label?: string;
  /** a monitor's screen: the typed record (default) or a video call ringing out (`call`) */
  screen?: 'record' | 'call';
  cues: PropCue[];
  /** stretcher: where it rolls to (metres, x and z), and how long it takes */
  to?: [number, number];
  dur?: number;
};

export type PropFrame = {canvas: HTMLCanvasElement; size_m: [number, number]; anchor: [number, number];
  /** world offset the prop has travelled (stretcher) */
  shift: [number, number, number]; glow: number;
  /** what an insert frames: a point of the canvas (fractions) and its size in metres (default: all of it) */
  focus?: {at: [number, number]; size_m: [number, number]}};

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

const wrapText = (ctx: CanvasRenderingContext2D, text: string, maxW: number): string[] => {
  const words = text.split(/\s+/);
  const out: string[] = [];
  let line = '';
  for (const w of words) {
    const tryL = line ? line + ' ' + w : w;
    if (ctx.measureText(tryL).width > maxW && line) { out.push(line); line = w; } else line = tryL;
  }
  if (line) out.push(line);
  return out;
};

// ------------------------------------------------------------------ phone

const drawPhone = (p: PropSpec, t: number): PropFrame => {
  const W = 360, H = 720;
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
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 34px ${FONT}`;
    ctx.textAlign = 'center';
    const lines = p.lines?.length ? p.lines : ['Interpreter', 'connecting...'];
    let y = 190;
    for (const l of lines.slice(0, 3)) {
      for (const w of wrapText(ctx, l, W - 150)) { ctx.fillText(w, W / 2, y); y += 44; }
      ctx.font = `400 28px ${FONT}`;
    }
    // answer and decline buttons pulse while it rings
    const pulse = ringing ? 1 + 0.12 * Math.sin((t - ring!) * 9) : 1;
    ctx.fillStyle = '#3bc56b';
    ctx.beginPath(); ctx.arc(W / 2 + 70, H - 160, 34 * pulse, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#e2493d';
    ctx.beginPath(); ctx.arc(W / 2 - 70, H - 160, 34, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  }
  // a glassy sheen
  const sheen = ctx.createLinearGradient(56, 52, W - 56, H - 52);
  sheen.addColorStop(0, 'rgba(255,255,255,0.16)'); sheen.addColorStop(0.35, 'rgba(255,255,255,0)');
  ctx.fillStyle = sheen;
  rounded(ctx, 56, 52, W - 112, H - 104, 34);
  ctx.fill();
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
  return {canvas: c, size_m: [0.15, 0.3], anchor: [0.5, 0.5], shift: [0, 0, 0], glow: lit};
};

// ------------------------------------------------------------------ monitor

/** A video call ringing out on a screen: who is being called, the rings pulsing from the cue, then the
 * line connecting with a running clock. */
const drawCall = (ctx: CanvasRenderingContext2D, p: PropSpec, t: number, sx: number, sy: number, sw: number,
  sh: number, lit: number) => {
  ctx.save();
  rounded(ctx, sx, sy, sw, sh, 10); ctx.clip();
  ctx.globalAlpha = lit;
  const bg = ctx.createLinearGradient(0, sy, 0, sy + sh);
  bg.addColorStop(0, '#16324f'); bg.addColorStop(1, '#0c1b2c');
  ctx.fillStyle = bg; ctx.fillRect(sx, sy, sw, sh);
  const ring = cueT(p, 'ring') ?? 0, answer = cueT(p, 'answer');
  const connected = answer !== undefined && t >= answer;
  const cx = sx + sw / 2, cy = sy + sh * 0.38, r = sh * 0.16;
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
  // who and what
  const lines = p.lines?.length ? p.lines : ['Interpreter', 'Spanish'];
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ffffff';
  ctx.font = `700 46px ${FONT}`;
  ctx.fillText(lines[0], cx, sy + sh * 0.7);
  ctx.font = `500 34px ${FONT}`;
  ctx.fillStyle = 'rgba(220,235,255,0.85)';
  if (lines[1]) ctx.fillText(lines[1], cx, sy + sh * 0.78);
  const status = connected
    ? `Connected  ${String(Math.floor((t - answer!) / 60)).padStart(2, '0')}:${String(Math.floor(t - answer!) % 60).padStart(2, '0')}`
    : 'Calling' + '.'.repeat(1 + (Math.floor(Math.max(0, t - ring) * 3) % 3));
  ctx.font = `600 32px ${FONT}`;
  ctx.fillStyle = connected ? '#7fe0a0' : '#9fd0ff';
  ctx.fillText(status, cx, sy + sh * 0.88);
  ctx.restore();
};


const drawMonitor = (p: PropSpec, t: number): PropFrame => {
  // a workstation on wheels, as every ER hallway has: a screen on a pole, a keyboard tray, five casters
  const W = 1000, H = 2400;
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
  const sx = 58, sy = 58, sw = W - 116, sh = 544;
  rounded(ctx, sx, sy, sw, sh, 10);
  const sg = ctx.createLinearGradient(0, sy, 0, sy + sh);
  sg.addColorStop(0, `rgb(${18 + 232 * lit * 0.95},${22 + 228 * lit * 0.96},${28 + 222 * lit})`);
  sg.addColorStop(1, `rgb(${14 + 214 * lit * 0.92},${18 + 218 * lit * 0.94},${24 + 220 * lit * 0.97})`);
  ctx.fillStyle = sg; ctx.fill();
  if (lit > 0.02 && p.screen === 'call') {
    drawCall(ctx, p, t, sx, sy, sw, sh, lit);
  } else if (lit > 0.02) {
    ctx.save();
    rounded(ctx, sx, sy, sw, sh, 10); ctx.clip();
    ctx.globalAlpha = lit;
    ctx.fillStyle = '#2f6fb3';
    ctx.fillRect(sx, sy, sw, 70);
    ctx.fillStyle = '#ffffff';
    ctx.font = `600 34px ${FONT}`;
    ctx.textAlign = 'left';
    ctx.fillText(p.label ?? 'Patient intake', sx + 30, sy + 47);
    // the lines type on: each from its own cue (type:N), or one after another from `type`
    const typeAt = cueT(p, 'type') ?? on;
    const cps = 24;
    let start = typeAt;
    let y = sy + 140;
    const lines = p.lines ?? [];
    const size = lines.length > 3 ? 34 : 40;
    for (let i = 0; i < lines.length; i++) {
      const own = p.cues.find((q) => q.do === `type:${i + 1}`)?.t;
      if (own !== undefined) start = own;
      if (t < start) break;
      const full = lines[i];
      const n = Math.floor(clamp((t - start) * cps, 0, full.length));
      const colon = full.indexOf(':');
      const label = colon > 0 && colon < 5 ? full.slice(0, colon + 1) : '';
      ctx.font = `500 ${size}px ${FONT}`;
      const lw = label ? (ctx.font = `700 ${size}px ${FONT}`, ctx.measureText(label).width + 12) : 0;
      ctx.font = `500 ${size}px ${FONT}`;
      const body = full.slice(label.length).trim();
      const wrapped = wrapText(ctx, body, sw - 70 - lw);
      let left = Math.max(0, n - label.length - 1);
      if (label) {
        ctx.font = `700 ${size}px ${FONT}`;
        ctx.fillStyle = '#2f6fb3';
        ctx.fillText(label.slice(0, n), sx + 34, y);
        ctx.font = `500 ${size}px ${FONT}`;
      }
      // a question the screen asks stands out
      const asks = body.endsWith('?');
      if (asks && n > 0) {
        ctx.fillStyle = 'rgba(217,119,43,0.16)';
        rounded(ctx, sx + 20, y - size - 8, sw - 40, wrapped.length * (size + 16) + 24, 12); ctx.fill();
      }
      let cursorX = sx + 34 + lw, cursorY = y;
      for (const w of wrapped) {
        const vis = w.slice(0, left);
        ctx.fillStyle = asks ? '#a5501a' : '#1d232b';
        ctx.font = `${asks ? 700 : 500} ${size}px ${FONT}`;
        ctx.fillText(vis, sx + 34 + lw, y);
        if (vis.length) { cursorX = sx + 34 + lw + ctx.measureText(vis).width + 4; cursorY = y; }
        left -= w.length + 1;
        y += size + 16;
        if (left <= 0) break;
      }
      if (n < full.length && Math.floor(t * 2.6) % 2 === 0) {
        ctx.fillStyle = '#2f6fb3';
        ctx.fillRect(cursorX, cursorY - size + 4, 4, size + 4);
      }
      if (n < full.length) break;
      y += 20;
      start = start + full.length / cps + 0.3;
    }
    ctx.restore();
  }
  // glass: a soft reflection of the ceiling light
  ctx.save();
  rounded(ctx, sx, sy, sw, sh, 10); ctx.clip();
  const gl = ctx.createLinearGradient(sx, sy, sx + sw * 0.6, sy + sh);
  gl.addColorStop(0, 'rgba(255,245,225,0.12)'); gl.addColorStop(0.5, 'rgba(255,245,225,0)');
  ctx.fillStyle = gl; ctx.fillRect(sx, sy, sw, sh);
  ctx.restore();
  ctx.fillStyle = grainPattern(ctx);
  ctx.globalCompositeOperation = 'source-atop';
  ctx.fillRect(0, 0, W, H);
  ctx.globalCompositeOperation = 'source-over';
  return {canvas: c, size_m: [0.6, 1.44], anchor: [0.5, 1], shift: [0, 0, 0], glow: lit,
    focus: {at: [0.5, 0.138], size_m: [0.56, 0.34]}};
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

const drawChart = (p: PropSpec, t: number): PropFrame => {
  const W = 1000, H = 1000;
  const c = canvasFor(`chart:${p.id ?? ''}`, W, H);
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, W, H);
  rounded(ctx, 20, 20, W - 40, H - 40, 30);
  const bg = ctx.createLinearGradient(0, 20, 0, H);
  bg.addColorStop(0, '#f6f1e7'); bg.addColorStop(1, '#e2d9c8');
  ctx.fillStyle = bg; ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,30,0.35)'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = '#2b2420';
  ctx.font = `700 52px ${FONT}`;
  ctx.textAlign = 'left';
  ctx.fillText(p.label ?? '', 70, 110);
  const vals = p.values?.length ? p.values : [0.3, 0.55, 0.8];
  const names = p.lines ?? [];
  const fill = cueT(p, 'fill') ?? 0;
  const bw = (W - 200) / vals.length;
  vals.forEach((v, i) => {
    const k = inOut((t - fill - i * 0.35) / 0.8);
    const h = (H - 330) * v * k;
    const x = 110 + i * bw + bw * 0.15, y = H - 140 - h;
    const g = ctx.createLinearGradient(x, 0, x + bw * 0.7, 0);
    g.addColorStop(0, i === vals.length - 1 ? '#d9772b' : '#4f7fae');
    g.addColorStop(1, i === vals.length - 1 ? '#b65a1a' : '#355f8a');
    ctx.fillStyle = g;
    rounded(ctx, x, y, bw * 0.7, Math.max(2, h), 14); ctx.fill();
    ctx.fillStyle = '#2b2420';
    ctx.font = `500 36px ${FONT}`;
    ctx.textAlign = 'center';
    if (names[i]) ctx.fillText(names[i], x + bw * 0.35, H - 85);
  });
  ctx.strokeStyle = '#2b2420'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(90, H - 138); ctx.lineTo(W - 70, H - 138); ctx.stroke();
  return {canvas: c, size_m: [0.9, 0.9], anchor: [0.5, 1], shift: [0, 0, 0], glow: 0};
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

export const drawProp = (p: PropSpec, t: number): PropFrame => {
  switch (p.kind) {
    case 'phone': return drawPhone(p, t);
    case 'monitor': return drawMonitor(p, t);
    case 'stretcher': return drawStretcher(p, t);
    case 'chart': return drawChart(p, t);
    case 'map': return drawMap(p, t);
    default: throw new Error(`stage: no prop "${(p as {kind: string}).kind}". Props: phone, monitor, stretcher, chart, map.`);
  }
};

export const PROP_KINDS = ['phone', 'monitor', 'stretcher', 'chart', 'map'] as const;
