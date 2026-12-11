# THE TEXAS STANDARD

**Read this whole file before you plan a shot, and again before you grade one.** The director, the
critic, the moderator, the art director and every judge read it. It is short on purpose.

## Why this file exists

The owner, December 9th, 2026, after another film came back below the bar:

> "with AI the best thing you could do is just give it a perfect example I've given you more than
> that you literally have a fucking spitting image of a great example ... all i want is fucking
> showstopper videos ... Not only do you have a great example, but you also have me. I've spoken to
> you for hours a day. Coaching, guiding, giving you the principles ... Why the fuck is most of the
> coaching getting lost in between runs?"

What was measured that day:

- His coaching lived in chats and notes that a run never opens. Only the repo reaches a run.
- Each run's judge findings stayed in that run's report card. The next run never read them, so the
  same defects came back film after film (section 3 counts them).
- The model he holds up, the Alaska film, was never in front of the Texas director or judges.

So this file holds three things, and every run reads all three:

1. **His words**, quoted, with dates. Not rewritten.
2. **The model to match**, the Alaska studio's craft, written for this engine.
3. **What the judges keep finding**, rebuilt from every shipped film by `scripts/standards.py`.

**The rule for this file, taken from the Alaska studio:** every time the panel finds something that
was knowable in advance, it comes back here. A finding that recurs across runs is a failure of this
file, not of the judge. New coaching from the owner goes into section 1 the day he gives it, in his
words.

---

## 1. The owner's words

Newest first. Where two of his lines seem to pull apart, the note under them says how both hold.

**December 9th, 2026, on the order of work:** *"reverse the order that we're making our videos
in."* *"You're literally making a fucking slideshow... Our moat is the coding ability. It's the
taste."* *"I just want it made correctly from the get go."* *"Multiple looks. Multiple views...
camera tilt, pan, moving around."*

**December 9th, 2026, on review rounds:** *"It should only have five review rounds... The team has
five rounds to get the score above the... bar. That's it. That's the only option."* Five rounds
reach the bar only if the first cut is already close. That is what this file is for.

**December 9th, 2026, on maps:** *"for future reference when we're generating images, it needs to
be geographically correct."*

**December 8th, 2026, on what was wrong:** *"you just, like, have characters sliding on screen that
are completely irrelevant to the words being said ... It's like you're trying to smash assets into
the story instead of integrating them ... make sure that all of our output goes through, like, an
actual, like, producers and directors room where it actually gets planned out. Step by step, scene
by scene, and actually critiqued."*

**December 8th, 2026, on examples:** *"Why would we do all this trial trial and error when you can
just research what works? ... Like I've given you example after example after example. You know,
especially with like the dream chase guy and stuff. But now you just took that and you instead of
making like crazy good videos, you're now like sliding in a, a person onto the screen ... I need you
to like figure out ways so that our videos are the best in the world. not just glorified
slideshows."*

**December 8th, 2026, on quality:** *"That is our moat. So every single thing that you put up, it
has to express that moat... the quality has to be absolute top tier... I need you to not lose our
quality as we increase our quantity."* *"all I want is for you to watch and listen to the video
before it goes out and make sure it's good."* *"it's not about blocking bad, it's about creating
good."*

**December 8th, 2026, on the library:** *"I wanted you to create the library and then use code to
make videos from the library"* and *"We have coding capabilities. You can code video."* *"can't you
use all that and reuse assets? Like, for example, think of a cartoon. They have the same
characters"* and *"Instead of leaning towards what you can do to make stuff look better. Like, with
skill."* *"Don't you ever burn money and receive no output."*

**December 7th, 2026, on cost and models:** *"I don't care about the price... The Texas films can
cost as much as they need to. All I care about is that they're the best in the world."* *"Use the
best possible model. Always."*

**December 9th, 2026, on models, which defines "best possible model" above:** *"Don't ever run
anything on Fable unless I explicitly say so."* *"Everything should run on Opus 5.5 medium by
default."* Every session, agent and judge runs on Opus 5.5 (`claude-opus-5-5`) at medium effort.

**December 5th, 2026, on music:** *"no two posts ever should use like the same track back to back."*

**December 2nd, 2026, after watching both states' films side by side:** *"the Alaska videos, they
seem, intensely better than the Texas videos. They just seem more like well thought out ... more
digestible ... I made the Alaska one, and so you literally have like the perfect example ... The
quality of the video is really like our lifeline right now ... a lot of it is just these same
characters every single time. There's no real like variety in between two days videos. It's all
just kind of like this glass morphic coloring it just it just doesn't seem smart."*

**November 13th, 2026, on the look:** *"it's very, 2D. It's every, corner is very sharp. Everything
is, faded colors. I want more pungent ... Sometimes I'll see a floating arm in the videos or
something, and it's so 2D. You could tell it's code as art ... I also want the videos to, kind of
bounce around. I don't want them all to be negative. I want them to be educational."*

**November 12th, 2026, on shipping:** *"I need it to run daily and just output a video."*

**How the cast lines hold together.** December 2nd says the same characters every day is what
made the films feel alike. December 8th says reuse the library like a cartoon reuses its cast. Both
hold: the library's people are the cast, and a returning face is fine. What must change from day to
day is the story, the place, what the people are doing, the lead object, the palette and the
opening. A film that looks like yesterday's with new words is the failure he named.

**What his words ask of every film, in one list:**

- Every picture is the thing its line says, happening. Nothing slides in unrelated to the words.
- People act: they do the work the story is about, with their hands, on the beat.
- The camera moves with intent and the views change. It is never a slideshow.
- It is planned scene by scene and argued before it renders, so the first cut is close.
- Nothing floats, nothing is flat and faded, nothing is glass. Maps are geographically right.
- It is smart: it shows how the AI works and has a take, and the tone moves around.
- It is watched and listened to before it goes out.

---

## 2. The model to match

The owner made the Alaska film by hand, and he calls it the perfect example. The Alaska studio's
`docs/craft/DISPATCH_STANDARD.md` is that film's craft written down, built from every Alaska panel
since August. Its engine is different, so its code does not apply here. Its craft does. These are
its rules that carry over, in this engine's terms.

**Ask two questions before building any shot.**

1. What moves, continuously, for the whole time this shot is on screen? Not what event happens.
   What is never still. An event at the top of a shot and one at the bottom leaves a dead middle,
   and dead middles are where the retention notes come from.
2. What is the one thing a viewer is meant to look at, and is it the best-finished thing in the
   frame? The recurring note is never "this is badly drawn". It is "the hero reads plainer than the
   props around it".

**People.**

- Every held figure has idle life: a breath and a weight shift, offset so two people are never in
  step.
- A figure performs on its beats. It commits to a new pose on each beat it is on screen for, a
  few frames before the word, and settles after. A light sweep on a prop does not stop the people
  being statues.
- A prop a person holds sits in that person's hand, placed by the rig's hand anchor, and pivots
  from its grip, never from its centre.
- No card, label or plate ever covers a person's head or face.

**Composition.**

- Compose for the 9:16 frame the panel watches. The top quarter and the floor under the caption
  band each have a job: the subject reaching up into it, the ground the hero stands on, a desk edge.
- No shot is more than about 40 percent empty fill, and the emptiest shots are never the longest
  holds.
- The set shows the place in a thing drawn, not a word printed: the real skyline, the county on a
  wall map, the crop in the field.
- Depth stacks honestly. No ground with sky under it.

**The hook and the end.**

- Something moves in the first half second, and a plate easing in does not count. Use a real
  interrupt: a snap with overshoot, a value slamming to its stop.
- Do not arrive fully painted. If the frame is complete at frame 1, the first seconds have nothing
  to give.
- The end returns to the opening image, changed. Build the open knowing what the button does to it.

**The pre-render habit.** Every check prints what it measured. A check that measured nothing has
failed, not passed. Read the line.

**The Texas films that did best.** The December 4th and 5th films reached about 5,800 views each on
Facebook (Upload-Post, read December 9th), far above the rest. The December 4th film's storyboard is
in `runs/2026-12-04/`. Study what it did before reaching for anything else of ours.

---

## 3. What the judges keep finding

Rebuilt after every delivery by `python3 scripts/standards.py build` from every shipped film's
panel record. The director plans each of these out before the first frame. Each judge checks the
film against each of them first, and a repeat of one is the first defect they rank.

<!-- standards:findings:start (written by scripts/standards.py build, do not edit by hand) -->

Built from the panel record of 27 shipped films in `runs/*/report_card.json`.
0 of the 27 cleared the bar on the panel's own score. The median final score was 6.5. Every film below the bar shipped at the round cap with these defects still in it, so the first cut has to arrive without them.

### 1. The same picture held or repeated (reads as a slideshow)

- **How often:** named in 96 panel rounds across 26 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 17 films.
- **Plan it out:** Every sentence gets a new picture. No view twice in a row, and no composition held past three seconds unless something in it travels across the frame.
- **Judges, 2026-12-09:** "A2, whole film look: glossy 3D CG lit by a warm lamp cut against flat blueprint cards on a v3 board, repeating December 8th's CG cast and top-banner hook. Fix: draw the cast flat in the board palette"
- **Judges, 2026-12-11:** "REPEAT people pose: she never presses the patch"

### 2. People pose instead of acting

- **How often:** named in 86 panel rounds across 25 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 14 films.
- **Plan it out:** Before a shot is drawn, write the verb each person in it performs on the spoken line, with their hands, and change pose and emotion ON the beat. A person with no verb is cut from the shot or given one.
- **Judges, 2026-12-09:** "A1, 0.0 to 4.4 s hook: frame 0 is a paper title card with a static strip and no person, then a neutral wide with the caption over his chest. Fix: open over the shoulder on hands dragging the strip, finger on a scarlet ho"
- **Judges, 2026-12-11:** "REPEAT people pose: she never presses the patch"

### 3. On-screen type collides, wraps or hides

- **How often:** named in 60 panel rounds across 25 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 6 films.
- **Plan it out:** Place every label and heading against the caption band, the chip and the faces at phone size before the render. A string that wraps is rewritten shorter, never shrunk.
- **Judges, 2026-12-09:** "A10, the PER TEXAS TECH source lines under the chips are about 9 px at 540 wide. Fix: enlarge them"
- **Judges, 2026-12-11:** "s6-d opens with the OVER 95% chip still up"

### 4. Picture or words that the claims don't support

- **How often:** named in 35 panel rounds across 21 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 1 film.
- **Plan it out:** Every number, date, name and place on screen or in the voice traces to a claim quote, and every map puts the place where it really is.
- **Judges, 2026-12-09:** "C7, 49 to 55 s: Dy Le is a faceless card and the film ends on a quote. Fix: draw him placing the strip, then the ask"
- **Judges, 2026-12-11:** "s5-a step chips print the numerals 1, 2 and 3, which no claim quote holds"

### 5. The line is never shown, only said or printed

- **How often:** named in 35 panel rounds across 20 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 3 films.
- **Plan it out:** Each scene's picture is the thing its line says, happening. Not a printed word for it and not an unrelated character sliding in.
- **Judges, 2026-12-09:** "C5, the kiosk monitor insert appears three times (16.73, 35.78, 47.83) with typewriter filler, and billions of dollars (45.95) is never visible. Fix: replace each insert with a picture of its own sentence"
- **Judges, 2026-12-11:** "REPEAT line not shown: s7-a one patch on one lab bench over an empty classroom"

### 6. Floating arms, bodiless heads, broken figures

- **How often:** named in 38 panel rounds across 19 films, most recently 2026-12-07, 2026-12-08, 2026-12-11. Still in the shipped cut of 4 films.
- **Plan it out:** Anything held sits in the hand at the rig's hand anchor (figureHandsV3 on an older v3 board). Every arm joins a body, every body has a whole figure, and everything standing casts a shadow.
- **Judges, 2026-12-08:** "s8-a and s10-b hallway patients are cut-out heads behind floating mattress rectangles"
- **Judges, 2026-12-11:** "REPEAT floating part: the hook finger hangs from a bar under the band with no visible hand"

### 7. The ending has no payoff

- **How often:** named in 18 panel rounds across 13 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 2 films.
- **Plan it out:** Plan the button, the throughline object's last state, on the board and look for it in the last frame.
- **Judges, 2026-12-09:** "B9, s2 and the ending: The need is real ties GAO to these tools, which the cautions warn against, and the film never says what happens next. Fix: attribute the GAO link as context only and add the next step (the FleetSpa"
- **Judges, 2026-12-11:** "Ending: the hand outline does not return to the opening press"

### 8. A person cropped or a shot opening empty

- **How often:** named in 23 panel rounds across 12 films, most recently 2026-12-03, 2026-12-08, 2026-12-09. Still in the shipped cut of 4 films.
- **Plan it out:** People are on stage from a shot's first frame and fully inside it, never cut by the edge.
- **Judges, 2026-12-08:** "whip-blur empty frames"
- **Judges, 2026-12-09:** "B5, the monitor insert repeats at 16.73, 33.36, 35.78 and 47.83, typing cuts off mid-word (DEFENSE AGENCIE, CALLED P). Fix: replace s6-a and s8-b with drawn figures and finish typing 0.5 s before each cut"

### 9. The subject reads tiny or flat

- **How often:** named in 14 panel rounds across 10 films, most recently 2026-12-08, 2026-12-09, 2026-12-11. Still in the shipped cut of 1 film.
- **Plan it out:** The thing the line is about is big in the frame and drawn with weight, never a small icon on an empty plain.
- **Judges, 2026-12-09:** "B3, 49.12 to 55.58 (s9-a): the emotional beat (former Vietnamese Air Force pilot, saving lives) plays 6.5 s on a faceless name card with a tiny plane icon. Fix: a person who reacts, or give the aircraft and crew real sca"
- **Judges, 2026-12-11:** "s5-b the monitor list SPONGE PEN EARBUD and its AI MODEL header are too small to read at phone size"

### 10. A person changes identity between shots

- **How often:** named in 2 panel rounds across 2 films, most recently 2026-12-08, 2026-12-09. Still in the shipped cut of 0 films.
- **Plan it out:** One person is one role id and one spec for the whole film. Check each returning person against the first shot they appear in.
- **Judges, 2026-12-08:** "patient changes identity in s5-a and s5-c (pham instead of banks)"
- **Judges, 2026-12-09:** "A4, all scenes: no Lubbock, the window blown out to white. Fix: High Plains cotton stubble and a flat horizon through the window and Texas Tech identity in the room"

<!-- standards:findings:end -->

---

## 4. Knowable in advance (each run adds here)

After delivery, before commit, the run adds one dated line for each panel finding that a better plan
would have prevented, and what would have prevented it. One line each, no story. When a line here
has come back three times, move its rule up into section 2.

- 2026-12-09: the standard was started. Nothing yet.
- 2026-12-11: every judge marked the classroom set as the December 9th film's room. Before casting, check which set and person the last film used and pick a different set (or keep the person off the set) when the library has no fitting second place.
- 2026-12-11: the lead object (the patch) never shared a frame with the person, because the stage has no prop for it. Choose a lead the stage props can carry (monitor, phone, chart, map) or plan the person inside the coded drawing.
- 2026-12-11: a label written "CLAIM · PER SOURCE" makes the shared chrome set the source as a small line with a dash; write sourced labels as "RICE SAYS OVER 95%" so they read at phone size.
- 2026-12-11: numerals on screen ("3 ON TOP", "8 OBJECTS", step numbers "1 IN") were refused where the quote spells the number in words. Print numbers exactly as the claim quote has them.
- 2026-12-11: a single gesture cue per sentence left the stage shots near still and failed the acting check; plan a nod, look or beat about every second word on every stage shot.
