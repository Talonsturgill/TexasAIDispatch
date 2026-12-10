# Round 2, film timing editor and film director. velocity-2026-12-10-3

Narration untouched. vo_script.txt and every copy.json headline and body are as recorded. Four kickers changed. The engine never voices kickers (reel_voice.plan_lines voices headline plus body), so the take still fits. Backups of the round 1 plan, copy and builder are in `_src/r0_backup/` (`*_before_r2.*`).

## Timing (P2, P3, H5, L3)
- scene_plan.json is re-keyed by `_src/plan_r2.py`. Every time comes from words.json and animatic.json timeline.starts (0, 5.99, 10.98, 16.91, 23.4, 32.04, end 36.16). Each line spans its scene. hook_answered_at_s is 9.55 ("work") and length_s is 36.16 (P2, H5, L3).
- Accents and peaks: billion 2.48, yes 5.40, work 9.55, County 12.49, against 14.98, promises 18.63, billion 20.53, deal 25.13, million 26.98, vote 33.71, and the s6-b cut on "on" at 34.07. s4-l1 had been 1.13 s off and s6-l1 0.54 s off, and both are fixed (P2).
- The rig PEAKs in `_src/build_r1.py` equal word start minus scene start, to the hundredth. s1 billion 2.48, who 4.70 (cut), yes 5.40. s2 starbase 0.68, two 1.71, work 3.56. s3 county 1.51, it 2.52 (cut), voted 2.73, three 3.13, two 3.74, against 4.00, hearing 5.06. s4 promises 1.72, at 2.42 (cut), five 3.09, billion 3.62, hundred 5.08, jobs 6.31. s5 side 1.01, deal 1.73, over 2.31 (cut), million 3.58, 26 4.54, 2051 7.09. s6 workers 1.10, vote 1.67, on 2.03 (cut). The scenes are rebuilt from it, so the HTML and the PEAKs stay in step (P2).
- Every cut now lands on its word: s1-b on "Who", s3-b on "It", s4-b on "At", s5-b on "Over" and s6-b on "on" (P2, R1).
- The longest gap without a visual change is s5-b, 4.54 to 7.09 (2.55 s), where the camera keeps drifting. Every other gap is under 1.3 s, and the payoff hold is named (P3, detector 4).
- Sound at_s values equal their visual peaks (A7).
- The raw `timing` run still lists 3 items. All 3 come from whisper spelling, not timing. Whisper writes "A.I." for AI, which norm() splits into two words. That pushes "yes" out of line 1 and gives 71 words against 70. Whisper also writes "worked" for "work". The take transcript in animatic.mp4.render.json reads "AI" and "work", so there is no fact or voice flag. With only those two spellings set to the take's (`_src/words_take_spelling.json`, timestamps untouched), timing reports ok with no problems.

## Judge faults from the sister posts, checked here
- P4, kickers. The engine draws the kicker at full opacity from each scene's first frame (deck_reel.text_layers, delay 0.0). Four kickers showed words before the voice said them, so they are changed to words spoken within 0.1 s of their scene start (P4):
  - STARBASE showed 0.68 s early. It is now WHO ("Who" at 6.03, scene start 5.99).
  - CAMERON COUNTY showed 0.93 s early. It is now SPACEX ("SpaceX" at 11.0, scene start 10.98).
  - STARBASE'S SIDE showed "side" 1.01 s early. It is now STARBASE'S (23.5, scene start 23.4).
  - SPACEX WORKERS showed "workers" 1.10 s early. It is now empty, and the engine draws no kicker row.
  - TAX BREAK (0.21 on the cover) and IN RETURN (0.09 and 0.30) stay. velocity scene_problems is clean.
- P4, headlines. Headlines are voiced word for word and the engine sets them whole within 0.45 s of each scene start, so a headline shows its last words up to about 4 s before the voice says them (s1 "campus" at 3.96, s6 "tax break" at 2.93 after the cut). I cannot change them without re-recording. The fix is engine side, a word-by-word headline reveal (P4, T6).
- P4, lists. Every shot now lists every element in frame, each with words of its own line and the time it is in frame. That covers the kicker and the headline separately in every shot of their scene, plus the desk, site plan, computer hall and approval box (s1), the dais and agendas (s2), the bench, court, folder and gavel (s3), the site, crane and steel (s4), city hall, window, counter, tray and clip (s5), and city hall, notice board and posted agreement (s6) (P4).
- T4. All prop words sit inside reel x 120 to 900 and y 240 to 1248 at both push extremes (scale 1.08 to 1.156, plate top 700 to 674). The labels are now at scene y 204 to 304, which is reel 920 to 1028, clear of the 1038 caption top and of the art's top fade. Measured scene x extents: $24B label 190 to 703, $5B 186 to 537, 100 560 to 842, OVER $556M 184 to 732, CAMERON COUNTY 372 to 720, tally 340 to 500, AGAINST 540 to 723. The safe scene band is x 177 to 851 (T4).
- T4, s3-a. The folder tab ran over the bottom of CAMERON COUNTY as it slid under the plaque, so the folder now rides 12 px lower (T4, T5).
- T5, size. In the reel, prop words are 54 px (50 in the scene), key numbers 91 px ($24B, $5B, 100, $556M), the tally 108 px and AGAINST 60 px. The engine sets the kicker at 48, the headline at 60 to 96 and the captions at 66 (T5).
- T5, contrast, WCAG ratios from the palette:
  - Label words, cream #E9E4D3 on #17212E: 12.76:1.
  - PER CITY NOTICE and PER KRGV, sand #D6C6A0 on #17212E: 9.62:1.
  - CAMERON COUNTY, ink #16181D on #D6C6A0: 10.52:1.
  - Tally digits, cream on ink: 13.96:1.
  - AGAINST, orange #E4622B on ink: 5.14:1.
  - Engine text, sampled from animatic frames (JPEG, approximate): kicker 8.6 to 12.9:1, headline 13.8 to 17.3:1 (T5).
- C1 and detector 2. The s3-a hand that pushes the folder was an unlisted character. It is now cast spacex-rep, named as "SpaceX", E1, with "SpaceX asked", a verb, an objective and an obstacle. In s6-a the neighbour, who was idle until "vote", now glances at the badge on "workers" and turns to the raised hand on "vote". Every other character acts on its words. No character is unlisted or idle (C1, C2, detector 2).
- Payoff hold. s6-b is a named payoff_hold, a hard cut on "on" to the posted agreement in frame 0's framing, locked off from 34.07 to 36.16 (2.09 s). It replaces the push, which used to land with about 1 s left. The worker's raised hand drops at the cut, so no arm reaches into the held frame. The replay starts on the matched page (R3, L2, M1).
- s6-a. The push is gone, and the window light that went dark at 2.0 s for no reason is removed (M1, detector 13).
- Pronouns. The plan and rig comments give no one a gender.

## Checks
- `director_room.py check scene_plan.json --script vo_script.txt` lists only "room: the plan never went through the room". `--plan-only` is ok.
- `director_room.py timing` lists the 3 whisper spelling items above. Against the take spelling it is ok.
- node --check passes on all six scenes. Every scene runs build and frame under a DOM shim at 30 fps over its full length, twice, with identical output and no NaN. librsvg previews were checked at the key times.

## Open, for the caller or the engine
- Headline early words (above) need an engine word-by-word reveal, or new headlines and a re-recorded voice.
- norm() in director_room.timing splits "A.I." from whisper into two words. Normalizing dotted acronyms there would let the raw run report clean.
- Line 6's first word ("Should", 32.00) starts 0.04 s before scene 6 does (32.04). That is engine placement (H2).
