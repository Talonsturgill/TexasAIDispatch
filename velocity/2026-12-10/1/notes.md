# velocity-2026-12-10-1 notes

**Take.** The next local decision on TSMC's proposed $22.6 billion AI chip plant near Wellborn sits with the College Station ISD board. It weighs a 10-year school tax cap that the state's packet values at $354 million, with 167 unofficial speaker sign-ups for a boardroom that seats 125.

**Format.** A coded, voiced video in 8 scenes, drawn as rigged SVG (window.txMotion), plus a separate hero drawing. The music is calmant (Kevin MacLeod library). I chose video because the story has moving parts that can be drawn: a balance tipping toward Arizona, levy blocks leaving the stack, a press that stamps down to the cap while the bond jar fills, water pulsing down a pipe, a crowd raising hands, sign-ups spilling out the door. It opens on a neighbor at her fence and closes on the same fence after dark (L2 loop).

**Timing safety.** No line states an outcome or says "tonight" or "today". Every reference reads "the board takes it up Thursday", and the district's own words say it is not approving construction.

**Overlap with the other two posts.** None. There is no Austin and no Cameron County. The Comptroller is named only in the sources line, and the copy says "the state's review packet". The copy never says "tax break". It says school tax limit or cap.

## Fill or check after alignment
- `vo_script.txt` is **what deck_reel actually speaks**: each headline, then the body's first sentence (reel_voice.plan_lines). This does not match the brief's "bodies only". Scene 8's body repeats its headline, so the question is said once, last. If you narrate bodies only, rebuild vo_script and the plan lines from copy.json.
- `scene_plan.json` timing comes from a 2.6 words-per-second estimate. Fill these from words.json: every line's start_s, end_s and accent_word_s, every shot's start_s, duration_s and action.peak_s, every sound at_s, hook_answered_at_s, length_s and music.bpm (null, because I did not verify the track's BPM). Whisper may write "$22.6" as words. If it does, `timing` will miscount.
- Scene motion events are keyed to the same estimates. For example, the sign gust on "TSMC" is at about 2.5 s and the beam lands on "Arizona" at about 5.5 s. They sit in each scene's frame(t), with the times in the comments. Shift them if the real read differs by more than 0.3 s.
- Length is about 50 s, over L3's 20 to 35 s default. The headline-plus-body read leaves no room to cut without losing a sourced fact.
- `pin.json` uses `scene-08-plate.png`, which has a dark night sky up top for title contrast. Scene 01's plate keeps the cream sourced label under where the pin title goes.
- Sourced labels (scenes 1, 3, 5, 7) are drawing text kept in the plate, at 48 to 58 px, x 120 to about 900, plate y 272 to about 405. That works out to about frame y 972 to 1105, above a two-line caption band. Check one reel frame for any collision.

## Checks run here
- `director_room.py check ... --plan-only` passed. `timing` passed on synthetic word times (structure only).
- `check-copy` showed every platform clean, along with stakes and the reserved list. The `story` (seven-day) check could not run because api.upload-post.com is blocked from this session. **Run it before publishing.**
- `node --check` passed on every scene's scripts. A DOM shim ran build() and frame(t) across each scene's whole hold with no NaN and no unmatched ids. There is no Math.random, no clock and no http reference.
- A crude local SVG raster preview (my own, not Chromium) was used only to fix gross layout: the jar labels, the mile post hidden behind the neighbor's cap, the accent spent on a shirt, and the closing scene being too close to scene 1.

## Claims cut
- 2,099 jobs at about $133,000 (Community Impact, citing the application): not in the state's packet I read.
- "Comptroller approves in one business day" (WTAW headline): the record calls it a recommendation packet.
- ERCOT 345 kV lines and road phases: one source, with a unit typo.

## Uncertain
- Some pages came from the reader's cached copy of the same URL, from November 29 to December 10. The quotes in claims.json are the source's own words.
- The 57 and 110 sign-ups are WTAW's unofficial numbers. The label says UNOFFICIAL, and every caption says "unofficial counts". 167 is a count of sign-ups, which may include the same person twice.
- The speaker timer light in the hero is illustrative. The sourced fact is the two-minute limit.
