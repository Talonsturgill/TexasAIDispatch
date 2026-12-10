# Round 3, film director. velocity-2026-12-10-3

Narration untouched. copy.json headlines and bodies and vo_script.txt are as recorded. Backups of the round 2 plan, builder, scenes and copy_platforms are in `_src/r0_backup/` (`*_before_r3.*`). The scenes are built by `_src/build_r1.py` and the plan by `_src/plan_r3.py`, so the HTML and the plan stay in step.

## The judge's five folder fixes
- S8 (+4). scene_plan.json `key_idea` records three metaphors for the conflict of interest: work badges lifted at the dais, one person on both sides of a counter, a SpaceX logo on the vote board. Each has a for and an against. Badges win because they show exactly what the sources say (two of three members employed by SpaceX) and land on "work" at 9.55. The other two overstate the facts, and the logo also breaks H6 (S8, P5).
- C1 sense (+5). s1-b starbase-commission obstacle is now "Cameron County would not even hear SpaceX's request for its own break." s5-a city-clerk obstacle is now "The 26 payments do not finish until 2051." Both are in the world and sourced (claims c9 and c6) (C1).
- Moving holds and C11 (+4). scene-03: the shake now starts at PEAK.against + 0.2 (15.18) and ends by 15.93. AGAINST lights on the close's first frames (14.98 to 15.08), so the cause comes 0.2 s (6 frames) before the reaction. The mouth stays at rest (0.1) the whole scene, so no one mouths "against" (C11, C2, C9).
- H8 (+3). scene-01: the orange power line now draws from the turbines into the computer hall from 0.66 and reaches it on "SpaceX's" at 1.06 (PEAK.spacex). It is listed in s1-a as `power-line` (H8, P4).
- R2 (+4). s3-b is split on "against". The wide s3-b runs 13.50 to 14.98 (1.48 s) and the new close s3-c runs 14.98 to 16.91 (1.93 s), a 1.4x locked-off close on the board and the member on the right (scene-03 CUT2, VC). In 10.98 to 20.98 the shots are 2.52, 1.48, 1.93, 2.42 and 4.07, so the longest is 2.75 times the shortest. Every 10 s window in the film passes (R2). s3-b peaks on "voted" (gavel up at 13.71) and s3-c on "against" (14.98), within 0.01 s of the rig (P2). In the close the judge's raised arm sits at the left edge and drops out of frame on "hearing" at 16.04. Its shake is over by then, so only one thing moves at a time (C11). Board digits sit at scene x 190 and AGAINST ends near x 760, inside the 177 to 851 safe band (T4).

## Other fixes in the plan
- A5, A6, A7. The sound list is cut to five effects in 36.16 s (stamp 5.40, badge clicks 9.55, split-flap 14.11, beam clank 20.00, binder clip 30.49), about 6 per 45 s, plus the street bed under line 6. The winch and wind (17.12 to 19.3) and the welding under "$5" are gone, so voice, music and one effect is the most that ever plays. Every at_s still equals its rig event. See `sound_note` (A5, A6, A7).
- Copy. copy_platforms.json site_page now points to https://texasaidocket.com/topic/data-centers/. The item page, the Cameron County place page and the Brownsville-Harlingen place page all still say "pending". The topic hub lists the Starbase item by its title and hearing date with no status, and the site builds it. The datacenters atlas is accurate too but only names the facility. The 2026-11-11 article is accurate as of its date, but the engine would introduce it as "the full story". `check_copy_hist.py` is clean on every platform. notes.md is updated.

## Points beyond the judge's 82: none can be earned in the scenes or the plan
I checked every PLAYBOOK section 8 item still below full marks:
- One new fact per sentence (3, S4), voice pace (3, A11) and length (2, L3) all need a re-record. The last word ends at 35.57.
- Effects 4 to 8 per 45 s (4, A6). The plan now passes. The cut still has none, because deck_reel has no sfx path.
- J or L cuts at scene changes (3, R8). These need sound that starts before the cut or carries past it. Only voice and music render, and the engine sets each scene's start and its 0.5 s dissolve, with the voice at VOICE_LEAD. A scene's HTML has no sound and cannot move its own start.
- One signal per key word (3, P6). The engine highlights each word as it is spoken. The scene side now adds one picture signal per key word, and "against" no longer gets a head shake on top of the board. One folder-only route exists. deck_reel.load_copy reads an optional `accent.json` in P, and its `hex` sets the caption's lit-word colour and the headline's number colour. Setting it to the spoken-word white (#F6F8FC) turns the gold pop off with no engine change. That is the caller's call, so I did not make it.

Expected with the five fixes: 82 of 100, and 85 only through P6 (accent.json) or engine sfx and J/L.

## Checks
- `director_room.py check scene_plan.json --script vo_script.txt` lists only "room: the plan never went through the room". `--plan-only` is ok.
- `director_room.py timing --words words.json` lists the same 3 whisper spelling items as round 2 ("A.I.", "worked"). Run against `_src/words_take_spelling.json` it is ok, with all 12 beats on their words.
- node --check passes on all six scenes. Scenes 1 and 3 render the same output on two runs with no NaN, and `linear` appears 0 times. Scenes 2, 4, 5 and 6 are byte-identical to round 2.
