# The painted look (December 8th, 2026)

> **December 8th, 2026, superseded by the library.** The owner: "I wanted you to create the library
> and then use code to make videos from the library." Fresh per-film paintings are off and no video
> model is ever called. The cast and places are painted once by `scripts/library.py` and moved in code
> as rigged puppets by `video-engine/src/stage/` (docs/engine.md). What follows is kept for the house style the library paints in.


## Why

The owner, December 7th, 2026, after watching an animated creator's shorts:

> "our humans are like super ... deformed. Like I don't know if you were going for like South Park
> or what, but they're not like I don't know, they're shaped weird ... I want it to be like
> showstopper. Like when they watch our videos, the last thing they care about is that it's AI."

> "his are just like so pungent and so so much depth and so much deep color and like you know facial
> expressions ... He he just has a way to like draw emotion."

And on December 8th, on the cost: "The Texas films can cost as much as they need to. All I care
about is that they're the best in the world."

## What the study found (December 7th to 8th, 2026)

Watched frame by frame in the owner's own browser: eight of the creator's shorts, his biggest hits
and one flop, against our films of December 1st to 7th. Numbers are his public view counts and our
Instagram insights, read December 8th.

| | His hits | Ours, Dec 4 to 7 |
|---|---|---|
| Views | 2.9M to 21.2M | 153 to 1,383 |
| Length | 19 to 38 s | about 55 s |
| A new shot every | 1.3 to 2.4 s | 5 to 6 s |
| What fills the frame | a face, in close-up or medium | a diagram, a machine, a label chip |
| Words on screen | none, apart from a short title | labels and figure captions on most beats |
| Colour | deep and saturated, warm key against a cool fill | flat, desaturated, beige |
| Shares | thousands (comments are viewers' own stories) | 0 or 1 |

Craft principles, ours to use. Never his characters, stories, titles, music or exact look.

1. **A person we care about in the first second.** Every hit opens on a face already feeling
   something. The feeling arrives before the information.
2. **One small story with a turn.** Someone wants something, something stands in the way, a small
   act of kindness, wit or skill turns it. The hits are a scene, not an explainer.
3. **Show, never tell.** His one clear flop printed its moral on the picture. The hits let the faces
   carry it. A fact lands when somebody reacts to it.
4. **Faces carry the cut.** Most shots are close or medium on a face. Wides establish, then the film
   goes back to faces.
5. **Cut every two or three seconds.** A new picture on almost every phrase.
6. **Warm against cool.** A warm key on the face, a cool fill or a cool doorway behind. The
   contrast is the emotion, and it reads at thumbnail size.
7. **One symbolic object.** A prop that carries the story's meaning and comes back at the end.
8. **End on a warm human beat.** The last image is two people, or one person and the thing that
   changed, at peace. It is the image people remember and share.
9. **Appealing proportions.** Feature-animation people: adult heads about a sixth of their height,
   natural shoulders, real hands, big readable eyes. Nobody stiff, nobody lumpy.

## How we do it

The medium is the gap, not the tuning. His frames come from image and video models; ours were drawn
in code. So a painted film:

- **paints** its people and places as stills with Google's Gemini 3 Pro Image at 2K
  (`scripts/paint.py`, `config/paint.json`), in one house style written for us;
- **keeps every person the same face** by painting a character sheet for each person first
  (`board.cast_bible`) and sending the sheets with every shot they appear in;
- **paints the place from the county**: the scene's real region goes into every prompt (the first
  law of drawing Texas: style is free, place is not);
- **animates every painted shot like a cartoon** with Gemini Omni Flash: the painting is the first
  frame, the cast sheets go with it as references so faces hold, and `shot.move` is the acting. The
  owner, December 8th, 2026: "in Dream Chase AI, his characters move. It's like a literally cartoon.
  So why would we not do that?" A shot whose clip fails keeps its still with its own camera, a sweep
  of light and the air in it (`video-engine/src/look3/Painted.tsx`);
- **never lets a painting carry text.** Every number, name, label and caption is still drawn by
  the film over the painting, from the sourced claims, exactly as in look v3.

A refused painting or clip never stops a film: that shot keeps its code drawing, or its still.

## The board, painted

- `cast_bible`: every cast id, one line: age, build, skin tone, hair, face, clothes, one signature
  detail. Real people in the news are drawn as role characters, never as their likeness.
- every shot that shows a person or a place carries `paint`: who is in frame, doing what, feeling
  what, where, in what light. One sentence, concrete, no words or signs in it.
- `paint_from` with `focus` (`{"x": 0.5, "y": 0.35}`) reuses another shot's painting tighter, so a
  wide and a close come from one painting.
- `move` on every painted shot: the acting, said the way an animator would ("she looks up from the
  screen, her shoulders drop and she lets out a breath"). No spending ceiling: quality decides.
- diagrams, documents and the mechanism stay code-drawn in `wall_views`, or as an `overlay` on a
  painting.

`lean.py check --board` holds it: at least ten painted shots, half or more of them faces, every cast
id in `cast_bible`, no painting asked for words, at least eighteen shots.
