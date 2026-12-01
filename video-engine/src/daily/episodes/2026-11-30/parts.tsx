import React from 'react';
import {ContactShadow, Glow, clamp01, ease, easeOutBack, lerp} from '../../../look/Kit';
import {light, line, mix, shade} from '../../../look/color';
import {Oak} from '../../../look/regions';
import {FONT} from '../../../lib/type';

/**
 * draft-check-1130 parts: a Wise County emergency management office and everything in it. Cross Timbers shows through the
 * window (rust bluestem, red sandy soil, post oaks under a violet storm shelf), because Wise County is Cross Timbers
 * country. Every drawing is original, lit from the upper left, outlined in its own deep hue, rounded, with no seal, badge
 * art or logo of any real agency or company.
 */
export const RED = '#ff4b5c';
export const AMBER = '#ffb23e';
export const BLUE = '#3f8cff';
export const MINT = '#4fdcae';
export const PAPER = '#fff6e4';
export const GREY = '#b9b6c9';
export const INK = '#2a2156';
export const WALLC = '#d98b4a';
export const RUST = '#c77a3a';

export const after = (since: number, dur: number) => (since < 0 ? 0 : ease(since / dur));
export const pop = (since: number, dur = 0.5, k = 1.7) => (since < 0 ? 0 : easeOutBack(clamp01(since / dur), k));

/** bold text with a deep rim of its own hue */
export const Word: React.FC<{x: number; y: number; t: string; size?: number; c?: string; anchor?: 'start' | 'middle' | 'end'; op?: number;
  rot?: number}> = ({x, y, t, size = 48, c = '#fff6e6', anchor = 'middle', op = 1, rot = 0}) => (
  <g opacity={op} transform={`rotate(${rot} ${x} ${y})`}>
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={900} fontSize={size} fill={line(c)} stroke={line(c)}
      strokeWidth={size * 0.18} strokeLinejoin="round">{t}</text>
    <text x={x} y={y} textAnchor={anchor} fontFamily={FONT.body} fontWeight={900} fontSize={size} fill={c}>{t}</text>
  </g>
);

/** the Cross Timbers view: a violet storm shelf, rust grass, red sand and post oaks, drawn into a box */
export const CrossTimbersView: React.FC<{frame: number; x: number; y: number; w: number; h: number; flash?: number; storm?: number}> = ({
  frame, x, y, w, h, flash = 0, storm = 1}) => {
  const skyTop = mix('#7fa6ef', '#22223e', storm), skyLow = mix('#ffd6a0', '#6f7a96', storm * 0.8);
  const oaks = [[0.1, 0.8, 0.42, 3], [0.3, 0.74, 0.3, 6], [0.55, 0.78, 0.5, 9], [0.8, 0.73, 0.34, 12], [0.95, 0.82, 0.46, 2]];
  const id = `dc-v-${Math.round(x)}-${Math.round(y)}`;
  return (
    <g>
      <defs>
        <linearGradient id={`${id}-s`} x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={skyTop} /><stop offset="100%" stopColor={skyLow} /></linearGradient>
        <clipPath id={`${id}-c`}><rect x={x} y={y} width={w} height={h} rx={30} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-c)`}>
        <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-s)`} />
        {/* the shelf cloud: a dark green-gray bank over the top half, a lit lip, rain curtains below it */}
        <g opacity={storm}>
          <rect x={x} y={y} width={w} height={h * 0.36} fill="#1e1e3c" />
          <path d={`M${x - 40} ${y + h * 0.26} Q${x + w * 0.25} ${y + h * 0.36 + Math.sin(frame / 30) * 8} ${x + w * 0.5} ${y + h * 0.33} T${x + w + 40} ${y + h * 0.38} L${x + w + 40} ${y + h * 0.5} Q${x + w * 0.5} ${y + h * 0.56} ${x - 40} ${y + h * 0.48} Z`} fill="#3d4a5e" />
          <path d={`M${x - 40} ${y + h * 0.48} Q${x + w * 0.5} ${y + h * 0.56} ${x + w + 40} ${y + h * 0.5}`} stroke="#9fb0c8" strokeWidth={12} fill="none" opacity={0.8} />
          {[0.12, 0.3, 0.52, 0.72, 0.9].map((u, i) => <path key={i} d={`M${x + w * u} ${y + h * 0.18 + ((i * 37) % 30)} q${18 + Math.sin(frame / 20 + i) * 10} -40 ${50} 0 q30 -30 ${60} 0`} fill="#20203e" opacity={0.9} />)}
          {Array.from({length: 26}, (_, i) => {
            const rx = x + ((i * 97 + frame * 9) % (w + 120)) - 60, ry = y + h * 0.5 + ((i * 53 + frame * 22) % (h * 0.45));
            return <path key={`r${i}`} d={`M${rx} ${ry} l-12 46`} stroke="#c8d4ee" strokeWidth={4} strokeLinecap="round" opacity={0.45 * storm} />;
          })}
        </g>
        {flash > 0 && <g>
          <rect x={x} y={y} width={w} height={h * 0.55} fill="#b8a8ff" opacity={flash * 0.18} />
          <path d={`M${x + w * 0.64} ${y + h * 0.42} l-40 ${h * 0.12} l36 0 l-52 ${h * 0.16} l30 0 l-40 ${h * 0.12}`} stroke="#ffffff" strokeWidth={18} fill="none" strokeLinejoin="round" opacity={Math.min(1, flash * 1.5)} />
          <path d={`M${x + w * 0.64} ${y + h * 0.42} l-40 ${h * 0.12} l36 0 l-52 ${h * 0.16} l30 0 l-40 ${h * 0.12}`} stroke="#c8b8ff" strokeWidth={34} fill="none" strokeLinejoin="round" opacity={flash * 0.4} />
        </g>}
        <path d={`M${x} ${y + h * 0.64} Q${x + w * 0.3} ${y + h * 0.58} ${x + w * 0.6} ${y + h * 0.63} T${x + w} ${y + h * 0.6} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={mix(mix(RUST, '#b7aee0', 0.45), '#3a3a5e', storm * 0.55)} />
        <path d={`M${x} ${y + h * 0.75} Q${x + w * 0.4} ${y + h * 0.7} ${x + w} ${y + h * 0.74} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={mix(RUST, '#4a3a4e', storm * 0.5)} />
        <path d={`M${x} ${y + h * 0.9} Q${x + w * 0.5} ${y + h * 0.86} ${x + w} ${y + h * 0.9} L${x + w} ${y + h} L${x} ${y + h} Z`} fill={mix("#b5553a", "#3a2a3e", storm * 0.5)} />
        {oaks.map(([u, v, s, seed], i) => <g key={i} transform={`translate(${x + u * w} ${y + h * v}) skewX(${-storm * (8 + 4 * Math.sin(frame / 7 + i))}) translate(${-(x + u * w)} ${-(y + h * v)})`}><Oak x={x + u * w} y={y + h * v} s={s * (Math.min(h, 520) / 460)} depth={i % 2 ? 0.45 : 0.15} seed={seed} frame={frame} color={mix("#6b7f34", "#2e3a3a", storm * 0.5)} /></g>)}
        {Array.from({length: 16}, (_, i) => <path key={i} d={`M${x + 14 + i * w / 16} ${y + h * 0.96} q${6 + Math.sin(frame / 9 + i) * 4} -30 14 0`} stroke="#e0a25a" strokeWidth={5} fill="none" strokeLinecap="round" />)}
      </g>
    </g>
  );
};

/** THE OFFICE. Warm adobe orange wall, a tall window onto the Cross Timbers, a wall clock and a floor. */
export const Office: React.FC<{frame: number; win?: {x: number; y: number; w: number; h: number}; flash?: number; storm?: number;
  clock?: boolean}> = ({frame, win = {x: 520, y: 170, w: 500, h: 640}, flash = 0, storm = 1, clock = true}) => {
  const {x, y, w, h} = win;
  return (
    <g>
      <defs>
        <linearGradient id="dc-wall" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stopColor={light(WALLC, 0.15)} /><stop offset="100%" stopColor={shade(WALLC, 0.35)} /></linearGradient>
      </defs>
      <rect x={-200} y={-200} width={1480} height={2400} fill="url(#dc-wall)" />
      <rect x={x - 22} y={y - 22} width={w + 44} height={h + 44} rx={44} fill={shade(WALLC, 0.45)} opacity={0.5} />
      <CrossTimbersView frame={frame} x={x} y={y} w={w} h={h} flash={flash} storm={storm} />
      <rect x={x - 12} y={y - 12} width={w + 24} height={h + 24} rx={40} fill="none" stroke="#fff1dc" strokeWidth={22} />
      <rect x={x + w / 2 - 7} y={y} width={14} height={h} fill="#fff1dc" />
      {flash > 0 && <Glow x={x + w / 2} y={y + h / 2} r={700} color="#e9e2ff" opacity={flash * 0.5} />}
      {clock && (() => { const cx = x > 420 ? 250 : x + w + 130; return cx < 990 ? <WallClock x={cx} y={x > 420 ? 1000 : 560} r={84} frame={frame} /> : null; })()}
      {/* a cork board with three pinned notes, no text */}
      <rect x={90} y={700} width={300} height={200} rx={26} fill="#c8955c" stroke={line('#c8955c')} strokeWidth={6} />
      {[[130, 730, '#fff6a8'], [230, 740, '#a8e6ff'], [300, 780, '#ffc0d0']].map(([px, py, c], i) => (
        <g key={i} transform={`rotate(${(i - 1) * 6} ${px} ${py})`}><rect x={px as number} y={py as number} width={70} height={70} rx={10} fill={c as string} />
          <circle cx={(px as number) + 35} cy={(py as number) + 8} r={7} fill={RED} /></g>))}
    </g>
  );
};

/** a wall clock; `wedge` minutes 0..60 shades a sweep from twelve, `wedgeColor` its fill */
export const WallClock: React.FC<{x: number; y: number; r: number; frame: number; wedge?: number; wedgeColor?: string; ghost?: number}> = ({
  x, y, r, frame, wedge = 0, wedgeColor = RED, ghost = 0}) => {
  const arc = (m: number, rr: number) => {
    const a = (m / 60) * Math.PI * 2;
    const large = m > 30 ? 1 : 0;
    return `M${x} ${y} L${x} ${y - rr} A${rr} ${rr} 0 ${large} 1 ${x + Math.sin(a) * rr} ${y - Math.cos(a) * rr} Z`;
  };
  const sec = (frame / 30) * 6;
  return (
    <g>
      <ContactShadow x={x + 10} y={y + r + 18} w={r * 1.6} opacity={0.2} />
      <circle cx={x + 6} cy={y + 10} r={r + 16} fill={shade(WALLC, 0.5)} opacity={0.45} />
      <circle cx={x} cy={y} r={r + 16} fill="#5a4ab0" stroke={line('#5a4ab0')} strokeWidth={6} />
      <circle cx={x} cy={y} r={r} fill={PAPER} />
      {ghost > 0 && <path d={arc(Math.min(59.9, ghost), r * 0.94)} fill={RED} opacity={0.18} />}
      {wedge > 0.05 && <path d={arc(Math.min(59.9, wedge), r * 0.94)} fill={wedgeColor} opacity={0.85} />}
      {Array.from({length: 12}, (_, i) => {
        const a = (i / 12) * Math.PI * 2;
        return <circle key={i} cx={x + Math.sin(a) * r * 0.82} cy={y - Math.cos(a) * r * 0.82} r={r * (i % 3 === 0 ? 0.07 : 0.04)} fill={INK} />;
      })}
      <path d={`M${x} ${y} L${x + Math.sin((sec * Math.PI) / 180) * r * 0.8} ${y - Math.cos((sec * Math.PI) / 180) * r * 0.8}`} stroke={RED} strokeWidth={r * 0.04} strokeLinecap="round" />
      <path d={`M${x} ${y} L${x + Math.sin((wedge / 60) * Math.PI * 2) * r * 0.7} ${y - Math.cos((wedge / 60) * Math.PI * 2) * r * 0.7}`} stroke={INK} strokeWidth={r * 0.08} strokeLinecap="round" />
      <path d={`M${x} ${y} L${x} ${y - r * 0.45}`} stroke={INK} strokeWidth={r * 0.1} strokeLinecap="round" transform={`rotate(300 ${x} ${y})`} />
      <circle cx={x} cy={y} r={r * 0.08} fill={INK} />
      <ellipse cx={x - r * 0.4} cy={y - r * 0.5} rx={r * 0.3} ry={r * 0.14} fill="#ffffff" opacity={0.35} transform={`rotate(-30 ${x - r * 0.4} ${y - r * 0.5})`} />
    </g>
  );
};

/** the desk: a warm wood top edge at y and a front panel down to the bottom of the frame */
export const Desk: React.FC<{y: number; x0?: number; x1?: number; c?: string}> = ({y, x0 = -240, x1 = 1320, c = '#8a5a3a'}) => (
  <g>
    <rect x={x0} y={y} width={x1 - x0} height={2160 - y} fill={shade(c, 0.2)} />
    <rect x={x0} y={y + 60} width={x1 - x0} height={12} fill={shade(c, 0.4)} opacity={0.6} />
    <rect x={x0} y={y - 26} width={x1 - x0} height={44} rx={20} fill={c} stroke={line(c)} strokeWidth={6} />
    <rect x={x0} y={y - 22} width={x1 - x0} height={10} fill={light(c, 0.5)} opacity={0.6} />
  </g>
);

/** a mug with a face; `steam` 0..1, `ice` 0..1, mood smile or frown */
export const Mug: React.FC<{x: number; y: number; s?: number; frame: number; steam?: number; smile?: number; wink?: number}> = ({
  x, y, s = 1, frame, steam = 1, smile = 1, wink = 0}) => {
  const c = '#3f8cff';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ContactShadow x={0} y={96} w={170} opacity={0.4} />
      <path d="M58 20 q48 0 48 34 q0 34 -48 34" stroke={line(c)} strokeWidth={22} fill="none" strokeLinecap="round" />
      <path d="M58 20 q48 0 48 34 q0 34 -48 34" stroke={c} strokeWidth={12} fill="none" strokeLinecap="round" />
      <rect x={-62} y={-12} width={124} height={108} rx={30} fill={shade(c, 0.2)} stroke={line(c)} strokeWidth={6} />
      <rect x={-56} y={-8} width={100} height={98} rx={26} fill={c} />
      <rect x={-46} y={0} width={14} height={70} rx={7} fill={light(c, 0.6)} opacity={0.6} />
      <ellipse cx={0} cy={-10} rx={56} ry={14} fill="#6a3f24" stroke={line(c)} strokeWidth={5} />
      <circle cx={-18} cy={34} r={7} fill="#1a1236" />
      {wink > 0.5 ? <path d="M12 34 q8 -6 16 0" stroke="#1a1236" strokeWidth={5} fill="none" strokeLinecap="round" /> : <circle cx={20} cy={34} r={7} fill="#1a1236" />}
      <path d={`M-16 56 q16 ${14 * smile} 32 0`} stroke="#1a1236" strokeWidth={5} fill="none" strokeLinecap="round" />
      {[0, 1, 2].map((i) => {
        const ph = ((frame / 30 + i * 0.4) % 1.2) / 1.2;
        return <path key={i} d={`M${-24 + i * 24} ${-24 - ph * 60} q-14 -20 0 -40`} stroke="#ffffff" strokeWidth={7} fill="none"
          strokeLinecap="round" opacity={steam * (1 - ph) * 0.7} />;
      })}
    </g>
  );
};

/** THE FORECAST SCROLL: a long gray page with text lines. `len` its visible length, drawn hanging from (x, y) along a curl */
export const Scroll: React.FC<{x: number; y: number; len: number; w?: number; rot?: number; curl?: number}> = ({x, y, len, w = 200, rot = 0, curl = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot})`}>
    <path d={`M${-w / 2} 0 L${w / 2} 0 L${w / 2 + curl} ${len} L${-w / 2 + curl} ${len} Z`} fill="#d9d6e4" stroke={line(GREY)} strokeWidth={6} strokeLinejoin="round" />
    {Array.from({length: Math.max(0, Math.floor(len / 26))}, (_, i) => {
      const u = (i * 26 + 18) / Math.max(len, 1);
      return <rect key={i} x={-w / 2 + 20 + curl * u} y={i * 26 + 14} width={w - 40 - ((i * 37) % 50)} height={9} rx={4} fill="#8f8aa8" />;
    })}
    {len > 30 && <ellipse cx={curl} cy={len} rx={w / 2 + 6} ry={18} fill="#c9c4d8" stroke={line(GREY)} strokeWidth={6} />}
  </g>
);

/** THE THROUGHLINE: the briefing page. bands 0..3 slam in; ticks 0..3; stamp 'none' | 'draft' | 'verified' */
export const DraftPage: React.FC<{x: number; y: number; s?: number; rot?: number; bands?: number; ticks?: number;
  stamp?: 'none' | 'draft' | 'verified'; stampPop?: number; frame: number}> = ({x, y, s = 1, rot = 0, bands = 3, ticks = 0, stamp = 'draft', stampPop = 1, frame}) => {
  const rows: [string, string][] = [['HAZARDS', RED], ['TIMING', AMBER], ['IMPACTS', BLUE]];
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <rect x={-196} y={-246} width={400} height={510} rx={30} fill={shade(PAPER, 0.5)} opacity={0.45} />
      <rect x={-200} y={-260} width={400} height={510} rx={30} fill={PAPER} stroke={line(PAPER)} strokeWidth={7} />
      <rect x={-160} y={-226} width={200} height={22} rx={11} fill={INK} opacity={0.75} />
      <rect x={-160} y={-192} width={130} height={14} rx={7} fill="#c9c2e0" />
      {rows.map(([t, c], i) => {
        const p = clamp01(bands - i);
        if (p <= 0) return null;
        const k = easeOutBack(p, 2.2);
        return (
          <g key={t} transform={`translate(0 ${-130 + i * 120}) scale(${lerp(1.4, 1, k)} ${k})`} opacity={clamp01(p * 2)}>
            <rect x={-168} y={-44} width={336} height={96} rx={26} fill={c} stroke={line(c)} strokeWidth={6} />
            <rect x={-150} y={-36} width={150} height={10} rx={5} fill={light(c, 0.6)} opacity={0.7} />
            <text x={-140} y={18} fontFamily={FONT.body} fontWeight={900} fontSize={40} fill="#ffffff">{t}</text>
            {ticks > i && <g transform={`translate(128 4) scale(${easeOutBack(clamp01(ticks - i), 2)})`}>
              <circle r={30} fill="#ffffff" />
              <path d="M-14 0 l10 12 l20 -24" stroke={RED} strokeWidth={9} fill="none" strokeLinecap="round" strokeLinejoin="round" />
            </g>}
          </g>
        );
      })}
      {stamp !== 'none' && (
        <g transform={`translate(70 214) rotate(-10) scale(${lerp(1.8, 1, easeOutBack(clamp01(stampPop), 2))})`} opacity={clamp01(stampPop * 3)}>
          <rect x={-120} y={-36} width={240} height={72} rx={18} fill="none" stroke={stamp === 'verified' ? '#1fa36a' : '#8f8aa8'} strokeWidth={8} />
          <text x={0} y={16} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={44} fill={stamp === 'verified' ? '#1fa36a' : '#8f8aa8'}>{stamp === 'verified' ? 'VERIFIED' : 'DRAFT'}</text>
        </g>
      )}
      <ellipse cx={-120} cy={-232} rx={40} ry={8} fill="#ffffff" opacity={0.6 + 0.1 * Math.sin(frame / 20)} />
    </g>
  );
};

/** the outdated answer: a yellowed law page with a cobweb, dust and curled corners */
export const LawPage: React.FC<{x: number; y: number; s?: number; rot?: number; dust?: number}> = ({x, y, s = 1, rot = 0, dust = 1}) => {
  const c = '#e6c46a';
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
      <path d="M-180 -230 L170 -240 Q190 -238 186 -210 L180 220 Q176 246 150 246 L-170 250 Q-196 248 -192 222 L-200 -200 Q-200 -228 -180 -230 Z"
        fill={c} stroke={line(c)} strokeWidth={7} />
      <path d="M150 246 Q186 210 180 170 L150 200 Z" fill={shade(c, 0.3)} />
      <circle cx={0} cy={-150} r={40} fill="none" stroke={shade(c, 0.4)} strokeWidth={8} />
      <path d="M-8 -170 v40 M8 -170 v40 M-22 -150 h44" stroke={shade(c, 0.4)} strokeWidth={6} />
      {Array.from({length: 8}, (_, i) => <rect key={i} x={-150} y={-80 + i * 38} width={290 - ((i * 41) % 80)} height={12} rx={6} fill={shade(c, 0.35)} />)}
      {[[-120, 40], [60, 120], [110, -40], [-40, 180]].map(([px, py], i) => <circle key={i} cx={px} cy={py} r={18} fill={shade(c, 0.25)} opacity={0.5} />)}
      {/* the cobweb in the top left corner */}
      <g opacity={dust} stroke="#f6f2ff" strokeWidth={3} fill="none">
        {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M-196 -228 L${-196 + Math.cos((i / 4) * Math.PI / 2) * 170} ${-228 + Math.sin((i / 4) * Math.PI / 2) * 170}`} />)}
        {[50, 95, 140].map((r) => <path key={r} d={`M${-196 + r} -228 Q${-196 + r * 0.8} ${-228 + r * 0.8} -196 ${-228 + r}`} />)}
      </g>
      <text x={-10} y={-200} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={34} fill={shade(c, 0.5)}>OLD LAW</text>
    </g>
  );
};

/** the current source: a clean blue-bound book open flat */
export const SourceBook: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <rect x={-210} y={-240} width={420} height={500} rx={30} fill="#2f5fd0" stroke={line('#2f5fd0')} strokeWidth={7} />
    <rect x={-190} y={-226} width={186} height={470} rx={20} fill={PAPER} />
    <rect x={4} y={-226} width={186} height={470} rx={20} fill={PAPER} />
    <rect x={-6} y={-232} width={12} height={484} rx={6} fill={shade('#2f5fd0', 0.2)} />
    {Array.from({length: 9}, (_, i) => <g key={i}>
      <rect x={-170} y={-190 + i * 46} width={140 - ((i * 23) % 40)} height={11} rx={5} fill="#9aa3d8" />
      <rect x={24} y={-190 + i * 46} width={140 - ((i * 31) % 40)} height={11} rx={5} fill="#9aa3d8" />
    </g>)}
    <text x={95} y={200} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={30} fill="#2f5fd0">SOURCE</text>
  </g>
);

/** a small moth with a face, flapping */
export const Moth: React.FC<{x: number; y: number; s?: number; frame: number}> = ({x, y, s = 1, frame}) => {
  const f = Math.abs(Math.sin(frame / 1.6));
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-26} cy={0} rx={30} ry={22 * f + 4} fill="#cdbf9a" stroke={line('#cdbf9a')} strokeWidth={4} />
      <ellipse cx={26} cy={0} rx={30} ry={22 * f + 4} fill="#cdbf9a" stroke={line('#cdbf9a')} strokeWidth={4} />
      <ellipse cx={0} cy={4} rx={10} ry={24} fill="#8a7a5a" />
      <circle cx={-4} cy={-10} r={3} fill="#1a1236" /><circle cx={5} cy={-10} r={3} fill="#1a1236" />
      <path d="M-4 -18 q-10 -16 -18 -16 M4 -18 q10 -16 18 -16" stroke="#8a7a5a" strokeWidth={3} fill="none" />
    </g>
  );
};

/** a paper plane, the folded briefing; VERIFIED green edge */
export const Plane: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 0}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M-120 10 L130 -40 L-60 60 Z" fill={PAPER} stroke={line(PAPER)} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-60 60 L130 -40 L-30 20 Z" fill={shade(PAPER, 0.2)} stroke={line(PAPER)} strokeWidth={6} strokeLinejoin="round" />
    <path d="M-100 14 L100 -32" stroke="#1fa36a" strokeWidth={6} strokeLinecap="round" />
  </g>
);

export type GovMood = 'sleep' | 'happy' | 'eager' | 'proud' | 'oops' | 'wink' | 'focused';

/**
 * THE HERO. GovAI, the county's drafting machine: a rounded cream console with a glass screen face, a feed slot on top
 * and an output tray at its foot. Centred on its screen at (x, y); about 420 wide at s 1. `chew` 0..1 shakes the slot while
 * it swallows, `lean` tilts it toward the speaker, `awake` lights the face.
 */
export const GovAI: React.FC<{x: number; y: number; s?: number; frame: number; mood?: GovMood; awake?: number; lean?: number;
  chew?: number; look?: number; count?: string; children?: React.ReactNode}> = ({x, y, s = 1, frame, mood = 'happy', awake = 1, lean = 0,
  chew = 0, look = 0, count, children}) => {
  const body = '#f1e7d3', glass = mix('#1e2350', '#253a8c', awake), eye = mix('#4a4f8e', MINT, awake);
  const bob = Math.sin(frame / 15) * 6 * awake + Math.sin(frame * 1.3) * 5 * chew;
  const blink = (frame % 89) < 4 ? 0.12 : 1;
  const open = mood === 'sleep' ? 0.1 : mood === 'oops' || mood === 'eager' ? 1.25 : 1;
  const lx = look * 18;
  const brow = mood === 'oops' ? 12 : mood === 'eager' || mood === 'proud' ? -12 : mood === 'focused' ? 6 : 0;
  return (
    <g transform={`translate(${x} ${y + bob}) rotate(${lean}) scale(${s})`}>
      <ContactShadow x={0} y={330} w={520} opacity={0.42} />
      {/* the body */}
      <rect x={-216} y={-226} width={440} height={560} rx={80} fill={shade(body, 0.45)} opacity={0.5} />
      <rect x={-220} y={-240} width={440} height={560} rx={80} fill={shade(body, 0.18)} stroke={line(body)} strokeWidth={8} />
      <rect x={-206} y={-232} width={400} height={530} rx={72} fill={body} />
      <rect x={-180} y={-216} width={170} height={20} rx={10} fill="#ffffff" opacity={0.7} />
      <path d="M210 -180 Q222 40 206 280" stroke="#8fb6ff" strokeWidth={8} fill="none" opacity={0.5} />
      {/* the feed slot on top */}
      <rect x={-140} y={-270} width={280} height={56} rx={28} fill={shade(body, 0.35)} stroke={line(body)} strokeWidth={7} />
      <rect x={-112} y={-252} width={224} height={18} rx={9} fill="#1a1236" />
      {/* the screen face */}
      <rect x={-170} y={-160} width={340} height={250} rx={56} fill={glass} stroke={line('#253a8c')} strokeWidth={7} />
      <rect x={-150} y={-146} width={150} height={16} rx={8} fill="#ffffff" opacity={0.22} />
      {awake > 0.05 && <Glow x={0} y={-35} r={230} color={MINT} opacity={0.18 * awake} />}
      <g transform={`translate(${lx} 0)`}>
        {mood === 'wink'
          ? <path d="M-86 -50 q24 -20 48 0" stroke={eye} strokeWidth={14} fill="none" strokeLinecap="round" />
          : <ellipse cx={-62} cy={-50} rx={26} ry={34 * open * blink} fill={eye} />}
        <ellipse cx={62} cy={-50} rx={26} ry={34 * open * blink} fill={eye} />
        {mood !== 'wink' && mood !== 'sleep' && <circle cx={-54} cy={-62} r={8} fill="#ffffff" opacity={0.8} />}
        {mood !== 'sleep' && <circle cx={70} cy={-62} r={8} fill="#ffffff" opacity={0.8} />}
        <path d={`M-92 ${-104 + brow} L-32 ${-104 - brow * 0.4}`} stroke={eye} strokeWidth={10} strokeLinecap="round" />
        <path d={`M32 ${-104 - brow * 0.4} L92 ${-104 + brow}`} stroke={eye} strokeWidth={10} strokeLinecap="round" />
        {mood === 'oops'
          ? <path d="M-34 30 q34 -22 68 0" stroke={eye} strokeWidth={10} fill="none" strokeLinecap="round" />
          : mood === 'sleep'
            ? <path d="M-24 22 h48" stroke={eye} strokeWidth={8} strokeLinecap="round" />
            : <path d={`M-48 12 q48 ${mood === 'focused' ? 14 : 44} 96 0`} stroke={eye} strokeWidth={10} fill={mood === 'eager' || mood === 'proud' ? shade(eye, 0.5) : 'none'} strokeLinecap="round" />}
      </g>
      {/* status lights and a counter window */}
      {[0, 1, 2].map((i) => <circle key={i} cx={-140 + i * 44} cy={150} r={14} fill={[RED, AMBER, BLUE][i]} opacity={0.4 + 0.6 * awake * (0.5 + 0.5 * Math.sin(frame / 6 + i * 2))} />)}
      <rect x={10} y={128} width={160} height={50} rx={20} fill="#1a1236" />
      {count && <text x={90} y={166} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={38} fill={MINT}>{count}</text>}
      {/* the output tray at the foot */}
      <rect x={-170} y={226} width={340} height={40} rx={20} fill={shade(body, 0.3)} stroke={line(body)} strokeWidth={6} />
      {children}
    </g>
  );
};

/** a prompt bubble flying toward GovAI */
export const Bubble: React.FC<{x: number; y: number; s?: number; c?: string}> = ({x, y, s = 1, c = '#ffffff'}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-60} y={-34} width={120} height={64} rx={30} fill={c} stroke={line(c)} strokeWidth={5} />
    <path d="M-30 28 l-10 22 l26 -18" fill={c} stroke={line(c)} strokeWidth={5} strokeLinejoin="round" />
    {[0, 1, 2].map((i) => <circle key={i} cx={-28 + i * 28} cy={-2} r={8} fill="#9aa3d8" />)}
  </g>
);

/** a small gold star badge, generic, no agency art, worn on a shirt at (x, y) */
export const Badge: React.FC<{x: number; y: number; s?: number}> = ({x, y, s = 1}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <circle r={30} fill="#e0b33a" stroke={line('#e0b33a')} strokeWidth={4} />
    <path d="M0 -20 L6 -6 L20 -6 L9 3 L13 18 L0 9 L-13 18 L-9 3 L-20 -6 L-6 -6 Z" fill="#fff0b0" />
  </g>
);

/** a laptop seen from behind, a person carries it */
export const Laptop: React.FC<{x: number; y: number; s?: number; glow?: number}> = ({x, y, s = 1, glow = 0.5}) => (
  <g transform={`translate(${x} ${y}) scale(${s})`}>
    <rect x={-110} y={-80} width={220} height={150} rx={18} fill="#4a5ab0" stroke={line('#4a5ab0')} strokeWidth={6} />
    <circle cx={0} cy={-6} r={16} fill="#8fa6ff" opacity={glow} />
    <rect x={-130} y={66} width={260} height={22} rx={11} fill="#6f78c8" stroke={line('#6f78c8')} strokeWidth={5} />
  </g>
);

/** a red pen held at an angle, nib at (x, y) */
export const Pen: React.FC<{x: number; y: number; s?: number; rot?: number}> = ({x, y, s = 1, rot = 30}) => (
  <g transform={`translate(${x} ${y}) rotate(${rot}) scale(${s})`}>
    <path d="M0 0 L-10 -30 L10 -30 Z" fill="#2a2156" />
    <rect x={-14} y={-260} width={28} height={232} rx={14} fill={RED} stroke={line(RED)} strokeWidth={5} />
    <rect x={-8} y={-250} width={8} height={200} rx={4} fill={light(RED, 0.6)} opacity={0.7} />
  </g>
);

/** a hand (skin) gripping from below right, joined to a sleeve that runs off frame; the grip point at (x, y) */
export const HandArm: React.FC<{x: number; y: number; skin: string; sleeve: string; s?: number; from?: [number, number]}> = ({
  x, y, skin, sleeve, s = 1, from = [1240, 2100]}) => (
  <g>
    <path d={`M${from[0]} ${from[1]} Q${(from[0] + x) / 2 + 80} ${(from[1] + y) / 2 + 60} ${x + 40 * s} ${y + 60 * s}`} stroke={line(sleeve)} strokeWidth={150 * s} fill="none" strokeLinecap="round" />
    <path d={`M${from[0]} ${from[1]} Q${(from[0] + x) / 2 + 80} ${(from[1] + y) / 2 + 60} ${x + 40 * s} ${y + 60 * s}`} stroke={sleeve} strokeWidth={136 * s} fill="none" strokeLinecap="round" />
    <ellipse cx={x + 22 * s} cy={y + 24 * s} rx={58 * s} ry={50 * s} fill={skin} stroke={line(skin)} strokeWidth={5} />
    <ellipse cx={x + 2 * s} cy={y + 6 * s} rx={26 * s} ry={20 * s} fill={light(skin, 0.2)} />
  </g>
);
