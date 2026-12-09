#!/usr/bin/env python3
"""The backup voice: a Microsoft neural voice, recorded only when Gemini refused the whole day.

Owner, December 8th, 2026, after a film was lost to depleted Gemini credits: the film goes out the
same day. When Gemini still refuses at the day's last try (scripts/voice_wait.py), the
film-voice workflow records this voice on GitHub instead, where the network reaches Microsoft's
speech service. It costs nothing and needs no key.

It writes the same takes/ folder the Gemini synth writes (a 48 kHz mono wav per take and a
takes.json with duration, loudness, pitch spread and a verbatim transcript), so the same verbatim
soundcheck, forced alignment and every later step treat it like any other take. The transcript
comes from the pinned whisper.cpp model the aligner already uses, never from Gemini.

Usage: vo_backup.py --script out/dispatch/vo_script.txt --out out/dispatch/takes/try1 [--takes 1]
"""
from __future__ import annotations

import argparse
import asyncio
import json
import os
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import numpy as np
import yaml

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "scripts"))


def settings() -> dict:
    cfg = yaml.safe_load((REPO / "config" / "voices.yaml").read_text(encoding="utf-8"))
    return cfg["backup"]


async def _speak(text: str, voice: str, rate: str, pitch: str, path: Path) -> None:
    import edge_tts   # installed by .github/workflows/film-voice.yml, pinned there
    await edge_tts.Communicate(text, voice, rate=rate, pitch=pitch).save(str(path))


# Measured December 9th, 2026, on the first backup take: whisper.cpp read a 66.5 second take as
# one stream and silently dropped a sentence at each 30 second window seam ("drops the noise. It
# knows when the medic gives the report. She answers ..." went missing), scoring an exact
# Microsoft read 0.831. So the take is cut at its own pauses into pieces shorter than one window,
# and each piece is transcribed alone. Nothing is guessed: a piece that is still silent on a word
# fails the soundcheck exactly as before.
CHUNK_S = 24.0


def pauses(wav: Path) -> tuple[list[float], float]:
    """Midpoints of the take's silences, and its length."""
    proc = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(wav), "-af",
                           "silencedetect=noise=-35dB:d=0.2", "-f", "null", "-"],
                          capture_output=True, text=True, timeout=120)
    mids, start = [], None
    for line in proc.stderr.splitlines():
        if "silence_start:" in line:
            start = float(line.split("silence_start:")[1].split()[0])
        elif "silence_end:" in line and start is not None:
            end = float(line.split("silence_end:")[1].split()[0])
            mids.append((start + end) / 2)
            start = None
    probe = subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of",
                            "default=nw=1:nk=1", str(wav)], capture_output=True, text=True, timeout=60)
    return mids, float(probe.stdout.strip() or 0)


def cuts(mids: list[float], total: float, limit: float = CHUNK_S) -> list[float]:
    """Cut points at pauses so no piece runs past `limit`; a pause-free stretch is cut at the limit."""
    out, last = [], 0.0
    while total - last > limit:
        inside = [m for m in mids if last + 2.0 < m <= last + limit]
        nxt = inside[-1] if inside else last + limit
        out.append(nxt)
        last = nxt
    return out


def whisper_text(wav: Path) -> str:
    """Verbatim transcript from the pinned aligner model, one window-sized piece at a time."""
    model = Path(os.environ.get("DISPATCH_WHISPER_MODEL", ""))
    if not shutil.which("whisper-cli") or not model.is_file():
        raise RuntimeError("whisper-cli and DISPATCH_WHISPER_MODEL are needed for the backup soundcheck")
    mids, total = pauses(wav)
    edges = [0.0, *cuts(mids, total), total]
    words = []
    with tempfile.TemporaryDirectory() as tmp:
        for n, (a, b) in enumerate(zip(edges, edges[1:])):
            low = Path(tmp) / f"a{n}.wav"
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{a:.3f}", "-to", f"{b:.3f}", "-i",
                            str(wav), "-ar", "16000", "-ac", "1", "-c:a", "pcm_s16le", str(low)],
                           check=True, timeout=120)
            base = Path(tmp) / f"t{n}"
            subprocess.run(["whisper-cli", "-m", str(model), "-f", str(low), "-l", "en", "-otxt",
                            "-of", str(base), "-nt", "-np", "-mc", "0", "-t", "4"], check=True,
                           timeout=600, capture_output=True)
            words.append(" ".join(base.with_suffix(".txt").read_text(encoding="utf-8").split()))
    return " ".join(w for w in words if w)


def run(script: str, out: Path, n: int = 1) -> int:
    import vo_synth_gemini as synth
    s = settings()
    out.mkdir(parents=True, exist_ok=True)
    takes = []
    for i in range(n):
        tid = f"take{i + 1}"
        mp3, wav = out / f"{tid}.mp3", out / f"{tid}.wav"
        try:
            asyncio.run(_speak(script, s["name"], s.get("rate", "+0%"), s.get("pitch", "+0Hz"), mp3))
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(mp3), "-ar", "48000", "-ac", "1",
                            "-c:a", "pcm_s16le", str(wav)], check=True, timeout=120)
            x, rate = _read(wav)
            t = {"id": tid, "model": "microsoft-neural-backup", "voice": s["name"], "wav": str(wav),
                 **synth.measure(x, rate)}
            t["transcript"] = whisper_text(wav)
            takes.append(t)
            print(f"  {tid}  {t['duration_s']:.1f}s  {t['lufs']:.1f} LUFS  "
                  f"spread {t['pitch_variance_semitones']:.2f} st  (backup {s['name']})")
            print(f"  {tid} heard: {t['transcript']}")
        except Exception as exc:   # noqa: BLE001
            print(f"  {tid}: backup voice failed: {exc}", file=sys.stderr)
    (out / "takes.json").write_text(json.dumps(takes, indent=2), encoding="utf-8")
    if not takes:
        print("vo_backup: no take was recorded.", file=sys.stderr)
        return 1
    print(f"vo_backup: {len(takes)} take(s) -> {out / 'takes.json'}. Grade with vo_soundcheck.")
    return 0


def _read(path: Path) -> tuple[np.ndarray, int]:
    import wave
    with wave.open(str(path), "rb") as w:
        rate = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float32) / 32768.0
    return x, rate


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--script", required=True)
    ap.add_argument("--out", required=True)
    ap.add_argument("--takes", type=int, default=1)
    a = ap.parse_args()
    return run(Path(a.script).read_text(encoding="utf-8"), Path(a.out), a.takes)


if __name__ == "__main__":
    sys.exit(main())
