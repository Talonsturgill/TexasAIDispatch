# velocity-2026-12-10-1 notes

**Take.** TSMC applied to the state for a 10-year limit on school operating taxes for its proposed $22.6 billion chip plant near Wellborn. The limit needs both College Station ISD and the governor's office to agree. The state's 20-year analysis estimates TSMC would pay $354 million less. Most speakers at the December 7 town hall opposed the plant, and 167 unofficial sign-ups chased 125 seats at the board's December 10 hearings.

**Format.** A coded, voiced video in 6 scenes, drawn as rigged SVG (window.txMotion), plus the existing hero drawing (untouched). Music is calmant (Kevin MacLeod library). Scenes: 1 fence posts flag up for ten years and the dashed TSMC plant rises behind the oaks, then the WELLBORN sign; 2 the TSMC envelope drops into the STATE tray and a door with DISTRICT and GOVERNOR'S OFFICE locks waits on the trustee's key; 3 the red top of a school tax stack moves to a TSMC pallet over a 20-year ruler with 10 red years; 4 a press holds the operating jar at the cap while the bond jar fills, then the trustee rolls up the plant blueprint; 5 the town hall from the stage, push in, hard cut to the resident at the mic; 6 the boardroom fills its 125 seats, 42 red figures bunch at the door, and the camera pushes through the window to scene 1's opening view (L2 loop).

**Timing safety.** No line says today, tonight or Thursday, and none states an outcome. Copy says the hearings were scheduled for December 10. The district's own words say it is not approving construction. Bond taxes on full value is in voice, picture and copy.

## Estimates, fill after alignment
- Every time in scene_plan.json is an **estimate** at 2.6 spoken words a second, 0.3 s between sentences, 0.55 s between slides. Fill from words.json: each line's start_s, end_s and accent_word_s, each shot's start_s, duration_s and action.peak_s, each sound at_s, hook_answered_at_s, length_s and music.bpm (null, not verified).
- Scene motion is keyed to the same estimates (local seconds in each scene's frame(t)): s1 flags about 1.5 ("10-year"), plant rise 5.35 ("$22.6 billion"), sign gust 8.4 ("Wellborn"); s2 tray 1.75 ("state"), locks 2.9 and 3.7, key 4.8 ("agree"); s3 lift 1.6 ("$354 million"), ruler 5.2 ("20-year"); s4 jar full 1.8 ("full"), roll-up 5.15 ("construction"); s5 push 1.7 ("opposed"), cut 3.15, chop 5.5 ("wrong location"); s6 167 pops 0.45, seats 2.55 to 3.1 ("125"), window push 7.3 to 8.3. Shift any that land more than 0.3 s off the real word.
- Estimated length is about 42 s, about 96 words. That is over L3's 20 to 35 s default and over the brief's 40 s. The next cut would be the second sentence of scene 4 ("The district says it isn't approving construction."), but that is a mandatory, so I kept it.
- Whisper may write "$22.6", "$354" or "167" as words; check the timing step.

## Risks to check on the first render
- Sourced labels are drawn in the plate below the caption band (plate y about 560 to 1130, frame y about 1260 to 1830). That keeps them clear of captions, but some sit low in the frame where platform UI can cover them (T4). Check one reel frame per scene.
- Headlines in scenes 1 and 5 are 7 words, over T6's 6. Each holds the stake; cut "school" or "town hall" if the room disagrees.
- pin.json now uses scene-06-plate.png, which does not exist until the plates are rendered. The old animatic*, motion_plates.json, render_report.json and words.json in this folder are from the old 8-scene cut and are stale.
- Engine faults left alone: uniform crossfades (R7), the dark headline band (C10), late captions (T1), silent music before the voice (H2, A2), fade to black at the end (L1) and voice pace (A11).

## Checks run here
- `director_room.py check scene_plan.json --script vo_script.txt --plan-only` passed.
- `check_copy_hist.py` with the major reason passed with no problems on every platform.
- `node --check` passed on every scene's scripts. A DOM shim ran build() and frame(t) across each scene with no NaN and no unmatched ids. No Math.random, no clock, no http reference.
- A crude local SVG raster (my own, not Chromium) was used to fix layout and to compare scenes with velocity's thumb at 0, 4 and 7.9 s: the closest pair differs by 30.2 against the 6.0 near-duplicate floor.

## Claims changed or cut
- "TSMC asked the district" is wrong; TSMC applied to the Comptroller, and the district and governor's office must both agree (new c23, Comptroller process page).
- $759M, $405M and $354M are totals over the state's 20-year analysis (2027 to 2046); the limit runs 2032 to 2041 (c6, new c22). Never set next to "10-year" as a 10-year figure.
- Cut: "county town hall" (no host named), "hand-lettered" signs and the NO TO TSMC sign and its woman, the SIGN-UPS 125 counter, "Thursday ... takes up", the water, power and noise scene (kept in LinkedIn copy as what presenters said), the seven-hours line, self-citation of our own site.
- Earlier cuts stand: 2,099 jobs at about $133,000, "Comptroller approves", ERCOT 345 kV lines, 77 speakers.
- Our site page (texasaidocket.com/item/tx-2026-0261) says the Comptroller "decides it". That is outside this folder; the editor should fix it.
