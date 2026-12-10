# Round 2, timing editor and director. velocity-2026-12-10-2

Cut checked: animatic.mp4 of 17:09 (40.69 s, scene starts 0.00, 5.77, 13.18, 20.05, 26.25, 34.06), words.json, animatic_frames, animatic_fix.json.

## Timing (film-timing-editor)
- scene_plan.json: every line start/end, accent, shot start/duration, action peak, pose swap at_s and sound at_s refilled from words.json; hook_answered_at_s 31.61 ("half"), length_s 40.69; `timing` reports nothing to fix (P2, C5, H5, L3). Scripts: _build/fill_timing_r2.py, _build/plan_text_r2.py.
- Every rig constant reset to (accent word start minus scene start), exact, so every peak sits on its word well inside 0.3 s (P2): S1 HALF 0.83, BTC 5.52; S2 COIN 4.39, NOV 5.75; S3 WEAK 1.64, OAI 3.82, ANT 4.68; S4 SOLD 0.62, FELL 2.12, DEC 5.28; S5 LAND 2.47, HALF 5.36; S6 BILL 0.15, CITY 1.72, YOU 3.29. Script: _build/patch_scenes_r2.py.
- In-scene cuts moved to the start of each body sentence (R6, P1): S1 3.95, S2 5.13, S3 3.75, S4 4.85, S5 4.65, S6 2.85.
- S2 board flips one digit per number word across the real 2.6 s "$91,336", the $ last on "dollars" (P2, P4).
- H2 first word at 0.21 s and A2 music at 0.02 s both hold in this cut; no change.

## Director's pass on the frames
- S2 calendar insert, flagged dead 10.2 to 13.2 s (detector 4, M5, P3): the hand now pulls the page, the page falls out of the insert, and the hand rings NOV 2025 in red on "2025" (12.17 s); hand and ring moved out of the torn page's group so they stay on screen.
- S5 shot b, flagged held still 31.5 to 34.1 s (detector 4, P3): first-buy bar pops and the FIRST BUY mark turns red on "first" (32.52), the 52% sourced label stamps on "price" (33.04).
- S1 (P3, line of 3.8 s): tag jolts again on "$10 million" (1.52) and the outline flashes with the hands opening on "How?" (3.00).
- S4 (P3, 2.7 s gap after "fell"): the 8.1% sourced label stamps on "8.1%" (23.46) instead of at the cut.
- S3 (P3): both lenses flash on "models" (19.38).
- S6 (P3, L1, L2): stack jumps on "$10 million" (38.14); loop shot now cuts in on "Bitcoin" (39.14 to 40.69, was 0.54 s) and the two hands clamp the stack on the word, so the last frame matches frame 0 for 1.5 s.
- Frame-edge clipping fixed (T4, visible in frames 3.81, 16.53, 39.42): S1 shot b reframed (k 1.2, cx 690) so $10 MILLION stays whole; S3 shot a pulled to k 0.9 (shot b k 0.74) so both AI MODEL housings sit inside the frame; S6 close-up reframed (k 1.35, cx 520) so the YOUR CITY stack stays whole.
- Not changed: copy.json, vo_script.txt, claims. No fact problem forces a word change.

## Open, for the owner of the engine layout
- T4 applied to art text: with ART_TOP 700 the scene's y 0 to about 536 is the only part above reel y 1248, and its y 335 to 548 is the caption band, so every prop word drawn below it ($91,336 board, $47,804 readout, OPENAI and ANTHROPIC plates, SELL keys, HB 815 page) lands in the bottom UI zone. The gate measures only the engine's own text boxes. Moving all prop words into the strip (y 204 to 335) is a layout decision, not made here.

## Checks
- `director_room.py timing scene_plan.json --words words.json`: ok, no problems.
- `director_room.py check scene_plan.json --script vo_script.txt`: lists only ["room", "the plan never went through the room"] (moderator and judge next). --plan-only: ok.
- node --check and a two-run determinism test (_build/rig_test_r2.js) pass on all six scenes; all SVGs parse; librsvg previews in _build/prev_r2. Plates, PNGs and the animatic in P are now stale and need a re-render.
