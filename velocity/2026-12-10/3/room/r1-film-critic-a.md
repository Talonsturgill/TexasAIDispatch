# Round 1, film critic A (the swipe-away viewer). velocity 2026-12-10/3

Premortem. The film is out and the 3-second hold is poor. Here is why viewers left, most serious first.
Timestamps are animatic seconds (words.json / animatic.json). Pixel figures are on the 1080x1920 frame.
Engine items (captions follow the voice, music from frame 0, last-shot hold, music's own ending) were left alone. Nothing in those areas looked wrong.

1. **0.0 to 53.8, every scene. T4, C10, detector 10.** The layout is a text slide sitting on top of a cartoon. y 0 to about 950 is a static headline card over an empty dark gradient (y 560 to 950 is blank in every scene). All acting and every story prop sits at y 1250 to 1920, which is the Reels UI zone. Characters fill 20 to 31% of frame height: commissioners at 0.0, worker at 31 to 39, resident at 40 to 49. Only s4 gets near 35%. On a phone the moving part is under the buttons and what's left reads as a card.
2. **Hook, 0.0 to 3.0. H3, hook test Q2, H5.** By 3.0 the words have only said "Who gets to say yes to SpaceX?". There is no stake a Texan feels yet. "tax break" lands at 4.0, "$24 billion" at 4.78 and "power plant" at 7.07, and the $24B only shows in chip text. The voice then "answers" the question with "Starbase" at 2.96, which deflates it. The real answer (two of three commissioners work for SpaceX, the mayor is a SpaceX VP) is beat 4 of 6 at 26.2 to 30.1, 23 s past the 4 to 8 s decay point.
3. **23.9 to 27.4, s4-a. P4 (the kicker rule), P2, H5.** By about 24.3 the headline already shows "Two of Starbase's three commissioners work for SpaceX". The voice says "work for SpaceX" at 26.2 and the badge swing comes at 26.8, so the film's payoff is read about 2 s before it is spoken or acted. The same leak happens in every scene:
   - 0.0: "to SpaceX?" is on screen. It is spoken at 1.91.
   - about 16.6: "hold a hearing". Spoken at 18.3.
   - about 30.5: "100 full-time jobs". Spoken 32.4 to 34.8.
   - about 39.8: "by 2051". Spoken at 43.12.
   - about 50.1: the whole question. Spoken until 53.38.
4. **46.5 to 49.9, s6-b and s6-c. T4, T5, P1, P7, P3.** The tax bill payoff is off frame. The CITY row sits at about y 1845 in text about 25 px tall. COUNTY is cut by the frame's bottom edge. SCHOOL is fully below the frame. So "but county and school taxes stay" has no visible picture. 44 to 49 is also the lowest motion in the film (frame-diff 0.9 to 1.7, against 3 to 10 elsewhere).
5. **16.5 to 23.4, s3-a and s3-b. T4, T5, P7.** The scene's two story props can't be read.
   - The NO HEARING stamp is about 20 px tall at y about 1760.
   - The vote board digits are about 42 px at y about 1285, below the safe area. At 18.8 the caption box covers the top of the board.
   - Muted, "3 to 2 against" depends on the chip alone.
6. **7.4 to 16.1, s2-a. P4, T4, T5.** The MW counter counts 1 to 750 MW at y about 1490 in text about 30 px tall. It runs during s2-a, whose props_and_labels is empty. "750 MW" is never spoken, and the plan says it carries "air permit". The whole of s2 is 8.7 s describing the plant between the hook and its answer. The b1 to b2 link is labeled THEREFORE but plays as "and" (S2), right where viewers swipe.
7. **Plan props_and_labels. P4 (hard).** Some on-screen elements are in no shot's lists:
   - The kicker labels STARBASE, WEDNESDAY NIGHT / 22 DAYS EARLIER / WHO DECIDES / WHAT SPACEX PROMISES / WHAT STARBASE GETS / YOUR CALL.
   - The headlines.
   - Chip words the voice never says: INITIAL PHASES, PER CITY NOTICE, BY 2030, IN 26 PAYMENTS.

   Some chips also show in shots that list none, with the number up before it is spoken:
   - chip-24b from 0.0 in s1-a. "$24 billion" is spoken at 4.78.
   - chip-35 from 7.4 in s2-a. "35" is spoken at 15.03.
   - chip-32 from 16.5 in s3-a. "3 to 2" is spoken at 22.13.
8. **Every scene. T6, detector 10 and 13.** Three text layers say the same words: a 7 to 10 word headline that repeats the voice, the caption and the chip. For example, from 1.5 to 3.0 "Who gets to say yes to SpaceX?" is on screen twice. The eye is reading the whole time, never watching.
9. **0.0 to about 1.0, and all scenes. T4, T5.** During the opening pull-out the chip text starts at x about 85, left of 120. In every scene the chip box border runs to x about 983 to 1017, past 900. Chip text cap height is about 33 px, which is roughly a 46 px font, under 48 (moderate confidence).
10. **All 6 scene changes. R7, detector 6, R5.** Every scene change is a dissolve of about 0.3 s. The sound and motion record shows cuts 0 and "~~~" at each change. The plan names hard cuts for topic turns. One transition type is used for 100% of changes.
11. **Shots s1-b, s2-b, s4-b, s6-b, s6-c. R2, R4, M6.** The second shots in the plan, including s4-b "close" and the s6-b and s6-c closes on the bill, render in the same framing as the shot before. Each scene plays as one locked set-up:
    - Lengths are 7.4, 8.7, 7.4, 6.4, 9.5, 10.3 and 4.1 s.
    - No 10 s window has a 2x spread.
    - There is no insert, push or reaction shot.
    - The plan marks 12 of 13 cameras "locked off".
12. **4.0 to 8.0. R9.** The re-engagement number, $24 billion at 4.78, lands with no structural change. The framing stays the same and the chip has been up since 0.0.
13. **30.1 to 49.9, lines s5 and s6. A11, L3, S4.** The voice reads at 135 wpm against the 160 to 185 target, and the runtime is 53.8 s against the 20 to 35 s default. Lines 5 and 6 are 20 s of stacked figures linked with "and": $5B, 100 jobs, hiring, roads, $556M, 2051, zero.
14. **49.7 to 53.8, s7-a. C4, L2.** The planned turn of the two neighbours toward each other on "vote" (51.49) doesn't show. Both face the camera and only the badge wearer's hand moves, so the closing question gets no reaction. The ending doesn't loop to frame 0, which the plan admits.
15. **animatic_fix.json. Process.** The gate record says passed false, with voice_to_music -104.8 dB, though the brief calls it passed. Measured, the stems are -14.0 LUFS (voice) and -31.0 LUFS (music), so this looks like a meter fault, not a mix fault. The record still shows a failed gate.

Verdict: not ready. Hard fails on T4, T5 and P4, and the hook doesn't hold. The three that matter most are #1 (a text card on top, the acting buried in the UI zone), #2 (no stake by 3 s, and the real answer buried at 26 s) and #3 (the headlines show every payoff before it is spoken).
