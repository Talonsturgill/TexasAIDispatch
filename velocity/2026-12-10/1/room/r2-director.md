# Round 2, film timing editor and film director. velocity-2026-12-10-1

Narration untouched. vo_script.txt and every copy.json headline and body are as recorded. Only two kickers changed (they are never spoken).

## Timing (P2, P3, H5, L3)
- Every line, shot, peak and sound time in scene_plan.json now comes from words.json, each peak at its accent word's start (P2).
- Each scene's frame(t) starts at its animatic.json start (0, 8.81, 13.53, 20.66, 28.93, 35.9) and every rig peak equals accent start minus scene start to the hundredth: 1.01, 5.35, 8.13 / 1.36, 4.38 / 1.93, 6.26 / 1.84, 4.84 / 1.10, 5.48 / 0.14, 6.34 (P2).
- hook_answered_at_s is 13.19 on "agree", length_s is 45.03 (H5, L3).
- s5-l1's accent is now "speakers" (30.03), since whisper hears "oppose" and the camera push lands on "speakers" (P2).
- s6-l2's accent is now "What" (42.24), where the dive through the window lands. Whisper puts "first" after the voice ends (P2).
- Each line has a visual change at least every 3 s. The one gap is in s4-b, 25.91 to 28.93, which is caused by the voice fault below (P3).

## Judge faults checked on this post
- T4. Every prop word was at scene y 560 to 1130 (reel 1260 to 1830). All of it now sits in a screen-space word strip at scene y 224 to 336, x 160 to 860, joined to its object by a leader, and stays inside reel y 240 to 1248 and x 120 to 900. World lettering is gone: the 10 YRS plate, TSMC on the outline and envelope, the lock placards, the jar labels and FULL VALUE (T4).
- T5. Strip words are 48 px or more and key numbers 92 to 110 px. STATE (60 px) and WELLBORN are drawn into the world but land inside the strip (T5).
- P4, kickers. The reel draws the kicker for the whole slide and the voice speaks only the headline and body. COLLEGE STATION ISD showed "district" 2.2 s early, so it is now THE APPLICATION, and the district's name moved to its lock tag on "district". THE STATE'S MATH showed "state's" 5.8 s early, so it is now TSMC'S TAX BILL. The other four kickers already showed no words before the voice says them (P4).
- P4, lists. Every shot now lists every element in frame, the kicker included, with words from its own line. That covers the door and locks in s2-a, the flagged fence through s1-b and s1-c, the stack and pallet in s3-b, the boardroom and window in s6-a, and every tag and label with its time (P4).
- P4, early words. Every tag lands on its own word and leaves before the next sentence starts (P4, R1).
- C1 and detector 2. In s5-b the queue and rows now have entries and nod on "common". Both trustee appearances have verbs, and the s4-b hand enters by E1 on the roller. No character hovers or bobs, and no unlisted character is in frame (C1, C3).
- Payoff hold. s6-b is a named payoff_hold, 42.24 to 45.03 (2.79 s), on scene 1's frame 0 framing. It is the film's longest still shot, and the replay starts on a matched image (R3, L2).
- One signal per key word. The s2 lock jolts and the s2-b padlock clinks are gone, and the 10 YRS plate no longer competes with the flags (P6).
- Sound effects, 7 sfx and one ambience. Each at_s equals its visual peak and has a reason. Their mix is engine work, left as merged (A7, A5).
- Music ending A9 is left to the engine, as instructed.
- Pronouns. The plan and rig comments no longer give the trustee or the speaker a gender.

## Open, caller or engine to decide
- Voice fault. The recorded line 4 clip says "The district says it isn't approving construction." twice (words.json 23.56 to 26.48, then 26.48 to 29.44). Audio energy shows three speech runs in that clip, so this is in the take, not a whisper error. The fix is to retake or trim after the first "construction." Clips are cached by line text, so a rerun reuses this take unless the cache entry is cleared. Until then, timing reports s5-l1, s5-l2 and s6-l1 unmatched and 91 words against 85. With the repeat removed (and "Most" back), the same plan times clean. If trimmed, s5 and s6 move about 2.96 s earlier in the plan, and the rigs stay valid because their times are scene-local.
- Whisper also drops "Most" and hears "oppose" for "opposed". That is an ear check, engine side (T1).
- `check` lists only "room: the plan never went through the room".
