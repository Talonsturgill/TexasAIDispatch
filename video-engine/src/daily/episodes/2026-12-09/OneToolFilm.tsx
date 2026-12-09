import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, svg, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * one-tool-1209 (December 9th, 2026): "One more tool on the table". Northside ISD in San Antonio moves the
 * staff who were already using AI on their own into a district-run ChatGPT for Teachers. The stage acts the
 * people (teacher-banks, commissioner-pham as the district's tech director, engineer-patel as the trainer) on
 * the kitchen-table and classroom sets. This file draws only the coded shots: the essay stack, the badge wall,
 * the portal mechanism, the privacy wall and the June 2028 calendar.
 * Colour jobs: accent cobalt is the district's walled tool, accent2 red is the teacher's own hand. Everything
 * else is manila paper and ink. No machine has a face. Content sits between y 440 and 1250, clear of the plate
 * band and the caption bar.
 */

const len = (shot: unknown) => Math.max(0.8, Number((shot as {duration_s?: number}).duration_s) || 2.5);

/** An essay sheet: a manila page with ruled lines, a name line, and optional red marks that draw on. */
const Sheet: React.FC<{P: Paint; x: number; y: number; w: number; h: number; rot?: number; marks?: number; lines?: number;
  cobalt?: number}> = ({P, x, y, w, h, rot = 0, marks = 0, lines = 7, cobalt = 0}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <rect x={-w / 2 + 10} y={-h / 2 + 12} width={w} height={h} fill={rgba(p.ink, 0.22)} />
      <rect x={-w / 2} y={-h / 2} width={w} height={h} fill={p.paper} stroke={p.ink} strokeWidth={4} />
      <rect x={-w / 2 + 24} y={-h / 2 + 26} width={w * 0.42} height={10} fill={rgba(p.ink, 0.55)} />
      {Array.from({length: lines}).map((_, i) => {
        const ly = -h / 2 + 70 + i * ((h - 100) / lines);
        const lw = (w - 48) * (0.7 + 0.28 * hash01(i * 13 + 5));
        const c = clamp01(cobalt * lines - i);
        return (
          <g key={i}>
            <rect x={-w / 2 + 24} y={ly} width={lw} height={7} fill={rgba(p.ink, 0.28)} />
            {c > 0 && <rect x={-w / 2 + 24} y={ly + 12} width={lw * 0.8 * ease(c)} height={6} fill={p.accent} />}
          </g>
        );
      })}
      {marks > 0 && (
        <g>
          <path d={`M${-w / 2 + 30} ${-h / 2 + 96} q ${w * 0.3} 14 ${w * 0.62 * ease(marks)} -4`} fill="none" stroke={p.accent2}
            strokeWidth={7} strokeLinecap="round" />
          {marks > 0.5 && (
            <path d={`M${w / 2 - 90} ${h / 2 - 70} l 18 20 l ${36 * ease((marks - 0.5) * 2)} ${-44 * ease((marks - 0.5) * 2)}`}
              fill="none" stroke={p.accent2} strokeWidth={9} strokeLinecap="round" strokeLinejoin="round" />
          )}
        </g>
      )}
    </g>
  );
};

/** A red pen: barrel and cap. `open` slides the cap off. */
const Pen: React.FC<{P: Paint; x: number; y: number; rot: number; open: number}> = ({P, x, y, rot, open}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) rotate(${rot})`}>
      <ellipse cx={20} cy={26} rx={190} ry={12} fill={rgba(p.ink, 0.18)} />
      <rect x={-150} y={-14} width={250} height={28} rx={8} fill={mix(p.accent2, p.shade, 0.15)} stroke={p.ink} strokeWidth={4} />
      <path d="M100 -12 L150 0 L100 12 Z" fill={mix('#e9dcc2', p.shade, 0.1)} stroke={p.ink} strokeWidth={4} />
      <path d="M140 -3 L156 0 L140 3 Z" fill={p.accent2} />
      <g transform={`translate(${lerp(0, 140, ease(open))} ${lerp(0, -60, ease(open))}) rotate(${lerp(0, -18, ease(open))})`}>
        <rect x={40} y={-18} width={130} height={36} rx={9} fill={p.accent2} stroke={p.ink} strokeWidth={4} />
        <rect x={60} y={-24} width={80} height={10} rx={4} fill={mix(p.accent2, p.ink, 0.35)} />
      </g>
    </g>
  );
};

/** A staff badge on a lanyard clip: a card with a head-and-shoulders silhouette (no face) and a name bar.
 * `state` 0 is plain, 1 flips to a personal chat bubble (grey, its own app), 2 to the district's cobalt tile. */
const Badge: React.FC<{P: Paint; x: number; y: number; s: number; flip: number; to: 'chat' | 'tile' | null; seed: number}> =
  ({P, x, y, s, flip, to, seed}) => {
    const {p} = P;
    const sx = Math.abs(Math.cos(Math.PI * clamp01(flip)));
    const back = flip > 0.5 && to;
    const skin = ['#8a5a3c', '#c49a74', '#5e3c2a', '#e0b896', '#a8744e'][Math.floor(hash01(seed) * 5)];
    const appColors = ['#7e8b84', '#9a8a6a', '#7b7f99', '#8c7a86'];
    return (
      <g transform={`translate(${x} ${y}) scale(${s * Math.max(0.04, sx)} ${s})`}>
        <rect x={-46} y={-62} width={92} height={124} rx={8} fill={back && to === 'tile' ? p.accent : p.paper} stroke={p.ink}
          strokeWidth={4} />
        <rect x={-14} y={-72} width={28} height={14} rx={4} fill={p.ink} />
        {!back && (
          <g>
            <circle cx={0} cy={-18} r={20} fill={skin} />
            <path d="M-32 30 Q0 -6 32 30 Z" fill={mix('#6f6a7a', p.shade, 0.2 + 0.3 * hash01(seed + 3))} />
            <rect x={-30} y={40} width={60} height={9} fill={rgba(p.ink, 0.5)} />
          </g>
        )}
        {back && to === 'chat' && (
          <g>
            <path d="M-30 -30 h60 a10 10 0 0 1 10 10 v30 a10 10 0 0 1 -10 10 h-34 l-16 14 l2 -14 h-12 a10 10 0 0 1 -10 -10 v-30 a10 10 0 0 1 10 -10 z"
              fill={appColors[Math.floor(hash01(seed + 7) * 4)]} stroke={p.ink} strokeWidth={4} />
            {[0, 1, 2].map((k) => <circle key={k} cx={-16 + k * 16} cy={-10} r={5} fill={p.paper} />)}
          </g>
        )}
        {back && to === 'tile' && (
          <g>
            <rect x={-26} y={-30} width={52} height={52} rx={6} fill="none" stroke={p.paper} strokeWidth={6} />
            <path d="M-12 -4 l10 10 l16 -18" fill="none" stroke={p.paper} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
          </g>
        )}
      </g>
    );
  };

/** The field-guide figure head: a ruled title in the film's lettering. */
const FigHead: React.FC<{P: Paint; title: string; t: number; light?: boolean}> = ({P, title, t, light}) => (
  <g opacity={ease(clamp01(t / 0.3))}>
    <Txt P={P} x={70} y={480} size={42} anchor="start" spacing={3} fill={light ? P.p.paper : P.p.ink}>{title}</Txt>
    <path d={`M70 504 L${lerp(70, 1010, ease(clamp01(t / 0.5)))} 504`} stroke={light ? P.p.paper : P.p.ink} strokeWidth={4} />
  </g>
);

const MONTHS = ['DECEMBER', 'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER',
  'NOVEMBER'];

export const OneToolFilm: React.FC<FilmRenderProps> = ({shot, shot_s}) => {
  const P = usePaint();
  const {p, shd} = P;
  const t = shot_s;
  const L = len(shot);
  const table = mix('#9a7350', p.shade, 0.25);

  switch (shot.view) {
    // ------------------------------------------------------------------ a3: the stack, and the red pen comes off
    case 'stack-insert': {
      const open = clamp01((t - 0.15) / 0.45);
      const mark = clamp01((t - 0.55) / Math.max(0.5, L - 0.7));
      const push = ease(clamp01(t / L));
      return svg(
        <g transform={`translate(540 860) scale(${lerp(1, 1.07, push)}) translate(-540 -860)`}>
          <rect x={-20} y={-20} width={1120} height={1960} fill={table} />
          <ellipse cx={540} cy={760} rx={620} ry={520} fill={rgba('#f4d49a', 0.16)} />
          {Array.from({length: 14}).map((_, i) => (
            <rect key={i} x={250 + 8 * Math.sin(i * 1.7)} y={1080 - i * 22} width={500} height={22}
              fill={i % 2 ? mix(p.paper, p.shade, 0.14) : mix(p.paper, p.shade, 0.06)} stroke={rgba(p.ink, 0.5)} strokeWidth={2} />
          ))}
          <Sheet P={P} x={510} y={660} w={500} h={640} rot={-3 + 2 * Math.sin(t * 1.3)} marks={mark} />
          <Pen P={P} x={760} y={1060} rot={-28} open={open} />
          
        </g>,
      );
    }
    // ------------------------------------------------------------------ b1 and c2: the staff, as badges
    case 'badge-wall': {
      if (shot.id === 'b1') {
        // ten badges; more than half flip to their own chat apps, one after another
        const order = [0, 5, 2, 7, 3];   // five of eight flip
        const gap = 0.12;
        return svg(
          <g>
            <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.shade, 0.15)} />
            <FigHead P={P} title="NORTHSIDE STAFF" t={t} light />
            {Array.from({length: 8}).map((_, i) => {
              const k = order.indexOf(i);
              const f = k < 0 ? 0 : k < 3 ? 1 : clamp01((t - 0.05 - (k - 3) * gap) / 0.25);
              const col = i % 4;
              const row = Math.floor(i / 4);
              return <Badge key={i} P={P} x={180 + col * 240} y={650 + row * 280 + 6 * Math.sin(t * 3 + i)} s={2.0} flip={f}
                to={k < 0 ? null : 'chat'} seed={i * 11 + 2} />;
            })}
            <g opacity={ease(clamp01((t - 0.15 - 5 * gap) / 0.3))}>
              <Txt P={P} x={540} y={1110} size={46} fill={p.paper} spacing={3}>EACH ON THEIR OWN APP</Txt>
            </g>
          </g>,
        );
      }
      // c2: pull back to a wall of badges; a cobalt wave flips them all to the one district tile
      const pull = ease(clamp01(t / (L * 0.45)));
      const s = lerp(1.45, 0.42, pull);
      const cols = 24;
      const rows = 20;
      const wave = clamp01((t - L * 0.35) / (L * 0.55));
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.shade, 0.15)} />
          <defs><clipPath id="wallclip"><rect x={40} y={530} width={1000} height={620} /></clipPath></defs>
          <g clipPath="url(#wallclip)"><g transform={`translate(540 840) scale(${s / 1.45})`}>
            {Array.from({length: cols * rows}).map((_, i) => {
              const c = i % cols;
              const r = Math.floor(i / cols);
              const x = (c - (cols - 1) / 2) * 195;
              const y = (r - (rows - 1) / 2) * 250;
              const d = Math.hypot(c - cols / 2, r - rows / 2) / 16;
              const f = clamp01((wave - d * 0.7) / 0.25);
              const priorChat = hash01(i * 3 + 1) < 0.55;
              return <Badge key={i} P={P} x={x} y={y} s={1.45} flip={priorChat && f < 0.5 ? 1 : f} to={f > 0.5 ? 'tile' : priorChat ? 'chat' : null}
                seed={i * 7 + 3} />;
            })}
          </g></g>
          <rect x={0} y={420} width={1080} height={110} fill={mix(p.sky, p.shade, 0.15)} />
          <FigHead P={P} title="ONE DISTRICT TOOL" t={t} light />
        </g>,
      );
    }
    // ------------------------------------------------------------------ d1: the mechanism, in three steps
    case 'mech-portal': {
      const s1 = clamp01((t - 0.1) / 0.5);
      const click = clamp01((t - 0.55) / 0.25);
      const s2 = clamp01((t - 0.9) / Math.max(0.6, L * 0.35));
      const s3 = clamp01((t - 0.9 - L * 0.35) / Math.max(0.4, L * 0.3));
      const cx = lerp(900, 300, ease(s1));
      const cy = lerp(1150, 700, ease(s1));
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.paper, p.shade, 0.05)} />
          <FigHead P={P} title="FIG. HOW A DRAFT GETS MADE" t={t} />
          {/* step 1: the landing page and the one cobalt tile */}
          <Txt P={P} x={70} y={585} size={44} anchor="start" spacing={3}>1 · ONE CLICK</Txt>
          {Array.from({length: 6}).map((_, i) => {
            const isTile = i === 0;
            const bx = 80 + (i % 3) * 140;
            const by = 630 + Math.floor(i / 3) * 140;
            const sc = isTile ? 1 + 0.12 * Math.sin(Math.PI * click) : 1;
            return (
              <g key={i} transform={`translate(${bx + 55} ${by + 55}) scale(${sc})`}>
                <rect x={-55} y={-55} width={110} height={110} rx={10} fill={isTile ? p.accent : mix(p.paper, p.shade, 0.25)}
                  stroke={p.ink} strokeWidth={4} />
                {isTile && <path d="M-20 0 l14 14 l26 -30" fill="none" stroke={p.paper} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />}
              </g>
            );
          })}
          {click > 0 && click < 1 && <circle cx={135} cy={685} r={30 + 90 * click} fill="none" stroke={p.accent} strokeWidth={6} opacity={1 - click} />}
          <path d={`M${cx} ${cy} l0 46 l12 -12 l10 22 l10 -5 l-10 -22 l17 0 Z`} fill={p.paper} stroke={p.ink} strokeWidth={4} />
          {/* step 2: an essay goes in, the walled window drafts in cobalt */}
          <g opacity={ease(clamp01(s2 * 3))}>
            <Txt P={P} x={520} y={585} size={44} anchor="start" spacing={3}>2 · IT DRAFTS</Txt>
            <g transform={`translate(${lerp(420, 600, ease(clamp01(s2 * 2)))} ${lerp(760, 800, ease(clamp01(s2 * 2)))}) scale(${1 - 0.6 * ease(clamp01(s2 * 2 - 0.6))})`} opacity={1 - ease(clamp01(s2 * 2 - 1))}>
              <Sheet P={P} x={0} y={0} w={120} h={150} lines={4} />
              <Txt P={P} x={0} y={110} size={26} spacing={2}>ESSAY IN</Txt>
            </g>
            <rect x={520} y={615} width={470} height={360} fill={p.paper} stroke={p.accent} strokeWidth={10} />
            <rect x={520} y={615} width={470} height={58} fill={p.accent} />
            <Txt P={P} x={540} y={656} size={32} anchor="start" fill={p.paper} spacing={2} body weight={800}>INSIDE THE DISTRICT</Txt>
            {['FEEDBACK', 'LESSON PLAN', 'EMAIL'].map((h, i) => {
              const u = clamp01(s2 * 3 - i);
              return (
                <g key={h}>
                  <Txt P={P} x={544} y={725 + i * 92} size={36} anchor="start" spacing={2}>{h}</Txt>
                  <rect x={544} y={742 + i * 92} width={410 * ease(u)} height={14} fill={p.accent} />
                  <rect x={544} y={764 + i * 92} width={310 * ease(clamp01(u * 1.4 - 0.4))} height={14} fill={rgba(p.accent, 0.55)} />
                </g>
              );
            })}
          </g>
          {/* step 3: out comes a draft, and the teacher's red pen edits it */}
          <g opacity={ease(clamp01(s3 * 3))}>
            <Txt P={P} x={70} y={1040} size={44} anchor="start" spacing={3}>3 · A DRAFT COMES OUT</Txt>
            {Array.from({length: 5}).map((_, i) => <rect key={i} x={92} y={1150 - i * 12} width={476} height={12} fill={mix(p.paper, p.shade, 0.1 + 0.05 * (i % 2))} stroke={rgba(p.ink, 0.4)} strokeWidth={2} />)}
            <Sheet P={P} x={330} y={1100} w={500} h={100} lines={2} cobalt={1} marks={clamp01(s3 * 1.3 - 0.2)} />
            <path d={`M650 1158 L${lerp(650, 975, ease(s3))} 1158`} stroke={p.accent2} strokeWidth={12} strokeLinecap="round" />
            <Txt P={P} x={810} y={1130} size={40} spacing={2} fill={p.accent2}>RED PEN EDITS</Txt>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ e1: a wall between the essays and training
    case 'mech-walls': {
      const wall = clamp01((t - 0.9) / 0.45);
      const stamp = clamp01((t - 1.6) / 0.35);
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.paper, p.shade, 0.05)} />
          <FigHead P={P} title="WHAT TEACHERS TYPE" t={t} />
          {/* the training pipe on the right, drawn as a plain duct with an intake */}
          <rect x={700} y={600} width={270} height={460} fill={mix(p.ink, p.shade, 0.3)} />
          <rect x={680} y={760} width={60} height={180} fill={mix(p.ink, p.shade, 0.45)} />
          <Txt P={P} x={835} y={570} size={30} spacing={2}>MODEL TRAINING</Txt>
          {Array.from({length: 6}).map((_, i) => {
            const q = ((t * 0.9 + i / 6) % 1);
            const blocked = wall > 0.6 && q > 0.45;
            const x = blocked ? lerp(560, 200, ease((q - 0.45) / 0.55)) : lerp(160, 700, q);
            const y = 850 + 70 * Math.sin(q * Math.PI * 2 + i) * (blocked ? 0.3 : 1);
            return <Sheet key={i} P={P} x={x} y={y} w={150} h={190} rot={blocked ? -12 : 10 * Math.sin(q * 6 + i)} lines={4} />;
          })}
          <rect x={570} y={lerp(420, 600, ease(wall))} width={40} height={lerp(0, 520, ease(wall))} fill={p.accent} stroke={p.ink} strokeWidth={4} />
          <rect x={80} y={590} width={280} height={120} fill={mix(p.accent, p.shade, 0.15)} stroke={p.ink} strokeWidth={4} />
          <Txt P={P} x={220} y={665} size={38} spacing={3} fill={p.paper}>NORTHSIDE</Txt>
          {stamp > 0 && (
            <g transform={`translate(420 1075) rotate(-6) scale(${lerp(1.5, 1, ease(stamp))})`} opacity={ease(stamp)}>
              <rect x={-330} y={-56} width={660} height={108} fill={p.paper} stroke={p.accent} strokeWidth={9} />
              <Txt P={P} x={0} y={18} size={54} fill={p.accent} spacing={4}>NOT FOR TRAINING</Txt>
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ g2: the calendar flips to June 2028
    case 'calendar-2028': {
      const flips = 18;            // December to June, a year and a half on
      const u = ease(clamp01((t - 0.05) / 0.85));
      const k = Math.min(flips, Math.floor(u * flips));
      const frac = u * flips - k;
      const ring = clamp01((t - 0.9) / 0.6);
      const done = k >= flips;
      const month = MONTHS[k % 12];
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.shade, 0.2)} />
          <g transform={`translate(540 840) rotate(${done ? 2.2 * Math.sin((t - 0.9) * 3.1) * Math.exp(-(t - 0.9) * 0.6) : 0}) scale(${1 + 0.04 * ring})`}>
            <rect x={-330} y={-330} width={660} height={700} fill={rgba(p.ink, 0.25)} transform="translate(16 18)" />
            <rect x={-330} y={-330} width={660} height={700} fill={p.paper} stroke={p.ink} strokeWidth={6} />
            <rect x={-330} y={-330} width={660} height={130} fill={done ? p.accent : p.ink} />
            {[-200, 0, 200].map((x) => <circle key={x} cx={x} cy={-330} r={16} fill={mix(p.ink, p.shade, 0.3)} />)}
            <Txt P={P} x={0} y={-245} size={64} fill={p.paper} spacing={6}>{month}</Txt>
            {done && <Txt P={P} x={0} y={-150} size={44} fill={p.accent} spacing={6}>2028</Txt>}
            {Array.from({length: 35}).map((_, i) => (
              <rect key={i} x={-300 + (i % 7) * 86} y={-110 + Math.floor(i / 7) * 86} width={70} height={66}
                fill={mix(p.paper, p.shade, 0.08)} stroke={rgba(p.ink, 0.35)} strokeWidth={2} />
            ))}
            {!done && (
              <g transform={`translate(0 -330) scale(1 ${Math.cos(Math.PI * 0.5 * frac)})`}>
                <rect x={-330} y={0} width={660} height={130} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
              </g>
            )}
            {ring > 0 && <path d={`M-250 -118 L${-250 + 500 * ease(ring)} -118`} stroke={p.accent} strokeWidth={12} strokeLinecap="round" />}
          </g>
          
          <g opacity={0.0}>{shd(p.ink)}</g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ b2: his own laptop, his own chat, at night
    case 'own-chat': {
      const lines = ['summarize this essay', 'draft a kinder comment', 'grade it against my rubric'];
      const per = Math.max(0.6, (L - 0.4) / lines.length);
      const push = ease(clamp01(t / L));
      const sway = Math.sin(t * 0.9);
      return svg(
        <g transform={`translate(540 860) scale(${lerp(1, 1.06, push)}) translate(-540 -860)`}>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.shade, 0.25)} />
          {/* the kitchen window: a December night with bare pecan branches against a streetlight */}
          <rect x={300} y={440} width={480} height={360} fill={mix(p.sky, '#0d1220', 0.35)} stroke={mix(p.ground, p.ink, 0.3)} strokeWidth={22} />
          <path d="M540 440 L540 800 M300 620 L780 620" stroke={mix(p.ground, p.ink, 0.3)} strokeWidth={12} />
          <circle cx={690} cy={520} r={26} fill={rgba('#f2d58c', 0.55)} />
          <g stroke={mix('#5a4a3c', p.sky, 0.35)} strokeLinecap="round" fill="none">
            <path d={`M330 800 C 360 700, 380 640, ${430 + 6 * sway} 560`} strokeWidth={14} />
            <path d={`M${430 + 6 * sway} 560 C 470 520, 500 500, ${560 + 8 * sway} 470`} strokeWidth={8} />
            <path d={`M380 660 C 330 620, 320 590, ${310 + 4 * sway} 560`} strokeWidth={7} />
            <path d={`M450 545 C 470 600, 520 610, ${600 + 6 * sway} 640`} strokeWidth={6} />
            <path d={`M${560 + 8 * sway} 470 L${600 + 8 * sway} 450 M500 505 L520 470`} strokeWidth={4} />
          </g>
          {/* the table under the lamp */}
          <rect x={-20} y={860} width={1120} height={1100} fill={table} />
          <ellipse cx={540} cy={980} rx={560} ry={200} fill={rgba('#f4d49a', 0.16)} />
          {/* the stack and the red pen */}
          {Array.from({length: 12}).map((_, i) => (
            <rect key={i} x={70 + 6 * Math.sin(i * 1.7)} y={1180 - i * 20} width={300} height={20}
              fill={i % 2 ? mix(p.paper, p.shade, 0.14) : mix(p.paper, p.shade, 0.06)} stroke={rgba(p.ink, 0.5)} strokeWidth={2} />
          ))}
          <Pen P={P} x={250} y={1230} rot={-8} open={0} />
          {/* his own laptop: a plain grey app, not the district's */}
          <path d="M420 1180 L1020 1180 L1060 1240 L380 1240 Z" fill={mix(p.ink, p.shade, 0.35)} />
          <rect x={430} y={860} width={580} height={320} rx={14} fill={mix(p.ink, p.shade, 0.2)} />
          <rect x={448} y={878} width={544} height={284} fill={mix('#e9e6df', p.shade, 0.05)} />
          <rect x={448} y={878} width={544} height={46} fill={mix('#7e8b84', p.shade, 0.2)} />
          <Txt P={P} x={466} y={910} size={28} anchor="start" fill={p.paper} spacing={2} body weight={800}>MY OWN ACCOUNT</Txt>
          {lines.map((ln, i) => {
            const u = clamp01((t - 0.15 - i * per) / (per * 0.8));
            const n = Math.round(ln.length * u);
            return u <= 0 ? null : (
              <g key={ln}>
                <rect x={470} y={950 + i * 66} width={Math.max(30, 18.5 * n + 30)} height={50} rx={12} fill={mix(p.paper, p.shade, 0.18)} />
                <Txt P={P} x={484} y={984 + i * 66} size={30} anchor="start" body weight={600}>{ln.slice(0, n)}</Txt>
              </g>
            );
          })}
        </g>,
      );
    }
    // ------------------------------------------------------------------ i2: the button, back on the kitchen table
    case 'button-table': {
      const cap = clamp01((t - L * 0.62) / 0.4);
      const slide = ease(clamp01((t - 0.2) / Math.max(0.5, L * 0.45)));
      const glow = 0.6 + 0.4 * Math.abs(Math.sin(t * 2.4));
      const type = clamp01((t - 0.1) / Math.max(0.6, L * 0.5));
      const push = ease(clamp01(t / L));
      return svg(
        <g transform={`translate(540 860) scale(${lerp(1.06, 1, push)}) translate(-540 -860)`}>
          <rect x={-20} y={-20} width={1120} height={1960} fill={table} />
          <ellipse cx={540} cy={780} rx={600} ry={500} fill={rgba('#f4d49a', 0.18)} />
          {/* the laptop, lid up, the district tile lit */}
          <rect x={470} y={470} width={500} height={330} rx={14} fill={mix(p.ink, p.shade, 0.2)} />
          <rect x={490} y={490} width={460} height={290} fill={mix(p.paper, p.shade, 0.06)} />
          <rect x={490} y={490} width={460} height={40} fill={p.accent} />
          <Txt P={P} x={508} y={518} size={22} anchor="start" fill={p.paper} spacing={2} body>NORTHSIDE PORTAL</Txt>
          <g transform="translate(560 620)">
            <rect x={-50} y={-50} width={100} height={100} rx={10} fill={p.accent} opacity={glow} stroke={p.ink} strokeWidth={4} />
            <path d="M-20 0 l14 14 l26 -30" fill="none" stroke={p.paper} strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
          </g>
          {[0, 1, 2].map((i) => <rect key={i} x={640} y={590 + i * 34} width={280 * ease(clamp01(type * 3 - i))} height={12} fill={rgba(p.accent, 0.7)} />)}
          <path d="M440 800 L1000 800 L1040 860 L400 860 Z" fill={mix(p.ink, p.shade, 0.35)} />
          {/* the stack, shorter now, with a finished pile beside it */}
          {Array.from({length: slide > 0.5 ? 5 : 6}).map((_, i) => (
            <rect key={i} x={110 + 6 * Math.sin(i * 1.7)} y={1060 - i * 22} width={340} height={22}
              fill={i % 2 ? mix(p.paper, p.shade, 0.14) : mix(p.paper, p.shade, 0.06)} stroke={rgba(p.ink, 0.5)} strokeWidth={2} />
          ))}
          <Sheet P={P} x={lerp(280, 710, slide)} y={lerp(880, 960, slide) - 90 * Math.sin(Math.PI * slide)} w={340} h={240} rot={lerp(-4, 3, slide)} lines={4} marks={1} />
          {Array.from({length: 9}).map((_, i) => (
            <rect key={i} x={560 + 5 * Math.sin(i * 2.1)} y={1150 - i * 18} width={300} height={18}
              fill={mix(p.paper, p.shade, 0.1)} stroke={rgba(p.accent2, 0.6)} strokeWidth={2} />
          ))}
          <Txt P={P} x={710} y={1150} size={32} spacing={3} fill={p.ink}>DONE</Txt>
          {(() => {
            const n = clamp01((t - 0.15) / 0.35);
            return n <= 0 ? null : (
              <g transform={`translate(${lerp(1040, 900, ease(n))} ${lerp(560, 720, ease(n))}) rotate(${lerp(18, 6, ease(n))}) scale(${0.85 * pop(n)})`}>
                <rect x={-130} y={-80} width={260} height={160} fill={rgba(p.ink, 0.25)} transform="translate(8 10)" />
                <rect x={-130} y={-80} width={260} height={160} fill="#f2d873" stroke={p.ink} strokeWidth={4} />
                <Txt P={P} x={0} y={-12} size={34} spacing={2}>STUDENT</Txt>
                <Txt P={P} x={0} y={36} size={34} spacing={2}>ACCOUNTS?</Txt>
              </g>
            );
          })()}
          <Pen P={P} x={760} y={980} rot={-14} open={1 - cap} />
        </g>,
      );
    }
    default:
      return null;
  }
};

export default OneToolFilm;
