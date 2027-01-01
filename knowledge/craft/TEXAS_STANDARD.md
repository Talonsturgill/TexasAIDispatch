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

Built from the panel record of 38 shipped films in `runs/*/report_card.json`.
6 of the 38 cleared the bar on the panel's own score. The median final score was 6.5. Every film below the bar shipped at the round cap with these defects still in it, so the first cut has to arrive without them.

### 1. The same picture held or repeated (reads as a slideshow)

- **How often:** named in 119 panel rounds across 36 films, most recently 2026-12-30, 2026-12-31, 2027-01-01. Still in the shipped cut of 26 films.
- **Plan it out:** Every sentence gets a new picture. No view twice in a row, and no composition held past three seconds unless something in it travels across the frame.
- **Judges, 2026-12-31:** "Hook leaves FALLS? alone on line two and repeats the last two films' typed band. Break after AI, or set it on one line"
- **Judges, 2027-01-01:** "REPEAT: captions cover the action. s2-b drum contact, s4-c GO finger, s8-c levers, s8-d tracks, s9-a drum base, s1-b cab side, s5-a knee, s6-d the stake's foot. Raise each subject 100 to 150 px"

### 2. On-screen type collides, wraps or hides

- **How often:** named in 85 panel rounds across 36 films, most recently 2026-12-30, 2026-12-31, 2027-01-01. Still in the shipped cut of 16 films.
- **Plan it out:** Place every label and heading against the caption band, the chip and the faces at phone size before the render. A string that wraps is rewritten shorter, never shrunk.
- **Judges, 2026-12-31:** "Captions cover the action: s2-c hides planting arms and torso, s8-b lower hand and hip, s9-c waist, s6-a, s4-a hands, s7-d lower hand. Raise the figures 100 to 150 px or scale down"
- **Judges, 2027-01-01:** "REPEAT: captions cover the action. s2-b drum contact, s4-c GO finger, s8-c levers, s8-d tracks, s9-a drum base, s1-b cab side, s5-a knee, s6-d the stake's foot. Raise each subject 100 to 150 px"

### 3. People pose instead of acting

- **How often:** named in 107 panel rounds across 35 films, most recently 2026-12-30, 2026-12-31, 2027-01-01. Still in the shipped cut of 24 films.
- **Plan it out:** Before a shot is drawn, write the verb each person in it performs on the spoken line, with their hands, and change pose and emotion ON the beat. A person with no verb is cut from the shot or given one.
- **Judges, 2026-12-31:** "People pose: s7-d the tag hangs clear of his hands"
- **Judges, 2027-01-01:** "REPEAT: people pose. s3-b and s9-c, Gaines stands frontal with both arms hanging. Raise his palms in s3-b, and have him reach for the belt in s9-c"

### 4. Picture or words that the claims don't support

- **How often:** named in 46 panel rounds across 28 films, most recently 2026-12-24, 2026-12-25, 2027-01-01. Still in the shipped cut of 4 films.
- **Plan it out:** Every number, date, name and place on screen or in the voice traces to a claim quote, and every map puts the place where it really is.
- **Judges, 2026-12-25:** "Picture contradicts the line, s7-a 41.3 to 43.5 s: the orange spray route runs across the bare patch on 'where not to spray'. Fix: bend the route fully clear of the patch from the first frame"
- **Judges, 2027-01-01:** "REPEAT: place. The junipers are pointed, tiered firs in nearly every exterior, largest in s2-b (4.8 to 6.2 s) and s6-d, so Bell County reads as mountain forest. Redraw as low, rounded, multi-trunk ashe junipers, lopsided"

### 5. Floating arms, bodiless heads, broken figures

- **How often:** named in 54 panel rounds across 27 films, most recently 2026-12-30, 2026-12-31, 2027-01-01. Still in the shipped cut of 10 films.
- **Plan it out:** Anything held sits in the hand at the rig's hand anchor (figureHandsV3 on an older v3 board). Every arm joins a body, every body has a whole figure, and everything standing casts a shadow.
- **Judges, 2026-12-31:** "s8-b flagpole ends in a rounded stub with no shadow. Sink it in soil and add a shadow"
- **Judges, 2027-01-01:** "REPEAT: broken figures. s6-b bare hand above the ledge with its sleeve hidden. s3-a pointing arms tangle across torsos. s3-c closed fists rest on the wheel. s9-c fingers are detached. s7-d/e hands lie apart from his body"

### 6. The line is never shown, only said or printed

- **How often:** named in 51 panel rounds across 27 films, most recently 2026-12-25, 2026-12-31, 2027-01-01. Still in the shipped cut of 9 films.
- **Plan it out:** Each scene's picture is the thing its line says, happening. Not a printed word for it and not an unrelated character sliding in.
- **Judges, 2026-12-31:** "Line not shown, s2-b into s2-c (8.5 to 8.8 s): night lands on blurred empty ground, then the chip covers the falling bat. Start the bat in frame clear of the chip and end the chip at the cut"
- **Judges, 2027-01-01:** "REPEAT: line not shown. s9-b (41 to 42.5 s), the roller is already between the walls while the voice says home jobs aren't feasible. Wedge it outside an opening narrower than the drum"

### 7. A person cropped or a shot opening empty

- **How often:** named in 36 panel rounds across 21 films, most recently 2026-12-26, 2026-12-29, 2027-01-01. Still in the shipped cut of 9 films.
- **Plan it out:** People are on stage from a shot's first frame and fully inside it, never cut by the edge.
- **Judges, 2026-12-29:** "Cropped subject. The tablet runs off the right edge in s1-c (3.3 to 4.8 s) and touches it in s9-a as the push ends. Fix: move it 80 px left in both"
- **Judges, 2027-01-01:** "REPEAT: cropped person. s10-a cuts his face at the mustache and blank trousers fill the lower half. Pull back to show his eyes, or tilt up after the click"

### 8. The ending has no payoff

- **How often:** named in 36 panel rounds across 20 films, most recently 2026-12-24, 2026-12-26, 2027-01-01. Still in the shipped cut of 8 films.
- **Plan it out:** Plan the button, the throughline object's last state, on the board and look for it in the last frame.
- **Judges, 2026-12-26:** "s8-b ending: the question is up only about 1.4 s, covers the pickup cab and sits under a stale REPORT TO FOLLOW chip. Drop the chip, put the sign in the sky, bring it in by 45.0 s"
- **Judges, 2027-01-01:** "REPEAT: ending. In s10-b the driver is tiny, so his smile and sip are lost, and the last second barely moves. Enlarge the cab about 40 percent and keep the roller reversing"

### 9. The subject reads tiny or flat

- **How often:** named in 27 panel rounds across 18 films, most recently 2026-12-30, 2026-12-31, 2027-01-01. Still in the shipped cut of 6 films.
- **Plan it out:** The thing the line is about is big in the frame and drawn with weight, never a small icon on an empty plain.
- **Judges, 2026-12-31:** "Tiny source: PER PLOS ONE under BAT TRACKS in s7-a is unreadable at phone size. Set it at label size in the main label"
- **Judges, 2027-01-01:** "REPEAT: tiny subject. s7-a's 30 acres is chip-size and the grid reads as floor tile. Paint a large 30 on the dirt and drop the grid"

### 10. A person changes identity between shots

- **How often:** named in 4 panel rounds across 4 films, most recently 2026-12-09, 2026-12-16, 2026-12-23. Still in the shipped cut of 1 film.
- **Plan it out:** One person is one role id and one spec for the whole film. Check each returning person against the first shot they appear in.
- **Judges, 2026-12-16:** "REPEAT same picture held: 11 to 15 shots are engineer-patel in the same hoodie at the same kitchen table, and he was December 9th's lead. Fix: cut the kitchen to a few shots and give the time to robot and van shots, or c"
- **Judges, 2026-12-23:** "Place: the lab has no Corpus Christi identity. Fix: a wall map of Padre Island and the Laguna Madre in s4-a, or the bayfront in the window"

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
- 2026-12-16: one library person at one kitchen table carried 11 to 15 shots and every judge called it the same picture held; when the lead object can't stand on a painted set, plan a second place or a second person before the voice.
- 2026-12-16: the phone and monitor props rendered blank or off frame on the kitchen-table set; still every insert on a set before planning screen text on it, or draw the screen as a coded shot.
- 2026-12-16: the fact check re-voiced the film because the script said the robot 'takes' the box where Amazon wrote 'could'; carry the source's own modal verb into the script before the first take.
- 2026-12-16: a fast read with no pause over 0.8 s left the gate's duck depth only the bed's decaying ending to measure; write one real pause before the payoff into the script.
- 2026-12-17: refinery-coast's painter's eye stands 4 m high, so people marked closer than about 9 m stand below the painted ground and render on black; mark actors at 20 m or more there, and still every look before planning around it.
- 2026-12-17: every judge said the people and the twin never shared a frame and the stage closes read as a blurred void; when the story lives on a screen, plan an over the shoulder look onto a prop that shows the screen, or keep the people in the coded drawing, before the voice.
- 2026-12-17: the first story picked had been told on November 21st; run `dedupe.py list --days 30` and read the whole list before sending a story to the validator.
- 2026-12-17: the fact check re-voiced the film because "its dot just froze" and "warning ships" said more than the sources; write the source's own words ("predict a ship's position", "hopefully") into the first script.
- 2026-12-18: the library has no field or solar set, so 20 of 30 shots put two people on a datacenter plate and a town square and every judge called the place wrong and the people idle; when the story's place is not in the library, plan the people inside the coded field drawing (back-view crew with hands on the work) before the voice.
- 2026-12-18: the coded share cap of a third forced face shots onto lines about machines ('robots mount', 'sets it on its supports'); pick lines for stage shots where a person's face is the point, and give machine lines to coded shots from the start.
- 2026-12-18: the fact check re-voiced the film for 'steel', 'tracks every table' and 'expect job cuts'; write the source's own words (torque tubes, helps coordinate, could mean) into the first script.
- 2026-12-18: the first take ran 62.5 s on 142 words; keep a stage film's script near 130 words so the take lands under 55 s.
- 2026-12-24: the library has no deputy, so one commissioner carried 9 of 20 shots and the deputy's lines, and she had led the December 17th film; check the cast for the story's working role (deputy, officer) and the last film's lead before the voice, and plan the role inside a coded drawing when the library has no figure for it.
- 2026-12-24: hand-drawn arms were refused by engine lint and the PovHands that replaced them read as a second idiom beside the 3D cast; plan first-person hands only on coded shots, never beside stage people.
- 2026-12-24: the round 1 hard fail was an FM 150 numeral no claim carried; check every road name and number on a set or label against the claims file before the stills.
- 2026-12-23: the round 1 hard fail was thermometer numerals (70, 60, 40) no claim carried; when a gauge or scale is planned, print only the sourced number and leave every other tick bare.
- 2026-12-23: the board's ask never reached the last frame and the ending was marked weak; plan the ask as type on the closing shot in the board, with its hold time, before the scenes are drawn.
- 2026-12-23: the bottom third was blank fill in most coded shots; give every coded shot a named foreground (desk, seabed, deck, gunwale) in the shot plan.
- 2026-12-23: the lagoon read as pasture because the water was flat green; write the place's water colour, chop and shoreline into the scene plan for any coast or lagoon story before the first still.
- 2026-12-23: people held one stiff profile through whole scenes; write a lean, bend, pull or kneel on a stressed word for each coded person before the voice is final.
- 2026-12-23: a hand drawn behind or across the object it holds broke the figure; plan carry shots with the object in front of the body and a hand under each side.
- 2026-12-23: the picture for 'dips to cold-stun levels' and 'warms no water' came late or ran out early; mark the exact word each state change lands on in the shot plan.
- 2026-12-25: two people were drawn as torsos with no legs and passed two rounds before a judge called it a hard fail; write feet, a ground shadow or a covering desk or fence for every person into the shot plan before the scene is drawn.
- 2026-12-25: a raised arm crossed a face in four shots across all three rounds; put the hand's target on the person's own side and below the chin in the shot plan, and still the middle of the reach as well as its end.
- 2026-12-25: tan field, white sun and an empty bottom third filled most outdoor shots; give each outdoor shot its own horizon height and named foreground in the plan, and size maps to fill the frame above the caption.
- 2026-12-25: the oaks read as flat umbrella trees in rounds one and two because only some shots got the redraw; draw one lopsided Hill Country oak, check it in a still, then use it in every shot from the start.
- 2026-12-25: captions covered legs, a thistle and the drone case; set each subject's ground line above the caption bar in the shot plan.
- 2026-12-25: chips stayed up over the next shot's subject; time each chip to the cut, not to the spoken word, when the board is written.
- 2026-12-25: dark bars showed at the frame edge after ten cuts because the scene clipped its own overscan; check the first ten frames after every cut on the rough cut.
- 2026-12-25: the closing ask tag and the mask ran off the frame edge as the shot pushed in; lay out the last shot at its final push size, not its first frame.
- 2026-12-26: the closing question was never in the sealed scene plan, so round 1 found no ask and the added sign was up about 1.4 s over the pickup cab; give the ask its own place in the sky, its start time and a two second hold in the scene plan, and end the last chip before it.
- 2026-12-26: seven coded shots opened on an empty road or dashboard with one corner cactus standing in; name a different foreground object for every coded shot in the shot plan.
- 2026-12-26: captions covered the rider, the shoe, the lead dog and the gate, and some still did in the shipped cut; write each subject's lowest point above the caption band into the shot plan before the scene is drawn.
- 2026-12-26: three shots in a row kept one centred phone over one dashboard, and the crowd of dogs held one layout for five seconds; plan a new angle or scale for each shot of a repeated object.
- 2026-12-26: his shoes hovered above an offset shadow in the last shot; anchor the ground shadow to the soles in the figure's own coordinates and check it in the first still.
- 2026-12-26: the street read as flat grey houses, and the Tower of the Americas was a sliver until round 2; choose the wall colours, the light and the size of the landmark for a San Antonio street in the scene plan.
- 2026-12-26: source lines under the chips were unreadable at phone size; write the source into the main label when the board is written.
- 2026-12-29: hands were round fingerless stumps in round 1 and still closed fists in the shipped cut; the film is about hands, so draw the open grip, the palm and the pointing finger and check each in a still before any scene uses them.
- 2026-12-29: a raised forearm hid his face in round 1 and sprouted from behind his head in round 2; plan a wind-up with the shoulder, elbow and glove clear of the head and still its first, middle and last frame.
- 2026-12-29: one bay door with the same skyline, overpass and oak came back in at least eight shots; give each room its own wall and view in the scene plan and put the door in only two or three of them.
- 2026-12-29: captions covered the hands and the part in four shots in round 1 and five in round 2; the action in a work film happens at bench height, so set the bench line above the caption band in the shot plan.
- 2026-12-29: the payoff weld was drawn with no welder in frame until round 2; name the machine each action needs in the shot plan.
- 2026-12-29: drawers, lockers and cabinets filled the lower third as dead furniture; plan the push so the person fills it.
- 2026-12-29: mouths and brows barely changed in either round; write one expression change per person per shot onto a spoken word.
- 2026-12-29: the tablet ran off the right edge as the shot pushed in; lay out every push at its final size.
- 2026-12-29: the slitted stencil face broke up at phone size; read a new chip face at phone size before the first cut.
- 2026-12-30: eight shots left blank drawers or bare floor under the caption; plan what fills the lower third of every shot on the board.
- 2026-12-30: the place rested on one window, one map and a chip; name a second real Brazos County exterior on the board.
- 2026-12-30: the biggest number in the film sat in a small chip; plan it as a drawn numeral inside the picture.
- 2026-12-30: captions sat over hands and laps; plan every action above y 1000 in the shot plan.
- 2026-12-31: captions sat over hands or torso in three shots; place each figure's hips so the hands and torso sit above y 1050 when the shot is staged.
- 2026-12-31: a chip covered the falling bat for a moment; keep every chip off the spot where the shot's subject enters.
- 2026-12-31: the source sat in a sub-line too small for a phone; write the source into the chip's main label on the board.
- 2026-12-31: a counter was still climbing after the voice had said its number; land it on the full figure by the time the word ends.
- 2026-12-31: a few sounds sat some frames off their picture; match each sound's peak to its picture on the board before the voice locks.
- 2027-01-01: captions crossed the action in eight shots (drum contact, levers, a stake's foot); mark the exact contact point of each action on the board and stage it above y 1050, machines as well as hands.
- 2027-01-01: pointing arms tangled across torsos in a two person shot; give each pointing arm its own clear side of the frame on the board and let one person point at a time.
- 2027-01-01: the film never said AI on screen or aloud; write the word AI into the script or one chip's main label before the voice locks.
- 2027-01-01: the same side-on roller over tan dirt and a tree line filled six shots; give each exterior its own camera angle and horizon in the shot plan, with at least one from above and one head on.
- 2027-01-01: a close-up cut the face at the mustache while trousers filled the lower half; plan every close-up with the eyes inside the frame at the start and end of the push.
- 2027-01-01: the lower third was bare dirt or a blank tailgate in several shots; name the prop or person that fills it for every shot on the board.
