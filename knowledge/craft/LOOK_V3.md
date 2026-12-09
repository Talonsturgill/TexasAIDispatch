# LOOK V3. Every Texas film art directed on its own, and no two days alike

Written December 2nd, 2026. Code in `video-engine/src/look3/`. Board checks in `scripts/lean.py`
(`art_problems`, `variety_problems`). The date it starts is `look.v3_from` in
`config/lean_routine.json`. The worked example is
`video-engine/src/daily/episodes/sample-v3/CottonTwinV3.tsx` with its board `cotton-board.json`.

Look v3 keeps everything in LOOK_V2.md that is about motion, the first three seconds and the tone
rotation. It replaces what LOOK_V2.md says about colour, chrome, faces on machines and the cast.

## Why this exists

The owner, December 2nd, 2026, after watching the Texas and Alaska films side by side:

> "the Alaska videos, they seem intensely better than the Texas videos. They just seem more like
> well thought out ... more digestible ... a lot of it is just these same characters every single
> time. There's no real like variety in between two days videos. It's all just kind of like this
> glass morphic coloring it just it just doesn't seem smart. And so I want to level up the
> intelligence factor of our videos."

What a teardown of the eleven look v2 films (November 14th to December 1st) found:

- **The same faces.** Every person came from one eighteen-person roster with one face shape, so
  "the farmer" on December 1st was the farmer of every other farm film. The same few roster ids
  (resident, trucker, farmer, owner, coder) came back film after film.
- **A gadget with a face led ten of eleven films.** A drone, a speaker, a tablet or a "digital twin"
  with screen eyes was the hero. Eleven different machines read as one recurring mascot.
- **One grade on everything.** Five tone presets all pushed saturation to about 1.5 over the same
  violet shade, the same glass label chips, the same bokeh and the same bright blue sky. A stranger
  could not tell Tuesday's film from Friday's.
- **AI named, never explained.** The films said a model "flagged" or "predicted" and moved on. The
  four act template ended most films on the same hedge, a person still checks. The captions did too.
- **Nothing held a film against the films before it**, except the tone.

What the Alaska films do that reads as smarter: each film has its own art direction (palette, world,
props) written before it is drawn, a muted editorial palette with one accent, sourced labels on
screen ("15 ATTORNEYS · PER ALASKANEWS"), a drawn mechanism scene ("FIG. HOW A FLAG REACHES A
LAWYER"), a fair case against the film's angle, and a caption that ends on a specific question for
the reader. Its lead character is banned from the next two films.

What the numbers say (Upload-Post, November 15th to December 2nd). Texas already out-reaches Alaska
on Instagram (median 1,002 views to 516) and YouTube (232 to 20), so the Texas hooks and titles work.
Texas loses at TikTok's first three seconds (45% still watching against 56%) and gets no comments.
The two Texas posts that ended on a question for the viewer got the best Texas Instagram likes and
the only Texas reel with more than one comment. The best Texas hooks are short questions about a
picture: "Why is this trash truck taking pictures?" (2,704 views).

So look v3 changes how a film looks and what it says, and keeps the hooks.

## The art direction comes first

Before the board's scenes are written, the film gets `board.art`. It is one decision for the whole
film, and the frame chrome (grade, plates, captions, hook), every person, the shared kit and
the outdoor regions are drawn from it by the engine. The film has no end card (docs/video/PLAYBOOK.md L1). Choose it from the story, never from habit.

    "art": {
      "world": "a dryland cotton field on the South Texas coast at first light in June",
      "palette": {"paper": "#f2ede1", "ink": "#23271f", "accent": "#c2482c", "accent2": "#2e6670",
                  "shade": "#5e6578", "sky": "#dfe4e2", "ground": "#7a6b57"},
      "palette_jobs": {"accent": "the model's call", "accent2": "the grower's July"},
      "plate": "ledger", "type": "slab", "light": "dawn", "texture": "paper",
      "lead": {"name": "the paper twin", "is": "a field plan on graph paper whose plants grow ahead of the real ones",
               "stands_for": "the model"},
      "signature_shot": "the twin's plant opens first while a pin drives into June 18th"
    }

- **world.** One sentence of where and when. It decides the light, the props and what is outside.
- **palette.** Seven colours, `#rrggbb`. Take them from the world (the gin's galvanized steel, the
  clinic's mint tile, caliche dust, night sodium light), not from a preset. Ink on paper at 7:1 or
  more. At most two colours near full saturation, usually one: **the accent is spent only on what
  matters**, and `palette_jobs` says what each colour means, so the argument reads by colour alone.
  Ink is the darkest colour of the world, never pure black.
- **plate.** The surface the labels are set on, matched to the world: `ledger` (a field book, a
  budget), `receipt` (a purchase, a hospital bill), `tag` (a shipping or inventory tag), `stencil`
  (an oilfield, a warehouse, a truck), `sign` (a road, a city), `blueprint` (an engineering or
  utility story), `index` (a library, a court, a filing), `tape` (a quick fix, a classroom).
- **type.** The film's voice: `serif` (magazine), `grotesk` (product brief), `mono` (a log, a
  terminal, a dispatch console), `slab` (an extension bulletin, a rodeo bill), `condensed` (a
  headline, a stadium, a jobsite).
- **light.** `noon`, `golden`, `overcast`, `dusk`, `night`, `lamplit`, `dawn`, `fluorescent`. It
  places the sun outdoors and sets the grade's one wash.
- **texture.** `paper`, `grain`, `halftone` or `none`, a finish over the whole frame.
- **lead.** The one real object the film is remembered for, what it physically is, and what it
  stands for in the story. **It has no face.** The AI is shown by what it does: what goes in, what it
  compares or counts, what comes out. A person reacts to it.
- **signature_shot.** The frame a viewer will remember, in a sentence. Draw it best.

The art direction is checked against the last two shipped films: the plate, type and light may not
repeat yesterday's, the accent sits at least 40 degrees of hue from yesterday's, and the lead may not
be either recent film's lead. `L check --board` names any repeat.

## The ten rules of look v3

1. **Flat, printed, deliberate.** Every form is one flat fill with one shade toward
   `palette.shade`, lit from screen left. Line work in `palette.ink`. No gradients, glass, blur,
   bokeh, glow, lens flare or rim light. A frame should look like a page from a well made
   illustrated magazine, not a game menu.
2. **One accent.** The accent marks the one thing the sentence is about: the number, the flagged
   item, the model's call. Everything else is the world's own muted colour.
3. **Only people have faces.** No eyes, mouth or expression on a drone, speaker, tablet, robot,
   model, chart or animal mascot. A machine acts through its parts (a light comes on, an arm moves,
   a tray slides, a readout changes).
4. **This story's people.** Cast each person as a NEW role id (`grower-salinas`,
   `nurse-okafor`, `dispatcher-lee`) with `castV3` or `personFromSpec`, never the old roster ids
   (`farmer`, `resident`, `trucker`, `owner`, `coder`, `nurse`). The id decides the face, so a new id
   is a new person. Cast demographically, as CLAUDE.md's two laws require. At most one face may come
   back from the last two films.
5. **Show how it works.** One scene is the mechanism (`"mechanism": true`): a drawn cutaway in
   three steps, what goes in, what the AI does with it, what comes out, each step clicking in on its
   phrase. Use the film's plate and type for its labels, as a figure in a field guide.
6. **Numbers carry their source.** At least two labels read `CLAIM · PER SOURCE` (the claim at
   most 30 characters, the source at most 24 after the dot). The plate sets the source on its own
   line.
7. **Fill the frame.** The subject of a shot is a third to two thirds of the frame's height. A
   small person on a big plain is a location still.
8. **Grounded and joined.** Everything that stands has a contact shadow in ink at low opacity.
   No floating limbs, no prop laid over a hand. Place props with `figureHandsV3`.
9. **Keep the bands clear.** Faces, type and the point of the action stay out of the plate band
   (top left, y 250 to 400) and the caption bar at the bottom (`lib/safearea.ts`).
10. **End on the ask.** `board.ask` is one specific question a Texan can answer from their own life
    in the comments, at most fourteen words ("Would you move your harvest date because a model said
    so?"). There is no end card (docs/video/PLAYBOOK.md L1), so the last narrated line may say it
    and the social captions end on it. Never "what do you think".

## Smarter, not just prettier

The intelligence factor is in the script as much as the picture.

- **An earned take.** The film says one thing a viewer did not know this morning, in one sentence,
  and every scene serves it. "AI helps farmers" is a topic. "A model built from 250,000 drone
  readings called the harvest three weeks before the grower would have" is a take.
- **The mechanism in plain words.** What data, how much, compared to what, with what result.
- **The fair case.** The strongest honest point against the take gets one scene at full strength.
- **No hedge ending.** Do not end on "a person still checks" or "the call still belongs to a
  person". If human review is the story, show the review as a scene. Otherwise end on what happens
  next, the open question, or the ask.
- **Every beat "X does Y."** A label on a still picture is not a beat.

## The first three seconds

Unchanged from LOOK_V2.md, with the evidence above. The first frame shows somebody or something
already doing something. `hook` is a short question about that picture, at most eight words.
Something visibly changes before second three. The hook plate (`TypeHookV3`) is set in the film's
type voice and holds about three seconds; the first label plate waits until it leaves.

## What the engine does for you on a v3 board

`L time` stamps `look: "v3"` from the date. `DailyFilm` then renders `DailyFilmV3`:

- `ArtV3Provider` wraps the whole film, so `useArtV3()` returns the board's art anywhere.
- `GradeStageV3`: a restrained grade from the palette and the light, and the film's texture.
- `PlateV3` (labels), `TypeHookV3` (the hook), `CaptionBarV3` (captions in a bar of ink, the spoken
  word marked in the accent), `CreditsCardV3` (the old end card, no longer drawn: a lean board is timed with `credits_s` 0, playbook L1).
- `RegionStageV3` (`look3/RegionV3.tsx`): the ten regions drawn flat in the film's palette and
  light behind every exterior shot. Each region keeps its true earth and what stands in it.
- `look/Figure.tsx` renders `FigureV3` inside the v3 context: adult proportions, a face built from
  the id, three-quarter view by default, emotion through brows, lids, mouth and head tilt.
- `GlassPanel` becomes a flat panel, `ScanBox` square brackets, `Burst` an ink tick burst,
  `HeroDrone` a plain drone with no visor or eyes. The county locator stays as it is, because its file is a pinned renderer input of the October film tests.
- The motion studio from LOOK_V2.md stays: camera hits on events, whip cuts with their whoosh,
  acting figures, the loop into frame zero. Hits run at half strength and the white cut flash is off.

What you draw is the episode: the people, the lead, the props and the mechanism, in the idiom above.

## The kit for v3 drawing

- `look3/art.tsx`: `useArtV3()`, `artFrom`, the `ArtV3` type. Read colours from
  `useArtV3()?.palette`, never hard-code them.
- `look3/FigureV3.tsx`: `castV3(id, over?)`, `personFromSpec(id, spec)` for a person whose look the
  story fixes, `figureHandsV3(pose, opts)` for where the hands are, `faceFor(id)`.
- `look3/paint.ts`: `mix`, `rgba`, `contrast`, `readableOn`, `hash01`, `settle`.
- `look3/fonts.ts`: `voiceFor(art.type)` for the display and body faces of the film's voice.
- `look3/Plate.tsx`: `PlateFace` and `wrapFace` to set the film's lettering inside a drawing (a
  ledger column head, a tag on a crate).
- `lib/motion.tsx` and `look/studio.tsx` for motion, exactly as in v2.
- The v2 shelf (`look/machines.tsx`, `look/props.tsx`, `look/shelf/`) is drawn in the v2 idiom with
  gradients and faces. On a v3 board draw the lead and the props fresh in your episode, flat, from
  the palette. Use a shelf drawing only for a small background prop, and never one with a face.

## How to tell if it worked

- Put today's contact sheet beside the last two. They should not look like the same show's same
  week: different colour, different lettering, different people, a different lead.
- Mute it. The plates and the mechanism should still tell the story, with sources.
- Read the last frame. A viewer should know what to answer.
- In the numbers: TikTok three second hold toward Alaska's 56%, comments above zero, and Instagram
  and YouTube reach held at the November level or better.
