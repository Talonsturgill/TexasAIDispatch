import {Img, staticFile} from 'remotion';
import React from 'react';
import type {FilmRenderProps} from '../../../modern/types';
import {Txt, clamp01, ease, hash01, lerp, mix, pop, rgba, svg, usePaint, type Paint} from '../2026-12-07/parts';

/**
 * er-scribe-1208 (December 8th, 2026): "Eyes up". An AI scribe from Ambience writes the chart in every Memorial
 * Hermann ER. Library cast on library backdrops does the acting (rig shots). This file draws only what the library
 * cannot: four coded inserts, two wall diagrams and four overlays. No new paintings, no model calls.
 * Colour jobs: accent amber is the patient's words, accent2 teal is the scribe at work. Everything else is ink and
 * paper. Throughline: the note on the scribe's screen (s2 blank, s5 her words in English, s6 one question, s7
 * finished). Content stays between y 450 and 1200 so the plate band and the caption bar stay clear.
 */


/** A note card: a ruled sheet whose lines fill in teal; `amber` marks lines that are her words. */
const NoteCard: React.FC<{P: Paint; x: number; y: number; w: number; h: number; fill: number; title: string;
  amber?: number[]; lines?: number; done?: number}> = ({P, x, y, w, h, fill, title, amber = [], lines = 6, done = 0}) => {
  const {p} = P;
  const gap = (h - 120) / lines;
  return (
    <g>
      <rect x={x + 14} y={y + 16} width={w} height={h} fill={rgba(p.ink, 0.25)} />
      <rect x={x} y={y} width={w} height={h} fill={p.paper} stroke={p.ink} strokeWidth={5} />
      <rect x={x} y={y} width={w} height={74} fill={p.ink} />
      <Txt P={P} x={x + 30} y={y + 50} size={32} anchor="start" fill={p.paper} spacing={3}>{title}</Txt>
      {Array.from({length: lines}).map((_, i) => {
        const u = clamp01(fill * lines - i);
        const len = (w - 80) * (0.62 + 0.34 * hash01(i * 7 + 3)) * ease(u);
        const col = amber.includes(i) ? p.accent : p.accent2;
        const ly = y + 120 + i * gap;
        return (
          <g key={i}>
            <path d={`M${x + 40} ${ly} L${x + w - 40} ${ly}`} stroke={rgba(p.ink, 0.12)} strokeWidth={3} />
            {u > 0 && <rect x={x + 40} y={ly - 22} width={len} height={16} rx={8} fill={col} />}
          </g>
        );
      })}
      {done > 0 && (
        <g transform={`translate(${x + w - 70} ${y + h - 70}) scale(${pop(done)})`}>
          <circle r={46} fill={p.accent2} stroke={p.ink} strokeWidth={5} />
          <path d="M-20 0 L-5 16 L22 -16" fill="none" stroke={p.paper} strokeWidth={10} strokeLinecap="round" strokeLinejoin="round" />
        </g>
      )}
    </g>
  );
};

/** The scribe's mark: a plain rounded phone with a listening bar. It has no face. */
const Phone: React.FC<{P: Paint; x: number; y: number; s: number; t: number; note: number}> = ({P, x, y, s, t, note}) => {
  const {p} = P;
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <rect x={-130} y={-250} width={260} height={500} rx={34} fill={p.ink} />
      <rect x={-112} y={-222} width={224} height={444} rx={18} fill={p.paper} />
      {Array.from({length: 11}).map((_, i) => {
        const a = 10 + 34 * Math.abs(Math.sin(t * 5.2 + i * 0.9)) * (0.5 + 0.5 * hash01(i));
        return <rect key={i} x={-90 + i * 17} y={-160 - a / 2} width={9} height={a} rx={4} fill={p.accent2} />;
      })}
      {Array.from({length: 5}).map((_, i) => {
        const u = clamp01(note * 5 - i);
        return <rect key={i} x={-90} y={-70 + i * 46} width={180 * (0.55 + 0.4 * hash01(i + 9)) * ease(u)} height={14} rx={7}
          fill={i === 1 ? p.accent : rgba(p.ink, 0.7)} />;
      })}
    </g>
  );
};

/** A tick that pops in. */
const Tick: React.FC<{P: Paint; x: number; y: number; s: number; r?: number}> = ({P, x, y, s, r = 30}) => s <= 0 ? null : (
  <g transform={`translate(${x} ${y}) scale(${pop(s)})`}>
    <circle r={r} fill={P.p.accent2} stroke={P.p.ink} strokeWidth={4} />
    <path d={`M${-r * 0.45} 0 L${-r * 0.1} ${r * 0.35} L${r * 0.5} ${-r * 0.35}`} fill="none" stroke={P.p.paper}
      strokeWidth={r * 0.22} strokeLinecap="round" strokeLinejoin="round" />
  </g>
);


/** A hallway stretcher, flat and inked, seen from the side at three-quarter: rails, wheels, a sheet over a
 * patient and a head on a pillow. `s` scales it toward the hallway's vanishing point. */
const Stretcher: React.FC<{P: Paint; x: number; y: number; s: number; skin: string; flip?: boolean}> = ({P, x, y, s, skin, flip}) => {
  const {p} = P;
  const steel = mix('#a9b0b4', p.shade, 0.25);
  const sheet = mix('#dfe6ea', p.shade, 0.12);
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={6} rx={260} ry={22} fill={rgba(p.ink, 0.28)} />
      {[-200, 200].map((wx) => (
        <g key={wx}>
          <path d={`M${wx} -150 L${wx} -30`} stroke={steel} strokeWidth={12} />
          <circle cx={wx} cy={-16} r={16} fill={mix(p.ink, p.shade, 0.2)} />
        </g>
      ))}
      <rect x={-250} y={-176} width={500} height={34} rx={8} fill={steel} stroke={p.ink} strokeWidth={5} />
      <rect x={-240} y={-214} width={480} height={44} rx={14} fill={mix('#f2f0ea', p.shade, 0.08)} stroke={p.ink} strokeWidth={5} />
      <ellipse cx={-180} cy={-232} rx={64} ry={26} fill={mix('#f6f4ee', p.shade, 0.05)} stroke={p.ink} strokeWidth={4} />
      <circle cx={-172} cy={-262} r={38} fill={skin} stroke={p.ink} strokeWidth={4} />
      <path d="M-140 -214 C -120 -282, 40 -262, 120 -250 C 190 -240, 230 -230, 240 -214 Z" fill={sheet} stroke={p.ink} strokeWidth={5} />
      <path d="M-60 -262 C -20 -240, 40 -236, 90 -246" fill="none" stroke={rgba(p.ink, 0.25)} strokeWidth={4} />
      <path d="M-250 -230 L250 -230" stroke={steel} strokeWidth={6} opacity={0.7} />
    </g>
  );
};

/** The sheet drawn up over a patient whose face sits on the bottom edge, so the face lies on a gurney. */
const GurneySheet: React.FC<{P: Paint; x0: number; x1: number; top: number; t: number}> = ({P, x0, x1, top, t}) => {
  const {p} = P;
  const sheet = mix('#dfe6ea', p.shade, 0.1);
  const breathe = 6 * Math.sin(t * 2.1);
  return (
    <g>
      <path d={`M${x0} 1940 L${x0} ${top + 40} C ${x0 + 80} ${top - 10 + breathe}, ${x1 - 80} ${top - 10 + breathe}, ${x1} ${top + 40} L${x1} 1940 Z`}
        fill={sheet} stroke={p.ink} strokeWidth={6} />
      <path d={`M${x0 + 40} ${top + 70} C ${x0 + 140} ${top + 50 + breathe}, ${x1 - 140} ${top + 50 + breathe}, ${x1 - 40} ${top + 70}`}
        fill="none" stroke={rgba(p.ink, 0.22)} strokeWidth={5} />
      <rect x={x0 - 30} y={top + 140} width={x1 - x0 + 60} height={22} rx={8} fill={mix('#a9b0b4', p.shade, 0.25)} stroke={p.ink} strokeWidth={4} />
    </g>
  );
};


/** Pieces cut from the painted ER foreground (bed, IV pole, curtain), so the props match the library's look.
 * The plate also holds a baked character, so only these regions are ever shown. */
const BedSet: React.FC<{curtain?: boolean; iv?: boolean}> = ({curtain, iv = true}) => {
  const cuts = ['inset(81.6% 0 0 0)'];
  if (iv) cuts.push('inset(21% 82.4% 18.4% 0)');
  if (curtain) cuts.push('inset(16% 0 18.4% 79.4%)');
  return (
    <div style={{position: 'absolute', inset: 0, transform: 'scale(1.45)', transformOrigin: '50% 100%'}}>
      {cuts.map((c) => (
        <Img key={c} src={staticFile('library/er-hallway--fg.png')}
          style={{position: 'absolute', inset: 0, width: 1080, height: 1920, objectFit: 'cover', clipPath: c, filter: 'blur(1.5px)'}} />
      ))}
    </div>
  );
};


export const ErScribeFilm: React.FC<FilmRenderProps> = ({shot, shot_s}) => {
  const P = usePaint();
  const len = Math.max(1, Number((shot as {duration_s?: number}).duration_s) || 2.5);
  const {p, shd} = P;
  const t = shot_s;
  const coat = '#e9ecef';

  // ----------------------------------------------------------------------------------------------- overlays
  switch (shot.id) {
    case 's1-a': // the patient is in a bed, not a floating head
    case 's6-a':
      return <BedSet />;
    case 's10-b': // the hallway is still waiting
      return <BedSet iv={false} />;
    case 's8-a': { // the doctor reaches the hallway: a patient on the stretcher, still waiting
      return <BedSet curtain />;
    }
    case 's2-a': { // Houston pin over the night skyline
      const d = pop(clamp01((t - 0.3) / 0.5));
      const ring = (t * 0.7) % 1;
      return svg(
        <g transform="translate(540 760)">
          <circle r={60 + ring * 220} fill="none" stroke={p.accent2} strokeWidth={6} opacity={(1 - ring) * 0.8} />
          <g transform={`scale(${d})`}>
            <path d="M0 0 C-60 -70 -70 -110 -70 -150 A70 70 0 0 1 70 -150 C70 -110 60 -70 0 0 Z" fill={p.accent2} stroke={p.ink} strokeWidth={6} />
            <circle cy={-150} r={26} fill={p.paper} />
          </g>
        </g>,
      );
    }
    case 's4-b': { // the medic's report reaching the scribe as one clean strand
      const u = ease(clamp01((t - 0.1) / (len * 0.6)));
      return svg(
        <g>
          {[0, 1, 2].map((k) => (
            <path key={k} d={`M120 ${480 + k * 22} C 360 ${450 + k * 30 + 20 * Math.sin(t * 3 + k)}, 640 ${530 - k * 20}, 960 ${490 + k * 10}`}
              fill="none" stroke={k === 1 ? p.accent2 : rgba(p.paper, 0.55)} strokeWidth={k === 1 ? 12 : 6}
              strokeDasharray="1400" strokeDashoffset={1400 * (1 - u)} strokeLinecap="round" />
          ))}
          <g transform={`translate(140 470) scale(${pop(clamp01((t - 0.1) / 0.4))})`}>
            <rect x={-10} y={-46} width={150} height={66} fill={p.paper} stroke={p.ink} strokeWidth={5} />
            <Txt P={P} x={65} y={-2} size={38} spacing={4}>EMS</Txt>
          </g>
        </g>,
      );
    }
    case 's6-b': { // the one question, answered
      const s = clamp01((t - 0.2) / 0.45);
      return svg(
        <g transform={`translate(540 600) scale(${pop(s)})`}>
          <rect x={-420} y={-110} width={840} height={200} rx={20} fill={p.paper} stroke={p.ink} strokeWidth={6} />
          <rect x={-420} y={-110} width={22} height={200} fill={p.accent2} />
          <Txt P={P} x={0} y={-20} size={46} body weight={700}>Did you perform</Txt>
          <Txt P={P} x={0} y={42} size={46} body weight={700}>critical care?</Txt>
          <Tick P={P} x={370} y={70} s={clamp01((t - len * 0.55) / 0.3)} r={44} />
        </g>,
      );
    }
    case 's7-a': { // the finished note
      const s = clamp01((t - 0.15) / 0.45);
      return svg(
        <g transform={`translate(${lerp(1180, 600, ease(s))} 520) rotate(${lerp(8, -2, ease(s))})`}>
          <NoteCard P={P} x={0} y={0} w={400} h={560} fill={1} title="CHART" amber={[1]} lines={6} done={clamp01((t - len * 0.5) / 0.35)} />
        </g>,
      );
    }
    default:
      break;
  }

  switch (shot.view) {
    // ----------------------------------------------------------- s2-b: the phone in the white coat pocket, listening
    case 'pocket-phone': {
      const push = ease(clamp01(t / len));
      const sc = lerp(1, 1.12, push);
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(coat, p.shade, 0.12)} />
          <g transform={`translate(540 860) scale(${sc}) translate(-540 -860)`}>
            {/* the doctor's chest, lit from screen left: scrubs in the open V, coat lapels, stethoscope, pocket */}
            <rect x={-20} y={-20} width={1120} height={1960} fill={mix(coat, p.shade, 0.06)} />
            <path d="M330 -20 L750 -20 L560 620 Z" fill={mix('#4a5f7a', p.shade, 0.15)} />
            <path d="M440 -20 L640 -20 L560 300 Z" fill={mix('#c99a78', p.shade, 0.12)} />
            <path d="M330 -20 L560 620 L520 1940 L-20 1940 L-20 -20 Z" fill={mix(coat, p.shade, 0.03)} stroke={p.ink} strokeWidth={6} />
            <path d="M750 -20 L560 620 L600 1940 L1100 1940 L1100 -20 Z" fill={shd(coat, 0.2)} stroke={p.ink} strokeWidth={6} />
            <path d="M330 -20 L410 420 L250 330 Z" fill={shd(coat, 0.1)} stroke={p.ink} strokeWidth={5} />
            <path d="M750 -20 L690 420 L850 330 Z" fill={shd(coat, 0.3)} stroke={p.ink} strokeWidth={5} />
            <path d="M470 -20 C 430 260, 520 420, 640 470 C 760 520, 800 700, 760 900" fill="none" stroke={mix('#2a2f38', p.shade, 0.1)} strokeWidth={22} strokeLinecap="round" />
            <circle cx={760} cy={920} r={46} fill={mix('#b8bec6', p.shade, 0.15)} stroke={p.ink} strokeWidth={6} />
            {[0, 1].map((i) => <circle key={i} cx={800} cy={1150 + i * 300} r={15} fill={shd(coat, 0.4)} stroke={p.ink} strokeWidth={3} />)}
            {/* phone rides in the breast pocket, a pen beside it */}
            <rect x={540} y={700} width={18} height={180} rx={6} fill={mix('#2a2f38', p.shade, 0.1)} />
            <Phone P={P} x={360} y={760} s={0.9} t={t} note={clamp01((t - 0.15) / (len * 0.75))} />
            <path d="M170 860 L580 860 L566 1180 L184 1180 Z" fill={mix(coat, p.shade, 0.09)} stroke={p.ink} strokeWidth={6} />
            <path d="M170 860 L580 860" stroke={p.ink} strokeWidth={10} />
            <path d="M196 892 L554 892" stroke={rgba(p.ink, 0.3)} strokeWidth={3} strokeDasharray="14 10" />
            <path d="M190 1180 C 300 1196, 460 1196, 566 1180" fill="none" stroke={rgba(p.ink, 0.25)} strokeWidth={4} />
          </g>
        </g>,
      );
    }
    // ----------------------------------------------------------- s3-b: one weekend, every bay, seen from above
    case 'bay-row-above': {
      const bays = 6;
      const walk = clamp01((t - 0.2) / (len * 0.85)) * bays;
      const col = Math.min(bays - 1, Math.floor(walk));
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix('#c9c3b4', p.shade, 0.25)} />
          {/* tiled floor */}
          {Array.from({length: 18}).map((_, i) => <path key={i} d={`M${i * 64} 0 L${i * 64} 1920`} stroke={rgba(p.ink, 0.06)} strokeWidth={2} />)}
          {Array.from({length: 32}).map((_, i) => <path key={'h' + i} d={`M0 ${i * 64} L1080 ${i * 64}`} stroke={rgba(p.ink, 0.06)} strokeWidth={2} />)}
          {Array.from({length: bays}).map((_, i) => {
            const bx = 108 + i * 144;
            const seen = walk > i + 0.6;
            return (
              <g key={i}>
                <rect x={bx} y={500} width={128} height={330} fill={mix('#e7e2d6', p.shade, 0.08)} stroke={p.ink} strokeWidth={5} />
                <path d={`M${bx} 830 L${bx + 128} 830`} stroke={p.accent2} strokeWidth={10} strokeDasharray="18 10" opacity={0.6} />
                <rect x={bx + 30} y={560} width={68} height={200} rx={14} fill={P.p.paper} stroke={p.ink} strokeWidth={4} />
                <rect x={bx + 36} y={566} width={56} height={40} rx={10} fill={shd(P.p.paper, 0.15)} />
                <circle cx={bx + 64} cy={630} r={18} fill={mix('#9c7a5c', p.shade, 0.15)} />
                <Tick P={P} x={bx + 64} y={900} s={seen ? clamp01((walk - i - 0.6) / 0.25) : 0} r={30} />
              </g>
            );
          })}
          {/* the doctor, a round mark seen from above, walking the row */}
          <g transform={`translate(${lerp(180, 900, clamp01(walk / bays))} ${1000 + 8 * Math.sin(t * 9)})`}>
            <circle r={44} fill={coat} stroke={p.ink} strokeWidth={5} />
            <circle r={22} fill={mix('#5a4030', p.shade, 0.1)} />
          </g>
        </g>,
      );
    }
    // ----------------------------------------------------------- s8-a: the hallway from above, beds lining both walls
    case 'hallway-above': {
      const rows = [440, 700, 960];
      const walk = clamp01((t - 0.3) / (len * 0.8));
      const skins = ['#c89a76', '#8a5a3c', '#e2b896', '#a8714e', '#d8ab84', '#6e4a34'];
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix('#8f8676', p.shade, 0.35)} />
          <rect x={140} y={-20} width={800} height={1960} fill={mix('#e3dccb', p.shade, 0.1)} />
          {Array.from({length: 13}).map((_, i) => <path key={i} d={`M${140 + i * 64} 0 L${140 + i * 64} 1920`} stroke={rgba(p.ink, 0.06)} strokeWidth={2} />)}
          {Array.from({length: 32}).map((_, i) => <path key={'h' + i} d={`M140 ${i * 64} L940 ${i * 64}`} stroke={rgba(p.ink, 0.06)} strokeWidth={2} />)}
          <path d="M140 -20 L140 1940 M940 -20 L940 1940" stroke={p.ink} strokeWidth={10} />
          {/* the doors to the floors upstairs, shut */}
          <rect x={430} y={300} width={220} height={26} fill={mix(p.accent2, p.shade, 0.1)} stroke={p.ink} strokeWidth={5} />
          <path d="M540 300 L540 326" stroke={p.ink} strokeWidth={5} />
          {rows.flatMap((y, r) => [0, 1].map((side) => {
            const k = r * 2 + side;
            const on = pop(clamp01((t - 0.1 - k * 0.12) / 0.35));
            const x = side ? 790 : 170;
            return (
              <g key={k} transform={`translate(${x + 60} ${y + 115}) scale(${on}) translate(${-x - 60} ${-y - 115})`}>
                <rect x={x - 6} y={y - 6} width={132} height={242} rx={18} fill={rgba(p.ink, 0.18)} />
                <rect x={x} y={y} width={120} height={230} rx={16} fill={mix('#a9b0b4', p.shade, 0.2)} stroke={p.ink} strokeWidth={5} />
                <rect x={x + 10} y={y + 10} width={100} height={210} rx={12} fill={mix('#f2f0ea', p.shade, 0.08)} />
                <rect x={x + 22} y={y + 16} width={76} height={40} rx={12} fill={mix('#ffffff', p.shade, 0.1)} stroke={rgba(p.ink, 0.4)} strokeWidth={3} />
                <circle cx={x + 60} cy={y + 50} r={24} fill={skins[k]} stroke={p.ink} strokeWidth={4} />
                <path d={`M${x + 14} ${y + 86} C ${x + 40} ${y + 74}, ${x + 80} ${y + 74}, ${x + 106} ${y + 86} L${x + 106} ${y + 214} L${x + 14} ${y + 214} Z`}
                  fill={mix('#9fb6c8', p.shade, 0.15)} stroke={p.ink} strokeWidth={4} />
              </g>
            );
          }))}
          {/* the doctor walks the hallway free; the beds are what hold */}
          <g transform={`translate(${540 + 10 * Math.sin(t * 4)} ${lerp(1260, 420, ease(walk))})`}>
            <ellipse cx={6} cy={10} rx={70} ry={56} fill={rgba(p.ink, 0.2)} />
            <circle r={64} fill={coat} stroke={p.ink} strokeWidth={5} />
            <circle r={32} fill={mix('#3a2a20', p.shade, 0.1)} />
          </g>
        </g>,
      );
    }
    // ----------------------------------------------------------- s9-a: doctors pay for it themselves
    case 'fee-card': {
      const s = clamp01((t - 0.2) / 0.5);
      const stamp = clamp01((t - len * 0.45) / 0.35);
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix(p.sky, p.shade, 0.2)} />
          <g transform={`translate(${lerp(560, 500, t / len)} ${lerp(760, 700, t / len)}) scale(${pop(s) * lerp(1, 1.06, t / len)}) rotate(${lerp(-4, 2, t / len)})`}>
            <rect x={-360} y={-260} width={720} height={500} fill={p.paper} stroke={p.ink} strokeWidth={6} />
            <Txt P={P} x={-310} y={-170} size={40} anchor="start" spacing={4}>AI SCRIBE</Txt>
            <path d="M-310 -140 L310 -140" stroke={p.ink} strokeWidth={4} />
            <Txt P={P} x={-310} y={-70} size={38} anchor="start" body weight={600}>Billed to</Txt>
            <Txt P={P} x={-310} y={-10} size={50} anchor="start" body weight={800}>contract doctors</Txt>
            {[0, 1].map((i) => <rect key={i} x={-310} y={50 + i * 50} width={420 - i * 140} height={16} rx={8} fill={rgba(p.ink, 0.2)} />)}
            {stamp > 0 && (
              <g transform={`translate(120 120) rotate(-10) scale(${lerp(1.6, 1, ease(stamp))})`} opacity={ease(stamp)}>
                <rect x={-160} y={-52} width={320} height={104} fill="none" stroke={p.accent} strokeWidth={9} />
                <Txt P={P} x={0} y={16} size={44} fill={p.accent} spacing={4}>OPTIONAL</Txt>
              </g>
            )}
          </g>
          {[0, 1, 2, 3, 4].map((i) => {
            const on = clamp01((t - 0.6 - i * (len * 0.13)) / 0.3);
            const uses = i !== 1 && i !== 3;
            const turn = uses ? clamp01((t - 0.9 - i * (len * 0.13)) / 0.3) : 0;
            return on <= 0 ? null : (
              <g key={i} transform={`translate(${220 + i * 160} 1110) scale(${pop(on)})`}>
                <circle r={52} fill={mix(coat, uses ? p.accent2 : p.shade, 0.25 + 0.5 * turn)} stroke={p.ink} strokeWidth={5} />
                <circle cy={-14} r={18} fill={mix('#9c7a5c', p.shade, 0.1 + 0.15 * hash01(i))} />
                <path d="M-28 30 Q0 4 28 30" fill={mix('#9c7a5c', p.shade, 0.1)} />
                {uses && turn > 0.5 && <Tick P={P} x={40} y={-40} s={(turn - 0.5) * 2} r={20} />}
              </g>
            );
          })}
        </g>,
      );
    }
    // ----------------------------------------------------------- s9-b: and some still dictate
    case 'dictation-mic': {
      const rec = Math.sin(t * 6) > 0 ? 1 : 0.35;
      return svg(
        <g>
          <rect x={-20} y={-20} width={1120} height={1960} fill={mix('#3a3f4a', p.shade, 0.2)} />
          <g transform={`translate(${lerp(700, 560, ease(t / 0.6))} 820) rotate(${lerp(28, -14, ease(t / 0.6)) + 3 * Math.sin(t * 2.2)})`}>
            <rect x={-80} y={-300} width={160} height={560} rx={70} fill={mix('#2b2f36', p.shade, 0.1)} stroke={p.ink} strokeWidth={6} />
            <rect x={-80} y={-300} width={60} height={560} rx={30} fill={rgba('#ffffff', 0.08)} />
            {Array.from({length: 6}).map((_, i) => <path key={i} d={`M-50 ${-260 + i * 16} L50 ${-260 + i * 16}`} stroke={rgba('#ffffff', 0.35)} strokeWidth={4} />)}
            <circle cx={0} cy={-90} r={20} fill={p.accent} opacity={rec} />
            <rect x={-34} y={-20} width={68} height={40} rx={10} fill={mix('#555b66', p.shade, 0.1)} stroke={p.ink} strokeWidth={4} />
            <rect x={-34} y={50} width={68} height={40} rx={10} fill={mix('#555b66', p.shade, 0.1)} stroke={p.ink} strokeWidth={4} />
          </g>
          <path d={Array.from({length: 60}).map((_, i) => `${i ? 'L' : 'M'}${i * 19} ${1140 + 46 * Math.sin(i * 0.7 - t * 9) * Math.abs(Math.sin(i * 0.23 + t * 2))}`).join(' ')}
            fill="none" stroke={p.accent} strokeWidth={6} strokeLinejoin="round" opacity={0.85} />
          {[0, 1, 2].map((k) => {
            const r = ((t * 1.4 + k / 3) % 1);
            return <path key={k} d={`M ${720 + r * 160} ${560 - r * 60} A ${120 + r * 200} ${120 + r * 200} 0 0 1 ${720 + r * 160} ${760 + r * 60}`}
              fill="none" stroke={p.paper} strokeWidth={8} opacity={(1 - r) * 0.7} strokeLinecap="round" />;
          })}
        </g>,
      );
    }
    // ----------------------------------------------------------- s4-a (wall): hears the whole room, sorts, drops noise
    case 'mech-sort': {
      const u = ease(clamp01((t - 0.3) / Math.min(3, len * 0.5)));
      const lanes = ['DOCTOR', 'PATIENT', 'MEDIC'];
      const ly = (i: number) => 600 + i * 150;
      return svg(
        <g>
          <Txt P={P} x={70} y={490} size={44} anchor="start" spacing={3}>WHO SAID WHAT</Txt>
          <path d="M70 512 L1010 512" stroke={p.ink} strokeWidth={4} />
          {/* tangled room on the left */}
          {Array.from({length: 7}).map((_, k) => {
            const noise = k >= 3;
            const y0 = 620 + k * 60;
            const target = noise ? 1110 : ly(k);
            const ex = noise ? lerp(430, 520, u) : lerp(430, 960, u);
            const op = noise ? 1 - u * 0.8 : 1;
            return (
              <path key={k}
                d={`M80 ${y0} C 200 ${y0 + 60 * Math.sin(t * 4 + k)}, 300 ${700 + 40 * Math.cos(t * 3 + k)}, 440 ${780} S ${(440 + ex) / 2} ${lerp(780, target, u)}, ${ex} ${lerp(780, target, u)}`}
                fill="none" stroke={noise ? rgba(p.ink, 0.35) : (k === 1 ? p.accent : p.accent2)} strokeWidth={noise ? 5 : 9}
                strokeDasharray={noise ? '10 12' : undefined} opacity={op} strokeLinecap="round" />
            );
          })}
          {/* the scribe: a plain box, no face */}
          <rect x={390} y={700} width={110} height={160} rx={18} fill={p.ink} />
          <rect x={408} y={720} width={74} height={18} rx={9} fill={p.accent2} opacity={0.5 + 0.5 * Math.abs(Math.sin(t * 5))} />
          {lanes.map((name, i) => (
            <g key={name} opacity={clamp01((u - 0.5) * 3 - i * 0.2)}>
              <rect x={720} y={ly(i) - 44} width={270} height={70} fill={p.paper} stroke={p.ink} strokeWidth={4} />
              <Txt P={P} x={855} y={ly(i) + 4} size={34} spacing={3} fill={i === 1 ? p.accent : p.ink}>{name}</Txt>
            </g>
          ))}
          <g opacity={clamp01((u - 0.7) * 4)}>
            <Txt P={P} x={560} y={1150} size={32} anchor="start" fill={rgba(p.ink, 0.6)} spacing={3}>NOISE DROPPED</Txt>
          </g>
        </g>,
      );
    }
    // ----------------------------------------------------------- s5-b (wall): her words, written in English
    case 'mech-note': {
      const a = clamp01((t - 0.2) / 0.45);
      const flow = ease(clamp01((t - 0.5) / (len * 0.8)));
      return svg(
        <g>
          <Txt P={P} x={70} y={490} size={44} anchor="start" spacing={3}>HER WORDS</Txt>
          <path d="M70 512 L1010 512" stroke={p.ink} strokeWidth={4} />
          <g transform={`translate(250 720) scale(${pop(a)})`}>
            <path d="M-180 -120 L180 -120 L180 80 L-40 80 L-100 150 L-90 80 L-180 80 Z" fill={p.paper} stroke={p.accent} strokeWidth={8} />
            {[0, 1, 2].map((i) => (
              <path key={i} d={`M-140 ${-60 + i * 50} q 20 ${-24 * (0.4 + 0.6 * Math.abs(Math.sin(t * 6 + i)))} 40 0 t 40 0 t 40 0 t 40 0 t 40 0 t 40 0`}
                fill="none" stroke={p.accent} strokeWidth={8} strokeLinecap="round" opacity={i === 2 ? 0.6 : 1} />
            ))}
          </g>
          <path d={`M430 720 L${lerp(430, 560, flow)} 720`} stroke={p.accent2} strokeWidth={12} strokeLinecap="round" />
          {[0, 1, 2].map((k) => {const q = (t * 1.2 + k / 3) % 1; return <circle key={k} cx={lerp(440, 560, q)} cy={720} r={12} fill={p.accent} opacity={Math.sin(q * Math.PI)} />;})}
          {flow > 0.9 && <path d="M540 696 L572 720 L540 744" fill="none" stroke={p.accent2} strokeWidth={12} strokeLinecap="round" strokeLinejoin="round" />}
          <g transform={`translate(610 ${560 - 20 * ease(t / len)}) rotate(${lerp(2, -1, t / len)})`}>
            <NoteCard P={P} x={0} y={0} w={380} h={480} fill={flow} title="IN ENGLISH" amber={[0, 1, 2]} lines={5} />
          </g>
        </g>,
      );
    }
    default:
      return null;
  }
};

export default ErScribeFilm;
