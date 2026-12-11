import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * skin-sorts-1211 (December 11th, 2026): "Skin that sorts first". A Rice lab in Houston, with Sungkyunkwan
 * University, built a stretchable artificial skin whose silicon sensing elements sit in two layers (three on top,
 * two below) and separate stretching, bending and heat in the hardware, so a deep learning model names what
 * touched it: about 72 percent right on one mixed signal, more than 95 percent on three separate ones, and 98 of
 * 100 on a heated against an unheated plate. The stage acts the person (student-nguyen as a lab student) on the
 * classroom set with a monitor and a chart. This file draws only the coded shots: the knot, the layered patch
 * (the mechanism), the plates and the hand.
 * Colour jobs: accent (persimmon) is the name the model gives; accent2 (teal) is the three separate channels.
 * The mixed signal is the shade grey. No machine has a face. Content sits between y 440 and 1200.
 */

type Word = {word: string; start: number; end: number};
const norm = (w: string) => w.toLowerCase().replace(/[^a-z0-9']/g, '');

/** Shot-relative second at which a phrase of the voice begins (searched near the shot), or a fallback. */
const at = (board: unknown, shot: {start_s: number; duration_s: number}, phrase: string, fallback: number): number => {
  const words = ((board as {words?: Word[]}).words ?? []) as Word[];
  const want = phrase.split(/\s+/).map(norm);
  let best = -1;
  let bestGap = 1e9;
  for (let i = 0; i + want.length <= words.length; i++) {
    let ok = true;
    for (let j = 0; j < want.length; j++) if (norm(words[i + j].word) !== want[j]) { ok = false; break; }
    if (!ok) continue;
    const gap = Math.abs(words[i].start - (shot.start_s + shot.duration_s / 2));
    if (gap < bestGap) { bestGap = gap; best = i; }
  }
  return best >= 0 ? words[best].start - shot.start_s : fallback * shot.duration_s;
};

const BLEED = 120;
const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0, overflow: 'visible'}}>{children}</svg>
);

/** Index card stock with faint ruled lines and a red margin rule, past the frame on every side. */
const Card: React.FC<{P: Paint}> = ({P}) => (
  <g>
    <rect x={-BLEED} y={-BLEED} width={1080 + 2 * BLEED} height={1920 + 2 * BLEED} fill={P.p.paper} />
    {Array.from({length: 46}).map((_, i) => (
      <path key={i} d={`M${-BLEED} ${i * 44 - 40} L${1080 + BLEED} ${i * 44 - 40}`} stroke={rgba(P.p.shade, 0.13)} strokeWidth={2} />
    ))}
    <path d={`M120 ${-BLEED} L120 ${1920 + BLEED}`} stroke={rgba(P.p.accent, 0.28)} strokeWidth={3} />
  </g>
);

/** The patch, seen from above at a slant: a soft clear square with silicon strips inside. */
const Patch: React.FC<{P: Paint; x: number; y: number; s: number; press?: number; glow?: number}> = ({P, x, y, s, press = 0, glow = 0}) => {
  const {p} = P;
  const dip = 1 - 0.08 * press;
  return (
    <g transform={`translate(${x} ${y}) scale(${s} ${s * dip})`}>
      <ellipse cx={8} cy={96} rx={130} ry={14} fill={rgba(p.ink, 0.18)} />
      <rect x={-130} y={-40} width={260} height={110} rx={40} fill={mix(p.sky, p.paper, 0.35)} fillOpacity={0.75} stroke={p.ink} strokeWidth={5} />
      <path d="M-100 -20 C -40 -32, 40 -32, 100 -20" fill="none" stroke={rgba('#ffffff', 0.8)} strokeWidth={6} strokeLinecap="round" />
      {[-60, 0, 60].map((dx, i) => (
        <rect key={i} x={dx - 8} y={-18} width={16} height={46} rx={4} fill={mix(p.shade, p.ink, 0.15)}
          transform={`rotate(${[-25, 0, 25][i]} ${dx} 5)`} opacity={0.8} />
      ))}
      {[-30, 30].map((dx, i) => (
        <rect key={`b${i}`} x={dx - 7} y={22} width={14} height={36} rx={4} fill={mix(p.shade, p.ink, 0.35)}
          transform={`rotate(${[60, -60][i]} ${dx} 40)`} opacity={0.6} />
      ))}
      {glow > 0 && <rect x={-126} y={-86} width={252} height={182} rx={38} fill="none" stroke={p.accent2} strokeWidth={8} opacity={glow} />}
    </g>
  );
};

/** One wavy trace from (x0,y0) to (x1,y1); `twist` pulls it toward the centre line (the knot). */
const tracePath = (x0: number, y0: number, x1: number, y1: number, k: number, phase: number, amp: number, mid: number, twist: number) => {
  const pts: string[] = [];
  const n = 48;
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const x = lerp(x0, x1, u);
    const base = lerp(y0, y1, u);
    const pull = twist * Math.sin(Math.PI * clamp01(u * 1.15));
    const y = lerp(base, mid, pull) + amp * Math.sin(u * 14 + phase) * (0.4 + 0.6 * pull);
    if (u <= k) pts.push(`${i === 0 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`);
  }
  return pts.join(' ');
};

/** A screen on the right that receives the signal. */
const Screen: React.FC<{P: Paint; x: number; y: number; text?: string; typed?: number; tint?: string}> = ({P, x, y, text = '', typed = 0, tint}) => {
  const {p} = P;
  const n = Math.floor(text.length * clamp01(typed));
  return (
    <g transform={`translate(${x} ${y})`}>
      <ellipse cx={6} cy={150} rx={120} ry={12} fill={rgba(p.ink, 0.18)} />
      <rect x={-130} y={-110} width={260} height={210} rx={18} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={5} />
      <rect x={-112} y={-92} width={224} height={164} rx={8} fill={mix(p.paper, p.sky, 0.3)} />
      <rect x={-14} y={100} width={28} height={40} fill={mix(p.shade, p.ink, 0.3)} />
      {n > 0 && <Txt P={P} x={0} y={8} size={48} fill={tint ?? p.accent} spacing={2}>{text.slice(0, n)}</Txt>}
    </g>
  );
};

export const SkinSortsFilm: React.FC<FilmRenderProps> = ({board, shot, shot_s}) => {
  const P = usePaint();
  const {p} = P;
  const t = shot_s;
  const L = Math.max(0.8, Number(shot.duration_s) || 2.5);
  const grey = mix(p.shade, p.paper, 0.15);
  switch (shot.view) {
    // ------------------------------------------------------------ s1: the hook, a fingertip presses the patch at bench height
    case 'press': {
      const down = t < 0.25 ? 1 : pop(clamp01((t - 0.25) / 0.3));
      const tP = at(board, shot, 'presses', 0.55);
      const up = ease(clamp01((t - 1.5) / 0.6)) * (1 - ease(clamp01((t - tP + 0.35) / 0.35)));
      const lift = up * 1.4 + 0.12 * Math.sin(t * 2.2) * (t > 1.5 ? 1 : 0);
      const press = clamp01(clamp01(down) * (1 - lift * 0.7));
      const fy = lerp(720, 800, Math.min(1, down)) - 60 * lift;
      const ring = t < tP ? clamp01(t / 0.9) : clamp01((t - tP) / 0.8);
      return svg(
        <g>
          <Card P={P} />
          <rect x={-BLEED} y={920} width={1080 + 2 * BLEED} height={1100} fill={mix(p.ground, p.paper, 0.55)} />
          <path d={`M${-BLEED} 920 L${1080 + BLEED} 920`} stroke={p.ink} strokeWidth={5} />
          <Patch P={P} x={540} y={880} s={2.4} press={press} glow={ring > 0 ? 0.8 * (1 - ring) : 0} />
          {ring > 0 && ring < 1 && <ellipse cx={540} cy={880} rx={180 + 260 * ring} ry={40 + 60 * ring} fill="none" stroke={p.accent2} strokeWidth={6} opacity={1 - ring} />}
          {/* the finger: a flat skin toned column with a nail, coming down from the top of the frame */}
          <g transform={`translate(540 ${fy})`}>
            <path d="M-70 -330 L -70 -40 C -70 30, 70 30, 70 -40 L 70 -330 Z" fill="#c98f6b" stroke={p.ink} strokeWidth={6} />
            <path d="M-110 -330 C -150 -420, -60 -470, 0 -460 C 120 -470, 210 -420, 200 -330 C 190 -260, 120 -250, 70 -290 L -70 -290 C -100 -280, -100 -300, -110 -330 Z" fill="#c98f6b" stroke={p.ink} strokeWidth={6} />
            <path d="M80 -330 C 120 -300, 170 -300, 180 -340 M60 -380 C 110 -360, 160 -365, 185 -395" fill="none" stroke={rgba(p.ink, 0.6)} strokeWidth={5} strokeLinecap="round" />
            <path d="M-80 -470 L -90 -900 L 110 -900 L 120 -470 Z" fill={mix(p.shade, p.paper, 0.35)} stroke={p.ink} strokeWidth={6} />
            <path d="M-44 -70 C -44 -20, 44 -20, 44 -70 L 44 -110 L -44 -110 Z" fill={mix('#e9c3a8', p.paper, 0.3)} stroke={p.ink} strokeWidth={4} />
            <path d="M-70 -300 C -30 -285, 30 -285, 70 -300" fill="none" stroke={rgba(p.ink, 0.5)} strokeWidth={4} />
          </g>
          <g opacity={ease(clamp01((t - 0.6) / 0.4))}>
            <ellipse cx={250} cy={1470} rx={110} ry={14} fill={rgba(p.ink, 0.15)} />
            <rect x={160} y={1380} width={180} height={90} rx={18} fill="#d8b75a" stroke={p.ink} strokeWidth={5} />
            <ellipse cx={540} cy={1470} rx={130} ry={12} fill={rgba(p.ink, 0.15)} />
            <rect x={420} y={1440} width={240} height={26} rx={13} fill={mix(p.shade, p.ink, 0.2)} stroke={p.ink} strokeWidth={4} transform="rotate(-8 540 1453)" />
            <ellipse cx={830} cy={1470} rx={90} ry={12} fill={rgba(p.ink, 0.15)} />
            <rect x={760} y={1380} width={140} height={90} rx={10} fill={mix(p.paper, p.accent, 0.35)} stroke={p.ink} strokeWidth={5} />
            <Txt P={P} x={540} y={1580} size={48} spacing={3}>EIGHT OBJECTS TESTED</Txt>
          </g>
          {t > 1.0 && <Txt P={P} x={540} y={1300} size={48} spacing={3} opacity={ease(clamp01((t - 1.0) / 0.4))}>ARTIFICIAL SKIN</Txt>}
        </g>,
      );
    }
    // ------------------------------------------------------------ s2: stretch, bend and heat leave tangled as one signal
    case 'knot': {
      const tS = at(board, shot, 'Stretching', 0.15);
      const grow = ease(clamp01((t - Math.max(0, tS - 0.6)) / 1.0));
      const tT = at(board, shot, 'tangled', 0.6);
      const twist = ease(clamp01((t - tT + 1.5) / 1.0));
      const phase = t * 3.2;
      const cols = [p.accent2, mix(p.accent2, p.shade, 0.45), mix(p.accent, p.shade, 0.35)];
      const names = ['STRETCH', 'BEND', 'HEAT'];
      return svg(
        <g>
          <Card P={P} />
          <g transform="translate(540 820) scale(1) translate(-540 -820)">
          <Txt P={P} x={940} y={560} size={48} anchor="end" spacing={2}>ONE MIXED SIGNAL</Txt>
          <Patch P={P} x={250} y={820} s={0.95} press={0.5 + 0.5 * Math.sin(t * 2.4)} />
          {cols.map((c, i) => {
            const y0 = 760 + i * 60;
            const col = twist > 0.6 ? mix(c, grey, (twist - 0.6) / 0.4) : c;
            return <path key={i} d={tracePath(370, y0, 760, 820, grow, phase + i * 2.1, 22, 820, twist)} stroke={col}
              strokeWidth={10} fill="none" strokeLinecap="round" />;
          })}
          {names.map((nm, i) => (
            <g key={nm} opacity={ease(clamp01((t - tS - 0.1 - i * 0.25) / 0.3)) * (1 - 0.6 * twist)}>
              <Txt P={P} x={300 + i * 240} y={660} size={48} anchor="middle" spacing={1} fill={cols[i]}>{nm}</Txt>
            </g>
          ))}
          <Screen P={P} x={840} y={820} text="? ? ?" typed={clamp01((t - tS - 1.2) / 0.6)} tint={grey} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------ s4: the team, two universities with the patch between them
    case 'team': {
      const tR = at(board, shot, 'Raudel', 0.05);
      const tS = at(board, shot, 'Sungkyunkwan', 0.5);
      const card = (y: number, k: number, a: string, b: string, rot: number) => (
        <g opacity={ease(clamp01(k / 0.25))} transform={`translate(540 ${y + 40 * (1 - Math.min(1, pop(clamp01(k / 0.4))))}) rotate(${rot})`}>
          <ellipse cx={10} cy={86} rx={360} ry={12} fill={rgba(p.ink, 0.15)} />
          <rect x={-380} y={-74} width={760} height={150} rx={8} fill={p.paper} stroke={p.ink} strokeWidth={5} />
          <Txt P={P} x={0} y={-16} size={48} spacing={3} fill={p.shade}>{a}</Txt>
          <path d="M-360 2 L 360 2" stroke={rgba(p.accent, 0.5)} strokeWidth={3} />
          <Txt P={P} x={0} y={56} size={48} spacing={2}>{b}</Txt>
        </g>
      );
      const link = clamp01((t - tS - 0.3) / 0.5);
      return svg(
        <g>
          <Card P={P} />
          {card(520, t - tR + 0.15, 'HOUSTON', 'RICE UNIVERSITY', -1.5)}
          {link > 0 && <path d={`M540 610 L540 ${lerp(610, 860, ease(link))}`} stroke={p.accent2} strokeWidth={8} strokeDasharray="16 12" />}
          <Patch P={P} x={540} y={735} s={0.8} glow={0.4 + 0.4 * Math.sin(t * 3)} />
          {card(930, t - tS + 0.15, 'SOUTH KOREA', 'SUNGKYUNKWAN UNIVERSITY', 1.2)}
        </g>,
      );
    }
    // ------------------------------------------------------------ s5: the mechanism, in, sort, out
    case 'layers': {
      const t1 = at(board, shot, 'two layers', 0.12);
      const t2 = at(board, shot, 'leave separately', 0.62);
      const t3 = t2 + 0.55;
      const open = pop(clamp01((t - t1 + 0.1) / 0.6));
      const fly = ease(clamp01((t - t2 + 0.1) / 1.0));
      const stamp = clamp01((t - t3) / 0.35);
      const gap = 110 * Math.min(1.1, open);
      const tTop = at(board, shot, 'three sensors', 0.3);
      const tBot = at(board, shot, 'two below', 0.45);
      const hiTop = Math.exp(-Math.max(0, t - tTop) * 2.5) * (t >= tTop ? 1 : 0);
      const hiBot = Math.exp(-Math.max(0, t - tBot) * 2.5) * (t >= tBot ? 1 : 0);
      const breathe = 0.5 + 0.5 * Math.sin(t * 3.1);
      const step = (n: number, label: string, x: number, on: number) => (
        <g opacity={ease(clamp01(on / 0.25))} transform={`translate(${x} 580) scale(${0.8 + 0.2 * pop(clamp01(on / 0.4))})`}>
          <rect x={-110} y={-44} width={220} height={64} rx={8} fill={p.paper} stroke={p.ink} strokeWidth={4} />
          <Txt P={P} x={0} y={2} size={48} spacing={2}>{label}</Txt>
        </g>
      );
      const strip = (x: number, y: number, rot: number, k: number) => (
        <rect x={x - 16} y={y - 40} width={32} height={80} rx={6} fill={k > 0.05 ? mix(mix(p.shade, p.ink, 0.1), p.accent2, Math.min(1, k)) : mix(p.shade, p.ink, 0.1)}
          stroke={p.ink} strokeWidth={3} transform={`rotate(${rot} ${x} ${y})`} />
      );
      return svg(
        <g>
          <Card P={P} />
          <g transform="translate(540 820) scale(1) translate(-540 -820)">
          {step(0, 'IN', 290, t - t1 + 0.2)}
          {step(0, 'SORT', 545, t - t2 + 0.2)}
          {step(0, 'OUT', 790, t - t3 + 0.2)}
          {/* the two layers of the patch, opening apart */}
          <g transform="translate(310 820)">
            <ellipse cx={6} cy={gap + 110} rx={150} ry={16} fill={rgba(p.ink, 0.16)} />
            <g transform={`translate(0 ${gap / 2})`}>
              <rect x={-140} y={-50} width={280} height={120} rx={26} fill={mix(p.paper, p.sky, 0.25)} stroke={p.ink} strokeWidth={5} />
              {strip(-50, 10, 60 - 6 * breathe, hiBot)}{strip(50, 10, -60 + 6 * breathe, hiBot)}
              <Txt P={P} x={0} y={150} size={48} spacing={2} opacity={ease(clamp01(open))}>TWO ON BOTTOM</Txt>
            </g>
            <g transform={`translate(0 ${-gap / 2})`}>
              <rect x={-140} y={-70} width={280} height={120} rx={26} fill={mix(p.paper, p.sky, 0.45)} stroke={p.ink} strokeWidth={5} />
              {strip(-80, -10, -30 + 6 * breathe, hiTop)}{strip(0, -10, 0, hiTop)}{strip(80, -10, 30 - 6 * breathe, hiTop)}
              <Txt P={P} x={0} y={-90} size={48} spacing={2} opacity={ease(clamp01(open))}>THREE ON TOP</Txt>
            </g>
          </g>
          {/* three separate traces fly to the model, each in its own lane */}
          {['STRETCH', 'BEND', 'HEAT'].map((nm, i) => {
            const y = 720 + i * 100;
            const x1 = lerp(490, 670, fly);
            const dot = (t * 0.9 + i * 0.3) % 1;
            return (
              <g key={nm} opacity={fly > 0 ? 1 : 0}>
                <path d={tracePath(490, y, x1, y, 1, t * 4 + i * 2, 10, y, 0)} stroke={p.accent2} strokeWidth={9} fill="none" strokeLinecap="round" />
                {fly >= 1 && <circle cx={lerp(490, 670, dot)} cy={y} r={11} fill={p.accent2} />}
                <Txt P={P} x={590} y={y + 50} size={48} spacing={1} fill={p.accent2}>{nm}</Txt>
              </g>
            );
          })}
          {/* the model: a stack of index cards that reads the three lanes and stamps the name */}
          <g transform="translate(815 820)">
            <ellipse cx={6} cy={150} rx={120} ry={12} fill={rgba(p.ink, 0.16)} />
            {[2, 1, 0].map((k) => (
              <rect key={k} x={-110 + k * 10} y={-130 + k * 12} width={220} height={260} rx={10} fill={mix(p.paper, p.shade, 0.08 + k * 0.08)} stroke={p.ink} strokeWidth={4}
                transform={`rotate(${fly >= 1 && stamp <= 0 ? Math.sin(t * 6 + k) * 2 : 0} 0 0)`} />
            ))}
            <Txt P={P} x={0} y={-80} size={48} spacing={1}>MODEL</Txt>
            {stamp > 0 && (
              <g transform={`rotate(-6) scale(${lerp(1.5, 1, ease(stamp))})`} opacity={ease(stamp)}>
                <rect x={-104} y={-30} width={208} height={64} fill={p.paper} stroke={p.accent} strokeWidth={6} />
                <Txt P={P} x={0} y={16} size={48} fill={p.accent} spacing={2}>FINGER</Txt>
              </g>
            )}
          </g>
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------ s6: a heated plate against an unheated one, 98 of 100
    case 'plates': {
      const tH = at(board, shot, 'heated plate', 0.1);
      const t98 = at(board, shot, '98', 0.55);
      const glow = ease(clamp01((t - tH) / 0.5));
      const fillTo = clamp01((t - t98 + 0.6) / 1.0);
      const right = Math.round(98 * ease(fillTo));
      const plate = (x: number, hot: boolean) => (
        <g transform={`translate(${x} 620)`}>
          <ellipse cx={8} cy={52} rx={170} ry={16} fill={rgba(p.ink, 0.18)} />
          <path d="M-160 0 L 140 0 L 170 40 L -130 40 Z" fill={hot ? mix(mix(p.shade, p.paper, 0.4), p.accent, 0.35 * glow) : mix(p.shade, p.paper, 0.4)} stroke={p.ink} strokeWidth={5} />
          {hot && glow > 0 && [0, 1, 2].map((k) => (
            <path key={k} d={`M${-60 + k * 60} -20 q 18 -30 0 -60 q -18 -30 0 -60`} fill="none" stroke={p.accent}
              strokeWidth={6} strokeLinecap="round" opacity={glow * (0.5 + 0.5 * Math.sin(t * 5 + k))}
              transform={`translate(0 ${-((t * 30 + k * 20) % 30)})`} />
          ))}
          <Txt P={P} x={0} y={110} size={48} spacing={2} fill={hot ? p.accent : p.ink}>{hot ? 'HEATED' : 'UNHEATED'}</Txt>
        </g>
      );
      return svg(
        <g>
          <Card P={P} />
          {plate(290, true)}
          {plate(790, false)}
          <g transform="translate(180 760)">
            {Array.from({length: 100}).map((_, i) => {
              const col = i % 20;
              const row = Math.floor(i / 20);
              const on = i < right;
              const miss = i >= 98 && fillTo >= 1;
              return <rect key={i} x={col * 36} y={row * 34} width={26} height={26} rx={4}
                fill={on ? p.accent2 : 'none'} stroke={miss ? p.accent : rgba(p.ink, 0.4)} strokeWidth={miss ? 4 : 2}
                transform={on ? `scale(${0.9 + 0.1 * pop(clamp01(fillTo * 98 - i))})` : undefined}
                style={{transformOrigin: `${col * 36 + 13}px ${row * 34 + 13}px`}} />;
            })}
          </g>
          {fillTo >= 1 && <g transform={`translate(540 1040) scale(${pop(clamp01((t - t98 - 0.4) / 0.4)) || 1})`}><Txt P={P} x={0} y={0} size={96} spacing={3} fill={p.accent2}>98 OF 100</Txt></g>}
        </g>,
      );
    }
    // ------------------------------------------------------------ s8: scaled up, it could wrap a whole hand
    case 'hand': {
      const tH = at(board, shot, 'whole hand', 0.4);
      const draw = ease(clamp01((t - Math.max(0, tH - 1.0)) / 0.9));
      const tiles = clamp01((t - tH + 0.2) / Math.max(0.8, L - tH - 0.2));
      const hand = 'M430 1180 L 410 900 C 400 860 360 700 380 660 C 400 630 440 650 450 700 L 470 820 L 470 540 C 470 500 530 500 530 540 '
        + 'L 540 780 L 560 500 C 565 460 625 465 620 505 L 605 790 L 650 540 C 660 500 715 510 705 550 L 670 820 L 720 640 C 735 605 785 620 772 660 '
        + 'L 720 900 C 705 990 680 1080 660 1180 Z';
      // tiles inside each part of the hand: finger columns and the palm, each a rectangle the outline encloses
      const parts: [number, number, number, number][] = [
        [405, 700, 440, 880], [478, 560, 522, 800], [566, 530, 612, 780], [652, 570, 698, 800], [722, 670, 760, 860], [440, 830, 700, 1150]];
      const ins: [number, number][] = [];
      for (const [x0, y0, x1, y1] of parts) {
        const nx = Math.max(1, Math.floor((x1 - x0) / 40));
        const ny = Math.max(1, Math.floor((y1 - y0) / 40));
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++)
          ins.push([x0 + ((x1 - x0) - nx * 40) / 2 + i * 40 + 2, y0 + j * 40 + 2]);
      }
      ins.sort((a, b) => hash01(a[0] * 3 + a[1]) - hash01(b[0] * 3 + b[1]));
      const shown = Math.floor(ins.length * tiles);
      return svg(
        <g>
          <Card P={P} />
          <Txt P={P} x={170} y={880} size={48} anchor="start" spacing={2} fill={p.accent2}>SCALED UP,</Txt><Txt P={P} x={170} y={935} size={48} anchor="start" spacing={2} fill={p.accent2}>IT COULD</Txt>
          <g transform="translate(70 -150)"><path d={hand} fill="none" stroke={p.ink} strokeWidth={6} strokeDasharray="18 14" pathLength={1}
            strokeDashoffset={0} opacity={draw} />
          {ins.slice(0, shown).map(([x, y], i) => (
            <rect key={i} x={x} y={y} width={34} height={34} rx={8} fill={mix(p.paper, p.accent2, 0.35)} stroke={p.accent2} strokeWidth={3} />
          ))}
          </g><Patch P={P} x={260} y={640} s={0.45} glow={0.6 + 0.4 * Math.sin(t * 3)} />
          {['WOULD YOU WANT A ROBOT', 'HAND THAT CAN FEEL HEAT?'].map((l, i) => <Txt key={l} P={P} x={540} y={1330 + i * 62} size={48} spacing={2} fill={p.accent} opacity={ease(clamp01((t - tH - 0.3) / 0.4))}>{l}</Txt>)}
          <Txt P={P} x={170} y={740} size={48} anchor="start" spacing={1}>ONE PATCH</Txt><Txt P={P} x={170} y={790} size={48} anchor="start" spacing={1}>TODAY</Txt>
        </g>,
      );
    }
    default:
      return svg(<g><Card P={P} /><Patch P={P} x={540} y={820} s={1.2} /></g>);
  }
};
export default SkinSortsFilm;
