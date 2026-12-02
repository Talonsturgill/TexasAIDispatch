import React from 'react';
import {useCurrentFrame} from 'remotion';
import type {FilmRenderProps} from '../../../modern/types';
import {FONT} from '../../../lib/type';
import {Burst, GlassPanel, HeroDrone, ScanBox} from '../../../look/Kit';
import {ArtV3Provider, DEFAULT_ART, PLATE_STYLES, artFrom, useArtV3, type ArtV3} from '../../../look3/art';
import {GradeStageV3} from '../../../look3/Grade3';
import {PLATE_IN_FRAMES, PlateFace} from '../../../look3/Plate';
import {CaptionBarFace} from '../../../look3/CaptionBar';
import {TypeHookFace} from '../../../look3/TypeHook';
import {clamp01, mix} from '../../../look3/paint';

/**
 * look-v3-chrome (written December 2nd, 2026): the reference sheet for the look v3 frame chrome.
 * Not an edition.
 *
 * Top: three films with three art directions side by side, each a whole 1080 by 1920 frame at a
 * third of the size, so the grade, the hook band, a plate, the caption bar and the Kit swaps
 * (flat panel, square brackets, faceless drone, tick burst) can be compared across palettes.
 * Bottom: every plate style in the board's own palette, a claim alone and the same claim with its
 * source, so the second line can be judged. The plates replay their entrance every 1.5 s.
 *
 * The sample labels name no real outlet. They show the layout, not a claim.
 */
const WORLDS: {art: ArtV3; hook: string; label: string; cue: string; scene: 'yard' | 'reading' | 'council'}[] = [
  {scene: 'yard', hook: 'The gin yard knew before the forecast did', label: '2 of 3 gins running · per the co-op',
    cue: 'The yard ran three days ahead of the forecast.',
    art: artFrom({world: 'a Panhandle gin yard at golden hour in October',
      palette: {paper: '#efe3c8', ink: '#2b2118', accent: '#c8642d', accent2: '#3f6d6a', shade: '#6a5a72',
        sky: '#e9c58e', ground: '#b98b52'},
      plate: 'tag', type: 'slab', light: 'golden', texture: 'grain'})},
  {scene: 'reading', hook: 'Which scan gets read first?', label: 'Flagged in 4 minutes · per the hospital',
    cue: 'The model moves the bleed to the top of the list.',
    art: artFrom({world: 'a Houston hospital reading room under fluorescent tubes',
      palette: {paper: '#e8eee9', ink: '#1f2a2e', accent: '#d9473f', accent2: '#3d7f8c', shade: '#4f5d6b',
        sky: '#cfdcd8', ground: '#9aa7a3'},
      plate: 'blueprint', type: 'grotesk', light: 'fluorescent', texture: 'halftone'})},
  {scene: 'council', hook: "Who wrote the council's AI rules?", label: '5 to 2 vote · per the minutes',
    cue: 'The council passed the rules after ten at night.',
    art: artFrom({world: 'an Austin city council office, lamplit, late session',
      palette: {paper: '#efe6d4', ink: '#231c1a', accent: '#b8862f', accent2: '#6b2f3a', shade: '#3e3550',
        sky: '#5a4a52', ground: '#6e4b35'},
      plate: 'ledger', type: 'serif', light: 'lamplit', texture: 'paper'})},
];

const SAMPLE = 'Sample claim 43% more';
const SAMPLE_SOURCE = 'per source';

/** A plain flat set from the palette, with the Kit pieces a v3 film swaps. */
const World: React.FC<{art: ArtV3; scene: 'yard' | 'reading' | 'council'; frame: number}> = ({art, scene, frame}) => {
  const p = art.palette;
  return (
    <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{position: 'absolute', inset: 0}}>
      <rect width={1080} height={1150} fill={p.sky} />
      <rect y={1150} width={1080} height={770} fill={p.ground} />
      {scene === 'yard' && <g>
        <rect x={80} y={760} width={420} height={390} fill={mix(p.paper, p.shade, 0.2)} stroke={p.ink} strokeWidth={5} />
        <path d="M60 770 L290 640 L520 770 Z" fill={mix(p.accent2, p.ink, 0.2)} stroke={p.ink} strokeWidth={5} />
        {[0, 1, 2].map((i) => <rect key={i} x={560 + i * 160} y={1040} width={140} height={110} rx={10}
          fill={mix(p.paper, p.accent, 0.12)} stroke={p.ink} strokeWidth={5} />)}
        <HeroDrone x={760} y={560} s={0.9} frame={frame} shadowY={1180} />
      </g>}
      {scene === 'reading' && <g>
        <GlassPanel x={120} y={620} w={460} h={340} tint="#1b2350">
          <rect x={40} y={40} width={220} height={18} fill={p.paper} opacity={0.6} />
          <rect x={40} y={80} width={300} height={14} fill={p.paper} opacity={0.35} />
          <circle cx={300} cy={220} r={60} fill={p.paper} opacity={0.25} />
        </GlassPanel>
        <GlassPanel x={620} y={660} w={340} h={300} tint="#e9edf2" />
        <ScanBox x={380} y={760} w={140} h={120} lock={1} frame={frame} />
        <rect x={60} y={1080} width={960} height={40} fill={mix(p.ground, p.ink, 0.3)} />
      </g>}
      {scene === 'council' && <g>
        <rect x={0} y={420} width={1080} height={730} fill={mix(p.sky, p.paper, 0.25)} />
        <rect x={100} y={1000} width={880} height={150} fill={mix(p.accent2, p.ink, 0.25)} stroke={p.ink} strokeWidth={5} />
        <path d="M780 1000 L780 860 M740 860 L820 860 L800 820 L760 820 Z" fill={p.accent} stroke={p.ink} strokeWidth={5} />
        <rect x={260} y={940} width={260} height={60} fill={p.paper} stroke={p.ink} strokeWidth={4} />
        <Burst x={390} y={900} p={((frame % 30) + 1) / 31} />
      </g>}
    </svg>
  );
};

const MINI = 1080 / 3 - 16;
const S = MINI / 1080;

export const ChromeGalleryV3: React.FC<FilmRenderProps> = () => {
  const frame = useCurrentFrame();
  const own = useArtV3() ?? DEFAULT_ART;
  const p = clamp01((frame % 45) / PLATE_IN_FRAMES);
  return (
    <div style={{position: 'absolute', inset: 0, background: own.palette.paper}}>
      {/* three films, three art directions */}
      {WORLDS.map((w, i) => {
        const t = 2.0;   // the hook fully set and held
        const toks = w.cue.split(/\s+/);
        const words = toks.map((word, k) => ({word, start: 0.2 * k, end: 0.2 * k + 0.18}));
        const cue = {start: 0, end: 4, text: w.cue};
        return (
          <div key={w.scene} style={{position: 'absolute', left: 8 + i * (MINI + 16), top: 24, width: MINI, height: 1920 * S,
            overflow: 'hidden', outline: `3px solid ${own.palette.ink}`}}>
            <div style={{position: 'absolute', left: 0, top: 0, width: 1080, height: 1920, transformOrigin: '0 0',
              transform: `scale(${S})`}}>
              <ArtV3Provider art={w.art}>
                <GradeStageV3 art={w.art} frame={frame}>
                  <World art={w.art} scene={w.scene} frame={frame} />
                </GradeStageV3>
                <TypeHookFace text={w.hook} time={t} fps={30} art={w.art} />
                <div style={{position: 'absolute', left: 56, top: 620}}>
                  <PlateFace style={w.art.plate} main={w.label.split(' · ')[0]} source={w.label.split(' · ')[1]}
                    palette={w.art.palette} p={p} />
                </div>
                <CaptionBarFace cue={cue} words={words} art={w.art} t={0.2 * 4 + 0.05} fps={30} />
              </ArtV3Provider>
            </div>
            <div style={{position: 'absolute', left: 0, right: 0, bottom: 0, padding: '6px 8px',
              background: own.palette.ink, color: own.palette.paper, fontFamily: FONT.mono, fontSize: 15, lineHeight: '19px'}}>
              {`${w.art.plate} / ${w.art.type} / ${w.art.light} / ${w.art.texture}`}
            </div>
          </div>
        );
      })}
      {/* every plate style, alone and with its source, in this board's palette */}
      <div style={{position: 'absolute', left: 24, top: 24 + 1920 * S + 22, fontFamily: FONT.mono, fontSize: 22,
        letterSpacing: 2, color: own.palette.ink}}>PLATES / CLAIM ALONE / CLAIM WITH SOURCE</div>
      {PLATE_STYLES.map((style, r) => {
        const top = 24 + 1920 * S + 64 + r * 132;
        return (
          <React.Fragment key={style}>
            <div style={{position: 'absolute', left: 24, top, fontFamily: FONT.mono, fontSize: 18,
              color: mix(own.palette.ink, own.palette.paper, 0.35)}}>{style}</div>
            {[false, true].map((withSource, c) => (
              <div key={c} style={{position: 'absolute', left: 40 + c * 520 + (style === 'tag' ? 50 : 0), top: top + 26,
                transformOrigin: '0 0', transform: 'scale(0.5)'}}>
                <PlateFace style={style} main={SAMPLE} source={withSource ? SAMPLE_SOURCE : undefined}
                  palette={own.palette} p={p} />
              </div>
            ))}
          </React.Fragment>
        );
      })}
    </div>
  );
};
