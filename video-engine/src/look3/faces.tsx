import React, {useEffect, useState} from 'react';
import {staticFile, delayRender, continueRender, cancelRender} from 'remotion';
import type {Face} from '../lib/fonts';

/**
 * LOOK V3 FACES (December 2nd, 2026). The slab and condensed voices a v3 film's art direction can
 * pick, shipped in public/fonts-v3 under SIL OFL 1.1 (public/fonts-v3/OFL.txt).
 *
 * WHY THEY ARE NOT IN lib/fonts.tsx. lib/fonts.tsx and lib/type.ts sit inside the isolated daily
 * renderer's reviewed dependency closure (config/render_reuse.json). Editing them would retire that
 * reviewed projection for a look the isolated route never draws. So v3 declares its two extra
 * families here and loads them with the same hold `withFonts` uses, around the v3 film only.
 * scripts/font_check.py reads V3_FACES as well as FACES, so both lists stay SHIPPED and NAMED.
 */
export const V3_FACES: Face[] = [
  {family: 'Zilla Slab', file: 'fonts-v3/ZillaSlab-Medium.ttf', weight: '500', probe: '500 16px'},
  {family: 'Zilla Slab', file: 'fonts-v3/ZillaSlab-Bold.ttf', weight: '700', probe: '700 16px'},
  {family: 'Oswald', file: 'fonts-v3/Oswald-Medium.ttf', weight: '500', probe: '500 16px'},
  {family: 'Oswald', file: 'fonts-v3/Oswald-Bold.ttf', weight: '700', probe: '700 16px'},
];

/** The two v3 stacks. Every other stack the v3 film uses is lib/type.ts FONT. */
export const FONT_V3 = {
  slab: '"Zilla Slab", Georgia, serif',
  condensed: '"Oswald", system-ui, sans-serif',
} as const;

const faceCss = (f: Face) =>
  `@font-face{font-family:"${f.family}";src:url("${staticFile(f.file)}") format("truetype");`
  + `font-weight:${f.weight};font-style:normal;font-display:block;}`;

/** Holds capture until the v3 faces are ready, then mounts the film. Same contract as FontFaces. */
export const V3FontFaces: React.FC<React.PropsWithChildren> = ({children}) => {
  const [handle] = useState(() => delayRender('loading the look v3 faces'));
  const [ready, setReady] = useState(false);
  useEffect(() => {
    let live = true;
    const frame = requestAnimationFrame(() => {
      Promise.all(V3_FACES.map((f) => document.fonts.load(`${f.probe} "${f.family}"`)))
        .then((faces) => {
          if (faces.some((loaded) => loaded.length === 0)) {
            throw new Error('a shipped look v3 face was not registered');
          }
          return document.fonts.ready;
        })
        .then(() => {
          if (live) setReady(true);
        })
        .catch((error: unknown) => {
          if (live) cancelRender(new Error(`Could not load the look v3 fonts: ${String(error)}`));
        });
    });
    return () => {
      live = false;
      cancelAnimationFrame(frame);
    };
  }, [handle]);
  useEffect(() => {
    if (ready) continueRender(handle);
  }, [ready, handle]);
  return <><style>{V3_FACES.map(faceCss).join('')}</style>{ready ? children : null}</>;
};
