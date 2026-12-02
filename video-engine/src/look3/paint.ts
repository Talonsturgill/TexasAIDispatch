import {mix} from '../look/color';

export {mix};

/** `#rrggbb` at an alpha, as an rgba() string. Malformed input falls back to a warm ink. */
export const rgba = (hex: string, a: number): string => {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  const v = m ? m[1] : '24211c';
  const n = (i: number) => parseInt(v.slice(i, i + 2), 16);
  return `rgba(${n(0)},${n(2)},${n(4)},${Math.max(0, Math.min(1, a)).toFixed(3)})`;
};

/** Relative luminance 0 to 1 (WCAG). */
export const luminance = (hex: string): number => {
  const m = /^#?([0-9a-fA-F]{6})$/.exec(hex.trim());
  if (!m) return 0;
  const ch = [0, 2, 4].map((i) => {
    const c = parseInt(m[1].slice(i, i + 2), 16) / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.04) / 1.055, 2.4);
  });
  return 0.2126 * ch[0] + 0.7152 * ch[1] + 0.0722 * ch[2];
};

export const contrast = (a: string, b: string): number => {
  const [x, y] = [luminance(a), luminance(b)].sort((p, q) => q - p);
  return (x + 0.05) / (y + 0.05);
};

/** Whichever of `ink` and `paper` reads better on `bg`. */
export const readableOn = (bg: string, ink: string, paper: string): string =>
  contrast(bg, ink) >= contrast(bg, paper) ? ink : paper;

/** A deterministic 0..1 hash, for torn edges, tape fibres and stencil gaps. */
export const hash01 = (n: number): number => {
  const x = Math.sin(n * 12.9898 + 78.233) * 43758.5453;
  return x - Math.floor(x);
};

/** Ease out with a small settle past the mark (about 3%), for plates that land calmly. */
export const settle = (u: number): number => {
  const q = Math.min(1, Math.max(0, u));
  const e = 1 - Math.pow(1 - q, 3);
  return e + 0.03 * Math.sin(Math.PI * q) * q;
};

export const clamp01 = (v: number) => Math.min(1, Math.max(0, v));
