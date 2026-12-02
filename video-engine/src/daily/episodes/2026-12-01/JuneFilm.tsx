import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {Figure, castV2, type FigureEmotion, type FigurePose, type FigureProps} from '../../../look/Figure';
import {Burst, ContactShadow, Glow, HeroDrone, ScanBox, clamp01, ease, easeOutBack, lerp, type DroneMood} from '../../../look/Kit';
import {PickupV2, MapPinV2} from '../../../look/props';
import {TabletV2} from '../../../look/machines';
import {ClayRows} from './clayrows';
import {line, mix} from '../../../look/color';
import {FONT} from '../../../lib/type';
import {
  AMBER, Calendar, Coins, CottonPlant, DroneCase, GREEN_OK, HeatMap, INK, MINT, MINT_D, MUD, Marker, MudSpray, PAPER, RED, Rain, RainGauge,
  Satellite, StormWall, Tailgate, Word, after, pop,
} from './parts';

/**
 * june-july-1201 (December 1st, 2026): "June or July". A Texas A&M AgriLife team flew drones over a 200 acre South Texas
 * cotton farm, gathered more than 250,000 data points in a season, and AI modeling built a digital twin of the crop. In
 * 2024 it said harvest prep could start as early as June 18th. The farmer said no way, July as usual. On June 24th the
 * field proved the model right, then rain and an approaching hurricane's 4 inches held harvest to late July, about $70
 * an acre of potential profit lost. In 2026 the team took its drone and satellite tools to 11 Coastal Bend cotton growers.
 * Every fact is in claims.json.
 *
 * Hero: the digital twin, a mint glass cotton field built from rising drone dots. Throughline: the farmer's tailgate
 * calendar, July circled, a June 18th pin, a June 24th check, a HARVEST tag soaked forward to late July, then a star by
 * June 18th and a heat map strip on top. The farmer, the scientist and the grower are illustrative v2 cast.
 *
 * STAGING. Captions sit low and the chip at the top left, so faces and the point of action live between y 450 and 1300.
 */
const FARMER: Partial<FigureProps> = {...castV2('farmer'), skin: '#a96f45', hairColor: '#2b1f18'};
const SCI: Partial<FigureProps> = {...castV2('scientist'), top: 'polo', shirt: '#8a2a3a', hat: 'none', glasses: true};
const GROWER: Partial<FigureProps> = {...castV2('owner'), skin: '#6f4326', hair: 'bun', hairColor: '#1c1512', top: 'snap', shirt: '#e07a3a',
  hat: 'none', pants: '#34405e'};

const move = (t: number, at: number, before: FigurePose, after2: FigurePose) => (
  t < at ? {pose: before} : {pose: after2, fromPose: before, poseBlend: clamp01((t - at) / 0.35)}
);

export const JuneFilm: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const W = actionWindows(board.scenes as DirectedScene[]);
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1);
  const t = shot_s;
  const svg = (children: React.ReactNode) => (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
  );
  const person = (who: Partial<FigureProps>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion, turn = 0, seed = 3,
    extra: Partial<FigureProps> = {}) => (
    <g>
      <ContactShadow x={x} y={y + 4} w={210 * scale} opacity={0.38} />
      <Figure frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} seed={seed} {...extra} />
    </g>
  );
  const drone = (x: number, y: number, s: number, mood: DroneMood, tilt = 0, shadowY?: number, look = 0) => (
    <HeroDrone x={x} y={y} s={s} frame={frame} mood={mood} tilt={tilt} shadowY={shadowY} look={look} />
  );
  /** the field: rows in perspective from `top` to the bottom of the frame */
  const field = (top: number, growth = 0.75, vanish = 0.42, h = 1920 - top) => (
    <ClayRows x={0} y={top} w={1080} h={h} frame={frame} crop="cotton" soilColor="#6a5a4e" growth={W['s6-boll'] && time_s < W['s6-boll'].start ? Math.min(growth, 0.5) : growth}
      vanish={vanish} seed={7} />
  );

  /** THE THROUGHLINE: the calendar's state now */
  const cal = () => ({
    circle: since('s1-circle') < 0 ? 0 : clamp01(since('s1-circle') / 1.3),
    pin: since('s1-pin') < 0 ? 0 : clamp01(since('s1-pin') / 0.4),
    glow: since('s4-date') < 0 ? 0 : 1,
    check: since('s6-boll') < 0 ? 0 : clamp01((since('s6-boll') - 0.3) / 0.5),
    tag: since('s6-boll') < 0 ? -1 : since('s8-flip') < 0 ? 0 : clamp01(since('s8-flip') / 1.3),
    soak: since('s7-rain') < 0 ? 0 : clamp01(since('s7-rain') / 2),
    star: since('s10-marker') < 0 ? 0 : clamp01((since('s10-marker') - 0.5) / 0.4),
    heat: since('s9-map') < 0 ? 0 : 1,
    cloud: since('s10-cloud') < 0 ? 0 : clamp01(since('s10-cloud') / 0.5),
  });

  switch (shot.view) {
    // ------------------------------------------------------------------ s1 the farmer circles JULY on the tailgate calendar
    case 'tailgate-calendar': {
      const c = cal();
      const circ = clamp01(since('s1-circle') / 1.3);
      const ang = circ * Math.PI * 2;
      // JULY's circle centre on a calendar at (400, 940): (582, 748). The marker runs round it from the right side.
      const mx = 505 + Math.cos(ang) * 128, my = 777 + Math.sin(ang) * 53;
      const hx = 633 + (mx - 633) * 0.35, hy = 777 + (my - 777) * 0.35;
      const fx = hx + 290, fy = hy + 392;
      return svg(<g>
        {field(1060, 0.75, 0.5)}
        <Tailgate y={1080} frame={frame} />
        <Calendar x={350} y={940} s={0.85} rot={-2} frame={frame} {...c} />
        <g transform={`translate(${2 * fx} 0) scale(-1 1)`}>{person(FARMER, fx, fy, 1.2, {pose: 'point'}, circ < 1 ? 'happy' : 'smug', 0.5, 4)}</g>
        <Marker x={hx - 6} y={hy - 30} s={1.0} rot={-20} />
        {/* the drone hovers over the June page, eyeing it */}
        {drone(180, 600 + Math.sin(frame / 7) * 14, 0.75, circ > 0.6 ? 'surprised' : 'focused', 8, undefined, 0.5)}
        <Glow x={180} y={820} r={120} color={MINT} opacity={0.35 + 0.15 * Math.sin(frame / 5)} />
      </g>);
    }
    // ------------------------------------------------------------------ s1 the drone dives in and stabs a pin into June 18th
    case 'drone-pin': {
      const c = cal();
      const p = since('s1-pin');
      const dive = clamp01((p + 0.4) / 0.5);
      const dy = lerp(260, 640, easeOutBack(dive, 1.6));
      const shake = p > 0 && p < 0.25 ? Math.sin(frame * 3) * 8 : 0;
      return svg(<g>
        {field(1180, 0.8, 0.5)}
        <g transform={`translate(${shake} 0)`}><Calendar x={540} y={1060} s={1.25} rot={-2} frame={frame} {...c} /></g>
        {drone(lerp(820, 380, ease(dive)), dy, 1.25, p > 0 ? 'excited' : 'focused', lerp(-20, 6, dive), undefined, -0.4)}
        <Burst x={540 - 245} y={1060 + 85} p={p / 0.6} color={MINT} />
        {person(FARMER, 930, 1980, 2.6, move(p, 0.1, 'point', 'shrug'), p > 0.1 ? 'surprised' : 'smug', -0.7, 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s2 the scientist launches the drone off its case
    case 'scientist-launch': {
      const l = since('s2-launch');
      const up = easeOutBack(clamp01((l - 0.25) / 0.9), 1.4);
      return svg(<g>
        {field(1240, 0.75, 0.62)}
        <DroneCase x={700} y={1420} s={1.1} open={clamp01(l / 0.3)} />
        {drone(700, lerp(1330, 560, up), 1.0, up > 0.3 ? 'excited' : 'happy', Math.sin(frame / 8) * 4 * up, 1430)}
        <Burst x={700} y={1360} p={(l - 0.25) / 0.6} color={PAPER} />
        {person(SCI, 300, 1560, 2.1, {pose: 'hold', holding: <TabletV2 x={0} y={0} scale={0.14} tilt={-8}><rect x={0} y={0} width={1000} height={700} fill="#1f2740" /><circle cx={500} cy={350} r={120} fill={MINT} /></TabletV2>},
          up > 0.4 ? 'excited' : 'happy', 0.5, 6, l > 0.3 ? {pose: 'point', fromPose: 'hold', poseBlend: clamp01((l - 0.3) / 0.35), holding: undefined} : {})}
      </g>);
    }
    // ------------------------------------------------------------------ s2 the drone skims the rows, scan beam sweeping
    case 'row-sweep': {
      const s = since('s2-sweep');
      const dx = lerp(-160, 1240, clamp01((t + 0.2) / 3.4));
      return svg(<g>
        {field(1000, 0.75, 0.44)}
        <PickupV2 x={860} y={1240} scale={0.2} frame={frame} />
        {person(FARMER, 700, 1250, 0.95, {pose: 'crossed'}, s > 0.6 ? 'thinking' : 'neutral', -0.6, 4)}
        <path d={`M${dx - 60} 980 L${dx - 260} 1560 L${dx + 220} 1560 L${dx + 60} 980 Z`} fill={MINT} opacity={0.25 + 0.1 * Math.sin(frame / 3)} />
        <ScanBox x={dx - 170} y={1420} w={320} h={150} lock={clamp01(s / 0.6)} frame={frame} />
        {drone(dx, 880, 1.6, 'focused', 12, 1600)}
      </g>);
    }
    // ------------------------------------------------------------------ s3 dots pour up from every plant into the counter
    case 'dots-rise': {
      const d = since('s3-dots');
      const land = d < 0 ? 0 : easeOutBack(clamp01((d - 0.5) / 0.45), 2.4);
      return svg(<g>
        {field(1080, 0.8, 0.42)}
        {Array.from({length: 220}, (_, i) => {
          const ph = ((t * 0.9 + i * 0.0731) % 1);
          const sx = 30 + ((i * 97) % 1020), sy = 1150 + ((i * 53) % 700);
          return <circle key={i} cx={lerp(sx, 540, ph * ph)} cy={lerp(sy, 640, ph)} r={lerp(15, 6, ph)} fill={i % 5 ? MINT : '#eafff8'} opacity={(1 - ph * 0.7) * clamp01(d * 2)} />;
        })}
        <Glow x={540} y={620} r={300} color={MINT} opacity={0.4} />
        <g transform={`translate(540 620) scale(${lerp(0.4, 1, land)})`} opacity={clamp01(land * 2)}>
          <rect x={-330} y={-110} width={660} height={190} rx={60} fill="#1f2740" opacity={0.9} stroke={MINT} strokeWidth={8} />
          <text x={0} y={30} textAnchor="middle" fontFamily={FONT.body} fontWeight={900} fontSize={110} fill={MINT}>250,000</text>
          <text x={0} y={70} textAnchor="middle" fontFamily={FONT.body} fontWeight={800} fontSize={30} fill="#d8fff3">DATA POINTS, ONE SEASON</text>
        </g>
        {person(SCI, 170, 1460, 1.55, d < 1.0 ? {pose: 'hold', holding: <TabletV2 x={0} y={0} scale={0.13} tilt={-8}><HeatMap w={1000} h={700} p={clamp01(d)} frame={frame} /></TabletV2>}
          : {pose: 'raise', fromPose: 'hold', poseBlend: clamp01((d - 1.0) / 0.35)}, d > 0.5 ? 'surprised' : 'happy', 0.4, 6)}
        {drone(820, 1000, 0.6, 'happy', 0, 1250)}
      </g>);
    }
    // ------------------------------------------------------------------ s3 from row level, the glass twin assembles overhead
    case 'twin-field': {
      const tw = since('s3-twin');
      const build = clamp01(tw / 1.4);
      return svg(<g>
        {/* the glass twin rows float above, built up from dots */}
        {field(1300, 0.8, 0.5)}
        <Glow x={540} y={900} r={560} color={MINT} opacity={0.35 * build} />
        {Array.from({length: 9}, (_, i) => {
          const k = clamp01(build * 9 - i * 0.8);
          const x = 120 + (i % 5) * 210 + (i > 4 ? 105 : 0), y = i > 4 ? 760 : 620;
          return <g key={i} opacity={k}><CottonPlant x={x} y={y + 240 + (1 - k) * 200} s={i > 4 ? 2.1 : 1.7} glass frame={frame} seed={i} open={0.6} /></g>;
        })}
        {build < 1 && Array.from({length: 40}, (_, i) => {
          const ph = ((t * 0.9 + i * 0.21) % 1);
          return <circle key={i} cx={80 + ((i * 131) % 920)} cy={lerp(1500, 680, ph)} r={8} fill={MINT} opacity={(1 - ph) * (1 - build)} />;
        })}
        <path d="M60 1180 L1020 1180" stroke={MINT} strokeWidth={6} strokeDasharray="20 18" opacity={0.6 * build} />
        <Word x={540} y={560} t="DIGITAL TWIN" size={80} c={MINT} op={after(tw - 0.6, 0.4)} />
        {/* the real plants, big, at row level */}
        {[[130, 1700, 1.9], [520, 1760, 2.2], [930, 1690, 1.8], [330, 1560, 1.3], [760, 1550, 1.3]].map(([x, y, s], i) => (
          <CottonPlant key={i} x={x} y={y + 80} s={s * 0.8} open={0.35} frame={frame} seed={i + 20} />
        ))}
        {person(SCI, 900, 1420, 0.85, move(tw, 0.2, 'hold', 'shrug'), tw > 0.3 ? 'excited' : 'surprised', -0.3, 6)}
      </g>);
    }
    // ------------------------------------------------------------------ s4 the twin plant races ahead of the real one
    case 'twin-race': {
      const g = clamp01(since('s4-grow') / 1.8);
      return svg(<g>
        {field(1300, 0.8, 0.5)}
        <rect x={538} y={400} width={6} height={1000} rx={3} fill="#ffffff" opacity={0.5} />
        <Word x={300} y={470} t="REAL" size={54} c="#ffffff" />
        <Word x={780} y={470} t="TWIN" size={54} c={MINT} />
        <CottonPlant x={300} y={1300} s={2.3} open={0.42} frame={frame} seed={3} />
        <Glow x={780} y={1000} r={320} color={MINT} opacity={0.35} />
        <CottonPlant x={780} y={1300} s={lerp(2.2, 2.8, ease(g))} open={ease(g)} glass frame={frame} seed={3} />
        {/* the timeline ruler, the twin's marker racing toward June */}
        <rect x={140} y={1420} width={800} height={24} rx={12} fill="#ffffff" opacity={0.7} />
        <circle cx={lerp(200, 560, ease(g))} cy={1432} r={26} fill={MINT} stroke={line(MINT)} strokeWidth={6} />
        <circle cx={lerp(200, 310, ease(g))} cy={1432} r={20} fill={LEAF_ROW} stroke={line(LEAF_ROW)} strokeWidth={5} />
        <Word x={560} y={1520} t="JUNE" size={44} c="#2f6fb8" op={ease(g)} />
        <Word x={880} y={1520} t="JULY" size={44} c={RED} />
        {person(SCI, 960, 1820, 1.2, {pose: 'point'}, g > 0.5 ? 'excited' : 'thinking', -0.6, 6)}
      </g>);
    }
    // ------------------------------------------------------------------ s4 close on the glowing June 18th pin, the farmer squinting behind
    case 'pin-glow': {
      const c = cal();
      const d = since('s4-date');
      const zoom = 1 + 0.15 * ease(t / 2.5);
      return svg(<g transform={`translate(330 1000) scale(${zoom}) translate(-330 -1000)`}>
        {field(1250, 0.75, 0.5)}
        <g opacity={0.85}>{person(FARMER, 800, 1900, 2.4, {pose: 'think'}, d > 0.2 ? 'thinking' : 'neutral', -0.4, 4)}</g>
        <Calendar x={500} y={880} s={1.45} rot={-3} frame={frame} {...c} glow={d >= 0 ? 1 : 0} />
        <Burst x={500 - 342} y={880 + 98} p={d / 0.6} color={MINT} />
      </g>);
    }
    // ------------------------------------------------------------------ s5 the farmer crosses arms, shakes a head, jabs July
    case 'farmer-no': {
      const c = cal();
      const n = since('s5-no'), j = since('s5-july');
      const shakeTurn = n >= 0 && n < 1.2 ? Math.sin(n * 14) * 0.5 : 0;
      const droop = j >= 0 ? easeOutBack(clamp01(j / 0.5), 1.4) : 0;
      return svg(<g>
        {field(1280, 0.75, 0.5)}
        <Calendar x={790} y={1060} s={0.75} rot={4} frame={frame} {...c} circle={1} />
        <Glow x={790 + 142} y={1060 - 150} r={150} color={RED} opacity={j > 0 ? 0.5 + 0.2 * Math.sin(frame / 3) : 0} />
        {drone(220, lerp(560, 700, droop), 0.85, j > 0 ? 'worried' : 'surprised', lerp(0, -14, droop), 1300)}
        {person(FARMER, 470, 1900, 2.6, j >= 0 ? move(j, 0, 'crossed', 'point') : {pose: 'crossed'}, j > 0 ? 'determined' : 'smug', shakeTurn + (j > 0 ? 0.5 : 0), 4)}
      </g>);
    }
    // ------------------------------------------------------------------ s6 they kneel in the row and part the leaves
    case 'row-kneel': {
      const k = since('s6-kneel');
      const part = clamp01((k - 0.4) / 0.8);
      return svg(<g>
        {field(1000, 0.85, 0.46)}
        {person(FARMER, 330, lerp(1600, 1880, ease(clamp01(k / 0.5))), 1.9, move(k, 0.4, 'stand', 'reach'), part > 0.5 ? 'surprised' : 'thinking', 0.4, 4)}
        {person(SCI, 760, lerp(1600, 1870, ease(clamp01(k / 0.5))), 1.9, move(k, 0.2, 'hold', 'reach'), 'happy', -0.4, 6)}
        {/* the plants they kneel among, close and big, the middle pair parting */}
        <CottonPlant x={lerp(540, 430, part)} y={1640} s={1.9} open={0.85} frame={frame} seed={5} />
        <CottonPlant x={lerp(560, 680, part)} y={1660} s={1.9} open={0.85} frame={frame} seed={6} />
        <CottonPlant x={120} y={1720} s={2.1} open={0.8} frame={frame} seed={7} />
        <CottonPlant x={290} y={1790} s={2.2} open={0.85} frame={frame} seed={11} />
        <CottonPlant x={820} y={1790} s={2.2} open={0.85} frame={frame} seed={12} />
        <CottonPlant x={980} y={1720} s={2.1} open={0.8} frame={frame} seed={8} />
        <g opacity={0.6 + 0.2 * Math.sin(frame / 6)}><CottonPlant x={550} y={860} s={1.1} open={1} glass frame={frame} seed={5} /></g>
      </g>);
    }
    // ------------------------------------------------------------------ s6 the boll bursts open in the farmer's hands, matching the twin
    case 'boll-open': {
      const c = cal();
      const b = since('s6-boll');
      const burst = b < 0 ? 0.45 : lerp(0.45, 1, easeOutBack(clamp01(b / 0.5), 2));
      return svg(<g>
        {field(1300, 0.85, 0.5)}
        {/* the calendar on the fence post behind gets its check */}
        <rect x={160} y={820} width={44} height={700} rx={18} fill="#8a6440" stroke={line('#8a6440')} strokeWidth={6} />
        <Calendar x={190} y={760} s={0.42} rot={-6} frame={frame} {...c} />
        <g opacity={0.75 + 0.2 * Math.sin(frame / 5)}><CottonPlant x={820} y={980} s={1.7} open={1} glass frame={frame} seed={9} /></g>
        <Glow x={820} y={760} r={220} color={MINT} opacity={0.4} />
        {person(FARMER, 520, 2000, 3.0, {pose: 'hold', holding: <g transform="translate(0 150) scale(1.6)"><CottonPlant x={0} y={60} s={0.6} open={burst} frame={frame} seed={9} /></g>},
          b > 0.2 ? 'surprised' : 'thinking', 0.2, 4)}
        <Burst x={520} y={1100} p={b / 0.6} color={GREEN_OK} />
      </g>);
    }
    // ------------------------------------------------------------------ s7 a storm wall rolls in off the Gulf, rain sheets the field
    case 'storm-field': {
      const r = since('s7-rain');
      const roll = clamp01(0.55 + Math.max(0, r) / 2.4);
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#1c1e3c" opacity={0.78 * roll} />
        <StormWall x={lerp(900, -200, ease(roll))} y={520} w={1500} frame={frame} p={roll} />
        <Glow x={700} y={500} r={400} color="#d8ccff" opacity={r > 0.6 && r < 0.9 ? 0.6 : 0} />
        {field(1100, 0.85, 0.45)}
        <rect x={0} y={1100} width={1080} height={820} fill="#1c1e3c" opacity={0.4 * roll} />
        <PickupV2 x={780} y={1640} scale={0.34} frame={frame} />
        {person(FARMER, 330, 1700, 2.0, move(r, 0.1, 'stand', 'raise'), 'worried', 0.7, 4)}
        <Rain frame={frame} p={roll * 1.4} n={80} />
      </g>);
    }
    // ------------------------------------------------------------------ s7 the rain gauge fills past 4 inches and overflows
    case 'rain-gauge': {
      const g = since('s7-gauge');
      const lv = lerp(0.1, 0.76, ease(clamp01((g + 0.4) / 0.9)));
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#1c1e3c" opacity={0.75} />
        {field(1350, 0.85, 0.5)}
        <rect x={0} y={1350} width={1080} height={570} fill="#1c1e3c" opacity={0.35} />
        <RainGauge x={540} y={1150} s={1.15} level={lv} frame={frame} />
        <Glow x={540} y={680} r={260} color="#7ab8f5" opacity={0.3 + 0.3 * clamp01(g)} />
        <Word x={760} y={520} t="+4 in" size={80} c="#cfe6ff" op={after(g, 0.3)} />
        <Rain frame={frame} p={1} n={70} />
      </g>);
    }
    // ------------------------------------------------------------------ s7 the pickup spins its wheels and sinks in the mud
    case 'mud-pickup': {
      const m = since('s7-mud');
      const sink = clamp01((m + 0.2) / 1.2) * 40;
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#1c1e3c" opacity={0.72} />
        {field(1150, 0.85, 0.5)}
        <rect x={-20} y={1450} width={1120} height={470} rx={40} fill={MUD} />
        <ellipse cx={540} cy={1470} rx={560} ry={40} fill={mix(MUD, '#c9a27a', 0.3)} />
        <g transform={`translate(0 ${sink}) rotate(${Math.sin(frame * 1.7) * 1.2} 560 1500)`}><PickupV2 x={560} y={1500} scale={0.55} frame={frame} speed={3} /></g>
        <rect x={-20} y={1500} width={1120} height={420} fill={MUD} opacity={0.92} />
        <MudSpray x={330} y={1490} frame={frame} p={clamp01(m * 3 + 0.4)} />
        {person(FARMER, 900, 1760, 1.7, {pose: 'panic'}, 'angry', -0.5, 4)}
        <Rain frame={frame} p={1} n={60} />
      </g>);
    }
    // ------------------------------------------------------------------ s8 the soaked calendar, HARVEST hops from June to late July
    case 'calendar-soaked': {
      const c = cal();
      const f = since('s8-flip');
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#1c1e3c" opacity={0.5} />
        {field(1300, 0.85, 0.5)}
        <Calendar x={500} y={1000} s={1.3} rot={-2} frame={frame} {...c} />
        {person(FARMER, 930, 1960, 2.4, move(f, 0.6, 'think', 'reach'), f > 0.6 ? 'worried' : 'thinking', -0.6, 4)}
        <Rain frame={frame} p={0.6} n={40} />
      </g>);
    }
    // ------------------------------------------------------------------ s8 overhead, one staked acre, the $70 sinks into the mud
    case 'acre-coins': {
      const k = since('s8-coins');
      const tip = clamp01((k - 0.2) / 0.6);
      const sink = clamp01((k - 0.6) / 1.2) * 120;
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill={MUD} />
        {Array.from({length: 24}, (_, i) => <ellipse key={i} cx={(i * 173) % 1080} cy={300 + (i * 97) % 1400} rx={60 + (i % 4) * 20} ry={18}
          fill="#9a6e4a" opacity={0.5} />)}
        {Array.from({length: 7}, (_, i) => <path key={`r${i}`} d={`M${80 + i * 150} 200 L${80 + i * 150} 1800`} stroke="#5a8a3a" strokeWidth={26}
          strokeLinecap="round" opacity={0.45} />)}
        {/* one staked acre, string between four stakes */}
        <path d="M220 420 L860 420 L860 1120 L220 1120 Z" fill="#8a5c3a" stroke="#fff1c4" strokeWidth={8} strokeDasharray="26 16" />
        {[[220, 420], [860, 420], [860, 1120], [220, 1120]].map(([x, y], i) => <g key={i}>
          <circle cx={x} cy={y} r={22} fill="#e8c48a" stroke={line('#e8c48a')} strokeWidth={6} />
          <circle cx={x - 6} cy={y - 6} r={7} fill="#fff6e4" />
        </g>)}
        <Word x={540} y={500} t="PER ACRE" size={56} c="#fff1c4" />
        <g clipPath="none"><Coins x={540} y={930} s={1.8} n={7} tip={tip} sink={sink} /></g>
        <ellipse cx={540} cy={960} rx={160 + sink} ry={40 + sink * 0.2} fill={MUD} opacity={clamp01(sink / 60)} />
        <g opacity={pop(k, 0.4)}><rect x={330} y={560} width={420} height={110} rx={55} fill="#2a2156" opacity={0.85} /></g>
        <Word x={540} y={640} t="about $70" size={90} c={AMBER} op={pop(k, 0.4)} />
        {person(FARMER, 960, 1640, 1.3, {pose: 'shrug'}, k > 0.6 ? 'worried' : 'thinking', -0.4, 4)}
        <Rain frame={frame} p={0.5} n={30} />
      </g>);
    }
    // ------------------------------------------------------------------ s9 the Coastal Bend map, 11 pins drop, the satellite passes
    case 'coastal-map': {
      const p = since('s9-pins');
      const pins: [number, number][] = [[300, 620], [420, 680], [540, 700], [380, 820], [620, 820], [500, 920], [700, 960], [600, 1080],
        [760, 1100], [450, 1060], [820, 1220]];
      return svg(<g>
        <rect x={0} y={0} width={1080} height={1920} fill="#7fc4ff" />
        {/* land, a coast curving south, bays and a barrier island */}
        <path d="M-40 300 L760 300 Q820 520 900 700 Q980 900 940 1140 Q900 1320 980 1500 L-40 1500 Z" fill="#e8c98a" stroke={line('#e8c98a')} strokeWidth={8} />
        <path d="M780 560 Q860 640 840 740 Q800 680 760 640 Z" fill="#7fc4ff" />
        <path d="M800 900 Q880 980 860 1080 Q820 1020 790 980 Z" fill="#7fc4ff" />
        <path d="M900 420 Q1010 700 1020 1000 Q1030 1260 1040 1480" stroke="#f3dfae" strokeWidth={22} strokeLinecap="round" fill="none" />
        <path d="M120 1300 Q400 900 760 600" stroke="#ffffff" strokeWidth={14} strokeDasharray="30 22" fill="none" opacity={0.8} />
        <Word x={600} y={500} t="COASTAL  BEND" size={56} c={INK} />
        <Word x={900} y={1640} t="GULF" size={54} c="#ffffff" />
        {pins.map(([x, y], i) => <MapPinV2 key={i} x={x} y={y} s={0.9} p={clamp01((p - i * 0.13) / 0.35)} color={i % 2 ? '#ff4d6d' : '#2f6fb8'} />)}
        <Satellite x={lerp(-100, 1180, clamp01(t / 3.2))} y={200} s={0.8} frame={frame} />
        <path d={`M${lerp(-100, 1180, clamp01(t / 3.2))} 240 L${lerp(-100, 1180, clamp01(t / 3.2)) - 160} 1300 L${lerp(-100, 1180, clamp01(t / 3.2)) + 160} 1300 Z`}
          fill={MINT} opacity={0.12} />
        {/* the team's pickup driving the coast road */}
        <g transform={`translate(${lerp(120, 760, clamp01(t / 3))} ${lerp(1300, 600, clamp01(t / 3))})`}><PickupV2 x={0} y={0} scale={0.12} frame={frame} speed={1} /></g>
        {person(SCI, 230, 1700, 1.5, {pose: 'hips'}, p > 0.6 ? 'excited' : 'happy', 0.5, 6)}
      </g>);
    }
    // ------------------------------------------------------------------ s9 another grower's tablet blooms a canopy heat map
    case 'heatmap-tablet': {
      const m = since('s9-map');
      return svg(<g>
        {field(1180, 0.8, 0.5)}
        <PickupV2 x={820} y={1500} scale={0.36} frame={frame} paint="#3f84c4" />
        <Glow x={640} y={1060} r={360} color="#7fe06a" opacity={0.3 * clamp01(m)} />
        {person(GROWER, 300, 1880, 2.2, {pose: 'point'}, m > 0.3 ? 'excited' : 'thinking', 0.5, 11)}
        <TabletV2 x={700} y={1080} scale={0.42} tilt={8}><HeatMap w={1000} h={700} p={clamp01(m / 1.2)} frame={frame} /></TabletV2>
      </g>);
    }
    // ------------------------------------------------------------------ s10 the farmer keeps the marker and stars June 18th, the drone beside
    case 'final-hand': {
      const c = cal();
      const k = since('s10-marker');
      const w = clamp01((k - 0.4) / 0.5);
      return svg(<g>
        {field(1100, 0.8, 0.5)}
        <Tailgate y={1060} frame={frame} />
        <Calendar x={640} y={960} s={0.82} rot={-2} frame={frame} {...c} />
        {drone(880, 520 + Math.sin(frame / 10) * 10, 0.75, w > 0.5 ? 'happy' : 'focused', -6, undefined, -0.5)}
        {person(FARMER, lerp(40, 97, ease(w)), lerp(1550, 1476, ease(w)), 1.6, {pose: 'point'}, w > 0.6 ? 'happy' : 'thinking', 0.6, 4)}
        <Marker x={lerp(40, 97, ease(w)) + 387 + 6} y={lerp(1550, 1476, ease(w)) - 523 - 30} s={1.0} rot={20} />
      </g>);
    }
    // ------------------------------------------------------------------ s10 pull back from the calendar to the cloud on the horizon
    case 'calendar-final': {
      const c = cal();
      const pull = ease(clamp01(t / 2.6));
      const cl = since('s10-cloud');
      return svg(<g>
        <StormWall x={lerp(1100, 200, clamp01(cl / 2.4))} y={560} w={1200} frame={frame} p={clamp01(cl)} />
        <Glow x={700} y={700} r={300} color="#d8ccff" opacity={cl > 0.3 && cl < 0.6 ? 0.5 : 0} />
        {field(1060, 0.8, 0.5)}
        <g transform={`translate(540 1150) scale(${lerp(1.7, 1, pull)}) translate(-540 -1150)`}>
          <Tailgate y={1080} frame={frame} />
          <Calendar x={420} y={990} s={0.8} rot={-2} frame={frame} {...c} />
          {person(FARMER, 1000, 1520, 1.7, {pose: 'hips'}, cl > 0.3 ? 'thinking' : 'happy', 0.8, 4)}
          {drone(200, 700, 0.7, cl > 0.3 ? 'surprised' : 'happy', 0, undefined, 0.8)}
        </g>
      </g>);
    }
    default: {
      return svg(<g>
        {field(1100)}
        {person(FARMER, 540, 1600, 2, {pose: 'stand'}, 'neutral', 0, 4)}
      </g>);
    }
  }
};

const LEAF_ROW = '#5f9e3a';
export {MINT_D, pop};
