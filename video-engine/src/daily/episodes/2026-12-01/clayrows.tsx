import React from 'react';
import {light, line, mix, shade} from '../../../look/color';
import {clamp01, useUid} from '../../../look/Kit';
import {Ball, HAZE, ell, f1, hash} from '../../../look/shelf/agriculture';

/** The shelf's CropRowsV2 (look/shelf/agriculture.tsx), copied here with one change: Coastal Bend cotton stands on dark
 * grey-brown clay, not the orange of the High Plains, so the soil colour is a prop. Shared engine source stays untouched. */

/**
 * CROP ROWS in perspective, the ground the pivot stands on. Rows fan from past the frame edges at the
 * near end to a vanishing point off centre, with the soil showing between them until the canopy
 * closes. Near the camera the rows break into lit round plants with outlines that breathe in the
 * wind, and the crop tells itself there by its fruit (open cotton bolls, rust red sorghum heads,
 * gold corn tassels, wheat ears). Far rows pale into a violet haze. Sized to the frame like the
 * library's (`w`, `h` in screen units), clipped to its box.
 */
export const ClayRows: React.FC<{x?: number; y?: number; w?: number; h?: number; frame?: number; seed?: number;
  crop?: "cotton" | "sorghum" | "corn" | "wheat" | "fallow"; growth?: number; vanish?: number; soilColor?: string}> = ({
  x = 0, y = 0, w = 1080, h = 420, frame = 0, seed = 4, crop = 'cotton', growth = 0.7, vanish = 0.42, soilColor,
}) => {
  const id = useUid();
  const PAL = {
    cotton: {leaf: '#5f9e3a', soil: '#c98a52', fruit: '#fbf6ea'},
    sorghum: {leaf: '#6a9c3a', soil: '#c4834c', fruit: '#b8452a'},
    corn: {leaf: '#4c9a40', soil: '#bd8350', fruit: '#f2c94c'},
    wheat: {leaf: '#d9b445', soil: '#c58c55', fruit: '#f3d77a'},
    fallow: {leaf: '#b78a58', soil: '#c98a52', fruit: '#b78a58'},
  }[crop];
  const leaf = PAL.leaf, soil = soilColor ?? PAL.soil;
  const g = clamp01(growth);
  const vx = x + w * vanish, rows = 34, spread = w * 2.6;
  const t = frame / 30;
  const rowEls: React.ReactNode[] = [];
  const plantEls: {tt: number; el: React.ReactNode}[] = [];
  for (let i = 0; i < rows; i++) {
    const u = i / (rows - 1), nearX = x + (u - 0.5) * spread + w * 0.5;
    const k = hash(seed, i), green = g * (0.8 + k * 0.2);
    const gap = spread / (rows - 1), hw = gap * (crop === 'fallow' ? 0.16 : 0.12 + 0.3 * green);
    if (nearX + hw < x - w * 0.6 || nearX - hw > x + w * 1.6) continue;
    rowEls.push(<path key={i} d={`M${f1(nearX - hw)} ${f1(y + h + 2)} L${f1(vx - 0.4)} ${f1(y)} L${f1(vx + 0.4)} ${f1(y)} L${f1(nearX + hw)} ${f1(y + h + 2)} Z`}
      fill={`url(#${id}-row)`} stroke={line(leaf)} strokeWidth={1.6} strokeLinejoin="round" />);
    if (crop === 'fallow' || g < 0.3) continue;
    for (let s = 0; s < 12; s++) {
      const tt = 1 / (1 + (s + hash(seed, 900 + i * 13 + s) * 0.6 + (i % 2) * 0.5) * 0.42);
      const px = vx + (nearX - vx) * tt, py = y + h * tt;
      const r = gap * tt * 0.4 * (0.55 + green * 0.6) * (0.85 + hash(seed, 1300 + i * 17 + s) * 0.3);
      if (r < 2.2 || px < x - r * 2 || px > x + w + r * 2) continue;
      const puff = Math.sin(t * 1.3 + i * 0.4 + s * 0.9) * r * 0.08;
      const c = mix(leaf, HAZE, (1 - tt) * 0.55), ink = line(c), lw = Math.max(1.2, Math.min(3.4, r * 0.16));
      const lobes: [number, number, number][] = [[-0.55, 0.05, 0.62], [0.55, 0.0, 0.6], [0, -0.42, 0.72]];
      const fruit: [number, number][] = crop === 'cotton' && g > 0.75 ? [[-0.45, -0.35], [0.4, -0.55], [0.05, -0.85]]
        : crop === 'sorghum' && g > 0.6 ? [[0, -1.25]] : crop === 'corn' && g > 0.7 ? [[0, -1.45]] : crop === 'wheat' ? [[-0.3, -0.9], [0.3, -1.0]] : [];
      plantEls.push({tt, el: <g key={`${i}-${s}`} transform={`translate(${f1(px + puff)} ${f1(py)})`}>
        {crop === 'corn' && <path d={`M0 0 L0 ${f1(-r * 1.45)}`} stroke={ink} strokeWidth={r * 0.18 + lw * 2} strokeLinecap="round" />}
        {lobes.map(([lx, ly, lr], j) => <circle key={`o${j}`} cx={f1(lx * r)} cy={f1(ly * r)} r={f1(lr * r + lw)} fill={ink} />)}
        {crop === 'corn' && <path d={`M0 0 L0 ${f1(-r * 1.45)}`} stroke={c} strokeWidth={r * 0.18} strokeLinecap="round" />}
        {lobes.map(([lx, ly, lr], j) => <circle key={j} cx={f1(lx * r)} cy={f1(ly * r)} r={f1(lr * r)} fill={`url(#${id}-leaf)`} />)}
        <ellipse cx={f1(-r * 0.2)} cy={f1(-r * 0.7)} rx={f1(r * 0.32)} ry={f1(r * 0.14)} fill="#ffffff" opacity={0.3} />
        {fruit.map(([fx, fy], j) => {
          const fc = mix(PAL.fruit, HAZE, (1 - tt) * 0.4);
          const fr = crop === 'sorghum' ? r * 0.36 : crop === 'corn' ? r * 0.26 : crop === 'wheat' ? r * 0.24 : r * 0.3;
          return crop === 'sorghum' || crop === 'wheat'
            ? <g key={j}><path d={ell(fx * r, fy * r, fr * 0.8, fr * 1.4)} fill={line(fc)} stroke={line(fc)} strokeWidth={lw * 2} />
              <path d={ell(fx * r, fy * r, fr * 0.8, fr * 1.4)} fill={fc} />
              <ellipse cx={f1(fx * r - fr * 0.25)} cy={f1(fy * r - fr * 0.5)} rx={f1(fr * 0.25)} ry={f1(fr * 0.5)} fill="#ffffff" opacity={0.35} /></g>
            : <g key={j}><circle cx={f1(fx * r)} cy={f1(fy * r)} r={f1(fr + lw)} fill={line(crop === 'cotton' ? '#d8d0e4' : fc)} />
              <circle cx={f1(fx * r)} cy={f1(fy * r)} r={f1(fr)} fill={fc} />
              <circle cx={f1(fx * r - fr * 0.3)} cy={f1(fy * r - fr * 0.3)} r={f1(fr * 0.35)} fill="#ffffff" opacity={0.7} /></g>;
        })}
      </g>});
    }
  }
  plantEls.sort((a, b) => a.tt - b.tt);
  const clods = crop === 'fallow' ? Array.from({length: 60}, (_, i) => {
    const tt = 0.2 + hash(seed, 300 + i) * 0.8, u = hash(seed, 400 + i);
    const px = vx + ((x + (u - 0.5) * spread + w * 0.5) - vx) * tt, py = y + h * tt, r = 3 + tt * 9;
    return <ellipse key={i} cx={f1(px)} cy={f1(py)} rx={f1(r * 1.4)} ry={f1(r * 0.6)} fill={shade(soil, 0.18)} opacity={0.55} />;
  }) : null;
  return (
    <g clipPath={`url(#${id}-box)`}>
      <defs>
        <clipPath id={`${id}-box`}><rect x={x} y={y} width={w} height={h} /></clipPath>
        <linearGradient id={`${id}-soil`} gradientUnits="userSpaceOnUse" x1={0} y1={y} x2={0} y2={y + h}>
          <stop offset="0%" stopColor={mix(light(soil, 0.25), HAZE, 0.5)} /><stop offset="45%" stopColor={soil} />
          <stop offset="100%" stopColor={shade(soil, 0.22)} /></linearGradient>
        <linearGradient id={`${id}-row`} gradientUnits="userSpaceOnUse" x1={0} y1={y} x2={0} y2={y + h}>
          <stop offset="0%" stopColor={mix(leaf, HAZE, 0.6)} /><stop offset="40%" stopColor={light(leaf, 0.12)} />
          <stop offset="100%" stopColor={shade(leaf, 0.12)} /></linearGradient>
        <Ball id={`${id}-leaf`} c={leaf} a={0.45} b={0.34} />
        <linearGradient id={`${id}-haze`} gradientUnits="userSpaceOnUse" x1={0} y1={y} x2={0} y2={y + h * 0.4}>
          <stop offset="0%" stopColor={HAZE} stopOpacity={0.75} /><stop offset="100%" stopColor={HAZE} stopOpacity={0} /></linearGradient>
      </defs>
      <rect x={x} y={y} width={w} height={h} fill={`url(#${id}-soil)`} />
      {clods}
      {rowEls}
      {plantEls.map((q) => q.el)}
      <rect x={x} y={y} width={w} height={h * 0.4} fill={`url(#${id}-haze)`} />
    </g>
  );
};
