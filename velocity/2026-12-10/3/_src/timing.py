"""Estimated voice timing until the real take is aligned. Spoken words per second 2.85, a 0.3 s
breath after the headline sentence, the line starts 0.15 s into its scene, the scene holds the
line plus 0.9 s (deck_reel VOICE_ROOM), never under its reading hold."""
import json, re
WPS = 2.85
EXPAND = {"$24": 3, "444": 4, "35": 2, "17": 1, "3": 1, "2": 1, "$5": 3, "100": 2, "$556": 6, "2051": 3, "2027": 4, "zero,": 1}
copy = json.load(open("copy.json"))
lines = [l.strip() for l in open("vo_script.txt") if l.strip()]
out, start = [], 0.0
for row, line in zip(copy["slides"], lines):
    toks = line.split()
    head_n = len(row["headline"].split()) if line != row["headline"] else len(toks)
    t, times = 0.15, []
    for i, w in enumerate(toks):
        times.append(t)
        t += EXPAND.get(w.strip(".,?"), 1) / WPS
        if i == head_n - 1 and head_n < len(toks):
            t += 0.3
    speak = t - 0.15
    hold = max(1.8 + len(row["headline"].split()) / 3.0 + 0.0, speak + 0.9, 4.2)
    out.append({"n": row["n"], "start": round(start, 2), "hold": round(hold, 2), "line_end": round(start + t, 2),
                "words": [(w, round(start + x, 2), round(x, 2)) for w, x in zip(toks, times)]})
    start += hold
json.dump(out, open("_src/timing_est.json", "w"), indent=0)
for s in out:
    print(s["n"], s["start"], s["hold"], s["line_end"], " ".join(f"{w}@{r}" for w, a, r in s["words"]))
print("length", round(start + 0.5, 1))
