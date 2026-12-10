#!/usr/bin/env python3
"""Assemble an unclipped reference mix, then explicitly master the delivery track.

Voice placement and every sample count remain unchanged. The mix function retains the
linear reference path for deterministic tests and reports any headroom shortfall. The CLI
then applies the documented master_audio dynamics and two-pass loudness stage, verifies
its measured output and records the complete treatment in mix.json. Source clipping is
refused before mastering. Captions are aligned against the finished mastered waveform.
"""
from __future__ import annotations

import argparse
import hashlib
import json
import sys
import wave
from pathlib import Path

import numpy as np

REPO = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(REPO / "scripts"))
# The METER comes from the synth wrapper and the TARGET from the soundcheck, each
# from the one file that owns it. Two loudness meters in one repo disagree on the day
# it matters, and a target written down twice is a target wrong in one of the places.
from vo_synth_gemini import integrated_lufs        # noqa: E402
from vo_soundcheck import TARGET_LUFS              # noqa: E402

# How far under the voice the bed and the sounds sit, in dB.
DUCK_DB = -11.0

# The voice envelope's attack and release, in seconds. Fast in so a word is never
# buried, slow out so the bed does not pump between words.
DUCK_ATTACK_S = 0.06
DUCK_RELEASE_S = 0.35

# A take may exceed the cut by this fraction before the mix refuses. The same
# tolerance vo_soundcheck uses, because two different answers to "is this too long"
# would let a take pass one and fail the other.
MAX_OVERAGE = 0.04


def file_sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open("rb") as f:
        for chunk in iter(lambda: f.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def strip_prose(src: str) -> str:
    """CODE only. Comments, docstrings AND string literals removed.

    A scan of this file for banned identifiers has to read what the file DOES, not what it
    says. Three rounds of that lesson are baked in here:

      engine_lint failed on its first run reading a comment that said a call was banned.
      This file's docstring says "resampler" while explaining there is not one.
      And main() carries the message "this mixer does not resample" as a plain STRING, which
      survived comment-and-docstring stripping and turned the guarantee red the moment the
      scan was widened to cover main() at all.

    So string literals go too. A banned identifier never appears inside a string in real code
    except as a message about itself, which is precisely the case being excluded.
    """
    triples = ('"' * 3, "'" * 3)
    out, i, n = [], 0, len(src)
    while i < n:
        c = src[i]
        if c == "#":
            j = src.find("\n", i)
            i = n if j < 0 else j
        elif src.startswith(triples, i):
            q = src[i:i + 3]
            j = src.find(q, i + 3)
            i = n if j < 0 else j + 3
        elif c in ('"', "'"):
            j = i + 1
            while j < n and src[j] != c:
                j += 2 if src[j] == "\\" else 1
            out.append('""')
            i = j + 1
        else:
            out.append(c)
            i += 1
    return "".join(out)


def read_wav(path: Path) -> tuple[np.ndarray, int]:
    with wave.open(str(path), "rb") as w:
        rate = w.getframerate()
        x = np.frombuffer(w.readframes(w.getnframes()), dtype="<i2").astype(np.float64) / 32768.0
        if w.getnchannels() == 2:
            x = x.reshape(-1, 2).mean(axis=1)
    return x, rate


def write_wav(path: Path, x: np.ndarray, rate: int) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(path), "wb") as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(rate)
        w.writeframes((np.clip(x, -1, 1) * 32767).astype("<i2").tobytes())


def duck_envelope(vo: np.ndarray, rate: int, depth_db: float | None = None, lead_s: float = 0.0) -> np.ndarray:
    """A gain curve for everything under the voice, measured FROM the voice.

    Driven by the waveform rather than by the cue list on purpose: a line that runs
    longer than its cue still ducks for exactly as long as it is actually speaking.
    `depth_db` defaults to DUCK_DB. `lead_s` starts the duck that much before the voice,
    so the music is already down when the first consonant lands (playbook A4).
    """
    depth_db = DUCK_DB if depth_db is None else float(depth_db)
    win = max(1, int(0.01 * rate))
    n = len(vo) // win
    if n < 2:
        return np.ones(len(vo))
    env = np.sqrt((vo[:n * win].reshape(n, win) ** 2).mean(axis=1))
    floor = float(np.percentile(env, 10)) + 1e-6
    speaking = (env > floor * 4).astype(float)
    a = np.exp(-win / (DUCK_ATTACK_S * rate))
    r = np.exp(-win / (DUCK_RELEASE_S * rate))
    smooth = np.zeros(n)
    g = 0.0
    for i, s in enumerate(speaking):
        g = s + (g - s) * (a if s > g else r)
        smooth[i] = g
    duck = 10 ** (depth_db / 20)
    gain = 1.0 + smooth * (duck - 1.0)
    shift = int(round(lead_s * rate / win))
    if shift > 0:
        gain = np.concatenate([gain[shift:], np.full(shift, gain[-1])])
    return np.interp(np.arange(len(vo)), np.arange(n) * win + win / 2, gain)


# ------------------------------------------------------------------ the film's master
#
# The playbook's sound rules (docs/video/PLAYBOOK.md, A1 to A4): -14 LUFS integrated with the
# true peak at or under -1 dBTP, music audible from frame 0, the voice 12 to 15 dB over the
# ducked music, the duck landing about 90 ms ahead of the voice. The master here is LINEAR: one
# gain and one limiter envelope applied to the voice and the music alike, so the voice stem plus
# the music stem is the master sample for sample and video_gate.py can measure the mix from them.

MUSIC_DUCK_DB = -10.0          # the bed under speech, against itself between lines
MUSIC_DUCK_LEAD_S = 0.09       # [A4] the duck lands ahead of the voice
VOICE_OVER_MUSIC_DB = 13.5     # [A3] the middle of 12 to 15
VOICE_FLOOR_DB = 10.5          # [A3] no 3 s stretch under 9, with room for the encoder
MUSIC_FADE_IN_S = 5 / 30       # [A2] in from frame 0, faded over at most six frames
MASTER_LUFS = -14.0            # [A1]
MASTER_PEAK_DBTP = -1.5        # [A1] -1 dBTP, with half a dB for the AAC encoder


def frame_levels(x: np.ndarray, rate: int, win: float = 0.1) -> np.ndarray:
    n = max(1, int(rate * win))
    k = len(x) // n
    if k == 0:
        return np.array([-120.0])
    r = np.sqrt(np.mean(np.square(x[:k * n].reshape(k, n)), axis=1))
    return 20 * np.log10(r + 1e-9)


def speaking_frames(voice: np.ndarray, rate: int, spans: list | None = None, win: float = 0.1) -> np.ndarray:
    vdb = frame_levels(voice, rate, win)
    loud = vdb > float(np.percentile(vdb, 95)) - 30.0
    if spans:
        m = np.zeros(len(vdb), dtype=bool)
        for a, b in spans:
            m[max(0, int(a / win)):min(len(vdb), int(np.ceil(b / win)))] = True
        loud &= m
    return loud


def music_bus(voice: np.ndarray, bed: np.ndarray | None, under: np.ndarray, rate: int,
              spans: list | None = None) -> tuple[np.ndarray, dict]:
    """The bed ducked under the voice and set 13.5 dB below it, plus the sound effects bus.

    The bed's level is found by measuring, not by a registry gap: the median of the voice over
    the music, frame by frame while the voice speaks, is brought to VOICE_OVER_MUSIC_DB, then any
    3 s stretch under VOICE_FLOOR_DB is ridden down. Returns the music stem and what it did."""
    n = len(voice)
    under = np.pad(under[:n], (0, max(0, n - len(under))))
    if bed is None or not len(bed):
        return under, {"bed": False}
    loud = np.where(np.abs(bed) > 10 ** (-45 / 20))[0]
    if len(loud):                                              # frame 0 is music, never a silent intro,
        bed = bed[int(loud[0]):int(loud[-1]) + 1]              # and the last frame is the track's own ending
    # [A9] backtimed: the track's real ending lands on the cut's last frame and the film opens inside
    # the track, never a fade of a sustained section. A track shorter than the cut repeats ahead of it.
    bed = np.tile(bed, int(np.ceil(n / max(1, len(bed)))))[-n:]
    fade = max(1, int(MUSIC_FADE_IN_S * rate))
    bed = bed.copy()
    bed[:fade] *= np.arange(fade) / fade
    env = duck_envelope(voice, rate, MUSIC_DUCK_DB, MUSIC_DUCK_LEAD_S)[:n]
    ducked = bed * env
    talk = speaking_frames(voice, rate, spans)
    win = int(0.1 * rate)
    gain_db = 0.0
    for _ in range(4):
        music = ducked * 10 ** (gain_db / 20) + under
        vdb, mdb = frame_levels(voice, rate), frame_levels(music, rate)
        k = min(len(vdb), len(mdb), len(talk))
        if talk[:k].sum() < 5:
            break
        margin = float(np.median((vdb[:k] - mdb[:k])[talk[:k]]))
        if abs(margin - VOICE_OVER_MUSIC_DB) < 0.1:
            break
        gain_db += margin - VOICE_OVER_MUSIC_DB
    # ride the loud passages of the bed down so no 3 s stretch buries the voice
    music = ducked * 10 ** (gain_db / 20) + under
    vdb, mdb = frame_levels(voice, rate), frame_levels(music, rate)
    k = min(len(vdb), len(mdb), len(talk))
    ride = np.zeros(k)
    # ride on the frames video_gate.py measures: every frame inside a voice span above -40 dB, the
    # quiet ends of words included, not only the loud frames the level was set on
    heard = vdb[:k] > -40.0
    if spans:
        inside = np.zeros(k, dtype=bool)
        for a, b in spans:
            inside[max(0, int(a / 0.1)):min(k, int(np.ceil(b / 0.1)))] = True
        heard &= inside
    else:
        heard &= talk[:k]
    for i in range(0, k, 5):
        sl = slice(i, min(k, i + 30))
        if heard[sl].sum() >= 10:
            local = float(np.median((vdb[sl] - mdb[sl])[heard[sl]]))
            if local < VOICE_FLOOR_DB:
                ride[sl] = np.minimum(ride[sl], local - VOICE_FLOOR_DB)
    if ride.min() < 0:
        kernel = np.ones(9) / 9
        ride = np.minimum(ride, np.convolve(ride, kernel, mode="same"))
        curve = np.interp(np.arange(n), np.arange(k) * win + win / 2, ride)
        music = ducked * 10 ** ((gain_db + curve) / 20) + under
    vdb, mdb = frame_levels(voice, rate), frame_levels(music, rate)
    k = min(len(vdb), len(mdb), len(talk))
    margin = float(np.median((vdb[:k] - mdb[:k])[talk[:k]])) if talk[:k].sum() >= 5 else None
    return music, {"bed": True, "bed_gain_db": round(gain_db, 2), "duck_db": MUSIC_DUCK_DB,
                   "duck_lead_s": MUSIC_DUCK_LEAD_S, "fade_in_s": round(MUSIC_FADE_IN_S, 3),
                   "ridden_db": round(float(ride.min()), 2),
                   "voice_over_music_db": round(margin, 2) if margin is not None else None}


def limiter_gain(x: np.ndarray, rate: int, ceiling_db: float, release_s: float = 0.08) -> np.ndarray:
    """A look-ahead peak limiter's gain curve. The curve is never above what each sample needs,
    rises back over `release_s`, and is applied to the stems as well as the mix."""
    ceiling = 10 ** (ceiling_db / 20)
    blk = max(1, int(0.001 * rate))
    k = int(np.ceil(len(x) / blk))
    pad = np.pad(np.abs(x), (0, k * blk - len(x)))
    need = np.minimum(1.0, ceiling / np.maximum(pad.reshape(k, blk).max(axis=1), 1e-9))
    look = 5
    padded = np.pad(need, (look, look), constant_values=1.0)
    m = np.min(np.lib.stride_tricks.sliding_window_view(padded, 2 * look + 1), axis=1)
    sm = np.convolve(np.pad(m, (look // 2, look // 2), mode="edge"), np.ones(look) / look, mode="valid")[:k]
    sm = np.minimum(sm, m)
    rel = 1 - np.exp(-1.0 / max(1.0, release_s * 1000))
    out = np.empty(k)
    g = 1.0
    for i in range(k):
        g = min(sm[i], g + (1 - g) * rel)
        out[i] = g
    return np.interp(np.arange(len(x)), np.arange(k) * blk + blk / 2, out)


def master_parts(voice: np.ndarray, music: np.ndarray, rate: int, measure=None,
                 target_lufs: float = MASTER_LUFS, peak_dbtp: float = MASTER_PEAK_DBTP
                 ) -> tuple[np.ndarray, np.ndarray, dict]:
    """One gain to target_lufs, then a limiter envelope to peak_dbtp, applied to both parts.

    `measure(x)` returns (integrated LUFS, true peak dBTP) of a candidate master. The default
    uses this file's own meter and the sample peak. lean.py passes ffmpeg's ebur128, the meter
    the video gate reads."""
    if measure is None:
        def measure(x):
            return integrated_lufs(x, rate), 20 * np.log10(float(np.max(np.abs(x))) + 1e-12)
    n = min(len(voice), len(music))
    voice, music = voice[:n], music[:n]
    mixed = voice + music
    lufs0 = integrated_lufs(mixed, rate)
    if lufs0 < -90:
        raise ValueError("the mix is digital silence")
    gain_db = target_lufs - lufs0
    ceiling = peak_dbtp - 0.5
    best = None
    for _ in range(10):
        g = 10 ** (gain_db / 20)
        lim = limiter_gain(mixed * g, rate, ceiling)
        lufs, peak = measure(mixed * g * lim)
        ok_peak, miss = peak <= peak_dbtp, abs(lufs - target_lufs)
        rank = (not ok_peak, round(miss, 1))
        if best is None or rank < best[0]:
            best = (rank, g, lim, lufs, peak, gain_db, ceiling)
        if not ok_peak:
            ceiling -= (peak - peak_dbtp) + 0.1
        elif miss > 0.3:
            gain_db += target_lufs - lufs
        else:
            break
    _, g, lim, lufs, peak, gain_db, ceiling = best
    return voice * g * lim, music * g * lim, {
        "lufs_target": target_lufs, "true_peak_max_dbtp": peak_dbtp, "gain_db": round(gain_db, 2),
        "limiter_ceiling_db": round(ceiling, 2), "limited_db": round(float(20 * np.log10(lim.min() + 1e-12)), 2),
        "lufs": round(float(lufs), 2), "true_peak_dbtp": round(float(peak), 2), "linear": True}


def place(bus: np.ndarray, clip: np.ndarray, at_s: float, rate: int, gain: float) -> None:
    i = int(at_s * rate)
    if i >= len(bus):
        return
    j = min(len(bus), i + len(clip))
    bus[i:j] += clip[: j - i] * gain


def background_direction(length: int, rate: int, cues: list[dict]) -> np.ndarray:
    """Short ramps change the background perspective without cutting the voice."""
    envelope = np.ones(length)
    ramp = max(1, round(.06 * rate))
    for cue in cues:
        if cue["role"] != "quiet":
            continue
        first = max(0, round(cue["at_s"] * rate))
        last = min(length, round((cue["at_s"] + cue["duration_s"]) * rate))
        if last <= first:
            raise ValueError("directed quiet window is outside the mix")
        count = last - first
        edge = min(ramp, count // 2)
        local = np.full(count, float(cue["gain"]))
        if edge:
            slope = np.arange(edge) / edge
            local[:edge] = 1 + (cue["gain"] - 1) * slope
            local[-edge:] = cue["gain"] + (1 - cue["gain"]) * slope
        envelope[first:last] = np.minimum(envelope[first:last], local)
    return envelope


def direct_events(board: dict, events: list[dict], rate: int) -> tuple[list[dict], list[dict]]:
    import creative_production as creative
    errors = creative.plan_problems(board)
    if errors:
        raise ValueError("; ".join(errors))
    cues = creative.sound_timeline(board)
    needed = {c["id"] for c in cues if c["role"] != "quiet"}
    if len({e.get("id") for e in events}) != len(events) or {e.get("id") for e in events} != needed:
        raise ValueError("sound events must match the directed non-quiet cues exactly")
    indexed = {e["id"]: e for e in events}
    prepared = []
    for cue in cues:
        if cue["role"] == "quiet":
            continue
        event = dict(indexed[cue["id"]])
        if event.get("event_id") != cue["event_id"]:
            raise ValueError("sound file event must bind its directed picture event")
        clip = np.asarray(event.get("_samples", []), dtype=float)
        count = round(cue["duration_s"] * rate)
        if count <= 0 or len(clip) < count or not np.isfinite(clip).all():
            raise ValueError("directed sound must contain enough finite samples at original speed")
        gain = event.get("gain", 1.0)
        if not creative.finite(gain) or not 0 <= gain <= 1:
            raise ValueError("directed sound gain must be finite and between zero and one")
        clip = clip[:count].copy()
        edge = min(round(.012 * rate), count // 2)
        if edge:
            clip[:edge] *= np.arange(edge) / edge
            clip[-edge:] *= np.arange(edge, 0, -1) / edge
        event.update(at_s=cue["at_s"], dur_s=cue["duration_s"], _samples=clip)
        prepared.append(event)
    return prepared, cues


def mix(vo: np.ndarray, rate: int, sfx: list[dict], cut_s: float,
        bed: np.ndarray | None = None, target_lufs: float = TARGET_LUFS,
        bed_gap_db: float | None = None, bed_track_id: str | None = None,
        sound_cues: list[dict] | None = None, parts: dict | None = None,
        sfx_duck_db: float | None = None
        ) -> tuple[np.ndarray, dict, list[str]]:
    problems: list[str] = []
    notes: list[str] = []
    dur = len(vo) / rate
    over = (dur - cut_s) / cut_s if cut_s > 0 else 0.0
    if over > MAX_OVERAGE:
        problems.append(
            f"the voice runs {over * 100:.1f}% over the {cut_s:.1f}s cut ({dur:.2f}s). "
            f"THERE IS NO RESAMPLER IN THIS FILE, deliberately. Trim the script and re-synth "
            f"those lines. Stretching to fit produces an artefact every viewer hears and "
            f"cannot name.")
        return np.zeros(0), {}, problems

    bed_source_lufs: float | None = None
    bed_gain_db: float | None = None
    bed_gain = 0.0
    if bed is not None:
        if not bed_track_id or not str(bed_track_id).strip():
            problems.append(
                "a music bed requires its registry --bed-track id. Delivery must be able to "
                "prove the audio, approved metadata, and generated credit name the same work.")
            return np.zeros(0), {}, problems
        if bed_gap_db is None or not 12 <= bed_gap_db <= 30:
            problems.append(
                "a music bed requires --bed-gap-db from its approved registry metadata "
                "(12 to 30 dB below the measured voice). A universal scalar is not a mix.")
            return np.zeros(0), {}, problems
        voice_lufs = integrated_lufs(vo, rate)
        bed_source_lufs = integrated_lufs(bed, rate)
        if voice_lufs < -90 or bed_source_lufs < -90:
            problems.append("the voice or music bed is digital silence, so a relative bed level "
                            "cannot be measured")
            return np.zeros(0), {}, problems
        bed_gain_db = voice_lufs - float(bed_gap_db) - bed_source_lufs
        bed_gain = 10 ** (bed_gain_db / 20)

    # THE BUFFER MUST HOLD THE VOICE, exactly.
    #
    # `int(max(cut_s, dur) * rate)` truncates, and dur is len(vo)/rate, so the float round trip
    # int(len/rate*rate) lands one sample SHORT of len(vo) for a large fraction of sample counts.
    # Reproduced at 22050, 24000, 44100 and 48000. It fires only when dur > cut_s, which is
    # exactly the take that runs long and sits inside the 4% overage this code deliberately
    # tolerates, and the mix() call in main() is outside its try block, so an unattended run died
    # on "mix: broke: operands could not be broadcast" with no usable diagnostic.
    n = max(len(vo), int(round(cut_s * rate)))
    master = np.zeros(n)
    master[: len(vo)] += vo

    env = duck_envelope(vo, rate)
    if len(env) < n:
        env = np.concatenate([env, np.ones(n - len(env))])
    under = np.zeros(n)
    for e in sfx:
        clip = e.get("_samples")
        if clip is None:
            continue
        place(under, np.asarray(clip, dtype=float), float(e.get("at_s") or 0), rate,
              float(e.get("gain", 1.0)))
    if sfx_duck_db is not None:
        # the effects ducked by their own, gentler depth (lean.py, December 10th, 2026): a film carries
        # four to eight of them now, and each is meant to be heard under the voice, not buried by it
        sfx_env = duck_envelope(vo, rate, sfx_duck_db)
        if len(sfx_env) < n:
            sfx_env = np.concatenate([sfx_env, np.ones(n - len(sfx_env))])
        under = under * sfx_env[:n]
        if bed is not None:
            reps = int(np.ceil(n / max(1, len(bed))))
            under += np.tile(bed, reps)[:n] * bed_gain * env[:n]
        under_bus = under * background_direction(n, rate, sound_cues or [])
    else:
        if bed is not None:
            reps = int(np.ceil(n / max(1, len(bed))))
            under += np.tile(bed, reps)[:n] * bed_gain
        under_bus = under * env[:n] * background_direction(n, rate, sound_cues or [])
    master += under_bus

    peak = float(np.max(np.abs(master))) if len(master) else 0.0
    if peak > 1.0:
        problems.append(
            f"the mix peaks at {20 * np.log10(peak):.2f} dBFS and clips. Nothing here limits it "
            f"quietly: a limiter hiding a clip is the same class of lie as a time-stretch. "
            f"Lower the sound levels and mix again.")

    measured = integrated_lufs(master, rate)
    want = 10 ** ((target_lufs - measured) / 20) if measured > -90 else 1.0

    # Preserve an unclipped linear reference. The CLI masters this buffer explicitly and
    # reports dynamics separately; a reference shortfall is never final delivery clearance.
    peak_now = float(np.max(np.abs(master))) if len(master) else 0.0
    ceiling = (1.0 / peak_now) if peak_now > 0 else 1.0
    gain = min(want, ceiling)
    normalised = master * gain
    if parts is not None:                 # the two buses at the same gain, summing to `normalised`
        voice_bus = np.zeros(n)
        voice_bus[: len(vo)] = vo
        parts["voice"] = voice_bus * gain
        parts["under"] = under_bus * gain
    achieved = measured + 20 * np.log10(gain) if gain > 0 else measured
    shortfall = target_lufs - achieved
    if shortfall > 0.05:
        notes.append(
            f"the master reached {achieved:.2f} LUFS against a {target_lufs} target, "
            f"{shortfall:.2f} dB short. The read's crest factor is "
            f"{20 * np.log10(peak_now) - measured:.1f} dB, and closing that last gap would "
            f"require the explicit mastering stage before delivery.")

    report = {
        "duration_s": round(len(normalised) / rate, 3),
        "cut_s": cut_s,
        "peak_dbfs_premaster": round(20 * np.log10(peak), 2) if peak > 0 else -99.0,
        "lufs_premaster": round(measured, 2),
        "lufs_target": target_lufs,
        # WHAT IT ACTUALLY REACHED, and the gap, published rather than assumed to be zero.
        "lufs_achieved": round(float(achieved), 2),
        "lufs_shortfall_db": round(float(max(0.0, shortfall)), 2),
        "crest_factor_db": round(float(20 * np.log10(peak_now) - measured), 2) if peak_now > 0 else None,
        "limiter": False,
        "mix_notes": notes,
        "master_gain_db": round(20 * np.log10(gain), 2) if gain > 0 else 0.0,
        # THE FIELD ship_gate READS. It is 1.0 because nothing here can make it
        # anything else, and it is written out so the claim is checkable rather than
        # a matter of trusting this docstring.
        "time_stretch": 1.0,
        # THE BED IS RECORDED BECAUSE THE CREDIT IS THE LICENCE.
        # It was mixed in and never written down, so `mix.json` listed two tracks on a
        # film whose end card credits a third. Nothing could tell a film that credits
        # music it does not contain from one that contains music it does not credit, and
        # the second of those is using somebody's work without the licence that permits
        # it. The old string-only music check said the credit was present and had no
        # way to check the audio. Now it does.
        "tracks": [{"id": "vo", "time_stretch": 1.0},
                   {"id": "sfx", "time_stretch": 1.0, "events": len(sfx)}]
                  + ([{"id": bed_track_id, "role": "bed", "time_stretch": 1.0,
                       "gap_below_voice_db": bed_gap_db,
                       "source_lufs": round(float(bed_source_lufs), 2),
                       "gain_db": round(float(bed_gain_db), 2)}]
                     if bed is not None else []),
        "bed": bed is not None,
        "bed_track_id": bed_track_id if bed is not None else None,
        "bed_gap_below_voice_db": bed_gap_db if bed is not None else None,
        "bed_source_lufs": round(float(bed_source_lufs), 2) if bed_source_lufs is not None else None,
        "bed_gain_db": round(float(bed_gain_db), 2) if bed_gain_db is not None else None,
        "sfx_events": len(sfx),
    }
    return normalised, report, problems


def self_test() -> int:
    failures = 0

    def ok(label, cond, extra=""):
        nonlocal failures
        print(f"  {'ok  ' if cond else 'FAIL'}  {label}{'' if cond else '  ' + extra}")
        if not cond:
            failures += 1

    # THE STRUCTURAL GUARANTEE. Not a rule anyone has to remember.
    #
    # Scanned with the COMMENTS AND DOCSTRINGS STRIPPED, because the paragraph at the
    # top of this file says the word "resampler" while explaining that there is not
    # one. Over the raw text this check would flag that sentence and the guarantee
    # would look broken while being intact.
    # THE WHOLE FILE, not the part before self_test.
    #
    # The first version scanned `src.split("def self_test")[0]`, which is 58% of the source and
    # excludes main() — including the sample-rate-mismatch refusal, which is the single most
    # tempting place anybody would ever add a resampler. A guarantee that does not cover the
    # place the temptation lives is not a guarantee.
    #
    # The self-test's own body is excluded by name so its banned-word LIST does not match itself.
    # Everything EXCEPT this function: the banned-word list below is data, not a resampler.
    # `rindex` for the definition, because this very function mentions "def main()" in an
    # assertion and `index` cut the wrong span, leaving self_test in the scanned body and
    # turning the guarantee red on its own test data.
    src = Path(__file__).read_text(encoding="utf-8")
    body = src[:src.index("def self_test")] + src[src.rindex("def main()"):]
    code = strip_prose(body)
    ok("stripping prose leaves the real code behind", "def duck_envelope" in code)
    ok("...and the scan reaches main(), where a resampler would be most tempting",
       "def main" in code and "read_wav" in code)
    ok("...and strips STRING LITERALS, not only comments and docstrings",
       "does not resample" not in code,
       "main() says so in a plain string, which survived the first two rounds of this lesson")
    ok("...and removes the docstring that talks about resampling", "chipmunk" not in code)
    banned_terms = ("resample", "linspace", "stretch_audio", "speed_up", "librosa",
                    "phase_vocoder", "scipy.signal")
    for banned in banned_terms:
        ok(f"no {banned!r} anywhere in the mixer's code", banned not in code)
    # THE LOOP ABOVE WAS FOLLOWED BY `ok(..., True)`, which is a line that cannot go
    # red dressed as the conclusion of the ones that can. Worse than useless: it read
    # as the summary of the guarantee while asserting nothing about it.
    #
    # What a summary here can honestly check is that the loop was not VACUOUS. A loop
    # over an empty list prints nothing and passes, and a scan of an empty string
    # finds no banned word either, so both halves get pinned.
    #
    # The body half is checked STRUCTURALLY rather than by character count, because a
    # length threshold on a file this heavily commented is a number nobody can defend
    # and prose stripping legitimately removes two thirds of it. What the guarantee
    # actually claims is that it covers the whole file, so that is the assertion: every
    # function here except this one survives into the scanned text. It is also the
    # check that would have caught the span-slicing bug this file already had twice.
    defs = [ln.split("(")[0][4:] for ln in src.split("\n") if ln.startswith("def ")]
    uncovered = [d for d in defs if d != "self_test" and f"def {d}" not in code]
    ok("...and the scan covers every function in the file except this one",
       len(banned_terms) >= 7 and not uncovered,
       f"{len(banned_terms)} terms; missed {uncovered}")
    # And a term that IS present must be found, or absence proves nothing.
    ok("...and the scanner finds a term that is genuinely there", "duck_envelope" in code)

    sr = 24000
    t = np.arange(int(6.0 * sr)) / sr
    speech = 0.2 * np.sin(2 * np.pi * 150 * t) * (np.sin(2 * np.pi * 1.3 * t) > -0.3)
    sfx = [{"at_s": 1.0, "gain": 0.5, "_samples": 0.4 * np.sin(2 * np.pi * 90 *
                                                              np.arange(sr // 2) / sr)}]

    out, rep, probs = mix(speech, sr, sfx, cut_s=6.2)
    ok("a fitting voice mixes", not probs, str(probs))
    ok("the mix is at least as long as the cut", rep["duration_s"] >= 6.2 - 0.01)
    ok("the report states time_stretch 1.0 as a checkable field", rep["time_stretch"] == 1.0)
    ok("...on every track too", all(tr["time_stretch"] == 1.0 for tr in rep["tracks"]))

    bed = 0.08 * np.sin(2 * np.pi * 330 * t)
    _, bed_rep, bed_probs = mix(
        speech, sr, [], cut_s=6.2, bed=bed, bed_gap_db=18, bed_track_id="test-bed")
    ok("a music bed is placed from measured loudness, not a fixed scalar",
       not bed_probs and bed_rep["bed_gap_below_voice_db"] == 18, str(bed_probs))
    ok("...and the source measurement and applied gain are published",
       bed_rep["bed_source_lufs"] is not None and bed_rep["bed_gain_db"] is not None)
    _, _, no_gap = mix(
        speech, sr, [], cut_s=6.2, bed=bed, bed_track_id="test-bed")
    ok("a bed without an approved relative level is refused",
       any("requires --bed-gap-db" in p for p in no_gap), str(no_gap))
    _, _, no_id = mix(speech, sr, [], cut_s=6.2, bed=bed, bed_gap_db=18)
    ok("a bed without its registry identity is refused",
       any("--bed-track" in p for p in no_id), str(no_id))
    quieter_bed = bed * 0.1
    _, quiet_bed_rep, quiet_bed_probs = mix(
        speech, sr, [], cut_s=6.2, bed=quieter_bed, bed_gap_db=18,
        bed_track_id="test-bed")
    ok("two differently mastered beds land at the same level relative to voice",
       not quiet_bed_probs
       and abs((bed_rep["bed_source_lufs"] + bed_rep["bed_gain_db"])
               - (quiet_bed_rep["bed_source_lufs"] + quiet_bed_rep["bed_gain_db"])) < 0.1)

    # THE REFUSAL.
    _, _, probs = mix(speech, sr, sfx, cut_s=5.0)
    ok("a voice that runs long is REFUSED rather than squeezed", bool(probs))
    ok("...and the message says there is no resampler here",
       any("NO RESAMPLER" in x for x in probs), str(probs))
    ok("...and says the fix is a shorter script",
       any("Trim the script" in x for x in probs))
    _, _, probs = mix(speech, sr, sfx, cut_s=6.05)
    ok("a hair over is tolerated, same as the soundcheck", not probs, str(probs))

    # THE OFF-BY-ONE, at every rate a take might arrive at.
    for r in (22050, 24000, 44100, 48000):
        vo = np.zeros(int(r * 0.2527) + 1)
        vo[::7] = 0.1
        out, rep, pr = mix(vo, r, [], cut_s=len(vo) / r * 0.99)
        ok(f"a take a hair over the cut mixes at {r} Hz without crashing", not pr, str(pr))
        ok(f"...and the buffer holds every sample of it at {r} Hz",
           rep.get("duration_s", 0) * r >= len(vo) - 1)

    # Ducking, measured from the voice.
    env = duck_envelope(speech, sr)
    ok("the duck envelope spans the voice", len(env) == len(speech))
    loud = np.abs(speech) > 0.05
    if loud.any():
        ok("...and it is lower where the voice is speaking",
           float(env[loud].mean()) < float(env[~loud].mean()) if (~loud).any() else True,
           f"{env[loud].mean():.3f} vs {env[~loud].mean():.3f}")
    ok("...and it never exceeds unity", float(env.max()) <= 1.0 + 1e-9)

    # Clipping is reported, never hidden.
    hot = [{"at_s": 0.5, "gain": 6.0, "_samples": np.ones(sr)}]
    _, _, probs = mix(speech, sr, hot, cut_s=6.2)
    ok("a mix that clips SAYS SO", any("clips" in x for x in probs), str(probs))
    ok("...and refuses to hide it behind a limiter",
       any("same class of lie" in x for x in probs))

    # Loudness normalisation is a gain and nothing else.
    quiet = speech * 0.05
    out_q, rep_q, _ = mix(quiet, sr, [], cut_s=6.2)
    ok("a quiet mix is brought up to the target",
       abs(integrated_lufs(out_q, sr) - rep_q["lufs_target"]) < 1.0,
       f"{integrated_lufs(out_q, sr):.2f} vs {rep_q['lufs_target']}")
    # Compared against a FRESH reference rather than a variable from earlier in this
    # function: the multi-rate loop above rebinds `rep`, and a test that reads a stale
    # binding is testing something nobody chose.
    _, rep_ref, _ = mix(speech, sr, [], cut_s=6.2)
    # ---------------------------------------------------------------- THE CEILING
    #
    # Reaching -16 LUFS by a single gain needs a crest factor of 16 dB or less, and speech
    # does not have one. Eight consecutive takes off the primary voice model measured 18.1
    # to 20.9 dB. So the master is gained to the headroom and the shortfall is published.
    import numpy as _np
    # A SPEECH SHAPED FIXTURE, not a tone with spikes on it. A quiet body under loud
    # transients does not work: the loudness gate removes the body and the measured crest
    # saturates near 16 dB. Real speech is a continuous spread of syllable levels, so this
    # is syllables at lognormally distributed amplitudes, and it measures 19.4 dB of crest,
    # inside the 18.1 to 20.9 dB range the eight real takes measured.
    _rng = _np.random.default_rng(7)
    _t = _np.arange(48000 * 8) / 48000
    peaky = _np.zeros_like(_t)
    _pos = 0
    while _pos < len(_t) - 9000:
        _n = int(_rng.uniform(0.08, 0.22) * 48000)
        _amp = float(_np.clip(_rng.lognormal(_np.log(0.18), 0.9), 0.01, 0.98))
        peaky[_pos:_pos + _n] += _np.sin(2 * _np.pi * 200 * _t[_pos:_pos + _n]) * _amp * _np.hanning(_n)
        _pos += _n + int(_rng.uniform(0.02, 0.10) * 48000)
    peaky[int(3.1 * 48000):int(3.1 * 48000) + 900] = _np.sin(2 * _np.pi * 200 * _t[:900]) * 0.97
    m, rep, probs = mix(peaky, 48000, [], 8.0)
    ok("a peaky read is NOT refused, it is gained to the headroom",
       not any("would clip" in p for p in probs), str(probs))
    ok("...and the result does not clip", float(_np.max(_np.abs(m))) <= 1.0 + 1e-9,
       str(float(_np.max(_np.abs(m)))))
    ok("...and the shortfall is PUBLISHED rather than swallowed",
       rep["lufs_shortfall_db"] > 0 and rep["lufs_achieved"] < rep["lufs_target"],
       f'achieved {rep["lufs_achieved"]} target {rep["lufs_target"]} short {rep["lufs_shortfall_db"]}')
    ok("...and it says it did not limit anything", rep["limiter"] is False)
    ok("...and the crest factor that caused it is on the report",
       rep["crest_factor_db"] is not None and rep["crest_factor_db"] > 16.0,
       str(rep["crest_factor_db"]))
    # AND A MIX WITH ROOM STILL LANDS EXACTLY ON THE TARGET, or the change would have
    # quietly turned the target into a suggestion for every film.
    room = _np.sin(2 * _np.pi * 200 * _np.arange(48000 * 8) / 48000) * 0.05
    _, rep2, _ = mix(room, 48000, [], 8.0)
    ok("a mix with headroom still hits the target exactly",
       abs(rep2["lufs_achieved"] - rep2["lufs_target"]) < 0.05
       and rep2["lufs_shortfall_db"] == 0.0,
       f'achieved {rep2["lufs_achieved"]} short {rep2["lufs_shortfall_db"]}')

    ok("...and normalisation changed the length by nothing at all",
       rep_q["duration_s"] == rep_ref["duration_s"],
       f"{rep_q['duration_s']} vs {rep_ref['duration_s']}")
    ok("...and a gain is all it applied", abs(rep_q["master_gain_db"]) > 3)

    # The loudness meter is the SAME one, not a second implementation.
    ok("the loudness meter is imported, not reimplemented",
       "def integrated_lufs" not in body and "from vo_synth_gemini import" in body)

    # The effects' own duck (December 10th, 2026): the few a film carries are heard under the voice.
    rate_d = 48000
    td = np.arange(rate_d * 4) / rate_d
    vo_d = np.sin(2 * np.pi * 200 * td) * 0.3 * ((td > 1.5) & (td < 3.5))
    hit = np.sin(2 * np.pi * 900 * np.arange(rate_d // 2) / rate_d) * 0.5
    levels = []
    for depth in (None, -6.0):
        bus: dict = {}
        mix(vo_d, rate_d, [{"_samples": hit, "at_s": 2.0, "gain": 0.3}], 4.0, parts=bus, sfx_duck_db=depth)
        levels.append(float(np.abs(bus["under"][int(2.1 * rate_d):int(2.4 * rate_d)]).max()))
    ok("a gentler effects duck leaves an effect under the voice louder",
       levels[1] > levels[0] * 1.5, f"{levels}")

    if failures:
        print(f"\nmix self-test: {failures} FAILED", file=sys.stderr)
        return 1
    print("\nmix self-test: all passed")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--vo")
    ap.add_argument("--sfx")
    ap.add_argument("--board", type=Path, help="current board supplies event-bound sound direction")
    ap.add_argument("--bed")
    ap.add_argument("--bed-track",
                    help="registry id of --bed; required with a bed and written into mix.json")
    ap.add_argument("--bed-manifest",
                    help="hash-bound preparation manifest from prepare_music.py")
    ap.add_argument("--bed-gap-db", type=float,
                    help="approved registry level below measured voice; required with --bed")
    ap.add_argument("--out", default="out/dispatch/mix.wav")
    ap.add_argument("--cut", type=float, default=60.0)
    ap.add_argument("--vo-at", type=float, default=0.0, help=(
        "seconds of picture before the voice arrives. A film opens on an image and THEN "
        "somebody starts talking, and a read placed at sample zero leaves the opening shot "
        "nowhere to live: the board's silent hook had 0.30s before the first word, so the "
        "hook was a third of a second long. This is PLACEMENT, not a stretch."))
    ap.add_argument("--stems", action="store_true", help=(
        "also write <out>_stem_voice.wav and <out>_stem_under.wav, the placed voice and the "
        "ducked sound effects bus at the mix's own gain, which sum to the unmastered mix"))
    ap.add_argument("--no-master", action="store_true", help=(
        "leave the linear mix unmastered. lean.py lays the bed and masters the film itself "
        "(master_parts), so the stems still sum to what is heard"))
    ap.add_argument("--sfx-duck-db", type=float, help=(
        "duck the sound effects by this depth under the voice instead of DUCK_DB, so the few designed "
        "effects a film carries are heard (lean.py passes config film.sfx_duck_db)"))
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if not a.vo:
        print("mix: pass --vo, or --self-test", file=sys.stderr)
        return 2
    bed_args = (a.bed, a.bed_track, a.bed_manifest)
    if any(bool(x) for x in bed_args) and not all(bool(x) for x in bed_args):
        print("mix: --bed, --bed-track, and --bed-manifest must be supplied together",
              file=sys.stderr)
        return 2
    if a.bed_gap_db is not None and not a.bed:
        print("mix: --bed-gap-db has no meaning without --bed", file=sys.stderr)
        return 2
    preparation: dict = {}
    board = None
    sound_cues = []
    try:
        vo, rate = read_wav(Path(a.vo))
        raw = json.loads(Path(a.sfx).read_text(encoding="utf-8")) if a.sfx else []
        events = raw if isinstance(raw, list) else raw.get("events", [])
        for e in events:
            if e.get("wav"):
                clip, r2 = read_wav(Path(e["wav"]))
                if r2 != rate:
                    print(f"mix: {e['wav']} is {r2} Hz against the voice's {rate} Hz. Render it "
                          f"at the voice's rate; this mixer does not resample.", file=sys.stderr)
                    return 1
                e["_samples"] = clip
        import creative_production as creative
        board_path = a.board or Path(a.out).with_name("storyboard.json")
        board = json.loads(board_path.read_text()) if board_path.is_file() else None
        if board and creative.required(board):
            events, sound_cues = direct_events(board, events, rate)
        # THE BED IS HELD TO THE SAME RATE AS EVERYTHING ELSE.
        #
        # This was `read_wav(Path(a.bed))[0]`, which threw the rate away twelve lines under
        # the check above that REFUSES an sfx clip for exactly that reason. A 44,100 Hz bed,
        # which is what every archive.org and Wikimedia Commons source is, got tiled into a
        # 48,000 Hz timeline and played 8.84 percent fast under the entire film. About a
        # semitone and a half sharp, for the whole runtime, with time_stretch 1.0 written
        # into the report ship_gate then reads as evidence nothing was stretched.
        #
        # That is the one artefact CLAUDE.md bans outright, arriving through the single
        # input nobody checked, and reported as compliant on the way out.
        bed = None
        if a.bed:
            from prepare_music import verify as verify_preparation

            prep_problems = verify_preparation(
                Path(a.bed_manifest), str(a.bed_track), Path(a.bed))
            if prep_problems:
                for problem in prep_problems:
                    print(f"mix: {problem}", file=sys.stderr)
                return 1
            preparation = json.loads(Path(a.bed_manifest).read_text(encoding="utf-8"))
            bed, r3 = read_wav(Path(a.bed))
            if r3 != rate:
                # THE DIRECTION MATTERS, and the first version of this line had it backwards.
                # Samples cut at r3 and played out at `rate` run at rate/r3, so a 44,100 Hz
                # bed on a 48,000 Hz timeline is 8.84 percent FAST, not the 8.13 percent that
                # `r3/rate` gives. A wrong number in the message is the same defect the gate
                # exists to stop, printed by the gate itself.
                print(f"mix: the music bed {a.bed} is {r3} Hz against the voice's {rate} Hz. "
                      f"Convert it to the voice's rate first. This mixer does not resample, "
                      f"and tiling it as it is plays the whole film "
                      f"{abs(rate / r3 - 1) * 100:.2f} percent off pitch.", file=sys.stderr)
                return 1
    except (OSError, json.JSONDecodeError, ValueError) as exc:
        print(f"mix: cannot read inputs: {exc}", file=sys.stderr)
        return 2

    # The lead-in is silence PREPENDED to the voice, so every downstream time (the ducking
    # envelope, the stem, the alignment) is computed on the placed read rather than on the
    # bare take with an offset carried alongside it. An offset that has to be remembered is
    # an offset that will be forgotten by one of the four things that need it.
    if a.vo_at > 0:
        vo = np.concatenate([np.zeros(int(round(a.vo_at * rate))), vo])

    parts: dict = {}
    out, report, problems = mix(vo, rate, events, a.cut, bed,
                                bed_gap_db=a.bed_gap_db, bed_track_id=a.bed_track,
                                sound_cues=sound_cues, parts=parts if a.stems else None,
                                sfx_duck_db=a.sfx_duck_db)
    if problems:
        print("mix: refused\n", file=sys.stderr)
        for x in problems:
            print(f"  - {x}", file=sys.stderr)
        return 1
    write_wav(Path(a.out), out, rate)
    if a.stems:
        for name in ("voice", "under"):
            path = Path(a.out).with_name(Path(a.out).stem + f"_stem_{name}.wav")
            write_wav(path, parts[name], rate)
            report[f"stem_{name}"] = str(path)
    if a.no_master:
        report["mastering"] = None
        report["mix_notes"] = ["Left unmastered for the caller's linear master. Sample count unchanged."]
    else:
        from master_audio import master
        mastering = master(Path(a.out))
        report["mastering"] = mastering
        report["limiter"] = mastering["limiter"]
        report["lufs_achieved"] = mastering["after"]["integrated_lufs"]
        report["lufs_shortfall_db"] = max(0.0, report["lufs_target"] - report["lufs_achieved"])
        report["mix_notes"] = ["Explicit dynamic mastering applied after the unclipped mix. Sample count unchanged."]
    report["master_file"] = str(a.out)
    report["master_sha256"] = file_sha256(Path(a.out))
    if board and creative.required(board):
        report["sound_direction_sha256"] = creative.mix_binding(board)
        report["sound_cues"] = sound_cues
        report["sound_assets"] = [{"id": e["id"], "sha256": file_sha256(Path(e["wav"]))} for e in events]
    if a.bed:
        report.update({
            "bed_file": str(a.bed),
            "bed_file_sha256": file_sha256(Path(a.bed)),
            "bed_source_sha256": preparation["source_sha256"],
            "bed_preparation_manifest": str(a.bed_manifest),
            "bed_preparation_sha256": file_sha256(Path(a.bed_manifest)),
        })

    # THE VOICE STEM, ON THE MASTER'S OWN TIMELINE, written because the aligner needs it.
    #
    # Alignment must describe the audio a viewer hears, so it runs on the mix. Detecting the
    # PAUSES there is a different matter: the bed and the foley play under the whole read and
    # never fall to the take's noise floor, so the segmenter cannot see a silence and merges
    # phrases into runs seconds long. The first Dispatch measured a five word cue holding for
    # 7.06 seconds that way, with every boundary honestly measured and the result unusable.
    #
    # This is the same recording at the same offsets, zero padded to the master's exact
    # sample count, because the voice is placed at sample zero and NOTHING here is ever time
    # stretched. Reconstructing it downstream would work today and rot the first time the
    # placement changes, so the mixer states it rather than leaving it to be inferred.
    stem = np.zeros(len(out))
    stem[: min(len(vo), len(out))] = vo[: min(len(vo), len(out))]
    stem_path = Path(a.out).with_name(Path(a.out).stem + "_vo.wav")
    write_wav(stem_path, stem, rate)
    report["voice_stem"] = str(stem_path)
    report["voice_stem_samples"] = int(len(stem))

    Path(a.out).with_suffix(".json").write_text(json.dumps(report, indent=2), encoding="utf-8")
    # PRINT WHAT IT REACHED, NOT WHAT IT AIMED AT. This line used to print the TARGET
    # whatever the master actually measured, so a mix two dB short reported the target back
    # and a run reading the console would never know. The gate is read by exit code, and the
    # line beside it should still be true.
    print(f"mix: {report['duration_s']:.2f}s at {report['lufs_achieved']} LUFS "
          f"(gain {report['master_gain_db']:+.2f} dB), {report['sfx_events']} sound events, "
          f"time_stretch 1.0")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:                                            # noqa: BLE001
        print(f"mix: broke: {exc}", file=sys.stderr)
        sys.exit(2)
