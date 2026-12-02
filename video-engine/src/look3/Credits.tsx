import React from 'react';
import {Easing, interpolate, useCurrentFrame, useVideoConfig} from 'remotion';
import {DocketMark} from '../branding/DocketMark';
import {creditLayout} from '../lib/editorial';
import {SAFE_BOTTOM, SAFE_RIGHT} from '../lib/safearea';
import {FONT} from '../lib/type';
import type {ArtV3} from './art';
import {voiceFor} from './fonts';
import {wrapFace} from './Plate';
import {TextureV3} from './Grade3';
import {contrast, mix} from './paint';

/**
 * THE V3 END CARD. The same card as CreditsCard (masthead, the follow line, the sources and music
 * rows from the board, all inside the feed's safe area), set on the film's own ink in the film's
 * display face, with its accent on the rules, so the last frame belongs to this film too.
 * With `ask` (board.ask, the film's question for the comments) the masthead sits smaller and the
 * question takes the top of the card in the film's display face, so the last thing a viewer reads
 * is something they can answer.
 */
export const CreditsCardV3: React.FC<{text: string; art: ArtV3; ask?: string}> = ({text, art, ask}) => {
  const f = useCurrentFrame();
  const {fps} = useVideoConfig();
  const v = voiceFor(art.type);
  const pal = art.palette;
  const W = SAFE_RIGHT - 78;
  const rows = React.useMemo(() => creditLayout(text, W, 850, SAFE_BOTTOM - 28), [text, W]);
  const enter = interpolate(f, [0, Math.round(fps * 0.4)], [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const bg = pal.ink;
  const fg = mix(pal.paper, '#ffffff', 0.1);
  const muted = mix(pal.paper, bg, 0.3);
  const accent = contrast(pal.accent, bg) >= 3 ? pal.accent : mix(pal.accent, pal.paper, 0.45);
  // creditLayout measures with the proportional estimate, which under-counts a mono space, so a mono
  // voice sets its rows in the grotesk to keep long music credits inside the safe area
  const rowFace = v.bodyMono ? FONT.body : v.body;
  const up = (s: string) => (v.uppercase ? s.toUpperCase() : s);
  const question = (ask ?? '').trim();
  const askSize = 62;
  const askLines = React.useMemo(() => question
    ? wrapFace(up(question), W, askSize, v.widthScale, v.displayTracking * askSize / 100, true, v.displayMono).slice(0, 4)
    : [], [question, W]);
  const askIn = interpolate(f, [Math.round(fps * 0.25), Math.round(fps * 0.75)], [0, 1],
    {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.out(Easing.cubic)});
  const askTop = 470 - Math.max(0, askLines.length - 3) * 70;
  return (
    <div style={{position: 'absolute', inset: 0, background: bg}}>
      <svg width={1080} height={1920} viewBox="0 0 1080 1920" aria-label="Texas AI Docket credits">
        <path d={`M78 148H${SAFE_RIGHT}M78 817H${SAFE_RIGHT}`} stroke={mix(pal.paper, bg, 0.75)} strokeWidth={2} />
        <path d="M78 148H205" stroke={accent} strokeWidth={5} />
        <text x={78} y={116} fontSize={22} fontFamily={FONT.mono} letterSpacing={3} fill={accent}>THE DAILY DISPATCH</text>
        {askLines.length ? (
          <>
            <g transform={`translate(78 ${176 + (1 - enter) * 18}) scale(0.5)`} opacity={0.4 + 0.6 * enter}>
              <DocketMark />
              <text x={214} y={92} fontFamily={v.display} fontWeight={v.displayWeight} fontSize={84} fill={fg}
                letterSpacing={v.displayTracking * 0.84}>{up('Texas AI Docket')}</text>
            </g>
            <text x={78} y={askTop - 76} fontSize={24} fontFamily={FONT.mono} letterSpacing={3} fill={accent}
              opacity={askIn}>TELL US IN THE COMMENTS</text>
            <g opacity={askIn} transform={`translate(0 ${(1 - askIn) * 14})`}>
              {askLines.map((line, i) => <text key={i} x={78} y={askTop + i * 70} fontFamily={v.display}
                fontWeight={v.displayWeight} fontSize={askSize} fill={fg}
                letterSpacing={v.displayTracking * askSize / 100}>{line}</text>)}
            </g>
          </>
        ) : (
        <g transform={`translate(78 ${205 + (1 - enter) * 18})`} opacity={0.4 + 0.6 * enter}>
          <DocketMark />
          <text x={0} y={220} fontFamily={v.display} fontWeight={v.displayWeight} fontSize={66} fill={fg}
            letterSpacing={v.displayTracking * 0.66}>{up('Texas AI')}</text>
          <text x={-5} y={364} fontFamily={v.display} fontWeight={v.displayWeight} fontSize={v.displayMono ? 120 : 142}
            fill={fg} letterSpacing={v.displayTracking * 1.42}>{up('Docket')}</text>
        </g>
        )}
        <path d={`M78 ${askLines.length ? 690 : 627}H${78 + W * enter}`} stroke={accent} strokeWidth={3} />
        {!askLines.length && <text x={78} y={704} fontSize={28} fontFamily={v.body} fill={muted}>A new story every day at texasaidocket.com</text>}
        <text x={78} y={766} fontSize={46} fontWeight={700} fontFamily={v.display} fill={fg}>Follow Texas AI Docket</text>
        <path d={`M${SAFE_RIGHT - 57} 747h44m-15 -15 15 15-15 15`}
          fill="none" stroke={accent} strokeWidth={4} strokeLinecap="round" strokeLinejoin="round" />
        {rows.map((row, i) => <text key={i} x={78} y={row.y} fontSize={row.size}
          fontFamily={row.heading ? FONT.mono : rowFace} letterSpacing={row.heading ? 3 : 0}
          fill={row.heading ? accent : fg}>{row.text}</text>)}
      </svg>
      <TextureV3 texture={art.texture ?? 'paper'} frame={f} ink={pal.paper} strength={0.5} />
    </div>
  );
};
