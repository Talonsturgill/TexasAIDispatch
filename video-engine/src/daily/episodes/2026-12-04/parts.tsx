import React from 'react';
import {DEFAULT_ART, useArtV3} from '../../../look3/art';
import {voiceFor} from '../../../look3/fonts';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';

/**
 * dip-pin-1204 parts. Flat look v3: one fill and one shade toward palette.shade, lit from screen left,
 * ink line work, no gradients, glass, blur or glow, and NO FACE ON ANY MACHINE. The robotaxi's headlights
 * are plain flat lenses and its roof sensor is a plain cylinder; it acts through its wheel, its spring,
 * the trace and the pin. Colour jobs (board.art.palette_jobs): accent orange is what the CAR reports (the
 * logged dip, its pin, the car flags). accent2 blue is what RESIDENTS report (311 slips, the caller's phone).
 */
export const usePaint = () => {
  const art = useArtV3() ?? DEFAULT_ART;
  const p = art.palette;
  const shd = (c: string, k = 0.42) => mix(c, p.shade, k);
  const voice = voiceFor(art.type);
  const asphalt = mix(p.ground, p.shade, 0.25);
  const asphaltLit = mix(asphalt, p.paper, 0.12);
  const oak = mix(mix('#4f6b3a', p.shade, 0.18), p.ground, 0.08);
  const lawn = mix(mix('#7f9a52', p.sky, 0.25), p.shade, 0.12);
  const myrtle = mix('#c86a8a', p.shade, 0.25);
  const carBody = mix(p.paper, '#ffffff', 0.35);
  const hivis = mix('#d9c43a', p.shade, 0.12);
  const concrete = mix(p.paper, p.shade, 0.3);
  const wood = mix(mix('#c9b48e', p.shade, 0.15), p.paper, 0.1);
  return {p, shd, voice, asphalt, asphaltLit, oak, lawn, myrtle, carBody, hivis, concrete, wood, art};
};
export type Paint = ReturnType<typeof usePaint>;

export const ease = (u: number) => {const q = clamp01(u); return q * q * (3 - 2 * q);};
export const lerp = (a: number, b: number, u: number) => a + (b - a) * u;
/** overshoot then settle, 0 to 1 */
export const pop = (s: number, d = 0.35) => {
  if (s <= 0) return 0;
  const q = s / d;
  if (q < 1) return 1.12 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.12 * Math.exp(-(q - 1) * 4) * Math.cos((q - 1) * 6);
};
/** a wind-up before a drive: pulls back, travels past, settles */
export const drive = (s: number, wind = 0.14, travel = 0.2) => {
  if (s <= 0) return 0;
  if (s < wind) return -0.12 * Math.sin((s / wind) * Math.PI * 0.5);
  const q = (s - wind) / travel;
  if (q < 1) return -0.12 + 1.2 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.08 * Math.exp(-(q - 1) * 3) * Math.cos((q - 1) * 5);
};
/** a damped bounce after an impact at s = 0: 0 before, a sharp dip, then rings out */
export const jolt = (s: number) => (s <= 0 ? 0 : Math.exp(-s * 4.2) * Math.sin(s * 15 + 0.3));

export const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
);

export const Shadow: React.FC<{P: Paint; x: number; y: number; w: number; o?: number}> = ({P, x, y, w, o = 0.42}) => (
  <ellipse cx={x + w * 0.08} cy={y + 4} rx={w / 2} ry={w * 0.08} fill={rgba(P.p.ink, o * 0.5)} />
);

// ============================================================================================ the street
/** a live oak: a wide, low, lopsided crown in three flat lobes on a leaning trunk. Never symmetric. */
export const LiveOak: React.FC<{P: Paint; x: number; y: number; s?: number; seed?: number}> = ({P, x, y, s = 1, seed = 0}) => {
  const {p, shd, oak} = P;
  const lobes = Array.from({length: 7}, (_, i) => ({
    cx: -220 + i * 75 + hash01(seed * 13 + i) * 40, cy: -330 + Math.abs(i - 3) * 18 - hash01(seed + i * 7) * 50,
    r: 80 + hash01(seed * 3 + i) * 50,
  }));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-18 0 C-20 -90 -40 -160 -90 -230 M-8 0 C0 -120 30 -180 110 -240 M-14 -80 C10 -150 -10 -200 0 -260" stroke={mix(p.ink, P.wood, 0.4)}
        strokeWidth={26} strokeLinecap="round" fill="none" />
      {lobes.map((l, i) => <circle key={i} cx={l.cx} cy={l.cy} r={l.r} fill={oak} stroke={p.ink} strokeWidth={3} />)}
      {lobes.map((l, i) => <path key={`s${i}`} d={`M${l.cx + l.r * 0.2} ${l.cy + l.r * 0.95} A${l.r} ${l.r} 0 0 0 ${l.cx + l.r} ${l.cy + l.r * 0.1}`}
        fill={shd(oak, 0.45)} />)}
    </g>
  );
};

/** a small 1930s cottage: pier and beam, lap siding, a gable, a porch, worn but kept */
export const Cottage: React.FC<{P: Paint; x: number; y: number; s?: number; body?: string; seed?: number; porch?: boolean}> = ({P, x, y, s = 1,
  body, seed = 0, porch = true}) => {
  const {p, shd} = P;
  const b = body ?? mix(['#c9b98f', '#9fb0a8', '#d8c9b0', '#b7a2a0'][seed % 4], p.shade, 0.12);
  const roof = mix(p.ink, p.shade, 0.45);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-200} y={-200} width={400} height={190} fill={b} stroke={p.ink} strokeWidth={4} />
      <rect x={40} y={-200} width={160} height={190} fill={shd(b, 0.3)} />
      {Array.from({length: 9}, (_, i) => <path key={i} d={`M-200 ${-185 + i * 20} L200 ${-185 + i * 20}`} stroke={rgba(p.ink, 0.18)} strokeWidth={2} />)}
      <path d={`M-226 -196 L${-6 + seed * 3} -330 L226 -196 Z`} fill={roof} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
      <rect x={-150} y={-160} width={70} height={80} fill={mix(p.sky, p.shade, 0.35)} stroke={p.ink} strokeWidth={4} />
      <path d="M-115 -160 L-115 -80" stroke={p.ink} strokeWidth={3} />
      <rect x={90} y={-160} width={70} height={80} fill={mix(p.sky, p.shade, 0.45)} stroke={p.ink} strokeWidth={4} />
      {porch && <g>
        <rect x={-40} y={-150} width={70} height={140} fill={mix(b, p.ink, 0.35)} stroke={p.ink} strokeWidth={4} />
        <rect x={-90} y={-12} width={170} height={16} fill={mix(P.wood, p.shade, 0.2)} stroke={p.ink} strokeWidth={3} />
        <path d="M-80 -170 L-80 -12 M70 -170 L70 -12" stroke={p.ink} strokeWidth={6} />
        <path d="M-100 -176 L90 -176" stroke={p.ink} strokeWidth={8} />
      </g>}
      {/* a missing slat: maintained but worn */}
      <path d="M150 -45 L190 -45" stroke={mix(p.ink, b, 0.5)} strokeWidth={6} />
      <rect x={-210} y={-10} width={420} height={14} fill={mix(p.ink, P.wood, 0.4)} />
    </g>
  );
};

export const CrapeMyrtle: React.FC<{P: Paint; x: number; y: number; s?: number; seed?: number}> = ({P, x, y, s = 1, seed = 0}) => {
  const {p, shd, myrtle} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <path d="M-6 0 C-10 -60 -30 -100 -40 -140 M4 0 C10 -70 20 -110 34 -150" stroke={mix(p.ink, '#b89a7a', 0.5)} strokeWidth={10} fill="none" strokeLinecap="round" />
      {Array.from({length: 6}, (_, i) => (
        <circle key={i} cx={-60 + i * 24 + hash01(seed + i) * 14} cy={-160 - hash01(seed * 5 + i) * 50} r={34 + hash01(i + seed) * 12} fill={i > 3 ? shd(myrtle, 0.35) : myrtle}
          stroke={p.ink} strokeWidth={2.5} />
      ))}
    </g>
  );
};

export const PowerPole: React.FC<{P: Paint; x: number; y: number; h?: number; lean?: number}> = ({P, x, y, h = 620, lean = 2}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${lean})`}>
      <rect x={-9} y={-h} width={18} height={h} fill={mix(P.wood, p.ink, 0.45)} stroke={p.ink} strokeWidth={3} />
      <rect x={-70} y={-h + 40} width={140} height={14} fill={mix(P.wood, p.ink, 0.45)} stroke={p.ink} strokeWidth={3} />
      <path d={`M-1200 ${-h + 70} Q-600 ${-h + 140} -64 ${-h + 46} M64 ${-h + 46} Q600 ${-h + 130} 1200 ${-h + 60}`} stroke={p.ink} strokeWidth={2.5} fill="none" />
    </g>
  );
};

/** The street seen side-on: the cottage row with oaks along the back, lawn, sidewalk, curb, and the asphalt
 * from `curb` down. The row starts low enough to stand in front of anything the region stage puts on its
 * horizon, so central Austin never gets a grain elevator. `pan` slides the row for parallax. */
export const Street: React.FC<{P: Paint; curb?: number; pan?: number; seed?: number}> = ({P, curb = 1060, pan = 0, seed = 0}) => {
  const {p, shd} = P;
  const row = curb - 70;
  const k = ((pan % 1400) + 1400) % 1400;
  return (
    <g>
      <g transform={`translate(${-k} 0)`}>
        {[0, 1400].map((o) => (
          <g key={o} transform={`translate(${o} 0)`}>
            <LiveOak P={P} x={90} y={row - 30} s={1.15} seed={seed + 1} />
            <Cottage P={P} x={420} y={row} s={0.95} seed={seed + 1} />
            <CrapeMyrtle P={P} x={700} y={row} s={1.1} seed={seed + 2} />
            <LiveOak P={P} x={930} y={row - 20} s={1.3} seed={seed + 5} />
            <Cottage P={P} x={1180} y={row} s={0.9} seed={seed + 2} porch={false} />
          </g>
        ))}
        <PowerPole P={P} x={620} y={row + 10} h={700} />
        <PowerPole P={P} x={2020} y={row + 10} h={700} />
      </g>
      <rect x={-40} y={row} width={1160} height={44} fill={P.lawn} />
      <rect x={-40} y={row + 44} width={1160} height={26} fill={P.concrete} stroke={p.ink} strokeWidth={2} />
      <rect x={-40} y={curb} width={1160} height={14} fill={shd(P.concrete, 0.3)} stroke={p.ink} strokeWidth={2.5} />
      <rect x={-40} y={curb + 14} width={1160} height={1920 - curb} fill={P.asphalt} />
      <rect x={-40} y={curb + 14} width={1160} height={40} fill={shd(P.asphalt, 0.25)} />
      {/* old patches and cracks: a street that has been fixed before */}
      <path d={`M${120 - (k * 1.2) % 1200} ${curb + 120} l60 10 l40 -8 l70 14`} stroke={rgba(p.ink, 0.5)} strokeWidth={3} fill="none" />
      <rect x={(760 - k * 1.2) % 1300 + 40} y={curb + 70} width={150} height={60} fill={mix(P.asphalt, p.ink, 0.2)} />
    </g>
  );
};

/** The pothole, seen at a low angle. state 0 open with water, 1 coned, 2 hot mix steaming, 3 flat patch. */
export const Pothole: React.FC<{P: Paint; x: number; y: number; s?: number; state?: number; splash?: number; frame?: number; ring?: number}> = ({
  P, x, y, s = 1, state = 0, splash = 0, frame = 0, ring = 0}) => {
  const {p, shd} = P;
  const water = mix(p.sky, p.accent2, 0.25);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      {state < 2 && <g>
        <path d="M-120 0 C-110 -26 -40 -34 10 -30 C70 -28 128 -18 122 4 C116 26 40 30 -20 28 C-80 26 -128 20 -120 0 Z" fill={mix(p.ink, P.asphalt, 0.35)}
          stroke={p.ink} strokeWidth={4} />
        <path d="M-96 6 C-70 -10 30 -14 96 2 C80 18 -40 22 -96 6 Z" fill={water} />
        <path d="M-60 2 L-20 0 M20 4 L60 2" stroke={p.paper} strokeWidth={3} opacity={0.6} />
        {/* broken edge chips */}
        <path d="M-120 0 l-18 -6 l6 14 Z M122 4 l20 -4 l-10 14 Z" fill={shd(P.asphalt, 0.2)} stroke={p.ink} strokeWidth={2} />
      </g>}
      {state >= 3 && <g>
        <path d="M-150 -26 L150 -30 L156 26 L-146 30 Z" fill={mix(P.asphalt, p.ink, 0.28)} stroke={rgba(p.ink, 0.55)} strokeWidth={3} />
        <path d="M-150 -26 L150 -30" stroke={rgba(p.paper, 0.35)} strokeWidth={3} />
      </g>}
      {state === 2 && <g>
        <path d="M-130 0 C-120 -22 -40 -30 10 -27 C80 -24 136 -16 130 4 C124 24 40 28 -20 26 C-90 24 -138 20 -130 0 Z" fill={state >= 3 ? mix(p.ink, P.asphalt, 0.5) : mix(p.ink, P.asphalt, 0.2)}
          stroke={p.ink} strokeWidth={4} />
        {state < 3 && [0, 1, 2].map((i) => {
          const t = ((frame * 0.03 + i * 0.33) % 1);
          return <path key={i} d={`M${-50 + i * 50} ${-20 - t * 90} q12 -14 0 -28 q-12 -14 0 -28`} stroke={p.paper} strokeWidth={4} fill="none" opacity={0.55 * (1 - t)} strokeLinecap="round" />;
        })}
      </g>}
      {splash > 0 && splash < 1 && Array.from({length: 9}, (_, i) => {
        const a = -Math.PI * (0.15 + 0.7 * (i / 8));
        const r = 40 + 160 * splash;
        return <circle key={`w${i}`} cx={Math.cos(a) * r * 1.4} cy={Math.sin(a) * r - 10 + splash * splash * 120} r={10 * (1 - splash) + 3} fill={water} stroke={p.ink} strokeWidth={2} />;
      })}
      {ring > 0 && <ellipse cx={0} cy={0} rx={170 * pop(ring)} ry={56 * pop(ring)} fill="none" stroke={p.accent} strokeWidth={6} strokeDasharray="18 12" />}
    </g>
  );
};

// ============================================================================================ the car
/**
 * The robotaxi, side view, facing screen right. A plain white electric SUV with a plain roof sensor
 * cylinder and two small side pods. NO FACE: the headlight is a flat slit, the sensor a plain drum.
 * `sag` drops the front corner (0 to 1), `roll` turns the wheels (radians), `rider` draws a seated
 * silhouette head in the rear window (a back-lit shape, no features at this size).
 */
export const Robotaxi: React.FC<{P: Paint; x: number; y: number; s?: number; sag?: number; roll?: number; rider?: boolean; spin?: number}> = ({
  P, x, y, s = 1, sag = 0, roll = 0, rider = true, spin = 0}) => {
  const {p, shd, carBody} = P;
  const tilt = sag * 4.5;
  const wheel = (cx: number, drop: number) => (
    <g transform={`translate(${cx} ${-58 + drop})`}>
      <circle r={62} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={5} />
      <circle r={34} fill={mix(P.concrete, p.shade, 0.2)} stroke={p.ink} strokeWidth={4} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = roll + (i / 5) * Math.PI * 2;
        return <path key={i} d={`M0 0 L${Math.cos(a) * 30} ${Math.sin(a) * 30}`} stroke={p.ink} strokeWidth={4} />;
      })}
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Shadow P={P} x={0} y={0} w={560} o={0.5} />
      {wheel(-170, 0)}
      {wheel(180, sag * 26)}
      <g transform={`rotate(${tilt} -170 -60)`}>
        {/* body */}
        <path d="M-300 -70 L-300 -150 C-296 -176 -270 -190 -240 -196 L-150 -206 C-110 -262 -60 -290 20 -292 L120 -290 C170 -286 200 -260 230 -214 L290 -200
          C312 -194 320 -176 320 -150 L320 -80 C320 -70 312 -64 300 -64 L250 -64 A72 72 0 0 0 110 -64 L-100 -64 A72 72 0 0 0 -240 -64 L-290 -64 Z"
          fill={carBody} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        {/* shade side: underbody and the right end */}
        <path d="M-300 -110 L320 -110 L320 -80 C320 -70 312 -64 300 -64 L250 -64 A72 72 0 0 0 110 -64 L-100 -64 A72 72 0 0 0 -240 -64 L-290 -64 L-300 -70 Z"
          fill={shd(carBody, 0.35)} />
        {/* windows: rear and front, dark glass as flat fills */}
        <path d="M-140 -206 C-104 -252 -66 -272 -10 -274 L-10 -206 Z" fill={mix(p.ink, p.shade, 0.35)} stroke={p.ink} strokeWidth={4} />
        <path d="M10 -274 L110 -272 C150 -268 178 -246 204 -208 L10 -206 Z" fill={mix(p.ink, p.shade, 0.45)} stroke={p.ink} strokeWidth={4} />
        {/* the empty driver seat headrest and the rider's back-lit head in the rear */}
        <rect x={60} y={-250} width={26} height={40} rx={8} fill={mix(p.ink, p.shade, 0.2)} />
        {rider && <g><circle cx={-60} cy={-232} r={22} fill={mix(p.ink, p.shade, 0.15)} /><rect x={-84} y={-214} width={48} height={10} fill={mix(p.ink, p.shade, 0.15)} /></g>}
        {/* door seams and handles */}
        <path d="M0 -206 L0 -80 M-150 -200 L-150 -84" stroke={rgba(p.ink, 0.6)} strokeWidth={3} />
        <rect x={-120} y={-170} width={34} height={8} rx={4} fill={p.ink} opacity={0.6} />
        <rect x={30} y={-170} width={34} height={8} rx={4} fill={p.ink} opacity={0.6} />
        {/* headlight: a flat slit, tail light a flat bar */}
        <path d="M282 -176 L318 -170 L318 -160 L280 -164 Z" fill={mix(p.paper, p.sky, 0.5)} stroke={p.ink} strokeWidth={3} />
        <rect x={-302} y={-178} width={12} height={36} fill={mix(p.accent, p.ink, 0.35)} stroke={p.ink} strokeWidth={3} />
        {/* side sensor pods */}
        <rect x={200} y={-212} width={24} height={22} rx={4} fill={mix(P.concrete, p.ink, 0.25)} stroke={p.ink} strokeWidth={3} />
        {/* roof sensor: a plain drum on a short neck, its slot spins */}
        <rect x={-12} y={-316} width={36} height={26} fill={shd(carBody, 0.2)} stroke={p.ink} strokeWidth={4} />
        <rect x={-36} y={-372} width={84} height={58} rx={10} fill={mix(P.concrete, p.ink, 0.15)} stroke={p.ink} strokeWidth={5} />
        <rect x={-36 + 70 * (0.5 + 0.5 * Math.sin(spin))} y={-356} width={12} height={26} fill={mix(p.ink, p.shade, 0.3)} />
      </g>
    </g>
  );
};

// ============================================================================================ the pin and the slips
/** the dip pin: an orange map pin, a white hub, an ink outline. Lands with its point at (x, y). */
export const Pin: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number; color?: string}> = ({P, x, y, s = 1, tilt = 0, color}) => {
  const {p, shd} = P;
  const c = color ?? p.accent;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <path d="M0 0 C-14 -30 -46 -58 -46 -92 A46 46 0 1 1 46 -92 C46 -58 14 -30 0 0 Z" fill={c} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M8 -6 C20 -34 46 -58 46 -92 A46 46 0 0 0 24 -132 C40 -100 30 -50 8 -6 Z" fill={shd(c, 0.35)} />
      <circle cx={0} cy={-92} r={17} fill={p.paper} stroke={p.ink} strokeWidth={4} />
    </g>
  );
};

/** a 311 slip: a blue service request card, a little crooked */
export const Slip: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number; car?: boolean; label?: string}> = ({P, x, y, s = 1, tilt = 0,
  car = false, label}) => {
  const {p, voice} = P;
  const c = car ? p.accent : p.accent2;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <rect x={-80} y={-50} width={160} height={100} fill={mix(p.paper, c, 0.18)} stroke={p.ink} strokeWidth={4} />
      <rect x={-80} y={-50} width={160} height={30} fill={c} />
      <text x={0} y={-27} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={24} fill={p.paper}>{label ?? (car ? 'CAR REPORT' : '311')}</text>
      <path d="M-62 0 L50 0 M-62 22 L30 22" stroke={rgba(p.ink, 0.45)} strokeWidth={5} />
    </g>
  );
};

export const Cone: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number}> = ({P, x, y, s = 1, tilt = 0}) => {
  const {p, shd} = P;
  const o = mix(p.accent, '#d8692a', 0.3);
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <Shadow P={P} x={0} y={0} w={120} />
      <rect x={-56} y={-14} width={112} height={14} fill={shd(o, 0.4)} stroke={p.ink} strokeWidth={4} />
      <path d="M-40 -14 L-10 -150 L10 -150 L40 -14 Z" fill={o} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
      <path d="M-28 -64 L28 -64 L22 -92 L-22 -92 Z" fill={p.paper} />
      <path d="M8 -150 L40 -14 L14 -14 Z" fill={shd(o, 0.3)} />
    </g>
  );
};

/** a sign panel in the film's plate: paper stock, an ink border, condensed caps */
export const SignPanel: React.FC<{P: Paint; x: number; y: number; w: number; text: string; on?: number; accent?: boolean; size?: number}> = ({P, x, y, w,
  text, on = 1, accent = false, size = 46}) => {
  const {p, voice} = P;
  if (on <= 0) return null;
  const k = pop(on * 0.5);
  return (
    <g transform={`translate(${x} ${y}) scale(${k})`}>
      <rect x={-w / 2 + 8} y={-34} width={w} height={84} fill={rgba(p.ink, 0.25)} />
      <rect x={-w / 2} y={-42} width={w} height={84} rx={8} fill={accent ? p.accent : p.paper} stroke={p.ink} strokeWidth={5} />
      <rect x={-w / 2 + 8} y={-34} width={w - 16} height={68} rx={4} fill="none" stroke={accent ? p.paper : p.ink} strokeWidth={2.5} />
      <text x={0} y={size * 0.36} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={size} letterSpacing={2}
        fill={accent ? p.paper : p.ink}>{text}</text>
    </g>
  );
};

// ============================================================================================ the crew's kit
/** the crew lead's rugged tablet with the city map, orange car pins and blue 311 dots */
export const Tablet: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number; zoom?: number; pin?: number; tapped?: number; frame?: number}> = ({
  P, x, y, s = 1, tilt = 0, zoom = 0, pin = 1, tapped = 0}) => {
  const {p, shd, voice} = P;
  const W = 520, H = 360;
  const z = 1 + zoom * 1.4;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <rect x={-W / 2 - 26} y={-H / 2 - 26} width={W + 52} height={H + 52} rx={30} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
      <rect x={-W / 2 - 26} y={-H / 2 - 26} width={36} height={H + 52} rx={16} fill={mix(p.accent2, p.ink, 0.4)} />
      <clipPath id="tab-clip"><rect x={-W / 2} y={-H / 2} width={W} height={H} /></clipPath>
      <rect x={-W / 2} y={-H / 2} width={W} height={H} fill={mix(p.paper, p.sky, 0.4)} />
      <g clipPath="url(#tab-clip)">
        <g transform={`scale(${z})`}>
          {/* streets as a grid, the creek as a blue curve */}
          {Array.from({length: 9}, (_, i) => <path key={`h${i}`} d={`M-400 ${-200 + i * 50} L400 ${-210 + i * 50}`} stroke={shd(p.paper, 0.25)} strokeWidth={i === 4 ? 12 : 6} />)}
          {Array.from({length: 11}, (_, i) => <path key={`v${i}`} d={`M${-300 + i * 60} -260 L${-290 + i * 60} 260`} stroke={shd(p.paper, 0.25)} strokeWidth={i === 5 ? 12 : 6} />)}
          <path d="M-300 120 C-150 60 -60 160 80 100 S260 40 320 80" stroke={mix(p.accent2, p.paper, 0.45)} strokeWidth={14} fill="none" />
          {[[-180, -90], [140, 60], [-60, 130], [210, -120]].map(([dx, dy], i) => <circle key={i} cx={dx} cy={dy} r={9} fill={p.accent2} stroke={p.ink} strokeWidth={2} />)}
          {pin > 0 && <Pin P={P} x={20} y={-10} s={0.5 * pop(pin) / z * 1.2} />}
        </g>
      </g>
      <rect x={-W / 2} y={-H / 2} width={W} height={46} fill={p.ink} />
      <text x={-W / 2 + 18} y={-H / 2 + 33} fontFamily={voice.display} fontWeight={700} fontSize={28} fill={p.paper} letterSpacing={1}>WAZE FOR CITIES</text>
      {tapped > 0 && <g transform={`translate(${W / 2 - 120} ${H / 2 - 50}) scale(${pop(tapped)})`}>
        <rect x={-96} y={-30} width={192} height={60} rx={8} fill={p.accent} stroke={p.ink} strokeWidth={4} />
        <text x={0} y={12} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={34} fill={p.paper} letterSpacing={2}>REPAIR</text>
      </g>}
    </g>
  );
};

/** a city work truck seen from the back corner, its amber light turning */
export const CityTruck: React.FC<{P: Paint; x: number; y: number; s?: number; light?: number; frame?: number}> = ({P, x, y, s = 1, light = 0, frame = 0}) => {
  const {p, shd} = P;
  const body = mix(p.paper, p.shade, 0.12);
  const amber = mix('#e8a52a', p.shade, 0.1);
  const turn = Math.sin(frame * 0.5);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <Shadow P={P} x={0} y={0} w={640} o={0.5} />
      <rect x={-320} y={-300} width={420} height={230} fill={body} stroke={p.ink} strokeWidth={5} />
      <rect x={20} y={-300} width={80} height={230} fill={shd(body, 0.35)} />
      <path d="M100 -250 L220 -250 L300 -170 L300 -70 L100 -70 Z" fill={body} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M120 -232 L210 -232 L270 -172 L120 -172 Z" fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={4} />
      <rect x={-320} y={-200} width={420} height={18} fill={p.accent2} />
      {[-200, 200].map((cx) => <g key={cx}><circle cx={cx} cy={-62} r={58} fill={mix(p.ink, p.shade, 0.15)} stroke={p.ink} strokeWidth={5} /><circle cx={cx} cy={-62} r={26} fill={P.concrete} stroke={p.ink} strokeWidth={4} /></g>)}
      <rect x={130} y={-276} width={80} height={24} rx={6} fill={light > 0 ? amber : shd(amber, 0.5)} stroke={p.ink} strokeWidth={4} />
      {light > 0 && <path d={`M${170 + turn * 40} -264 l${turn * 160} -60 l0 40 Z`} fill={amber} opacity={0.5} />}
    </g>
  );
};

/** a hand tamper: a long handle and a flat iron plate */
export const Tamper: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number}> = ({P, x, y, s = 1, tilt = 0}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <rect x={-6} y={-360} width={12} height={360} fill={P.wood} stroke={p.ink} strokeWidth={3} />
      <rect x={-50} y={-6} width={100} height={22} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />
    </g>
  );
};

export const Shovel: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number; load?: number}> = ({P, x, y, s = 1, tilt = 0, load = 0}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      <rect x={-5} y={-300} width={10} height={260} fill={P.wood} stroke={p.ink} strokeWidth={3} />
      <path d="M-40 -50 L40 -50 L34 30 Q0 54 -34 30 Z" fill={mix(P.concrete, p.ink, 0.3)} stroke={p.ink} strokeWidth={4} />
      {load > 0 && <ellipse cx={0} cy={-46} rx={44 * load} ry={18 * load} fill={mix(p.ink, P.asphalt, 0.2)} stroke={p.ink} strokeWidth={3} />}
    </g>
  );
};

// ============================================================================================ the map
/**
 * The city outline for the coverage scene: an illustrative shape (the credits say so), not a survey map.
 * `shade` fills the inner area the cars drive, scaled so its area is 130/305 of the outline's.
 */
export const CITY_PATH = 'M-300 -420 C-180 -470 -40 -430 60 -470 C180 -500 300 -420 320 -300 C350 -180 300 -90 340 20 C380 140 330 300 220 380 C120 450 -20 420 -120 460 C-240 500 -340 400 -350 270 C-360 150 -300 60 -330 -60 C-360 -200 -380 -360 -300 -420 Z';

export const Trace: React.FC<{P: Paint; x: number; y: number; w: number; run: number; jag: number; jagAt?: number}> = ({P, x, y, w, run, jag, jagAt = 0.62}) => {
  const {p} = P;
  const pts: string[] = [];
  const n = 90;
  for (let i = 0; i <= n * run; i++) {
    const t = i / n;
    const d = t - jagAt;
    const dip = jag * (d > 0 && d < 0.12 ? Math.exp(-d * 30) * Math.sin(d * 90) * 160 : 0);
    const hum = Math.sin(i * 1.7) * 3 + Math.sin(i * 0.6) * 2;
    pts.push(`${x + t * w} ${y + hum + dip}`);
  }
  return <path d={`M${pts.join(' L')}`} stroke={p.accent} strokeWidth={7} fill="none" strokeLinejoin="round" strokeLinecap="round" />;
};

export {clamp01, hash01, mix, rgba};
