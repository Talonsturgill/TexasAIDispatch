import React from 'react';
import type {ArtV3, Light, Texture} from './art';
import {mix, rgba} from './paint';

/**
 * THE V3 GRADE. A restrained film grade from the film's own palette and light.
 *
 * The v2 grade pushed every film through saturate(1.5) and one of five candy presets, so every film
 * looked like the last one. Here the picture keeps its art-directed colour: saturation stays between
 * 0.92 and 1.08, contrast near 1.05, and the light decides one wash (golden warm, overcast cool and
 * flat, night deep blue with lamp pools, fluorescent green cast, lamplit warm pools). A gentle
 * vignette toward the palette's own shade colour, then one finish over the whole picture: paper
 * fibre, film grain or a halftone screen. No bloom, no bokeh, no glow.
 *
 * Deterministic. The grain seed is the frame number mod 6; paper and halftone do not move.
 */
type Wash = {background: string; blend: React.CSSProperties['mixBlendMode']; opacity: number};
type LightGrade = {saturate: number; contrast: number; brightness: number; washes: Wash[]};

const lightGrade = (light: Light, art: ArtV3): LightGrade => {
  const p = art.palette;
  const warm = mix('#f0a24a', p.accent, 0.18);
  const lamp = mix('#ffd08a', p.paper, 0.2);
  const deep = mix('#18234d', p.shade, 0.3);
  switch (light) {
    case 'golden':
      return {saturate: 1.06, contrast: 1.05, brightness: 1.0, washes: [
        {background: `radial-gradient(130% 70% at 85% 8%, ${rgba(warm, 0.9)} 0%, ${rgba(warm, 0)} 70%)`, blend: 'soft-light', opacity: 0.55},
        {background: `linear-gradient(180deg, ${rgba(warm, 0.35)} 0%, ${rgba(warm, 0)} 55%)`, blend: 'multiply', opacity: 0.35},
      ]};
    case 'overcast':
      return {saturate: 0.92, contrast: 1.03, brightness: 1.01, washes: [
        {background: `linear-gradient(180deg, ${mix('#a9b6c2', p.sky, 0.3)} 0%, ${mix('#c6ccd0', p.paper, 0.3)} 100%)`, blend: 'soft-light', opacity: 0.45},
        {background: rgba('#8d98a3', 1), blend: 'color', opacity: 0.06},
      ]};
    case 'dusk':
      return {saturate: 0.98, contrast: 1.05, brightness: 0.98, washes: [
        {background: `linear-gradient(180deg, ${mix('#5d4f9a', p.shade, 0.3)} 0%, ${mix('#e88a5a', p.accent, 0.2)} 70%, ${rgba('#e88a5a', 0)} 100%)`, blend: 'soft-light', opacity: 0.42},
      ]};
    case 'night':
      return {saturate: 0.94, contrast: 1.06, brightness: 0.94, washes: [
        {background: deep, blend: 'multiply', opacity: 0.42},
        {background: `radial-gradient(26% 18% at 30% 58%, ${rgba(lamp, 0.95)} 0%, ${rgba(lamp, 0)} 100%), radial-gradient(22% 16% at 74% 70%, ${rgba(lamp, 0.85)} 0%, ${rgba(lamp, 0)} 100%)`, blend: 'soft-light', opacity: 0.8},
      ]};
    case 'lamplit':
      return {saturate: 1.0, contrast: 1.05, brightness: 0.98, washes: [
        {background: `radial-gradient(60% 40% at 38% 46%, ${rgba(lamp, 0)} 0%, ${rgba(mix('#3a2a1c', p.shade, 0.4), 0.55)} 100%)`, blend: 'multiply', opacity: 0.55},
        {background: `radial-gradient(34% 22% at 36% 44%, ${rgba(lamp, 0.9)} 0%, ${rgba(lamp, 0)} 100%)`, blend: 'soft-light', opacity: 0.7},
      ]};
    case 'dawn':
      return {saturate: 0.97, contrast: 1.04, brightness: 1.01, washes: [
        {background: `linear-gradient(180deg, ${mix('#f3c3bb', p.sky, 0.25)} 0%, ${mix('#a8c0d6', p.ground, 0.15)} 100%)`, blend: 'soft-light', opacity: 0.4},
      ]};
    case 'fluorescent':
      return {saturate: 0.95, contrast: 1.04, brightness: 1.01, washes: [
        {background: mix('#b9e3c2', p.paper, 0.2), blend: 'soft-light', opacity: 0.42},
        {background: `linear-gradient(180deg, ${rgba('#e8fff0', 0.5)} 0%, ${rgba('#e8fff0', 0)} 35%)`, blend: 'screen', opacity: 0.18},
      ]};
    case 'noon':
    default:
      return {saturate: 1.02, contrast: 1.05, brightness: 1.0, washes: [
        {background: `linear-gradient(180deg, ${rgba(mix('#fff4dc', p.paper, 0.3), 0.8)} 0%, ${rgba('#fff4dc', 0)} 40%)`, blend: 'soft-light', opacity: 0.3},
      ]};
  }
};

export const GradeStageV3: React.FC<{art: ArtV3; frame: number; children: React.ReactNode}> = ({art, frame, children}) => {
  const g = lightGrade(art.light, art);
  return (
    <div style={{position: 'absolute', inset: 0, overflow: 'hidden'}}>
      <div style={{position: 'absolute', inset: 0,
        filter: `saturate(${g.saturate}) contrast(${g.contrast}) brightness(${g.brightness})`}}>
        {children}
      </div>
      <GradeOverlaysV3 art={art} frame={frame} />
    </div>
  );
};

/** The washes, vignette and finish alone, for a surface drawn outside the stage (a wall, a gallery). */
export const GradeOverlaysV3: React.FC<{art: ArtV3; frame: number; strength?: number}> = ({art, frame, strength = 1}) => {
  const g = lightGrade(art.light, art);
  const vig = mix(art.palette.shade, art.palette.ink, 0.4);
  return (
    <div style={{position: 'absolute', inset: 0, pointerEvents: 'none'}}>
      {g.washes.map((w, i) => (
        <div key={i} style={{position: 'absolute', inset: 0, background: w.background, mixBlendMode: w.blend,
          opacity: w.opacity * strength}} />
      ))}
      <div style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.45 * strength,
        background: `radial-gradient(90% 72% at 50% 46%, ${rgba(vig, 0)} 60%, ${rgba(vig, 0.55)} 100%)`}} />
      <TextureV3 texture={art.texture ?? 'paper'} frame={frame} ink={art.palette.ink} strength={strength} />
    </div>
  );
};

/**
 * THE FINISH. Paper is a still fibre (the print surface does not crawl), grain changes every frame
 * from a six-seed cycle, halftone is a fixed dot screen in the ink colour. Low alpha throughout.
 */
export const TextureV3: React.FC<{texture: Texture; frame: number; ink: string; strength?: number}> = ({
  texture, frame, ink, strength = 1,
}) => {
  if (texture === 'none') return null;
  if (texture === 'halftone') {
    return (
      <svg width={1080} height={1920} viewBox="0 0 1080 1920"
        style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.1 * strength, pointerEvents: 'none'}}>
        <defs>
          <pattern id="v3-halftone" width={9} height={9} patternUnits="userSpaceOnUse" patternTransform="rotate(18)">
            <circle cx={4.5} cy={4.5} r={1.7} fill={ink} />
          </pattern>
          <radialGradient id="v3-halftone-mask-g" cx="50%" cy="46%" r="75%">
            <stop offset="35%" stopColor="#fff" stopOpacity={0.45} />
            <stop offset="100%" stopColor="#fff" stopOpacity={1} />
          </radialGradient>
          <mask id="v3-halftone-mask"><rect width={1080} height={1920} fill="url(#v3-halftone-mask-g)" /></mask>
        </defs>
        <rect width={1080} height={1920} fill="url(#v3-halftone)" mask="url(#v3-halftone-mask)" />
      </svg>
    );
  }
  if (texture === 'paper') {
    return (
      <svg width={1080} height={1920} viewBox="0 0 540 960"
        style={{position: 'absolute', inset: 0, mixBlendMode: 'multiply', opacity: 0.16 * strength, pointerEvents: 'none'}}>
        <filter id="v3-paper" x="0" y="0" width="100%" height="100%">
          {/* long horizontal fibres over a fine tooth, then pushed to a pale grey so it only darkens a little */}
          <feTurbulence type="fractalNoise" baseFrequency="0.012 0.42" numOctaves={3} seed={11} result="fibre" />
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves={2} seed={4} result="tooth" />
          <feBlend in="fibre" in2="tooth" mode="multiply" />
          <feColorMatrix type="matrix"
            values="0 0 0 0 0.9  0 0 0 0 0.88  0 0 0 0 0.84  -0.9 -0.9 -0.9 0 1.6" />
        </filter>
        <rect width={540} height={960} filter="url(#v3-paper)" />
      </svg>
    );
  }
  const seed = frame % 6;
  return (
    <svg width={1080} height={1920} viewBox="0 0 540 960"
      style={{position: 'absolute', inset: 0, mixBlendMode: 'overlay', opacity: 0.09 * strength, pointerEvents: 'none'}}>
      <filter id={`v3-grain-${seed}`} x="0" y="0" width="100%" height="100%">
        <feTurbulence type="fractalNoise" baseFrequency="0.95" numOctaves={2} seed={seed} stitchTiles="stitch" />
        <feColorMatrix type="saturate" values="0" />
      </filter>
      <rect width={540} height={960} filter={`url(#v3-grain-${seed})`} />
    </svg>
  );
};
