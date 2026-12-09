import React from 'react';
import type {Word} from './perform';
import {type StageSpec, StageShot} from './StageShot';

/**
 * THE STAGE CUTTER (December 9th, 2026). Picks the stage shot on screen and makes the joins between
 * shots come out of the picture, never a whip blur over an empty frame:
 *  - `cut` (the default): a hard cut. The planner puts it on the action, mid-gesture, so the move
 *    carries the eye across the join.
 *  - `wipe`: something passes close to the lens (a dark, soft, out-of-focus body) and the picture
 *    changes behind it, the cut hidden in the wipe. It enters from the side the action moves toward.
 *  - `focus`: the lens racks off the outgoing subject into soft blur and the next shot racks in.
 *  - `dip`: a short fade through the room's own dark, for a jump in time or place.
 * The transition is named on the INCOMING shot (`transition_in`); its length is about 0.4 s around the cut.
 */
const TRANSITION_S = 0.4;

const ease = (u: number) => u * u * (3 - 2 * u);

export const stageShotAt = (shots: StageSpec[], t: number): number => {
  let k = 0;
  for (let i = 0; i < shots.length; i++) if (t >= shots[i].t0 - 1e-6) k = i;
  return k;
};

export const StageFilm: React.FC<{shots: StageSpec[]; time_s: number; words: Word[]; env?: number[]; accents?: number[]}> = (
  {shots, time_s, words, env, accents}) => {
  const k = stageShotAt(shots, time_s);
  // the voice's loudness and its stressed words are the film's, carried once on the board
  const shot = React.useMemo((): StageSpec | undefined => shots[k] && {...shots[k], env: shots[k].env ?? env,
    env_t0: shots[k].env ? shots[k].env_t0 : 0, accents: shots[k].accents ?? accents}, [shots[k], env, accents]);
  if (!shot) return null;
  // the transition that touches this moment: the next shot's, if we are just before its cut,
  // or this one's, if we are just after
  const next = shots[k + 1];
  const half = TRANSITION_S / 2;
  let kind = 'cut', u = 0;           // u: -1 .. 0 before the cut, 0 .. 1 after
  if (next && next.transition_in && next.transition_in !== 'cut' && next.t0 - time_s < half) {
    kind = next.transition_in; u = -(next.t0 - time_s) / half;
  } else if (k > 0 && shot.transition_in && shot.transition_in !== 'cut' && time_s - shot.t0 < half) {
    kind = shot.transition_in; u = (time_s - shot.t0) / half;
  }
  const near = 1 - Math.abs(u);       // 1 at the cut, 0 at the ends of the transition
  const style: React.CSSProperties = {position: 'absolute', inset: 0};
  if (kind === 'focus' && near > 0) style.filter = `blur(${(ease(near) * 22).toFixed(1)}px)`;
  const dim = kind === 'dip' ? ease(near) : 0;
  // a wipe: a soft dark body crossing near the lens, the cut at the moment it covers the frame
  let wipe: React.ReactNode = null;
  if (kind === 'wipe' && near > 0) {
    const dir = (shot.mirror ? -1 : 1) * (next && u < 0 && next.mirror ? -1 : 1);
    const p = (u + 1) / 2;                       // 0 .. 1 across the whole transition
    const x = dir > 0 ? 1.25 - p * 1.9 : -0.65 + p * 1.9;   // its centre, in frame widths
    wipe = <div style={{position: 'absolute', top: '-10%', height: '120%', width: '130%', left: `${(x - 0.65) * 100}%`,
      background: 'radial-gradient(closest-side, rgba(12,10,14,0.98) 55%, rgba(12,10,14,0.85) 72%, rgba(12,10,14,0) 100%)',
      filter: 'blur(24px)'}} />;
  }
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden', background: '#000'}}>
      <div style={style}><StageShot key={k} spec={shot} time_s={time_s} words={words} /></div>
      {dim > 0 && <div style={{position: 'absolute', inset: 0, background: '#07060a', opacity: dim}} />}
      {wipe}
    </div>
  );
};
