import React from 'react';
import {useCurrentFrame} from 'remotion';
import {FONT} from '../../../lib/type';
import type {FilmRenderProps} from '../../../modern/types';
import type {FigureEmotion, FigurePose} from '../../../look/Figure';
import {CAST_V2} from '../../../look/Figure';
import {ArtV3Provider, type ArtV3} from '../../../look3/art';
import {FigureV3, castV3} from '../../../look3/FigureV3';

/**
 * look-v3-cast (written December 2nd, 2026): the reference sheet for the look v3 person rig
 * (look3/FigureV3.tsx). It provides its own muted art direction, so it renders on any board.
 *
 *  0 to 5 s   the 18 v2 roster ids and 6 invented people, full figure, varied poses, emotions, turns
 *  5 to 10 s  head and shoulders of 15 of them, one emotion each, to judge the faces
 *  10 s on    one invented person through the turn from profile to front to profile, and every pose
 *
 * Not an edition.
 */
const ART: ArtV3 = {
  world: 'a reference sheet on drafting paper',
  palette: {paper: '#ece6d6', ink: '#2a2622', accent: '#b5553a', accent2: '#3c6e71', shade: '#5a5870', sky: '#d5dde0',
    ground: '#cdbb94'},
  plate: 'tag', type: 'grotesk', light: 'overcast', texture: 'paper',
  lead: {name: 'none', is: 'a reference sheet', stands_for: 'nothing'},
};

const INVENTED = ['maria-ochoa-ag-scientist', 'ercot-control-room-lead', 'reeves-county-commissioner', 'houston-ed-physician',
  'san-antonio-teacher', 'abilene-datacenter-lead'];
const PEOPLE = [...Object.keys(CAST_V2), ...INVENTED];
const POSES: FigurePose[] = ['stand', 'point', 'think', 'crossed', 'hips', 'wave', 'hold', 'shrug', 'reach', 'raise', 'cheer', 'panic'];
const EMOTIONS: FigureEmotion[] = ['neutral', 'happy', 'thinking', 'worried', 'proud', 'determined', 'smug', 'surprised', 'excited',
  'angry'];
const TURNS = [-1, -0.6, -0.25, 0.3, 0.7, 1];

const Label: React.FC<{t: string; x: number; y: number; size?: number}> = ({t, x, y, size = 19}) => (
  <text x={x} y={y} textAnchor="middle" fontFamily={FONT.mono} fontWeight={600} fontSize={size} fill={ART.palette.ink}>{t}</text>
);

export const CastGalleryV3: React.FC<FilmRenderProps> = ({time_s}) => {
  const frame = useCurrentFrame();
  const pal = ART.palette;
  const bg = <rect x={0} y={0} width={1080} height={1920} fill={pal.paper} />;
  let body: React.ReactNode;

  if (time_s < 5) {
    // 24 people, 4 across and 6 down
    body = PEOPLE.map((id, i) => {
      const col = i % 4, row = Math.floor(i / 4);
      const cx = 135 + col * 270, fy = 380 + row * 300;
      return (
        <g key={id}>
          <line x1={cx - 110} x2={cx + 110} y1={fy + 4} y2={fy + 4} stroke={pal.ground} strokeWidth={3} />
          <FigureV3 frame={frame} {...castV3(id)} x={cx} y={fy} scale={0.44} pose={POSES[i % POSES.length]}
            emotion={EMOTIONS[(i * 3) % EMOTIONS.length]} turn={TURNS[i % TURNS.length]} />
          <Label t={id.length > 22 ? id.slice(0, 22) : id} x={cx} y={fy + 30} size={15} />
        </g>
      );
    });
  } else if (time_s < 10) {
    // head and shoulders, 3 across and 5 down, each clipped to its cell
    const ids = PEOPLE.filter((_, i) => i % 8 !== 7).slice(0, 15);
    body = ids.map((id, i) => {
      const col = i % 3, row = Math.floor(i / 3);
      const x0 = 30 + col * 345, y0 = 150 + row * 340;
      const sc = 1.25;
      return (
        <g key={id}>
          <clipPath id={`cell3-${i}`}><rect x={x0} y={y0} width={330} height={300} rx={6} /></clipPath>
          <rect x={x0} y={y0} width={330} height={300} rx={6} fill={pal.sky} opacity={0.5} />
          <g clipPath={`url(#cell3-${i})`}>
            <FigureV3 frame={frame} {...castV3(id)} x={x0 + 165} y={y0 + 30 + 560 * sc} scale={sc}
              emotion={EMOTIONS[i % EMOTIONS.length]} turn={i % 2 ? -0.2 : 0.2} pose="stand" />
          </g>
          <Label t={`${id.slice(0, 20)} / ${EMOTIONS[i % EMOTIONS.length]}`} x={x0 + 165} y={y0 + 326} size={15} />
        </g>
      );
    });
  } else {
    const who = castV3('maria-ochoa-ag-scientist', {face: {facialHair: 'none'}});
    body = <>
      {TURNS.concat([0]).map((tu, i) => {
        const front = i === TURNS.length;
        const cx = front ? 540 : 100 + i * 176;
        const fy = front ? 760 : 470;
        return <g key={`t${i}`}>
          <FigureV3 frame={frame} {...who} x={cx} y={fy} scale={front ? 0.5 : 0.42} turn={tu}
            body={{...who.body, view: front ? 'front' : 'auto'}} emotion="neutral" />
          <Label t={front ? 'front (asked for)' : `turn ${tu}`} x={cx} y={fy + 28} size={15} />
        </g>;
      })}
      {POSES.map((pose, i) => {
        const cx = 135 + (i % 4) * 270, fy = 1100 + Math.floor(i / 4) * 290;
        return <g key={pose}>
          <FigureV3 frame={frame} {...castV3(INVENTED[(i % 5) + 1])} x={cx} y={fy} scale={0.42} pose={pose} turn={i % 2 ? 0.4 : -0.4}
            emotion={EMOTIONS[i % EMOTIONS.length]} />
          <Label t={pose} x={cx} y={fy + 28} size={16} />
        </g>;
      })}
    </>;
  }

  return (
    <ArtV3Provider art={ART}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
        {bg}
        <Label t="LOOK V3 CAST" x={540} y={80} size={30} />
        {body}
      </svg>
    </ArtV3Provider>
  );
};
