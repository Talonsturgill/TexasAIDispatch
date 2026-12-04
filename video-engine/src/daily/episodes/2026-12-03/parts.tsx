import React from 'react';
import {DEFAULT_ART, useArtV3} from '../../../look3/art';
import {voiceFor} from '../../../look3/fonts';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';

/**
 * keeping-trap-1203 parts. Flat look v3: one fill and one shade toward palette.shade, lit from screen
 * left, ink line work, no gradients, glass, blur or glow, and no face on any machine or insect.
 * Colour jobs (board.art.palette_jobs): accent teal is the wild female screwworm and the AI's call that
 * keeps her. accent2 violet is the program's sterile flies, the ones that must go free. Everything else
 * an ordinary trap catches (beetles, moths, house flies) is the world's own muted ink and loam.
 */
export const usePaint = () => {
  const art = useArtV3() ?? DEFAULT_ART;
  const p = art.palette;
  const shd = (c: string, k = 0.42) => mix(c, p.shade, k);
  const voice = voiceFor(art.type);
  const wood = mix(mix('#8a6a48', p.ground, 0.3), p.shade, 0.1);
  const tin = mix(p.paper, p.shade, 0.38);
  const brush = mix(mix('#5d6a3c', p.shade, 0.25), p.ground, 0.12);
  const loam = p.ground;
  const muted = mix(p.ink, p.shade, 0.45);
  return {p, shd, voice, wood, tin, brush, loam, muted, art};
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

export const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
);

export const Shadow: React.FC<{P: Paint; x: number; y: number; w: number; o?: number}> = ({P, x, y, w, o = 0.42}) => (
  <ellipse cx={x + w * 0.08} cy={y + 4} rx={w / 2} ry={w * 0.08} fill={rgba(P.p.ink, o * 0.5)} />
);

// ============================================================================================ insects
export type Bug = 'wild' | 'sterile' | 'male' | 'beetle' | 'moth' | 'housefly';
/** a fly's body colour by its job: teal wild female, violet sterile, a muted wild male, muted others */
export const bugFill = (P: Paint, kind: Bug) =>
  kind === 'wild' ? P.p.accent : kind === 'sterile' ? P.p.accent2 : kind === 'male' ? mix(P.p.accent, P.muted, 0.72)
    : kind === 'beetle' ? mix(P.p.ink, P.loam, 0.35) : kind === 'moth' ? mix(P.p.paper, P.loam, 0.45) : P.muted;

/**
 * One insect seen from above, heading along `angle` (degrees, 0 = screen right). `s` 1 is about 60 px
 * long. Wings beat by `frame` while it flies (`flying`). No face: a head is a plain round.
 */
export const Insect: React.FC<{P: Paint; x: number; y: number; s?: number; kind?: Bug; angle?: number; frame?: number;
  flying?: boolean; seed?: number; ring?: number}> = ({P, x, y, s = 1, kind = 'wild', angle = 0, frame = 0, flying = false,
  seed = 0, ring = 0}) => {
  const {p, shd} = P;
  const f = bugFill(P, kind);
  const lw = 2.6 / Math.max(0.4, s);
  const beat = flying ? Math.sin(frame * 2.1 + seed * 1.7) : 0;
  const wingFill = mix(p.paper, p.sky, 0.5);
  if (kind === 'beetle') {
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
        {[-1, 1].map((sd) => [-10, 2, 14].map((lx, i) => (
          <path key={`${sd}${i}`} d={`M${lx} ${sd * 10} l${-4 + i * 2} ${sd * 14}`} stroke={p.ink} strokeWidth={lw} strokeLinecap="round" />)))}
        <ellipse cx={0} cy={0} rx={24} ry={17} fill={f} stroke={p.ink} strokeWidth={lw} />
        <path d="M-20 0 L20 0" stroke={p.ink} strokeWidth={lw * 0.7} />
        <path d="M-6 3 A22 15 0 0 0 18 8 L-6 8 Z" fill={shd(f, 0.4)} />
        <circle cx={27} cy={0} r={8} fill={mix(p.ink, f, 0.3)} stroke={p.ink} strokeWidth={lw} />
        <path d="M33 -4 l10 -8 M33 4 l10 8" stroke={p.ink} strokeWidth={lw * 0.8} strokeLinecap="round" />
      </g>
    );
  }
  if (kind === 'moth') {
    const w = 1 + 0.25 * beat;
    return (
      <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
        <path d={`M2 0 L-22 ${-30 * w} L-30 ${-6 * w} Z M2 0 L-22 ${30 * w} L-30 ${6 * w} Z`} fill={f} stroke={p.ink} strokeWidth={lw}
          strokeLinejoin="round" />
        <path d={`M2 0 L-22 ${30 * w} L-30 ${6 * w} Z`} fill={shd(f, 0.35)} />
        <ellipse cx={-4} cy={0} rx={16} ry={5} fill={mix(p.ink, f, 0.4)} stroke={p.ink} strokeWidth={lw * 0.8} />
        <path d="M12 -2 l10 -10 M12 2 l10 10" stroke={p.ink} strokeWidth={lw * 0.7} />
      </g>
    );
  }
  const spread = flying ? 22 + 16 * beat : 14;
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
      {ring > 0 && <circle cx={0} cy={0} r={46} fill="none" stroke={p.accent} strokeWidth={5 / s} opacity={clamp01(ring)} />}
      {!flying && [-1, 1].map((sd) => [-6, 4, 12].map((lx, i) => (
        <path key={`${sd}${i}`} d={`M${lx} ${sd * 5} l${-5 + i * 3} ${sd * 11}`} stroke={p.ink} strokeWidth={lw * 0.8} strokeLinecap="round" />)))}
      {/* two wings, swept back; flat paper fill with an ink rim, never translucent glass */}
      <path d={`M2 -2 L-26 ${-spread} L-30 ${-spread + 9} Z`} fill={wingFill} stroke={p.ink} strokeWidth={lw * 0.8} strokeLinejoin="round" />
      <path d={`M2 2 L-26 ${spread} L-30 ${spread - 9} Z`} fill={shd(wingFill, 0.25)} stroke={p.ink} strokeWidth={lw * 0.8} strokeLinejoin="round" />
      <ellipse cx={-8} cy={0} rx={15} ry={7.5} fill={f} stroke={p.ink} strokeWidth={lw} />
      <path d="M-20 3 L4 3 L4 6 A15 7 0 0 1 -20 4 Z" fill={shd(f, 0.4)} />
      <ellipse cx={9} cy={0} rx={6.5} ry={7} fill={mix(f, p.ink, 0.35)} stroke={p.ink} strokeWidth={lw} />
      <circle cx={14} cy={0} r={5} fill={kind === 'wild' ? mix(p.accent, '#b8452f', 0.55) : mix(p.ink, f, 0.4)} stroke={p.ink} strokeWidth={lw * 0.7} />
    </g>
  );
};

/** a hashed stream of insects flying along a path from (x0,y0) to (x1,y1); `u` 0 to 1 is how far the stream got */
export const Stream: React.FC<{P: Paint; x0: number; y0: number; x1: number; y1: number; u: number; n?: number; frame: number;
  kinds?: Bug[]; s?: number; spread?: number; seed?: number; loop?: boolean}> = ({P, x0, y0, x1, y1, u, n = 14, frame, kinds = ['sterile', 'housefly', 'sterile', 'moth', 'beetle'],
  s = 0.9, spread = 90, seed = 0, loop = false}) => {
  const ang = (Math.atan2(y1 - y0, x1 - x0) * 180) / Math.PI;
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const lag = (i / n) * 0.7;
        const q = loop ? ((u + i / n) % 1) : clamp01((u - lag) / 0.45);
        if (q <= 0) return null;
        const wob = Math.sin(frame * 0.18 + i * 2.3) * 14;
        const off = (hash01(i * 13 + seed) - 0.5) * spread;
        const x = lerp(x0, x1, ease(q)) + off * 0.4;
        const y = lerp(y0, y1, ease(q)) + off + wob;
        return <Insect key={i} P={P} x={x} y={y} s={s * (0.8 + hash01(i + seed) * 0.4)} kind={kinds[i % kinds.length]}
          angle={ang + (hash01(i * 7 + seed) - 0.5) * 30} frame={frame} flying={kinds[i % kinds.length] !== 'beetle'} seed={i} />;
      })}
    </g>
  );
};

// ============================================================================================ brush
/** a mesquite: crooked dark trunk, feathery flat crown in two fills. Never symmetric. */
export const Mesquite: React.FC<{P: Paint; x: number; y: number; s?: number; seed?: number}> = ({P, x, y, s = 1, seed = 0}) => {
  const {p, shd, brush} = P;
  const lean = (hash01(seed) - 0.5) * 14;
  const lobes = Array.from({length: 7}, (_, i) => ({
    cx: -90 + i * 30 + (hash01(seed + i) - 0.5) * 30, cy: -170 - Math.sin((i / 6) * Math.PI) * 50 + hash01(seed * 3 + i) * 20,
    rx: 46 + hash01(seed + i * 5) * 20, ry: 24 + hash01(seed + i * 9) * 10}));
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}>
      <ellipse cx={20} cy={4} rx={110} ry={12} fill={rgba(p.ink, 0.18)} />
      <path d="M0 0 C-6 -60 14 -90 -10 -150 M-4 -80 C-40 -110 -60 -130 -70 -160 M2 -100 C40 -120 60 -150 80 -170" stroke={p.ink}
        strokeWidth={14} fill="none" strokeLinecap="round" />
      {lobes.map((l, i) => <ellipse key={i} cx={l.cx} cy={l.cy} rx={l.rx} ry={l.ry} fill={i > 3 ? shd(brush, 0.3) : brush}
        stroke={p.ink} strokeWidth={4} />)}
    </g>
  );
};

/** low brush and grass tufts along the ground line */
export const Scrub: React.FC<{P: Paint; y: number; seed?: number; n?: number}> = ({P, y, seed = 0, n = 9}) => {
  const {p, shd, brush} = P;
  return (
    <g>
      {Array.from({length: n}, (_, i) => {
        const x = -40 + i * (1160 / n) + hash01(seed + i) * 60;
        const r = 30 + hash01(seed * 2 + i) * 30;
        return <ellipse key={i} cx={x} cy={y - r * 0.4} rx={r * 1.6} ry={r * 0.7} fill={i % 2 ? shd(brush, 0.25) : brush} stroke={p.ink} strokeWidth={3} />;
      })}
    </g>
  );
};

/** a crooked mesquite fence post with barbed wire running off to both sides */
export const FencePost: React.FC<{P: Paint; x: number; y: number; h?: number; s?: number}> = ({P, x, y, h = 900, s = 1}) => {
  const {p, shd, wood} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={20} cy={4} rx={90} ry={12} fill={rgba(p.ink, 0.2)} />
      {[0.18, 0.42, 0.66].map((k, i) => (
        <g key={i}>
          <path d={`M-1400 ${-h * k + 30} Q-700 ${-h * k + 60} 0 ${-h * k} Q700 ${-h * k + 50} 1400 ${-h * k + 20}`} stroke={p.ink} strokeWidth={4} fill="none" />
          {Array.from({length: 14}, (_, j) => {
            const bx = -1300 + j * 200;
            const by = -h * k + 30 * Math.abs(bx) / 1400 + 6;
            return <path key={j} d={`M${bx - 8} ${by - 8} l16 16 M${bx + 8} ${by - 8} l-16 16`} stroke={p.ink} strokeWidth={3} />;
          })}
        </g>
      ))}
      <path d={`M-34 0 C-40 ${-h * 0.4} -20 ${-h * 0.7} -30 ${-h} L30 ${-h - 10} C40 ${-h * 0.7} 24 ${-h * 0.35} 34 0 Z`} fill={wood}
        stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d={`M8 0 C12 ${-h * 0.4} 24 ${-h * 0.7} 16 ${-h} L30 ${-h - 10} C40 ${-h * 0.7} 24 ${-h * 0.35} 34 0 Z`} fill={shd(wood, 0.35)} />
      <path d={`M-14 ${-h * 0.3} q8 30 2 60 M4 ${-h * 0.62} q-6 26 4 50`} stroke={shd(wood, 0.6)} strokeWidth={4} fill="none" />
    </g>
  );
};

// ============================================================================================ the lead
/**
 * THE KEEPING TRAP, the planned design, drawn plain. A weathered box wired to the post: a funnel mouth
 * underneath, a mesh window on the hold so the kept fly shows, a hinged side exit door on screen right,
 * and a paper specimen tag wired to the corner. `door` 0 shut to 1 wide open. `ghost` draws it as a
 * dashed outline (not built yet). `kept` how many teal flies sit in the hold. `ordinary` swaps the
 * mesh window for a black, full hold (an ordinary trap), `full` 0 to 1.
 */
export const KeepTrap: React.FC<{P: Paint; x: number; y: number; s?: number; door?: number; ghost?: number; kept?: number;
  frame?: number; tag?: string; full?: number; ordinary?: boolean; tilt?: number}> = ({P, x, y, s = 1, door = 0, ghost = 0, kept = 0,
  frame = 0, tag = 'KEEP 1', full = 0, ordinary = false, tilt = 0}) => {
  const {p, shd, tin, voice} = P;
  const body = ordinary ? mix(tin, P.loam, 0.18) : tin;
  const W = 300, H = 340;
  const dash = ghost > 0 ? '16 12' : undefined;
  const fillO = 1 - ghost;
  const rust = mix('#9a5a34', p.ground, 0.3);
  const doorAng = -100 * clamp01(door);
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      {/* the wire to the post */}
      <path d={`M${-W / 2 - 40} ${-H + 40} L${-W / 2} ${-H + 60} M${-W / 2 - 40} ${-H + 110} L${-W / 2} ${-H + 120}`} stroke={p.ink} strokeWidth={4} />
      {/* roof */}
      <path d={`M${-W / 2 - 26} ${-H} L${W / 2 + 26} ${-H} L${W / 2 + 6} ${-H - 46} L${-W / 2 - 6} ${-H - 46} Z`} fill={shd(body, 0.2)}
        fillOpacity={fillO} stroke={p.ink} strokeWidth={6} strokeDasharray={dash} strokeLinejoin="round" />
      {/* box */}
      <rect x={-W / 2} y={-H} width={W} height={H} fill={body} fillOpacity={fillO} stroke={p.ink} strokeWidth={6} strokeDasharray={dash} />
      {ghost < 1 && <rect x={W * 0.18} y={-H} width={W * 0.32} height={H} fill={shd(body, 0.3)} opacity={fillO} />}
      {/* weathering: a rust drip and a dent */}
      {ghost < 1 && <path d={`M${-W / 2 + 30} ${-H + 8} l0 26 M${-W / 2 + 40} ${-H + 8} l2 40`} stroke={rust} strokeWidth={4} strokeLinecap="round" opacity={fillO} />}
      {/* the hold's window */}
      <rect x={-W / 2 + 34} y={-H + 54} width={W * 0.56} height={H * 0.52} fill={ordinary ? mix(p.ink, P.loam, 0.15 * (1 - full)) : mix(p.paper, p.sky, 0.3)}
        fillOpacity={ordinary ? 0.25 + 0.75 * full : fillO} stroke={p.ink} strokeWidth={5} strokeDasharray={dash} />
      {!ordinary && ghost < 1 && Array.from({length: 7}, (_, i) => (
        <path key={`m${i}`} d={`M${-W / 2 + 34 + (i + 1) * (W * 0.56) / 8} ${-H + 54} l0 ${H * 0.52}`} stroke={mix(p.ink, p.paper, 0.5)}
          strokeWidth={1.6} opacity={fillO} />
      ))}
      {/* the kept flies sit in the hold */}
      {Array.from({length: Math.round(kept)}, (_, i) => (
        <Insect key={`k${i}`} P={P} x={-W / 2 + 90 + i * 40} y={-H + 150 + Math.sin(frame * 0.12 + i) * 4} s={1.2} kind="wild" angle={-10 + i * 25} />
      ))}
      {ordinary && full > 0 && Array.from({length: Math.round(full * 26)}, (_, i) => (
        <Insect key={`o${i}`} P={P} x={-W / 2 + 54 + (i % 6) * 26 + hash01(i) * 10} y={-H + 210 - Math.floor(i / 6) * 22 + hash01(i * 3) * 8}
          s={0.6} kind={(['sterile', 'beetle', 'housefly', 'moth', 'sterile'] as Bug[])[i % 5]} angle={hash01(i * 5) * 360} />
      ))}
      {/* funnel mouth underneath */}
      <path d={`M${-70} 0 L${70} 0 L${26} 60 L${-26} 60 Z`} fill={shd(body, 0.35)} fillOpacity={fillO} stroke={p.ink} strokeWidth={5}
        strokeDasharray={dash} strokeLinejoin="round" />
      {/* the side exit door on the box's right: shut it is a panel in the face; open, a dark doorway shows and the
          panel swings out past the box's edge, hinged on its right side */}
      {(() => {
        const o = clamp01(door);
        const dx = W / 2 - 100, dy = -H + 60, dw = 90, dh = 170;
        const sw = dw * (1 - o);   // the panel's width as it turns edge-on and then out
        const out = 70 * o;        // how far the swung panel reaches past the box
        return (
          <g>
            {o > 0.02 && <rect x={dx} y={dy} width={dw} height={dh} fill={mix(p.ink, p.shade, 0.25)} fillOpacity={fillO > 0 ? 1 : 0}
              stroke={p.ink} strokeWidth={5} strokeDasharray={dash} />}
            {o < 0.5
              ? <rect x={dx + dw - sw} y={dy} width={Math.max(4, sw)} height={dh} fill={ordinary ? body : mix(body, p.paper, 0.15)} fillOpacity={fillO}
                  stroke={p.ink} strokeWidth={5} strokeDasharray={dash} />
              : <path d={`M${dx + dw} ${dy} L${dx + dw + out} ${dy + 18} L${dx + dw + out} ${dy + dh + 18} L${dx + dw} ${dy + dh} Z`}
                  fill={shd(mix(body, p.paper, 0.15), 0.25)} fillOpacity={fillO} stroke={p.ink} strokeWidth={5} strokeDasharray={dash} strokeLinejoin="round" />}
          </g>
        );
      })()}
      {/* the paper tag, wired to the bottom left corner, set in the film's voice */}
      {ghost < 1 && tag !== '' && (
        <g transform={`translate(${-W / 2 - 20} ${-H - 30}) rotate(${-8 + Math.sin(frame * 0.07) * 3})`}>
          <path d="M0 0 L0 22" stroke={p.ink} strokeWidth={3} />
          {(() => {
            const tw = Math.max(92, tag.length * 15 + 34), fs = 22;
            return (
              <g>
                <path d={`M-46 22 L${tw - 46} 22 L${tw - 46} 82 L-46 82 L-58 52 Z`} fill={tag.startsWith('EARLY') ? p.accent : p.paper} stroke={p.ink}
                  strokeWidth={4} strokeLinejoin="round" />
                <circle cx={-40} cy={52} r={5} fill="none" stroke={p.ink} strokeWidth={3} />
                <text x={-30 + (tw - 16) / 2} y={61} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={fs}
                  fill={tag.startsWith('EARLY') ? p.paper : p.ink}>{tag}</text>
              </g>
            );
          })()}
        </g>
      )}
    </g>
  );
};

// ============================================================================================ animals
/**
 * A three-week-old calf standing, side on, facing screen left, drawn as an animal: a dot eye and no
 * expression. Red-brown with a white blaze. `lift` 0 to 1 raises its head (it pulls back). `scrape`
 * marks the near hind leg. `s` 1 is about 420 px long, feet at the origin.
 */
export const Calf: React.FC<{P: Paint; x: number; y: number; s?: number; lift?: number; scrape?: boolean; frame?: number}> = ({
  P, x, y, s = 1, lift = 0, scrape = false, frame = 0}) => {
  const {p, shd} = P;
  const hide = mix('#9a5434', p.ground, 0.2);
  const dark = shd(hide, 0.35);
  const ear = Math.sin(frame * 0.09) * 5;
  const tail = Math.sin(frame * 0.13) * 8;
  const leg = (lx: number, far: boolean, k: number) => (
    <g key={k}>
      <path d={`M${lx - 16} -170 L${lx - 14} -34 L${lx + 12} -34 L${lx + 16} -170 Z`} fill={far ? dark : hide} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d={`M${lx - 16} -34 L${lx + 14} -34 L${lx + 16} 0 L${lx - 18} 0 Z`} fill={p.ink} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={20} cy={6} rx={230} ry={20} fill={rgba(p.ink, 0.22)} />
      {leg(-120, true, 0)}{leg(110, true, 1)}
      <path d={`M190 -230 q${30 + tail} 40 ${16 + tail} 120`} stroke={p.ink} strokeWidth={8} fill="none" strokeLinecap="round" />
      {/* barrel */}
      <path d="M-170 -250 C-150 -300 150 -300 190 -250 C210 -200 200 -160 170 -150 L-160 -150 C-190 -170 -190 -220 -170 -250 Z" fill={hide}
        stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-170 -190 C-100 -170 100 -170 190 -200 C200 -170 190 -150 170 -150 L-160 -150 C-180 -160 -180 -175 -170 -190 Z" fill={dark} />
      {leg(-90, false, 2)}{leg(140, false, 3)}
      {scrape && <path d="M128 -110 l26 -6 M132 -96 l20 -4" stroke={mix('#a23a2a', p.ground, 0.1)} strokeWidth={7} strokeLinecap="round" />}
      {/* neck and head, raised by `lift` */}
      <g transform={`translate(-160 -240) rotate(${-lift * 22})`}>
        <path d="M30 10 C0 -20 -40 -40 -60 -50 L-40 40 C-10 40 20 40 30 10 Z" fill={hide} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
        <g transform="translate(-70 -40)">
          <path d={`M30 -10 l46 ${-22 + ear} l-8 30 Z`} fill={dark} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
          <rect x={58} y={-24 + ear} width={20} height={15} fill={p.paper} stroke={p.ink} strokeWidth={3} />
          <path d="M20 -30 C-30 -30 -70 0 -80 40 C-84 64 -60 80 -40 76 C0 70 30 40 40 0 C42 -20 36 -30 20 -30 Z" fill={hide} stroke={p.ink}
            strokeWidth={6} strokeLinejoin="round" />
          <path d="M6 -28 C-16 0 -36 30 -52 66 L-40 74 C-24 40 -6 10 16 -24 Z" fill={mix(p.paper, '#ffffff', 0.25)} />
          <ellipse cx={-62} cy={58} rx={22} ry={16} fill={mix(hide, p.paper, 0.5)} stroke={p.ink} strokeWidth={5} />
          <circle cx={-68} cy={56} r={3.5} fill={p.ink} />
          <circle cx={-6} cy={4} r={6} fill={p.ink} />
          <path d={`M-4 -26 l-30 ${-24 - ear} l-4 30 Z`} fill={dark} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
        </g>
      </g>
    </g>
  );
};

// ============================================================================================ props
/** a sorting tray on a tailgate: a flat white tray, a pile of catch spread out, and a clock beside it */
export const Tray: React.FC<{P: Paint; x: number; y: number; s?: number; sorted?: number; frame: number; clock?: number}> = ({
  P, x, y, s = 1, sorted = 0, frame, clock = 0}) => {
  const {p, shd, voice} = P;
  const kinds: Bug[] = ['sterile', 'beetle', 'housefly', 'sterile', 'moth', 'sterile', 'housefly', 'beetle', 'sterile', 'moth'];
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-330} y={-40} width={660} height={300} rx={10} fill={rgba(p.ink, 0.2)} transform="translate(14 16)" />
      <rect x={-330} y={-40} width={660} height={300} rx={10} fill={mix(p.paper, '#ffffff', 0.35)} stroke={p.ink} strokeWidth={6} />
      <rect x={-330} y={220} width={660} height={40} fill={shd(mix(p.paper, '#ffffff', 0.35), 0.25)} />
      {/* the pile, thinning toward the sorted row on the right as `sorted` runs */}
      {Array.from({length: 34}, (_, i) => {
        const done = i / 34 < sorted;
        const hx = done ? 150 + (i % 6) * 26 : -260 + hash01(i * 3) * 300;
        const hy = done ? -10 + Math.floor(i / 6) * 34 : -10 + hash01(i * 7) * 210;
        return <Insect key={i} P={P} x={hx} y={hy} s={0.62} kind={kinds[i % kinds.length]} angle={done ? 0 : hash01(i * 11) * 360} />;
      })}
      <path d="M110 -24 L110 240" stroke={mix(p.ink, p.paper, 0.4)} strokeWidth={3} strokeDasharray="10 8" />
      {/* the clock: its hand sweeps with `clock` (turns) */}
      <g transform="translate(250 -150)">
        <circle r={78} fill={p.paper} stroke={p.ink} strokeWidth={6} />
        {Array.from({length: 12}, (_, i) => <path key={i} d="M0 -64 L0 -54" stroke={p.ink} strokeWidth={4} transform={`rotate(${i * 30})`} />)}
        <path d="M0 0 L0 -56" stroke={p.ink} strokeWidth={6} strokeLinecap="round" transform={`rotate(${clock * 360})`} />
        <path d="M0 0 L0 -36" stroke={p.ink} strokeWidth={8} strokeLinecap="round" transform={`rotate(${clock * 30 + 60})`} />
        <circle r={7} fill={p.ink} />
        <text x={0} y={118} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={26} fill={p.ink}>HOURS</text>
      </g>
    </g>
  );
};

/** steel tweezers, tip at the origin, pointing down-left; `pinch` 0 to 1 closes them */
export const Tweezers: React.FC<{P: Paint; x: number; y: number; angle?: number; pinch?: number; s?: number; arm?: boolean}> = ({P, x, y, angle = 0, pinch = 0, s = 1, arm = true}) => {
  const {p, tin, shd} = P;
  const g = 18 * (1 - clamp01(pinch));
  return (
    <g transform={`translate(${x} ${y}) rotate(${angle}) scale(${s})`}>
      <path d={`M0 0 L${-g / 2} 0 L-10 -210 L4 -210 Z`} fill={tin} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
      <path d={`M${g} 0 L${g / 2 + 4} 0 L16 -210 L4 -210 Z`} fill={shd(tin, 0.3)} stroke={p.ink} strokeWidth={4} strokeLinejoin="round" />
      {/* the gloved hand that holds them, with the forearm running off frame */}
      {arm && <path d="M-20 -150 L60 -560 L130 -540 L44 -130 Z" fill={mix(P.p.paper, '#3b6f8a', 0.55)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />}
      <ellipse cx={8} cy={-150} rx={34} ry={28} fill={mix(P.p.paper, '#3b6f8a', 0.55)} stroke={p.ink} strokeWidth={5} />
    </g>
  );
};

/** a release box: a waxed paper carton opening in the sky, its flaps swinging, as `open` runs 0 to 1 */
export const ReleaseBox: React.FC<{P: Paint; x: number; y: number; s?: number; open?: number; spin?: number}> = ({P, x, y, s = 1, open = 0, spin = 0}) => {
  const {p, shd} = P;
  const c = mix(p.paper, p.accent2, 0.18);
  const f = -70 * clamp01(open);
  return (
    <g transform={`translate(${x} ${y}) rotate(${spin}) scale(${s})`}>
      <rect x={-60} y={-50} width={120} height={100} fill={c} stroke={p.ink} strokeWidth={5} />
      <rect x={10} y={-50} width={50} height={100} fill={shd(c, 0.3)} />
      <g transform={`translate(-60 50) rotate(${-f})`}><rect x={0} y={0} width={60} height={14} fill={c} stroke={p.ink} strokeWidth={4} /></g>
      <g transform={`translate(60 50) rotate(${f})`}><rect x={-60} y={0} width={60} height={14} fill={shd(c, 0.2)} stroke={p.ink} strokeWidth={4} /></g>
    </g>
  );
};

/** the lab: a back wall, a bench, and a window on the Cross Timbers (post oaks on flat prairie under a dawn sky) */
export const Lab: React.FC<{P: Paint; benchY?: number; win?: boolean}> = ({P, benchY = 1180, win = true}) => {
  const {p, shd, wood} = P;
  const wall = mix(p.paper, p.shade, 0.2);
  const oak = mix(mix('#55623a', p.shade, 0.2), p.ground, 0.1);
  return (
    <g>
      <rect x={-40} y={-40} width={1160} height={2000} fill={wall} />
      <rect x={760} y={-40} width={360} height={2000} fill={shd(wall, 0.12)} />
      {win && (
        <g>
          <rect x={590} y={430} width={400} height={420} fill={p.sky} />
          <rect x={590} y={700} width={400} height={150} fill={mix(p.ground, p.paper, 0.35)} />
          {[640, 760, 900].map((ox, i) => (
            <g key={i}>
              <path d={`M${ox} 760 l0 -40`} stroke={p.ink} strokeWidth={6} />
              <ellipse cx={ox} cy={710 - i * 4} rx={56 - i * 8} ry={34} fill={i === 1 ? shd(oak, 0.3) : oak} stroke={p.ink} strokeWidth={3} />
            </g>
          ))}
          <rect x={590} y={430} width={400} height={420} fill="none" stroke={p.ink} strokeWidth={10} />
          <path d="M790 430 L790 850 M590 640 L990 640" stroke={p.ink} strokeWidth={8} />
        </g>
      )}
      {/* a pegboard of tools on the left wall */}
      <rect x={40} y={480} width={420} height={300} fill={mix(wall, P.wood, 0.25)} stroke={p.ink} strokeWidth={4} />
      {Array.from({length: 48}, (_, i) => <circle key={i} cx={66 + (i % 12) * 34} cy={506 + Math.floor(i / 12) * 70} r={3.5} fill={shd(wall, 0.5)} />)}
      <path d="M120 540 l0 120 M200 530 l30 140 M300 560 l0 80" stroke={p.ink} strokeWidth={8} strokeLinecap="round" />
      {/* the bench top and its front */}
      <rect x={-40} y={benchY} width={1160} height={40} fill={wood} stroke={p.ink} strokeWidth={6} />
      <rect x={-40} y={benchY + 40} width={1160} height={800} fill={shd(wood, 0.45)} />
      <path d={`M-40 ${benchY + 40} L1120 ${benchY + 40}`} stroke={p.ink} strokeWidth={4} />
    </g>
  );
};

/** his earlier fruit fly trap: a small hanging delta trap, a folded triangle of card on a wire */
export const FruitFlyTrap: React.FC<{P: Paint; x: number; y: number; s?: number}> = ({P, x, y, s = 1}) => {
  const {p, shd, voice} = P;
  const card = mix(p.paper, '#e9d27a', 0.25);
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={10} cy={4} rx={120} ry={10} fill={rgba(p.ink, 0.2)} />
      <path d="M-110 0 L0 -150 L110 0 Z" fill={card} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M0 -150 L110 0 L30 0 Z" fill={shd(card, 0.3)} />
      <path d="M0 -150 L0 -220" stroke={p.ink} strokeWidth={4} />
      <text x={-38} y={-22} fontFamily={voice.body} fontWeight={700} fontSize={22} fill={p.ink}>FRUIT FLY</text>
    </g>
  );
};

/** a sheet of drawing paper with the planned trap sketched on it, laid flat on the bench */
export const Sketch: React.FC<{P: Paint; x: number; y: number; s?: number; u?: number}> = ({P, x, y, s = 1, u = 1}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(-4)`}>
      <rect x={-150} y={-100} width={300} height={200} fill={rgba(p.ink, 0.2)} transform="translate(10 10)" />
      <rect x={-150} y={-100} width={300} height={200} fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={4} />
      <g opacity={clamp01(u)}>
        <rect x={-70} y={-70} width={120} height={120} fill="none" stroke={p.ink} strokeWidth={3} />
        <rect x={-56} y={-50} width={64} height={60} fill="none" stroke={p.ink} strokeWidth={2} />
        <path d="M50 -50 l30 -10 l0 80 l-30 -10" stroke={p.ink} strokeWidth={3} fill="none" />
        <path d="M-40 50 l20 30 l40 0 l20 -30" stroke={p.ink} strokeWidth={3} fill="none" />
        <circle cx={-24} cy={-20} r={7} fill={p.accent} />
      </g>
    </g>
  );
};

/** a ledger page set in the tag plate's voice, with a running count and rows of tiny cattle marks */
export const CattleLedger: React.FC<{P: Paint; u: number; frame: number}> = ({P, u, frame}) => {
  const {p, shd, voice} = P;
  const rows = 14, per = 22;
  const total = rows * per;
  const shown = Math.floor(total * clamp01(u));
  return (
    <g>
      <rect x={90} y={470} width={900} height={760} fill={rgba(p.ink, 0.18)} transform="translate(14 16)" />
      <rect x={90} y={470} width={900} height={760} fill={mix(p.paper, '#ffffff', 0.25)} stroke={p.ink} strokeWidth={6} />
      <rect x={90} y={470} width={900} height={90} fill={p.ink} />
      <text x={130} y={533} fontFamily={voice.display} fontWeight={700} fontSize={50} fill={p.paper} letterSpacing={2}>TEXAS 1976</text>
      {u >= 1 && (
        <g transform="translate(540 1110) rotate(-6)">
          <rect x={-290} y={-70} width={580} height={140} fill={mix(p.paper, '#ffffff', 0.5)} stroke={p.ink} strokeWidth={8} />
          <text x={0} y={26} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={76} fill={p.ink}>OVER 1.4M</text>
        </g>
      )}
      {Array.from({length: rows}, (_, r) => (
        <path key={`l${r}`} d={`M110 ${606 + r * 44} L970 ${606 + r * 44}`} stroke={mix(p.accent2, p.paper, 0.6)} strokeWidth={2} />
      ))}
      {Array.from({length: shown}, (_, i) => {
        const r = Math.floor(i / per), c = i % per;
        const cx = 130 + c * 38, cy = 596 + r * 44;
        return (
          <g key={i} transform={`translate(${cx} ${cy})`}>
            <path d="M-12 0 L-12 -12 L10 -12 L14 -18 L18 -12 L18 -6 L12 -6 L12 0 M-12 0 L-12 4 M8 0 L8 4" fill={mix(p.ink, P.loam, 0.4)}
              stroke={p.ink} strokeWidth={2} />
          </g>
        );
      })}
      <path d={`M${130 + (shown % per) * 38} ${600 + Math.floor(shown / per) * 44} l18 -22`} stroke={p.ink} strokeWidth={6} strokeLinecap="round"
        opacity={u < 1 ? 1 : 0} transform={`rotate(${Math.sin(frame * 0.9) * 6})`} />
    </g>
  );
};
