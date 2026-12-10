"""Shared script, word-time estimates and scene starts for round 1 (velocity-2026-12-10-2).

Estimates only: 0.385 s a spoken word (2.6 a second), a 0.15 s lead, 0.25 s at a mid-headline full
stop, 0.3 s between headline and body, hold = line + 0.9 s, 0.5 s cross-fade. Refill from words.json.
"""
SPW = 1 / 2.6
LEAD, STOP, GAP, ROOM, FADE, END = 0.15, 0.25, 0.3, 0.9, 0.5, 0.5

# (n, kicker, headline, headline_html, body, spoken headline words, spoken body words)
# spoken words carry a weight where they run long (letters read one by one, long names)
SLIDES = [
    (1, "State money", "Texas lost half its $10 million. How?",
     "Texas lost half its <b>$10 million</b>. How?", "State money went into Bitcoin.",
     "Texas lost half its ten million dollars. How?", "State money went into Bitcoin."),
    (2, "November 2025", "First buy, $91,336 a coin",
     "First buy, <b>$91,336</b> a coin", "That was November 2025.",
     "First buy ninety-one thousand three hundred thirty-six dollars a coin", "That was November twenty twenty-five"),
    (3, "OpenAI and Anthropic", "NSA says AI found weak spots in encryption",
     "NSA says AI found weak spots in encryption", "OpenAI and Anthropic made the models.",
     "NSA:1.5 says AI found weak spots in encryption:1.3", "OpenAI:1.2 and Anthropic:1.3 made the models"),
    (4, "December 4", "Traders sold and Bitcoin fell another 8.1%",
     "Traders sold and Bitcoin fell another <b>8.1%</b>", "That was December 4.",
     "Traders sold and Bitcoin fell another eight point one percent", "That was December fourth"),
    (5, "About half", "By December 8 a coin was $47,804",
     "By December 8 a coin was <b>$47,804</b>", "About half the first price.",
     "By December eighth a coin was forty-seven thousand eight hundred four dollars", "About half the first price"),
    (6, "Your city", "A bill would let your city buy in",
     "A bill would let your city buy in", "Would you let it put $10 million in Bitcoin?",
     "A bill would let your city buy in", "Would you let it put ten million dollars in Bitcoin?"),
]


def _words(s):
    out = []
    for tok in s.split():
        w, _, wt = tok.partition(":")
        out.append((w, float(wt) if wt else 1.0))
    return out


def slide_times(i):
    """{'head': [(word, start)], 'body': [(word, start)], 'head_end', 'end'} in scene-local seconds."""
    _, _, _, _, _, hs, bs = SLIDES[i]
    t, head, body = LEAD, [], []
    hw = _words(hs)
    for j, (w, wt) in enumerate(hw):
        head.append((w, round(t, 2)))
        t += SPW * wt
        if j < len(hw) - 1 and w[-1] in ".?":
            t += STOP
    head_end = t
    t += GAP
    for w, wt in _words(bs):
        body.append((w, round(t, 2)))
        t += SPW * wt
    return {"head": head, "body": body, "head_end": round(head_end, 2), "end": round(t, 2)}


def at(i, word, part=None):
    tm = slide_times(i)
    for p in ([part] if part else ["head", "body"]):
        for w, s in tm[p]:
            if w.strip(".,?!").lower() == word.lower():
                return s
    raise KeyError(word)


def holds():
    hs = [slide_times(i)["end"] - LEAD + ROOM for i in range(len(SLIDES))]
    return [round(h, 2) for h in hs]


def starts():
    out, s = [], 0.0
    for h in holds():
        out.append(round(s, 2))
        s += h - FADE
    return out


def length():
    return round(starts()[-1] + holds()[-1] + END, 2)


if __name__ == "__main__":
    for i in range(len(SLIDES)):
        print(i + 1, starts()[i], holds()[i], slide_times(i))
    print("length", length(), "spoken words", sum(len(_words(s[5])) + len(_words(s[6])) for s in SLIDES))
