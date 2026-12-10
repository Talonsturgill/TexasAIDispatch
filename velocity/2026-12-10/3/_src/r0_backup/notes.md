# velocity-2026-12-10-3 notes

**Take.** SpaceX's $24 billion gas-fired AI power plant got its tax break from a Starbase commission where two of three members work for SpaceX, 22 days after Cameron County refused to even hold the hearing.

**Format.** A coded, voiced video. Seven SVG scenes (1080x1350, 12 s rigs) plus hero.html. Chamber, then the mechanism cutaway (gas in, turbines, power out to racks), then the county refusal, the badges in close-up against the chamber's back wall, what SpaceX promises, what Starbase gets, and the question on the street outside city hall (two neighbours, one with a SpaceX badge, at the posted notice). No loop back to frame 0. Sourced chips are on scenes 1 to 6. No map. No Musk likeness. No logo. Brownsville is not in any headline.

**Fair point against (carried in copy).** At least $5B and 100 jobs. SpaceX pays for roads and utilities. Over $556M is guaranteed through 2051. County and school taxes stay.

**Claims cut.**
- Landfill: unconfirmed, and the X post refused the fetch.
- Starbase vote count: no source gives it.
- Fuel cell permit: only one source.
- City abatement length and percent: only one source. The 10-year 100% figure was the county request.
- About 500 residents: one source, from 2025.

**Date fix.** The brief said Tuesday. Every source says Wednesday, December 9. The copy says Wednesday.

**vo_script deviation.** deck_reel/reel_voice voices headline plus the first sentence of the body. So each vo_script line is the real spoken line: headline, a period, then the body. Scene 7 is only the question, because its body equals its headline. scene_plan lines match that, so `director_room check --plan-only` passes against the real voice.

**Fill after alignment.**
- Every `start_s`, `end_s`, `duration_s`, `accent_word_s`, `peak_s`, `at_s` and `hook_answered_at_s` in scene_plan.json. These are estimates at 2.85 words per second. Total about 56.6 s.
- `music.bpm` is null.
- The `PEAK` values at the top of each scene script in `_src/build.py` are seconds from scene start, keyed to the same words.
- Then `python3 _src/build.py` and `python3 _src/plan.py`. plan.py reads `_src/timing_est.json`, so drop the real word times there in the same shape.

**Uncertain.**
- Commission makeup is from November reporting (Newsweek, Tribune).
- The mayor's quote is from KRGV only, so it is used only as attributed.
- The seven-day dedupe could not run because the Upload-Post host is blocked here. check-copy is clean apart from that story check.
- Some object lettering sits in the lower plate, outside the T4 zone, and may sit under the caption band: MW panel, vote board, NO HEARING, bill rows.
- No browser was available, so frames were checked with a rough rasterizer only. Give the scenes a real render look.

**Redraw after the first real render.** Scene 7 is a new picture (street, two neighbours, the posted notice), with no AYE or NAY and no vote tally. Scene 4 is a close-up on the badges against the back wall, so it no longer repeats scene 1. Hands that slid under papers in scenes 1, 3 and 6 now rest on top. Scene 5's free arm hangs naturally. Scene 6's window moved below the chip. LinkedIn copy no longer says three commissioners voted.
