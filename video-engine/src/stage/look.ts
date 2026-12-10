/**
 * THE STAGE'S MATERIAL (December 10th, 2026). The panel of December 9th marked every staged shot down
 * for the same thing: "glossy 3D characters with lamp glow and depth blur cut against flat cards", "rim
 * light", "warm bloom", "bokeh". The library's paintings are painted, so the stage draws them as paint by
 * default: no rim light added to the edges, highlights rolled off instead of shining, only a little depth
 * of field, and no glassy sheen on a prop. A shot plan can't turn these up; they are the house material.
 *
 *   matte   0..1: how far a highlight is rolled off and the shading flattened toward a painted card
 *   rim     0..1: the room's light wrapped onto a person's edges (a 3D render's rim light). Off.
 *   depth   0..1: share of the lens's depth of field the stage draws (blur on near and far)
 *   sheen   0..1: the glass reflection drawn on a phone or a monitor
 *   glow    0..1: how much a lit screen lifts itself and what is near it out of the room's grade
 */
export const STAGE_LOOK = {matte: 1, rim: 0, depth: 0.3, sheen: 0, glow: 0.35} as const;
