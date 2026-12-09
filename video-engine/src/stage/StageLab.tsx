import React from 'react';
import {useCurrentFrame, useVideoConfig} from 'remotion';
import type {Word} from './perform';
import {type StageSpec, StageShot} from './StageShot';

/**
 * THE STAGE LAB (December 9th, 2026). One or more stage shots with nothing around them: no captions, no
 * grade, no film. For looking at a rig, a look or a move on its own (`npx remotion still StageLab`).
 */
export type StageLabProps = {shots: StageSpec[]; words: Word[]; t0?: number; debug?: string[]};

export const StageLab: React.FC<StageLabProps> = ({shots, words, t0, debug}) => {
  (globalThis as {STAGE_DEBUG?: string[]}).STAGE_DEBUG = debug ?? [];
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = (t0 ?? shots[0]?.t0 ?? 0) + frame / fps;
  const shot = [...shots].reverse().find((s) => t >= s.t0 - 1e-6) ?? shots[0];
  if (!shot) return null;
  return <div style={{position: 'absolute', inset: 0, background: '#000'}}><StageShot spec={shot} time_s={t} words={words} /></div>;
};

export const stageLabMetadata = ({props}: {props: Record<string, unknown>}) => {
  const p = props as unknown as StageLabProps;
  const start = p.t0 ?? p.shots[0]?.t0 ?? 0;
  const end = Math.max(...p.shots.map((s) => s.t1), start + 1);
  return {durationInFrames: Math.max(1, Math.round((end - start) * 30))};
};

export const DEFAULT_STAGE_LAB: StageLabProps = {
  t0: 0,
  words: [{word: 'Hello', start: 0.2, end: 0.6}, {word: 'there.', start: 0.6, end: 1.1}],
  shots: [{place: 'er-hallway', look: 'wide', t0: 0, t1: 2, cast: [
    {char: 'teacher-banks', pose: 'stand', speaks: [{start: 0.2, end: 1.1}]},
    {char: 'dr-reyes', pose: 'stand'}], camera: {move: 'push-in'}}],
};
