import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {usePlace} from '../../../modern/PlaceStage';
import {actionWindows, type DirectedScene} from '../../../lib/direction';
import {entrance, followThrough, POP, SETTLE} from '../../../lib/motion';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {DEFAULT_ART, useArtV3} from '../../../look3/art';
import {FigureV3, SKIN_V3, HAIR_V3, figureHandsV3, personFromSpec, type FigureV3Props} from '../../../look3/FigureV3';
import {voiceFor} from '../../../look3/fonts';
import {clamp01, hash01, mix, rgba} from '../../../look3/paint';

/**
 * sample-v3-cotton (written December 2nd, 2026): THE LOOK V3 WORKED EXAMPLE. Not an edition.
 *
 * The first 25 seconds of the December 1st film (june-july-1201, runs/2026-12-01) told again in the
 * look v3 idiom, on the same narration and the same word clock, so the two can be compared frame for
 * frame. Its board is ./cotton-board.json. Every fact on screen is in runs/2026-12-01/claims.json:
 * a 200-acre South Texas cotton farm (c1), drones, more than 250,000 data points in a season (c2),
 * canopy cover, plant height and NDVI (c3), AI modeling (c4) building a crop digital twin (c16), the
 * 2024 call of harvest prep as early as June 18 (c5), and the farmer's "no way ... July" (c6).
 * The farmer and the county are not named (the claims' cautions), so the screen says South Texas.
 *
 * Tomorrow's run copies HOW this file works, never its drawings. Read it in this order.
 *
 * ------------------------------------------------------------------------------------------------
 * 1. ART DIRECTION FIRST: WHY THIS FILM LOOKS LIKE THIS (board.art)
 * ------------------------------------------------------------------------------------------------
 * The owner, December 2nd: the Texas films reuse "the same characters every single time", are "all
 * just kind of like this glass morphic coloring" and it "doesn't seem smart". So the art is chosen
 * from the STORY, before anything is drawn, and written into board.art:
 *
 *  WORLD    a dryland cotton field on the flat South Texas coast at first light in June. The story
 *           turns on a date in June, and June dawn on the coast is low, cool and hazy, the opposite
 *           of the Dec 1 film's noon candy sky.
 *  PALETTE  a field notebook: warm paper, an ink that is a very dark field green (not black), dark
 *           coastal clay for the ground and a cool blue grey shade. Only TWO colours are saturated,
 *           and each has one job (board.art.palette_jobs):
 *             accent  #c2482c  the model's call. Every drone reading, the twin's open bolls, the June 18 pin.
 *             accent2 #2e6670  the grower's July. The marker, the ring on the calendar.
 *           So a viewer reads the argument by colour alone: red is the model, teal is the grower.
 *           Ink on paper is 13:1 (lean.py art_problems wants 7:1 or more).
 *  PLATE    ledger. The labels are ruled strips from an agronomist's field book, which is where
 *           drone counts and dates are written down. A gin yard would take a tag, a county
 *           office a stamp, a hospital a blueprint. Pick the surface the story's facts live on.
 *  TYPE     slab. Zilla Slab reads like an extension bulletin or a field report.
 *  LIGHT    dawn, with the paper texture: a soft cool grade, no bloom.
 *  LEAD     the paper twin: the field drawn a second time on graph paper, one ink dot per drone
 *           reading, whose plants grow ahead of the real ones. It stands for the AgriLife digital twin.
 *           It is a real kind of object (a field plan), not a mascot, and it has no face.
 *  SIGNATURE  the real plant in the dirt beside its paper twin, the twin already open white, a red
 *           pin through June 18 (view 'twin-ahead').
 *
 * ------------------------------------------------------------------------------------------------
 * 2. THE DRAWING IDIOM OF LOOK V3 (every drawing in this file follows it)
 * ------------------------------------------------------------------------------------------------
 *  - FLAT CEL SHADING from the board's palette, read through useArtV3(). Every form gets exactly two
 *    flat fills: its lit colour, and that colour mixed toward palette.shade (`shd()` below). Light
 *    comes from SCREEN LEFT, so the shade side is the right side and the underside.
 *  - LINE WORK in palette.ink at a weight that falls off with distance (INK_W). Never black.
 *  - NO gradients, glass, blur, bokeh or glow. No frosted panels. A shadow is a flat shape in the
 *    shade colour. Motion is drawn (dashed rotor rims, speed ticks), never blurred.
 *  - NO FACE ON ANY MACHINE. The drone, its case, the tablet and the twin are plain real objects.
 *    The drone's camera is a rectangular gimbal hung off-centre, so nothing reads as two eyes. A
 *    PERSON reacts to the machine: that is where the emotion lives.
 *  - PEOPLE are FigureV3 cast as NEW role ids (personFromSpec), never the old roster. Hands and the
 *    props in them come from figureHandsV3 (or FigureV3's own `holding`), so a marker sits in the
 *    hand that holds it.
 *  - SIZE. The subject of a shot fills a third to two thirds of the frame height.
 *  - BANDS. Faces and drawn type stay out of the plate band (top left, x < 860, y 250 to 400), out of
 *    the hook band in the first 3.4 s (y 190 to about 520) and out of the caption bar at the bottom
 *    (about y 1240 to 1421, then the feed's reserve below; lib/safearea.ts).
 *  - MOTION with anticipation, overshoot and settle: lib/motion `entrance` and `followThrough`, and a
 *    pin that winds up before it drives in (`drive()`). Every value is a function of the clock.
 *  - OUTDOORS the stage (PlaceStage plus RegionStageV2) draws the county's region behind the shot.
 *    An exterior view draws only what STANDS in the place: here the cotton rows over the ground,
 *    starting just under the horizon so the region's sky and turbine line still show. A diagram is
 *    a WALL VIEW (board.wall_views): DailyFilmV3 puts it on the film's own paper instead.
 *  - LETTERING inside the drawing is set in the film's own type voice (voiceFor(art.type)).
 *
 * ------------------------------------------------------------------------------------------------
 * 3. THE MECHANISM (scene s3, "mechanism": true on the board)
 * ------------------------------------------------------------------------------------------------
 * The look v3 film shows HOW the AI does its job as a drawn cutaway, in plain words:
 *   what goes in    'mech-readings': drone passes over the rows drop red dots into three ledger
 *                   columns, the three things the drones measured (c3), while a tally runs to 250,000 (c2)
 *   what it builds  'mech-twin': the dots fly up and settle into the paper twin of the same rows (c4, c16)
 *   what comes out  'twin-ahead': the twin's plant grows ahead of the real one and a pin drives into
 *                   June 18 on the date rule under them (c5). The grower's July is bracketed in teal.
 *
 * Beats come from the board: `actionWindows` gives each visual event's window on the film clock, and
 * `since(id)` is seconds after it starts, so moving an event on the board moves the drawing with it.
 */

// ============================================================================================ cast
/**
 * THE CAST. New ids named by the person's role in THIS story. Both are illustrative (the credits say
 * so): the AgriLife release names the center director but not the field staff or the farmer.
 * Coastal Bend cotton country is majority Hispanic, and the grower is cast that way; the agronomist
 * is cast differently from the grower. Skin is a fill only. Every face is drawn from the same shape
 * language from the id (FaceSpec), so nothing about the line work follows the skin.
 * A mesh cap is real on a cotton grower at dawn; the agronomist wears no hat.
 */
const GROWER = personFromSpec('coastal-bend-grower', {
  skin: SKIN_V3[4], hair: 'short', hairColor: HAIR_V3[6], hat: 'mesh', hatColor: '#c9bfa6',
  top: 'snap', shirt: '#8fa3b8', pants: '#55524a', trim: '#d9cfb8',
  face: {facialHair: 'mustache', age: 'greyTemples', glasses: 'none'},
  body: {build: 'broad', posture: 'upright', height: 0.98},
});
const AGRONOMIST = personFromSpec('agrilife-agronomist', {
  skin: SKIN_V3[1], hair: 'bun', hairColor: HAIR_V3[1], hat: 'none',
  top: 'polo', shirt: '#6b3a40', pants: '#6b5b45', trim: '#e8e4da',
  face: {facialHair: 'none', glasses: 'round', age: 'none'},
  body: {build: 'slim', posture: 'upright', height: 0.96},
});

// ============================================================================================ paint
/** The film's colours and the two cel fills, read once per drawing from the v3 context. */
const usePaint = () => {
  const art = useArtV3() ?? DEFAULT_ART;
  const p = art.palette;
  /** the shade fill of any colour: the same colour turned toward the film's shade */
  const shd = (c: string, k = 0.42) => mix(c, p.shade, k);
  // World colours the palette does not name are MIXED INTO it, so they sit in this film's light:
  // June cotton leaf is a deep green, pulled toward the dawn shade and the clay.
  const leaf = mix(mix('#55703c', p.shade, 0.12), p.ground, 0.1);
  const clay = p.ground;
  const haze = mix(p.ground, p.paper, 0.45);   // far field, lighter by flat bands (no gradient)
  const voice = voiceFor(art.type);
  return {p, shd, leaf, clay, haze, voice, art};
};
type Paint = ReturnType<typeof usePaint>;

/** line weight by depth: 6 px in front, 2 px at the horizon */
const INK_W = (depth01: number) => 2 + 4 * depth01;

const svg = (children: React.ReactNode) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>{children}</svg>
);

/** where the stage put the horizon, in frame pixels (mirrors RegionStageV2), so the rows meet it */
const useHorizon = (fallback = 920) => {
  const place = usePlace();
  if (!place || place.mode !== 'exterior') return fallback;
  const {plate, zoom} = place;
  const cy = plate.camera.cy;
  return Math.round(cy - (2208 - 1920) / 2 + zoom * (plate.horizon_y - cy));
};

const ease = (u: number) => {const q = clamp01(u); return q * q * (3 - 2 * q);};
const lerp = (a: number, b: number, u: number) => a + (b - a) * u;

/**
 * A drive with ANTICIPATION and SETTLE: pulls back a little for `wind` seconds, travels past the mark
 * by about 8%, and settles. For a pin, a stamp, a marker tap. `s` is seconds since the beat.
 */
const drive = (s: number, wind = 0.16, travel = 0.22) => {
  if (s <= 0) return 0;
  if (s < wind) return -0.12 * Math.sin((s / wind) * Math.PI * 0.5);
  const q = (s - wind) / travel;
  if (q < 1) return -0.12 + 1.2 * (1 - Math.pow(1 - q, 3));
  return 1 + 0.08 * Math.exp(-(q - 1) * 3) * Math.cos((q - 1) * 5);
};

// ============================================================================================ the field
/**
 * THE COTTON ROWS, standing in the stage's place. Rows run from the horizon to the bottom of frame
 * toward one vanishing point. Each row is a flat canopy strip (leaf, with its screen-right edge in the
 * leaf's shade) over clay furrows, and the rows get single plants drawn with ink, smaller and thinner
 * lined toward the horizon. The far field is lighter in flat bands, which is how a cel painter does haze.
 */
const CottonRows: React.FC<{P: Paint; horizon: number; vx?: number; drift?: number; open?: number; rows?: number;
  lanes?: number[]}> = ({P, horizon: H, vx = 540, drift = 0, open = 0, rows = 13, lanes = []}) => {
  const {p, shd, leaf, clay, haze} = P;
  const bottom = 1960, span = bottom - H;
  // perspective: a row's x at depth t (0 horizon, 1 bottom) for a bottom position bx
  const xAt = (bx: number, t: number) => vx + (bx - vx) * t;
  const yAt = (t: number) => H + span * t;
  const spacing = 2600 / rows;
  const bxs = Array.from({length: rows + 2}, (_, i) => -760 + i * spacing - (drift % spacing));
  const band = (t0: number, t1: number, fill: string, k: string) => (
    <rect key={k} x={-60} y={yAt(t0)} width={1200} height={yAt(t1) - yAt(t0) + 1} fill={fill} />
  );
  // the plants on a row: denser and smaller toward the horizon. Positions are hashed, never random.
  const plants: {x: number; y: number; d: number; i: number}[] = [];
  bxs.forEach((bx, r) => {
    for (let k = 0; k < 16; k++) {
      const t = Math.pow((k + 0.5 + hash01(r * 31 + k) * 0.3) / 16, 1.7);
      if (t < 0.18) continue;
      plants.push({x: xAt(bx, t), y: yAt(t), d: t, i: r * 100 + k});
    }
  });
  plants.sort((a, b) => a.y - b.y);
  return (
    <g>
      {/* the ground in three flat bands: haze at the horizon, then clay */}
      {band(0, 0.07, haze, 'h0')}
      {band(0.07, 0.2, mix(clay, haze, 0.45), 'h1')}
      {band(0.2, 1.05, clay, 'h2')}
      {/* the canopy strips */}
      {bxs.map((bx, r) => {
        const w = spacing * 0.5;
        const a = xAt(bx - w / 2, 0.02), b = xAt(bx + w / 2, 0.02);
        const fill = mix(leaf, haze, 0.25);
        return (
          <g key={r}>
            <path d={`M${a} ${yAt(0.02)} L${b} ${yAt(0.02)} L${bx + w / 2} ${bottom} L${bx - w / 2} ${bottom} Z`} fill={fill} />
            {/* shade side: the screen-right edge of each strip */}
            <path d={`M${xAt(bx + w * 0.22, 0.02)} ${yAt(0.02)} L${b} ${yAt(0.02)} L${bx + w / 2} ${bottom} L${bx + w * 0.22} ${bottom} Z`}
              fill={shd(fill, 0.38)} />
          </g>
        );
      })}
      {/* a drone pass leaves a dotted line in the model's colour along the row it flew */}
      {lanes.map((u, i) => {
        const bx = bxs[Math.min(bxs.length - 1, 4 + i * 2)];
        const t1 = clamp01(u);
        return t1 > 0 ? (
          <path key={`lane${i}`} d={`M${xAt(bx, 1)} ${yAt(1)} L${xAt(bx, 1 - 0.97 * t1)} ${yAt(1 - 0.97 * t1)}`}
            stroke={p.accent} strokeWidth={13} strokeDasharray="5 26" strokeLinecap="round" fill="none" />
        ) : null;
      })}
      {/* single plants, back to front */}
      {plants.map(({x, y, d, i}) => <CottonPlant key={i} P={P} x={x} y={y} s={0.25 + d * 1.15} depth={d}
        open={open * (hash01(i) > 0.35 ? 1 : 0.4)} seed={i} />)}
    </g>
  );
};

/**
 * One cotton plant in June: a clump of three leaf lobes, lit on the left, shaded on the right, ink
 * outline thinning with depth, and two bolls. `open` under 0.5 is a closed green boll, over is white lint.
 */
/** where a plant's bolls sit, in plant units; the twin's ring in 'twin-ahead' finds the second one here */
const BOLLS = [[-24, -16], [18, -40], [-6, -58]];

const CottonPlant: React.FC<{P: Paint; x: number; y: number; s: number; depth: number; open?: number; seed: number;
  fill?: string; bollInk?: string}> = ({P, x, y, s, depth, open = 0, seed, fill, bollInk}) => {
  const {p, shd, leaf} = P;
  const lw = INK_W(depth) / Math.max(0.3, s);
  const f = fill ?? leaf;
  const lean = (hash01(seed + 3) - 0.5) * 10;
  const lobe = (cx: number, cy: number, r: number, k: number) => (
    <g key={k}>
      <circle cx={cx} cy={cy} r={r} fill={f} stroke={p.ink} strokeWidth={lw} />
      {/* the shade crescent on the right: one flat shape between two arcs */}
      <path d={`M${cx + r * 0.15} ${cy - r * 0.98} A${r} ${r} 0 0 1 ${cx + r * 0.15} ${cy + r * 0.98} A${r * 0.8} ${r} 0 0 0 ${cx + r * 0.15} ${cy - r * 0.98} Z`}
        fill={shd(f, 0.45)} />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s}) rotate(${lean})`}>
      <ellipse cx={6} cy={2} rx={34} ry={7} fill={rgba(p.shade, 0.35)} />
      <path d="M0 0 L0 -12" stroke={p.ink} strokeWidth={lw * 1.1} fill="none" />
      {/* a low, wide bush down to the dirt: five lobes, back ones first, never a lollipop tree */}
      {lobe(-27, -20, 17, 0)}
      {lobe(27, -22, 18, 1)}
      {lobe(-13, -40, 20, 2)}
      {lobe(15, -44, 20, 3)}
      {lobe(1, -60, 17, 4)}
      {BOLLS.map(([bx, by], k) => open > 0.5 ? (
        <g key={k} transform={`translate(${bx} ${by}) scale(${bollInk ? 1.35 : 1})`}>
          <circle cx={-4} cy={0} r={8} fill={p.paper} stroke={bollInk ?? p.ink} strokeWidth={lw * 0.8} />
          <circle cx={5} cy={-2} r={8} fill={p.paper} stroke={bollInk ?? p.ink} strokeWidth={lw * 0.8} />
          <circle cx={1} cy={6} r={7} fill={mix(p.paper, p.shade, 0.25)} stroke={bollInk ?? p.ink} strokeWidth={lw * 0.8} />
        </g>
      ) : (
        <ellipse key={k} cx={bx} cy={by} rx={7} ry={9} fill={mix(f, p.paper, 0.25)} stroke={p.ink} strokeWidth={lw * 0.8} />
      ))}
    </g>
  );
};

// ============================================================================================ objects
/**
 * THE DRONE, a plain survey quadcopter. No face: the camera is a rectangular gimbal hung off-centre,
 * and the only round things are the four rotors. Rotor motion is drawn (a light disc with a dashed
 * ink rim that turns), never blurred. `s` 1 is about 330 px across.
 */
const Drone: React.FC<{P: Paint; x: number; y: number; s?: number; tilt?: number; frame: number}> = ({
  P, x, y, s = 1, tilt = 0, frame,
}) => {
  const {p, shd} = P;
  const body = mix(p.paper, p.shade, 0.18);
  const arm = mix(p.ink, p.shade, 0.35);
  const lw = 5 / s;
  const rotor = (rx: number, ry: number, k: number) => (
    <g key={k} transform={`translate(${rx} ${ry})`}>
      <path d="M0 0 L0 -18" stroke={p.ink} strokeWidth={lw * 1.4} />
      <ellipse cx={0} cy={-20} rx={74} ry={14} fill={mix(p.paper, p.sky, 0.4)} stroke={p.ink} strokeWidth={lw * 0.8}
        strokeDasharray="18 12" strokeDashoffset={-frame * 9 * (k % 2 ? 1 : -1)} />
      <rect x={-9} y={-27} width={18} height={10} rx={3} fill={p.ink} />
    </g>
  );
  const shell = 'M-58 -16 L58 -16 L70 14 L-70 14 Z';
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${s})`}>
      {/* the far arms first, then the body, then the near arms: depth by order, not by gradient */}
      <path d="M-30 -6 L-120 -40 M30 -6 L120 -40" stroke={arm} strokeWidth={14} strokeLinecap="round" />
      {rotor(-120, -40, 0)}{rotor(120, -40, 1)}
      <path d={shell} fill={body} />
      <path d="M10 -16 L58 -16 L70 14 L18 14 Z" fill={shd(body)} />
      <path d={shell} fill="none" stroke={p.ink} strokeWidth={lw} strokeLinejoin="round" />
      <rect x={-34} y={-30} width={46} height={14} rx={3} fill={mix(p.ink, p.shade, 0.3)} />
      {/* the gimbal: a bracket and a boxy camera, hung toward screen right */}
      <path d="M18 14 L18 30 L44 30" stroke={p.ink} strokeWidth={lw} fill="none" />
      <rect x={30} y={26} width={40} height={30} rx={4} fill={mix(p.ink, p.shade, 0.25)} stroke={p.ink} strokeWidth={lw * 0.8} />
      <rect x={58} y={33} width={14} height={16} rx={2} fill={mix(p.shade, p.paper, 0.25)} />
      <path d="M-30 6 L-120 40 M30 6 L120 40" stroke={arm} strokeWidth={16} strokeLinecap="round" />
      {rotor(-120, 40, 2)}{rotor(120, 40, 3)}
      <path d="M-46 14 L-56 46 M46 14 L56 46 M-80 46 L-30 46 M30 46 L80 46" stroke={p.ink} strokeWidth={lw} strokeLinecap="round" />
    </g>
  );
};

/** The drone's hard case, open on the ground. Worn: a scuffed corner and a strip of tape on the lid. */
const DroneCase: React.FC<{P: Paint; x: number; y: number; s?: number}> = ({P, x, y, s = 1}) => {
  const {p, shd} = P;
  const shell = mix(p.ink, p.shade, 0.45);
  const foam = mix(p.shade, p.ink, 0.35);
  const base = 'M-180 -96 L180 -96 L180 0 L-180 0 Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={20} cy={6} rx={210} ry={18} fill={rgba(p.shade, 0.4)} />
      <path d="M-170 -96 L170 -96 L150 -196 L-150 -196 Z" fill={shell} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-140 -108 L140 -108 L124 -184 L-124 -184 Z" fill={foam} />
      <rect x={60} y={-150} width={56} height={14} fill={mix(p.paper, p.ground, 0.3)} transform="rotate(-4 88 -143)" />
      <path d={base} fill={shell} />
      <path d="M90 -96 L180 -96 L180 0 L90 0 Z" fill={shd(shell, 0.4)} />
      <path d={base} fill="none" stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-150 -90 L150 -90 L150 -70 L-150 -70 Z" fill={foam} />
      <path d="M-176 -30 q8 4 10 14" stroke={mix(p.paper, shell, 0.55)} strokeWidth={4} fill="none" strokeLinecap="round" />
      <rect x={-40} y={-56} width={80} height={16} rx={4} fill={p.ink} />
    </g>
  );
};

/**
 * THE FIELD TABLET, held up to camera: the screen IS the subject of the shot, so it is drawn big in
 * screen space, not as a figure-sized prop. Its bottom edge
 * sits at the origin (where the hands are). The screen shows the twin's rows and the call.
 */
const TabletFace: React.FC<{P: Paint; w: number; h: number; date: number}> = ({P, w, h, date}) => {
  const {p, shd, voice} = P;
  const bezel = mix(p.ink, p.shade, 0.2);
  const pad = 22;
  return (
    <g transform={`translate(${-w / 2} ${-h})`}>
      <rect x={12} y={14} width={w} height={h} rx={22} fill={rgba(p.shade, 0.45)} />
      <rect x={0} y={0} width={w} height={h} rx={22} fill={bezel} />
      <rect x={w * 0.72} y={0} width={w * 0.28} height={h} rx={22} fill={shd(bezel, 0.3)} />
      <rect x={0} y={0} width={w} height={h} rx={22} fill="none" stroke={p.ink} strokeWidth={6} />
      <rect x={pad} y={pad} width={w - pad * 2} height={h - pad * 2} rx={6} fill={p.paper} />
      {/* the twin's rows, small, in ink dots: what the model is reading */}
      {[0, 1, 2, 3].map((r) => <path key={r} d={`M${pad + 20} ${pad + 30 + r * 20} L${w - pad - 20} ${pad + 30 + r * 20}`}
        stroke={p.ink} strokeWidth={4} strokeDasharray="3 11" strokeLinecap="round" />)}
      <text x={pad + 20} y={h - pad - 76} fontFamily={voice.body} fontWeight={600} fontSize={26} fill={shd(p.ink, 0.2)}
        letterSpacing={2}>HARVEST PREP</text>
      <text x={pad + 18} y={h - pad - 18} fontFamily={voice.display} fontWeight={700} fontSize={74} fill={p.accent}
        opacity={clamp01(date * 2)}>JUNE 18</text>
    </g>
  );
};

/**
 * THE THROUGHLINE OBJECT: the grower's paper wall calendar, JUNE and JULY 2024 side by side. Its state
 * is props, so every scene draws the same calendar where the story has got to: `julyRing` the teal
 * ring the grower draws, `junePin` the model's red pin. `w` is its width in px.
 */
const Calendar: React.FC<{P: Paint; x: number; y: number; w?: number; tilt?: number; julyRing?: number; junePin?: number;
  tap?: number}> = ({P, x, y, w = 620, tilt = -2, julyRing = 0, junePin = 0, tap = 0}) => {
  const {p, shd, voice} = P;
  const k = w / 620;
  const page = (ox: number, name: string, first: number, days: number) => (
    <g transform={`translate(${ox} 0)`}>
      <text x={150} y={58} textAnchor="middle" fontFamily={voice.display} fontWeight={700} fontSize={44} fill={p.ink}
        letterSpacing={2}>{name}</text>
      {Array.from({length: days}, (_, i) => {
        const cell = i + first, cx = 26 + (cell % 7) * 41, cy = 102 + Math.floor(cell / 7) * 38;
        return <text key={i} x={cx} y={cy} textAnchor="middle" fontFamily={voice.body} fontWeight={600} fontSize={20}
          fill={mix(p.ink, p.paper, 0.15)}>{i + 1}</text>;
      })}
    </g>
  );
  // 2024: June 1 fell on a Saturday (cell 6), July 1 on a Monday (cell 1)
  const pinCell = 17 + 6, px = 6 + 26 + (pinCell % 7) * 41, py = 102 + Math.floor(pinCell / 7) * 38 - 7;
  const pinIn = drive(junePin);
  const sheet = 'M0 0 L620 0 L620 340 L0 340 Z';
  return (
    <g transform={`translate(${x} ${y}) rotate(${tilt}) scale(${k})`}>
      {/* the sheet: flat paper, its right page a step into shade, a flat drop shadow */}
      <rect x={14} y={16} width={620} height={340} fill={rgba(p.shade, 0.45)} />
      <path d={sheet} fill={p.paper} />
      <rect x={310} y={0} width={310} height={340} fill={mix(p.paper, p.shade, 0.08)} />
      <path d="M310 10 L310 330" stroke={p.ink} strokeWidth={3} />
      <path d={sheet} fill="none" stroke={p.ink} strokeWidth={5} />
      {page(6, 'JUNE', 6, 30)}
      {page(316, 'JULY', 1, 31)}
      {/* a binder clip at the top: it hangs from the tailgate */}
      <rect x={270} y={-26} width={80} height={36} rx={5} fill={mix(p.ink, p.shade, 0.3)} stroke={p.ink} strokeWidth={4} />
      <rect x={312} y={-24} width={36} height={32} rx={4} fill={shd(mix(p.ink, p.shade, 0.3), 0.3)} />
      {/* the grower's teal ring round JULY, drawn on as a marker stroke */}
      {julyRing > 0 && (
        <ellipse cx={466} cy={44} rx={104} ry={40} fill="none" stroke={p.accent2} strokeWidth={8 + 3 * tap}
          strokeLinecap="round" pathLength={100} strokeDasharray="100 100" strokeDashoffset={100 - 104 * clamp01(julyRing)}
          transform="rotate(-4 466 44)" />
      )}
      {/* the model's red pin through June 18: winds up, drives in, settles */}
      {junePin > 0 && (
        <g transform={`translate(${px} ${py})`}>
          <circle r={24} fill="none" stroke={p.accent} strokeWidth={5} opacity={clamp01(junePin * 3)} />
          <g transform={`translate(${(1 - pinIn) * 40} ${(1 - pinIn) * -70})`}>
            <path d="M0 0 L16 -30" stroke={p.ink} strokeWidth={4} />
            <circle cx={20} cy={-38} r={13} fill={p.accent} stroke={p.ink} strokeWidth={4} />
            <path d="M24 -38 a6 6 0 0 0 4 -8" stroke={shd(p.accent, 0.5)} strokeWidth={5} fill="none" />
          </g>
        </g>
      )}
    </g>
  );
};

/**
 * THE PICKUP, seen from behind. A white work truck, maintained but worn: a dent in the tailgate, a
 * rust drip under a corner, a bumper scuff.
 */
const Tailgate: React.FC<{P: Paint; x: number; y: number; s?: number}> = ({P, x, y, s = 1}) => {
  const {p, shd} = P;
  const white = mix(p.paper, p.sky, 0.35);
  const rust = mix('#9a5a34', p.ground, 0.3);
  const gate = 'M-370 -430 L360 -430 L366 -190 L-376 -190 Z';
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={40} cy={10} rx={430} ry={26} fill={rgba(p.shade, 0.45)} />
      <path d="M-280 -560 L250 -560 L230 -470 L-260 -470 Z" fill={shd(white, 0.25)} stroke={p.ink} strokeWidth={5} strokeLinejoin="round" />
      <path d="M-240 -545 L210 -545 L196 -482 L-226 -482 Z" fill={mix(p.ink, p.shade, 0.35)} />
      <path d="M-380 -470 L370 -470 L380 -160 L-390 -160 Z" fill={white} stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M150 -470 L370 -470 L380 -160 L150 -160 Z" fill={shd(white)} />
      <path d={gate} fill={white} />
      <path d="M150 -430 L360 -430 L366 -190 L150 -190 Z" fill={shd(white)} />
      <path d={gate} fill="none" stroke={p.ink} strokeWidth={6} strokeLinejoin="round" />
      <path d="M-40 -318 q30 14 64 2" stroke={mix(p.ink, white, 0.4)} strokeWidth={4} fill="none" />
      <path d="M-352 -200 l0 30 M-344 -200 l2 46" stroke={rust} strokeWidth={4} strokeLinecap="round" />
      <rect x={-390} y={-440} width={30} height={120} fill={mix(p.accent, p.ink, 0.25)} stroke={p.ink} strokeWidth={5} />
      <rect x={364} y={-440} width={30} height={120} fill={shd(mix(p.accent, p.ink, 0.25))} stroke={p.ink} strokeWidth={5} />
      <path d="M-410 -160 L410 -160 L400 -96 L-400 -96 Z" fill={mix(p.ink, p.shade, 0.4)} stroke={p.ink} strokeWidth={5} />
      <path d="M200 -150 l60 0" stroke={mix(p.paper, p.shade, 0.5)} strokeWidth={4} />
      <rect x={-360} y={-96} width={130} height={96} rx={18} fill={p.ink} />
      <rect x={220} y={-96} width={130} height={96} rx={18} fill={p.ink} />
    </g>
  );
};

/** a flat contact shadow: one ellipse in the film's shade, never blurred */
const Shadow: React.FC<{P: Paint; x: number; y: number; w: number}> = ({P, x, y, w}) => (
  <ellipse cx={x + w * 0.08} cy={y + 4} rx={w / 2} ry={w * 0.09} fill={rgba(P.p.shade, 0.42)} />
);

/** speed ticks under a climbing thing: drawn motion, not blur */
const Ticks: React.FC<{P: Paint; x: number; y: number; on: number}> = ({P, x, y, on}) => (
  <g opacity={on}>
    {[-60, 0, 60].map((dx, i) => (
      <path key={i} d={`M${x + dx} ${y + i * 10} l0 ${70 - i * 12}`} stroke={P.p.ink} strokeWidth={5} strokeLinecap="round" />
    ))}
  </g>
);

// ============================================================================================ the cutaway
/** graph paper: the ground the paper twin is drawn on. Flat lines, every fifth a little heavier. */
const GraphPaper: React.FC<{P: Paint; x: number; y: number; w: number; h: number; step?: number}> = ({P, x, y, w, h, step = 30}) => {
  const {p} = P;
  const line = mix(p.accent2, p.paper, 0.72);
  return (
    <g>
      <rect x={x + 14} y={y + 16} width={w} height={h} fill={rgba(p.shade, 0.35)} />
      <rect x={x} y={y} width={w} height={h} fill={mix(p.paper, '#ffffff', 0.35)} />
      {Array.from({length: Math.floor(w / step) + 1}, (_, i) => <path key={`v${i}`} d={`M${x + i * step} ${y} L${x + i * step} ${y + h}`}
        stroke={line} strokeWidth={i % 5 ? 1.2 : 2.4} />)}
      {Array.from({length: Math.floor(h / step) + 1}, (_, i) => <path key={`h${i}`} d={`M${x} ${y + i * step} L${x + w} ${y + i * step}`}
        stroke={line} strokeWidth={i % 5 ? 1.2 : 2.4} />)}
      <rect x={x} y={y} width={w} height={h} fill="none" stroke={p.ink} strokeWidth={4} />
    </g>
  );
};

/** the tally, set in the film's display face */
const Tally: React.FC<{P: Paint; x: number; y: number; n: number; size?: number}> = ({P, x, y, n, size = 120}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={P.voice.display} fontWeight={700} fontSize={size} fill={P.p.ink}
    letterSpacing={-1}>{Math.round(n).toLocaleString('en-US')}</text>
);

// ============================================================================================ the film
export const CottonTwinV3: React.FC<FilmRenderProps> = ({board, shot, time_s, shot_s}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const P = usePaint();
  const {p, shd, voice} = P;
  const horizon = useHorizon();
  const W = actionWindows(board.scenes as DirectedScene[]);
  /** seconds since a board event started, very negative before it */
  const since = (id: string) => (W[id] ? time_s - W[id].start : -1e9);
  /** an event's frame, for lib/motion's springs */
  const at = (id: string, ds = 0) => (W[id] ? Math.round((W[id].start + ds) * fps) : 1e9);
  /** a pose change that MOVES: arms travel from the old pose over 0.35 s, with FigureV3's own overshoot */
  const beat = (s: number, before: FigurePose, after: FigurePose) =>
    s < 0 ? {pose: before} : {pose: after, fromPose: before, poseBlend: clamp01(s / 0.35)};
  const person = (who: Partial<FigureV3Props>, x: number, y: number, scale: number, pose: object, emotion: FigureEmotion,
    turn: number, extra: Partial<FigureV3Props> = {}) => (
    <g>
      <Shadow P={P} x={x} y={y} w={200 * scale} />
      <FigureV3 frame={frame} x={x} y={y} scale={scale} {...who} {...pose} emotion={emotion} turn={turn} {...extra} />
    </g>
  );

  // THE THROUGHLINE, where the story has got to: the ring and the pin follow the board's events
  const julyRing = clamp01(since('s1-july') / 1.2);
  const junePin = Math.max(0, since('s4-date'));

  switch (shot.view) {
    // ------------------------------------------------------------------ s1-a: the model said June
    // The thumbnail. The agronomist holds the tablet up to us, its bottom edge in both hands, the
    // model's call on it in red. The face sits below the hook band (it ends near y 540 here) and the
    // screen sits between the face and the caption bar. The hands come from figureHandsV3('hold').
    case 'june-tablet': {
      const lift = entrance(frame, fps, at('s1-june', 0.1), {preset: SETTLE});
      // the call is already on the screen at frame zero: the first frame is the thumbnail
      const date = 1;
      const ax = 730, ay = 1720, as = 1.95, turn = -0.3;
      const h = figureHandsV3('hold', {body: AGRONOMIST.body, face: AGRONOMIST.face, turn, dir: -1});
      const hx = ax + ((h.l.x + h.r.x) / 2) * as, hy = ay + ((h.l.y + h.r.y) / 2) * as;
      return svg(
        <g>
          <CottonRows P={P} horizon={horizon} drift={shot_s * 12} />
          {person(AGRONOMIST, ax, ay, as, {pose: 'hold'}, date > 0.5 ? 'proud' : 'neutral', turn)}
          <g transform={`translate(${hx - 90} ${hy + (1 - lift.scale) * 60}) rotate(-4)`}>
            <TabletFace P={P} w={430} h={300} date={date} />
          </g>
        </g>,
      );
    }
    // ------------------------------------------------------------------ s1-b: the farmer said July
    case 'july-tailgate': {
      const s = since('s1-july');
      // the marker hand: the grower faces screen left (dir -1); the hand comes from figureHandsV3
      const gx = 860, gy = 1800, gs = 2.0, turn = -0.55;
      const pose: FigurePose = s > 0 && s < 1.9 ? 'point' : 'stand';
      const hand = figureHandsV3('point', {body: GROWER.body, face: GROWER.face, turn, dir: -1}).r;
      return svg(
        <g>
          <CottonRows P={P} horizon={horizon} drift={shot_s * 10} />
          <Tailgate P={P} x={360} y={1590} s={1.05} />
          <Calendar P={P} x={22} y={890} w={560} julyRing={julyRing} />
          {person(GROWER, gx, gy, gs, beat(s, 'stand', pose), s > 1.6 ? 'smug' : 'determined', turn)}
          {pose === 'point' && (
            <g transform={`translate(${gx + hand.x * gs} ${gy + hand.y * gs}) rotate(-30)`}>
              <rect x={-60} y={-9} width={70} height={18} rx={6} fill={p.accent2} stroke={p.ink} strokeWidth={4} />
              <rect x={-78} y={-6} width={20} height={12} rx={3} fill={p.ink} />
            </g>
          )}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-a: the team flies drones
    case 'drone-launch': {
      const s = since('s2-launch');
      // the drone dips (anticipation), springs up, then climbs out of frame; it sways as it settles
      const dip = s > 0 && s < 0.25 ? Math.sin((s / 0.25) * Math.PI) * 16 : 0;
      const climb = s < 0.25 ? 0 : 1 - Math.pow(1 - clamp01((s - 0.25) / 1.6), 3);
      const sway = followThrough(frame, fps, at('s2-launch', 0.3), {amp: 7});
      const dy = 1470 + dip - climb * 1050;
      return svg(
        <g>
          <CottonRows P={P} horizon={horizon} drift={shot_s * 14} />
          {/* the grower in the back, arms crossed: not sold yet */}
          {person(GROWER, 170, 1330, 1.05, {pose: 'crossed'}, 'smug', 0.5)}
          <DroneCase P={P} x={640} y={1660} s={1.2} />
          <Shadow P={P} x={650} y={1640} w={260 * (1 - climb * 0.7)} />
          <Drone P={P} x={650} y={dy} s={1.15 - climb * 0.25} tilt={sway} frame={frame} />
          <Ticks P={P} x={650} y={dy + 90} on={climb > 0.05 && climb < 0.9 ? 1 : 0} />
          {person(AGRONOMIST, 300, 1840, 1.9, beat(s - 0.1, 'hold', 'raise'), s > 0.3 ? 'excited' : 'thinking', 0.45)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s2-b: lane after lane
    case 'drone-passes': {
      const s = since('s2-passes');
      // three passes, each 0.9 s, flying away up a row; each leaves its dotted line on the row
      const pass = Math.max(0, s) / 0.9;
      const lanes = [0, 1, 2].map((i) => clamp01(pass - i));
      const i = Math.min(2, Math.floor(pass));
      const u = clamp01(pass - i);
      return svg(
        <g>
          <CottonRows P={P} horizon={horizon} vx={560} lanes={lanes} />
          <Drone P={P} x={lerp(300 + i * 170, 400 + i * 120, ease(u))} y={lerp(940, 700, ease(u))} s={1.35 - 0.45 * u}
            tilt={-8} frame={frame} />
          {/* the grower watches from the field edge, close in the corner */}
          {person(GROWER, 860, 2010, 2.1, {pose: 'hips'}, s > 1.2 ? 'thinking' : 'smug', -0.6)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-a: MECHANISM, what goes in
    // A wall view: the cutaway sits on the film's paper. Top: the tally. Then the rows seen from
    // above, the drone flying passes. Each pass drops red dots down into three ledger columns, one
    // per measurement the drones took (c3). Plain words, no jargon panel.
    case 'mech-readings': {
      const s = Math.max(0, since('s3-points'));
      const run = clamp01(s / 3.2);
      const tally = 250000 * (1 - Math.pow(1 - run, 2.2));
      const top = 560, stripH = 230;
      const passes = 4;
      const pk = Math.min(passes - 1, Math.floor(run * passes));
      const pu = run >= 1 ? 1 : run * passes - pk;
      const droneX = pk % 2 ? lerp(980, 100, pu) : lerp(100, 980, pu);
      const droneY = top + 40 + pk * 50;
      const cols = ['CANOPY COVER', 'PLANT HEIGHT', 'NDVI'];
      const colX = [70, 410, 750], colW = 260, colTop = 880, colH = 330;
      const filled = Math.floor(run * 60);
      return svg(
        <g>
          <Tally P={P} x={540} y={500} n={tally} size={118} />
          <text x={540} y={540} textAnchor="middle" fontFamily={voice.body} fontWeight={600} fontSize={30} fill={shd(p.ink, 0.2)}
            letterSpacing={3}>READINGS IN ONE SEASON</text>
          {/* the rows from above: canopy dashes in leaf green on clay */}
          <rect x={60} y={top} width={960} height={stripH} fill={P.clay} stroke={p.ink} strokeWidth={5} />
          {Array.from({length: 7}, (_, r) => (
            <path key={r} d={`M70 ${top + 22 + r * 31} L1010 ${top + 22 + r * 31}`} stroke={P.leaf} strokeWidth={18}
              strokeDasharray="22 8" />
          ))}
          {/* the passes flown so far */}
          {Array.from({length: pk + 1}, (_, k) => {
            const y = top + 40 + k * 50;
            const done = k < pk ? 1 : pu;
            const x0 = k % 2 ? 980 : 100, x1 = lerp(x0, k % 2 ? 100 : 980, done);
            return <path key={k} d={`M${x0} ${y} L${x1} ${y}`} stroke={p.accent} strokeWidth={6} strokeDasharray="3 16"
              strokeLinecap="round" />;
          })}
          {/* the drone from above, small: plain, no face */}
          <g transform={`translate(${droneX} ${droneY}) scale(0.42)`}>
            {[[-90, -60], [90, -60], [-90, 60], [90, 60]].map(([rx, ry], k) => (
              <g key={k}>
                <path d={`M0 0 L${rx} ${ry}`} stroke={p.ink} strokeWidth={12} />
                <circle cx={rx} cy={ry} r={46} fill={mix(p.paper, p.sky, 0.4)} stroke={p.ink} strokeWidth={5} strokeDasharray="14 10"
                  strokeDashoffset={-frame * 8} />
              </g>
            ))}
            <rect x={-44} y={-30} width={88} height={60} rx={8} fill={mix(p.paper, p.shade, 0.2)} stroke={p.ink} strokeWidth={6} />
          </g>
          {/* falling readings: from the pass line down into the three columns */}
          {Array.from({length: 18}, (_, k) => {
            const born = (k / 18) * 3.0;
            const age = s - born;
            if (age < 0 || age > 0.7) return null;
            const fromX = 100 + hash01(k * 7) * 880, col = k % 3;
            const toX = colX[col] + colW / 2 + (hash01(k * 3) - 0.5) * 120;
            const q = ease(age / 0.7);
            return <circle key={k} cx={lerp(fromX, toX, q)} cy={lerp(top + stripH, colTop + 70, q)} r={9} fill={p.accent}
              stroke={p.ink} strokeWidth={2.5} />;
          })}
          {/* the three ledger columns: what the drones measured */}
          {cols.map((name, c) => (
            <g key={name}>
              <rect x={colX[c] + 10} y={colTop + 12} width={colW} height={colH} fill={rgba(p.shade, 0.35)} />
              <rect x={colX[c]} y={colTop} width={colW} height={colH} fill={mix(p.paper, '#ffffff', 0.4)} stroke={p.ink} strokeWidth={5} />
              <rect x={colX[c]} y={colTop} width={colW} height={58} fill={p.ink} />
              <text x={colX[c] + colW / 2} y={colTop + 40} textAnchor="middle" fontFamily={voice.display} fontWeight={700}
                fontSize={name.length > 8 ? 30 : 34} fill={p.paper} letterSpacing={1}>{name}</text>
              <path d={`M${colX[c] + 26} ${colTop + 58} L${colX[c] + 26} ${colTop + colH}`} stroke={p.accent} strokeWidth={2} />
              {Array.from({length: Math.min(25, Math.floor(filled / 3) + (c < filled % 3 ? 1 : 0))}, (_, d) => (
                <circle key={d} cx={colX[c] + 56 + (d % 5) * 42} cy={colTop + colH - 28 - Math.floor(d / 5) * 44} r={13}
                  fill={p.accent} stroke={p.ink} strokeWidth={2.5} />
              ))}
            </g>
          ))}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s3-b: MECHANISM, the twin is built
    case 'mech-twin': {
      const s = Math.max(0, since('s3-twin'));
      const build = clamp01(s / 2.0);
      const gx = 90, gy = 440, gw = 900, gh = 480;
      // twelve plants in three rows on the graph paper; each one draws in as its dots arrive
      const plants = Array.from({length: 12}, (_, k) => ({x: gx + 110 + (k % 4) * 225, y: gy + 190 + Math.floor(k / 4) * 130, k}));
      return svg(
        <g>
          <GraphPaper P={P} x={gx} y={gy} w={gw} h={gh} />
          <text x={gx + 24} y={gy + 50} fontFamily={voice.display} fontWeight={700} fontSize={36} fill={p.ink}>
            THE TWIN: THE SAME ROWS, ON PAPER</text>
          {plants.map(({x, y, k}) => {
            const born = (k / 12) * 1.2;
            const u = clamp01((s - born) / 0.6);
            return (
              <g key={k}>
                {u < 1 && Array.from({length: 3}, (_, d) => {
                  const q = ease(clamp01(u * 1.4 - d * 0.12));
                  return <circle key={d} cx={lerp(x + (d - 1) * 140, x + (d - 1) * 10, q)} cy={lerp(1200, y - 40, q)} r={9}
                    fill={p.accent} stroke={p.ink} strokeWidth={2.5} />;
                })}
                <g opacity={clamp01((u - 0.6) / 0.4)}>
                  <CottonPlant P={P} x={x} y={y} s={1.05} depth={0.7} seed={k} fill={mix(p.paper, p.accent2, 0.16)} />
                </g>
              </g>
            );
          })}
          {/* the agronomist looks up at it from the bottom right, face above the caption bar */}
          {person(AGRONOMIST, 840, 1960, 1.85, beat(s - 0.8, 'stand', 'think'), build > 0.6 ? 'thinking' : 'neutral', -0.5)}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s4: the signature shot, what comes out
    // The real plant (in the dirt, flat green) beside the paper twin (ink on graph paper). The twin
    // grows ahead and opens first. Under them, the date rule: June to July, and the model's pin
    // drives into June 18. The grower's usual July is bracketed in teal. The answer is a DATE.
    case 'twin-ahead': {
      const grow = clamp01(since('s4-ahead') / 2.2);
      const twinOpen = clamp01((since('s4-ahead') - 1.2) / 0.6);
      const pinS = since('s4-date');
      const pin = drive(pinS);
      const ruleY = 1110, x0 = 110, x1 = 970;
      // the rule spans June 1 to July 31 (61 days); June 18 is day 17
      const dayX = (d: number) => x0 + (x1 - x0) * (d / 60);
      const markerX = dayX(lerp(0, 17, ease(clamp01(since('s4-ahead') / 2.6))));
      const ring = entrance(frame, fps, at('s4-ahead', 1.2), {preset: POP});
      // the twin is drawn in ink over a pale wash of the graph paper's own teal, so its white lint reads
      const twinLeaf = mix(p.paper, p.accent2, 0.16);
      return svg(
        <g>
          {/* left: the real field, a slab of clay with one plant, still green */}
          <rect x={90} y={470} width={420} height={560} fill={p.sky} />
          <rect x={90} y={860} width={420} height={170} fill={P.clay} />
          <rect x={360} y={860} width={150} height={170} fill={shd(P.clay)} />
          <rect x={90} y={470} width={420} height={560} fill="none" stroke={p.ink} strokeWidth={5} />
          <CottonPlant P={P} x={300} y={880} s={2.3 + 0.2 * grow} depth={1} seed={4} open={0} />
          <text x={110} y={516} fontFamily={voice.display} fontWeight={700} fontSize={34} fill={p.ink}>THE FIELD</text>
          {/* right: the twin, on graph paper, ahead of it */}
          <GraphPaper P={P} x={570} y={470} w={420} h={560} />
          <text x={590} y={516} fontFamily={voice.display} fontWeight={700} fontSize={34} fill={p.ink}>THE TWIN</text>
          <CottonPlant P={P} x={780} y={880} s={2.3 + 0.7 * grow} depth={1} seed={4} open={twinOpen > 0.5 ? 1 : 0}
            fill={twinLeaf} bollInk={p.accent} />
          {twinOpen > 0 && <circle cx={780 + BOLLS[1][0] * (2.3 + 0.7 * grow)} cy={880 + BOLLS[1][1] * (2.3 + 0.7 * grow)} r={48 * ring.scale}
            fill="none" stroke={p.accent} strokeWidth={6} />}
          {/* the date rule */}
          <path d={`M${x0} ${ruleY} L${x1} ${ruleY}`} stroke={p.ink} strokeWidth={6} />
          {Array.from({length: 61}, (_, d) => <path key={d} d={`M${dayX(d)} ${ruleY} l0 ${d === 0 || d === 30 ? 34 : d % 7 === 0 ? 20 : 10}`}
            stroke={p.ink} strokeWidth={d === 0 || d === 30 ? 5 : 2.5} />)}
          <text x={dayX(0)} y={ruleY + 74} fontFamily={voice.display} fontWeight={700} fontSize={36} fill={p.ink}>JUNE</text>
          <text x={dayX(30)} y={ruleY + 74} fontFamily={voice.display} fontWeight={700} fontSize={36} fill={p.ink}>JULY</text>
          {/* the grower's July, bracketed in teal */}
          <path d={`M${dayX(30)} ${ruleY - 22} L${dayX(30)} ${ruleY - 40} L${dayX(60)} ${ruleY - 40} L${dayX(60)} ${ruleY - 22}`}
            stroke={p.accent2} strokeWidth={7} fill="none" />
          {/* the model's marker runs along June and the pin drives into the 18th */}
          <path d={`M${markerX} ${ruleY - 6} l-14 -24 l28 0 Z`} fill={p.accent} stroke={p.ink} strokeWidth={3} />
          {pinS > 0 && (
            <g transform={`translate(${dayX(17)} ${ruleY - 10 - (1 - pin) * 120})`}>
              <path d="M0 0 L0 -70" stroke={p.ink} strokeWidth={5} />
              <circle cx={0} cy={-84} r={22} fill={p.accent} stroke={p.ink} strokeWidth={5} />
              <path d="M8 -90 a9 9 0 0 0 6 -9" stroke={shd(p.accent, 0.5)} strokeWidth={6} fill="none" />
            </g>
          )}
          {pinS > 0.3 && <text x={dayX(17) + 30} y={ruleY - 26} textAnchor="start" fontFamily={voice.display} fontWeight={700}
            fontSize={40} fill={p.accent} opacity={clamp01((pinS - 0.3) / 0.2)}>18</text>}
        </g>,
      );
    }
    // ------------------------------------------------------------------ s5: no way, July as usual
    case 'no-way':
    default: {
      const no = since('s5-no');
      const tap = since('s5-july');
      // a head shake: three swings of the turn that die away, then still
      const shake = no > 0 && no < 1.1 ? Math.sin(no * Math.PI * 5) * 0.3 * (1 - no / 1.1) : 0;
      const tapKick = tap > 0 && tap < 0.9 ? Math.max(0, Math.sin(tap * Math.PI * 4)) : 0;
      // The same calendar as s1-b, now with the model's pin in it, and the grower's answer. PUT THE PROP
      // WHERE THE HAND WILL BE: the calendar is placed from figureHandsV3, so the pointing finger lands
      // on the left edge of the teal JULY ring, not on the model's June 18.
      const gx = 880, gy = 1960, gs = 2.3, turn = -0.4, cw = 600, k = cw / 620;
      const hand = figureHandsV3('point', {body: GROWER.body, face: GROWER.face, turn, dir: -1}).r;
      const cx = gx + hand.x * gs - 372 * k, cy = gy + hand.y * gs - 50 * k;
      return svg(
        <g>
          <CottonRows P={P} horizon={horizon} drift={shot_s * 8} />
          <Calendar P={P} x={cx} y={cy} w={cw} tilt={-2} julyRing={julyRing} junePin={junePin} tap={tapKick} />
          {person(GROWER, gx, gy, gs, tap > 0 ? beat(tap, 'crossed', 'point') : beat(no, 'stand', 'crossed'),
            tap > 0 ? 'determined' : 'smug', turn + shake)}
        </g>,
      );
    }
  }
};
