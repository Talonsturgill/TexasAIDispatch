#!/usr/bin/env python3
"""Compose and render an original music bed in code, so no third-party recording is ever used.

Owner, December 3rd, 2026: a Texas AI Docket Pinterest video was muted for copyright. The deck
Reel ran a Kevin MacLeod track (CC BY 4.0), the same library this film used. The licence was real, and the credit was on the end
card, but the platforms' audio matchers do not read end cards. Library tracks that thousands of
other uploads also use get matched to third-party claims on Pinterest, Meta and YouTube, and the
platform mutes or claims the video. The fix is music nobody else has: composed here, from a seed,
for each video, with no samples and no downloaded audio.

What it makes: a 48 kHz stereo WAV of an instrumental bed with real musical structure.
- A chord progression in a key and tempo picked by the seed, from a few brand-fit moods
  (measured, hopeful, reflective, curious, warm).
- A soft filtered pad that swells between chords, an electric-piano arpeggio on the chord tones
  with humanised timing and velocity, a round bass, and a light kick and shaker that enter part
  way in and drop out before the end.
- A synthetic room reverb, so it sounds played in a space rather than generated.
The same seed always renders the same bytes, and two different seeds sound different.

Usage:
  python3 scripts/original_score.py --seconds 45 --seed 2026-12-03 --out bed.wav
  python3 scripts/original_score.py --selftest
"""
from __future__ import annotations

import argparse
import hashlib
import math
import sys
import tempfile
import wave
from pathlib import Path

import numpy as np

RATE = 48_000
PAD_OVERLAP = 0.9

# Brand-fit moods. Degrees are scale steps from the tonic (0 based), one chord per bar.
MODES = {
    "major": [0, 2, 4, 5, 7, 9, 11],
    "minor": [0, 2, 3, 5, 7, 8, 10],
    "dorian": [0, 2, 3, 5, 7, 9, 10],
}
MOODS = {
    "measured": {"mode": "minor", "bpm": (80, 88), "progs": [[0, 5, 2, 6], [0, 3, 5, 4], [0, 5, 3, 4]]},
    "hopeful": {"mode": "major", "bpm": (88, 96), "progs": [[0, 4, 5, 3], [3, 0, 4, 5], [0, 5, 3, 4]]},
    "reflective": {"mode": "major", "bpm": (72, 80), "progs": [[0, 2, 5, 3], [5, 3, 0, 4], [0, 3, 5, 4]]},
    "curious": {"mode": "dorian", "bpm": (90, 100), "progs": [[0, 3, 0, 6], [0, 6, 3, 4], [0, 1, 3, 0]]},
    "warm": {"mode": "major", "bpm": (76, 86), "progs": [[3, 0, 4, 5], [0, 3, 1, 4], [0, 4, 3, 3]]},
}
ARPS = [[0, 1, 2, 1, 3, 2, 1, 2], [0, 2, 1, 3, 2, 1, 3, 1], [0, 1, 2, 3, 2, 1, 2, 1],
        [2, 1, 0, 1, 3, 1, 2, 0], [0, 2, 3, 2, 1, 2, 3, 2]]


def rng_for(seed: str) -> np.random.Generator:
    return np.random.default_rng(int.from_bytes(hashlib.sha256(seed.encode()).digest()[:8], "big"))


def hz(midi: float) -> float:
    return 440.0 * 2 ** ((midi - 69) / 12)


def chord(root: int, scale: list[int], degree: int) -> list[int]:
    """A seventh chord on the scale degree, as midi notes from the root."""
    out = []
    for k in (0, 2, 4, 6):
        step = degree + k
        out.append(root + scale[step % 7] + 12 * (step // 7))
    return out


def fft_filter(x: np.ndarray, low: float = 0.0, high: float = RATE / 2) -> np.ndarray:
    spec = np.fft.rfft(x)
    f = np.fft.rfftfreq(len(x), 1 / RATE)
    gain = np.ones_like(f)
    if high < RATE / 2:
        gain /= np.sqrt(1 + (f / high) ** 4)
    if low > 0:
        gain *= 1 - 1 / np.sqrt(1 + (f / low) ** 4)
    return np.fft.irfft(spec * gain, len(x))


def place(bus: np.ndarray, at: float, clip: np.ndarray) -> None:
    s = int(round(at * RATE))
    if s >= bus.shape[-1] or s + clip.shape[-1] <= 0:
        return
    a, b = max(0, s), min(bus.shape[-1], s + clip.shape[-1])
    bus[..., a:b] += clip[..., a - s:b - s]


def pan(mono: np.ndarray, p: float) -> np.ndarray:
    ang = (p + 1) * math.pi / 4
    return np.stack([mono * math.cos(ang), mono * math.sin(ang)])


def pad_note(f0: float, dur: float, bright: float, rng: np.random.Generator) -> np.ndarray:
    n = int(dur * RATE)
    t = np.arange(n) / RATE
    out = np.zeros((2, n))
    for side, cents in ((0, -7.0), (1, 7.0)):
        f = f0 * 2 ** (cents / 1200)
        ph = rng.uniform(0, 2 * math.pi, 9)
        v = sum((1 / k) * math.exp(-k / bright) * np.sin(2 * math.pi * f * k * t + ph[k])
                for k in range(1, 9))
        out[side] = v
    # Equal-power fades as long as the overlap between chords, so the pad holds steady rather than
    # swelling and dipping on every bar.
    fade = min(PAD_OVERLAP, dur / 2)
    env = np.sin(0.5 * math.pi * np.minimum(1, t / fade)) * np.sin(0.5 * math.pi * np.minimum(1, (dur - t) / fade))
    return out * env


def ep_note(f0: float, vel: float, dur: float = 1.6) -> np.ndarray:
    n = int(dur * RATE)
    t = np.arange(n) / RATE
    v = np.zeros(n)
    for k, amp, decay in ((1, 1.0, 2.2), (2, 0.42, 4.5), (3, 0.16, 8.0), (4, 0.07, 12.0)):
        v += amp * np.exp(-decay * t) * np.sin(2 * math.pi * f0 * k * t)
    v += 0.12 * np.exp(-40 * t) * np.sin(2 * math.pi * f0 * 7.1 * t)  # the soft tine strike
    v *= np.minimum(1, t / 0.004) * np.minimum(1, (dur - t) / 0.05)
    return v * vel


def bass_note(f0: float, dur: float) -> np.ndarray:
    n = int(dur * RATE)
    t = np.arange(n) / RATE
    v = np.sin(2 * math.pi * f0 * t) + 0.28 * np.sin(4 * math.pi * f0 * t) + 0.08 * np.sin(6 * math.pi * f0 * t)
    env = np.minimum(1, t / 0.012) * (0.55 + 0.45 * np.exp(-3 * t)) * np.minimum(1, (dur - t) / 0.08)
    return v * env


def kick() -> np.ndarray:
    t = np.arange(int(0.42 * RATE)) / RATE
    f = 46 + 70 * np.exp(-t / 0.035)
    return np.sin(2 * math.pi * np.cumsum(f) / RATE) * np.exp(-t / 0.16)


def shaker(rng: np.random.Generator) -> np.ndarray:
    n = int(0.09 * RATE)
    t = np.arange(n) / RATE
    noise = np.diff(rng.normal(0, 1, n + 1))
    return noise * np.minimum(1, t / 0.006) * np.exp(-t / 0.025)


def reverb(x: np.ndarray, rng: np.random.Generator, seconds: float = 2.4, wet: float = 0.28) -> np.ndarray:
    n = int(seconds * RATE)
    t = np.arange(n) / RATE
    out = np.empty_like(x)
    size = 1 << int(math.ceil(math.log2(x.shape[1] + n)))
    for ch in range(2):
        ir = rng.normal(0, 1, n) * np.exp(-t / (seconds / 6.9))
        ir = fft_filter(ir, high=5200)
        ir /= np.sqrt(np.sum(ir ** 2))
        y = np.fft.irfft(np.fft.rfft(x[ch], size) * np.fft.rfft(ir, size), size)[:x.shape[1]]
        out[ch] = x[ch] + wet * y
    return out


def plan(seconds: float, seed: str, mood: str | None = None) -> dict:
    rng = rng_for(seed)
    picked = list(MOODS)[int(rng.integers(len(MOODS)))]
    mood = mood or picked
    if mood not in MOODS:
        raise SystemExit(f"original_score: no mood {mood!r}, choose from {', '.join(MOODS)}")
    m = MOODS[mood]
    return {
        "mood": mood,
        "mode": m["mode"],
        "bpm": float(rng.integers(m["bpm"][0], m["bpm"][1] + 1)),
        "root": int(rng.integers(45, 53)),           # A2 to C#3 as the tonic of the bass
        "progression": m["progs"][int(rng.integers(len(m["progs"])))],
        "arp": ARPS[int(rng.integers(len(ARPS)))],
        "bright": float(rng.uniform(2.2, 3.6)),
        "seconds": float(seconds),
        "seed": seed,
    }


def compose(seconds: float, seed: str, mood: str | None = None) -> tuple[np.ndarray, dict]:
    p = plan(seconds, seed, mood)
    rng = rng_for(seed + "/render")
    scale = MODES[p["mode"]]
    beat = 60.0 / p["bpm"]
    bar = beat * 4
    bars = int(math.ceil(seconds / bar)) + 1
    total = int((bars * bar + 3.0) * RATE)
    pads, keys, low, drums = (np.zeros((2, total)) for _ in range(4))
    last = max(4, int(seconds / bar))          # the bar the piece is ending in
    for b in range(bars):
        notes = chord(p["root"] + 12, scale, p["progression"][b % len(p["progression"])])
        t0 = b * bar
        for i, note in enumerate(notes):           # the pad, voiced in the middle register
            place(pads, t0 - PAD_OVERLAP / 2, pad_note(hz(note), bar + PAD_OVERLAP, p["bright"], rng)
                  * (0.85 if i else 1.0))
        if b >= 2 and b < last + 1:                 # the arpeggio enters on bar three
            tones = [n + 12 for n in notes]
            for k, idx in enumerate(p["arp"]):
                if rng.random() < 0.12 and k % 2:   # breathe: an occasional rest off the beat
                    continue
                vel = (0.9 if k % 2 == 0 else 0.68) * rng.uniform(0.86, 1.0)
                at = t0 + k * beat / 2 + rng.normal(0, 0.006)
                place(keys, at, pan(ep_note(hz(tones[idx % 4]), vel), 0.35 * math.sin(k * 1.3)))
        if b >= 4 and b < last + 1:                 # the bass on bar five
            r = notes[0] - 12
            place(low, t0, pan(bass_note(hz(r), beat * 1.5), 0))
            place(low, t0 + 2 * beat, pan(bass_note(hz(r if b % 2 else r + 7), beat * 1.4), 0))
        if b >= 6 and b < last - 1:                 # a light pulse from bar seven, out before the end
            for k in (0, 2):
                place(drums, t0 + k * beat, pan(kick(), 0))
            for k in range(8):
                if k % 2:
                    place(drums, t0 + k * beat / 2 + rng.normal(0, 0.004),
                          pan(shaker(rng) * rng.uniform(0.25, 0.4), 0.4))
    pads = np.stack([fft_filter(ch, low=90, high=2400) for ch in pads])
    keys = np.stack([fft_filter(ch, low=120, high=6000) for ch in keys])
    low = np.stack([fft_filter(ch, low=38, high=900) for ch in low])
    drums = np.stack([fft_filter(ch, low=38, high=7500) for ch in drums])
    tonal = 0.20 * pads + 0.30 * keys
    mix = tonal + 0.22 * low + 0.10 * drums
    mix = mix + (reverb(tonal, rng) - tonal)
    mix = mix[:, :int(seconds * RATE)]
    mix /= max(1e-9, float(np.max(np.abs(mix)))) / 0.89
    return mix, p


def write_wav(x: np.ndarray, out: Path) -> None:
    pcm = (np.clip(x, -1, 1) * 32767).astype("<i2").T.copy()
    with wave.open(str(out), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(pcm.tobytes())


def render(seconds: float, seed: str, out: Path, mood: str | None = None) -> dict:
    if not 1 <= seconds <= 600:
        raise SystemExit(f"original_score: {seconds}s is outside 1 to 600 s")
    x, p = compose(seconds, seed, mood)
    out.parent.mkdir(parents=True, exist_ok=True)
    write_wav(x, out)
    p["sha256"] = hashlib.sha256(out.read_bytes()).hexdigest()
    return p


def selftest() -> int:
    good = True

    def check(name, cond):
        nonlocal good
        good &= bool(cond)
        print(f"  {'ok' if cond else 'FAIL'}   {name}")

    with tempfile.TemporaryDirectory(prefix="score_test_") as d:
        a = render(30, "2026-12-03", Path(d) / "a.wav")
        b = render(30, "2026-12-03", Path(d) / "b.wav")
        c = render(30, "2026-12-04", Path(d) / "c.wav")
        check("the same seed renders the same bytes", a["sha256"] == b["sha256"])
        check("a different seed renders a different bed", a["sha256"] != c["sha256"])
        with wave.open(str(Path(d) / "a.wav")) as w:
            frames = w.getnframes()
            check("48 kHz stereo, as long as asked", w.getframerate() == RATE and w.getnchannels() == 2
                  and abs(frames / RATE - 30) < 0.01)
            x = np.frombuffer(w.readframes(frames), "<i2").astype(float) / 32768
        check("it is not silent", np.sqrt(np.mean(x ** 2)) > 0.03)
        check("it does not clip", np.max(np.abs(x)) < 0.95)
    print("original_score selftest: " + ("clean" if good else "FAILED"))
    return 0 if good else 1


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--seconds", type=float)
    ap.add_argument("--seed", help="any string; the edition date is the usual one")
    ap.add_argument("--out", type=Path)
    ap.add_argument("--mood", choices=sorted(MOODS), help="force a mood instead of the seed's")
    ap.add_argument("--selftest", action="store_true")
    a = ap.parse_args()
    if a.selftest:
        return selftest()
    if not (a.seconds and a.seed and a.out):
        ap.error("--seconds, --seed and --out are required")
    import json
    print(json.dumps(render(a.seconds, a.seed, a.out, a.mood)))
    return 0


if __name__ == "__main__":
    sys.exit(main())
