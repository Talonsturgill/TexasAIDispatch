#!/usr/bin/env python3
"""The film room and the video gate, wired into the daily film (owner, December 9th, 2026).

"characters sliding on screen that are completely irrelevant to the words being said" and "make sure
it's good". Every Texas film is planned scene by scene against its voice line, argued by the director,
critic and moderator room (scripts/director_room.py) before it renders, and watched and heard by
scripts/video_gate.py before it posts. These tests hold the Dispatch's side of that:

  - a final cut refuses a plan the moderator never sealed, or edited after the seal, or whose lines
    are not the board's narration
  - the gate refuses a film with no render manifest, and passes a synthetic cut mastered by the
    Dispatch's own mixer (scripts/mix.py) with its manifest built the way `lean.py cut` builds it

Synthetic media is made with ffmpeg in a temporary directory. No network, no Remotion.

    python3 scripts/film_room_test.py
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

import numpy as np

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ.pop("VIDEO_PLAYBOOK", None)
import director_room  # noqa: E402
import lean  # noqa: E402
import mix as mixlib  # noqa: E402
import video_gate  # noqa: E402

RATE = 48000
SECONDS = 11.0
SPANS = [(0.2, 2.8), (4.0, 6.6), (7.8, 10.4)]          # the first word by 0.3 s [H2]
LINES = ["Harmattan AI signed for a factory in Austin.",
         "The site covers one hundred thousand square feet.",
         "Hiring starts next spring, the company said."]
SCRIPT = " ".join(LINES)
ACCENTS = [("factory", 1.6), ("thousand", 5.2), ("spring", 8.9)]
MOVING = "testsrc2=s=1080x1920:r=30:d={d},scroll=vertical=0.003:horizontal=0.002"


def words():
    """Word times as the aligner writes them: even spacing in each span, accents where planned."""
    out = []
    for (a, b), line, (acc, at) in zip(SPANS, LINES, ACCENTS):
        ws = line.split()
        for j, w in enumerate(ws):
            t = round(a + (b - a) * j / len(ws), 3)
            start = at if director_room.norm(w) == acc else t
            out.append({"word": w, "start": start, "end": round(start + 0.2, 3)})
    return out


def good_plan():
    """The playbook's scene plan (section 5) for the three lines, with the room it went through."""
    acts = [("founder", "signs", "the founder signs the lease and slaps the pen down on the desk",
             "the lease page with the Austin address the founder is signing, which the line never shows"),
            ("floor plan", "unrolls", "the floor plan unrolls across the table to its full length",
             "the size made physical, a plan so long it rolls off the table edge onto the floor"),
            ("new hires", "march", "a line of new hires marches in through the gate on the word spring",
             "the people the factory brings, a crowd at the gate where there was an empty lot before")]
    beats = []
    for i, (line, (word, at), (who, verb, sees, adds)) in enumerate(zip(LINES, ACCENTS, acts)):
        chars = []
        if who == "founder":
            chars = [{"cast_id": "founder", "acts_on_words": "Harmattan AI", "verb": "signs the lease",
                      "pose_card_meaning": "decided", "entrance": "E1", "objective": "close the deal today",
                      "obstacle": "the landlord's pen will not write",
                      "pose_swaps": [{"at_word": word, "at_s": at}]}]
        if who == "new hires":
            chars = [{"cast_id": "hires", "acts_on_words": "Hiring", "verb": "march in", "pose_card_meaning": "eager",
                      "entrance": "E3", "objective": "get through the gate first", "obstacle": "the gate is still locked"}]
        props = [{"id": "plan", "carries_words": "one hundred thousand square feet",
                  "text_on_screen": "100,000 sq ft"}] if who == "floor plan" else []
        shot = {"shot_id": f"sh{i + 1}", "start_s": SPANS[i][0], "duration_s": SPANS[i][1] - SPANS[i][0] + 1.2,
                "framing": "medium close, hand painted, warm light", "what_the_viewer_sees": sees,
                "what_it_adds_beyond_the_words": adds,
                "action": {"who": who, "verb": verb, "peak_s": at, "peak_word": word},
                "characters": chars, "props_and_labels": props,
                "camera": {"move": "push in", "motivated_by": "the action lands on the accent word"},
                "carry_into_next_cut": "the motion of the action carries across the cut", "transition": "match cut",
                "sound": [{"type": "sfx", "what": "pen tap", "at_s": at, "why": "lands the decision on the word"}],
                "caption_chunk": line}
        beats.append({"beat_id": f"b{i + 1}", "summary": line, "link_to_next": "THEREFORE" if i < 2 else "",
                      "lines": [{"line_id": f"L{i + 1}", "text": line, "start_s": SPANS[i][0], "end_s": SPANS[i][1],
                                 "accent_word": word, "accent_word_s": at, "claim_ids": [f"c{i + 1}"],
                                 "shots": [shot]}]})
    roles = ("naive_viewer", "critic_a", "critic_b", "fact_checker")
    notes = [{"role": r, "at": "L2.sh2", "rubric": "P4",
              "note": "the floor plan needs a scale reference or the number reads as abstract"} for r in roles]
    room = {"playbook_sha256": director_room.playbook()[1], "rounds": [{
        "notes": notes,
        "responses": [{"note": i + 1, "decision": "accept", "change": "added the rolling edge"} for i in range(4)],
        "judge": {"score": 91, "hard_fails": [],
                  "items": {k: {"yes": True, "evidence": "checked against the plan field"} for k in
                            ("H1", "H2", "S2", "P2", "C1", "C2", "C4", "A2", "L1")}},
        "moderator": {"ended": "pass"}}]}
    return {"film_id": "test-harmattan", "proposition": "Harmattan AI is building a real factory in Austin",
            "payoff_frame": "a crowd of new hires at the factory gate", "hook_question": "who just signed for Austin",
            "hook_answered_at_s": 1.6,
            "protagonist": {"cast_id": "founder", "named_in_line": "L1", "objective": "open the factory",
                            "obstacle": "a hundred thousand feet to fill"},
            "cast": {"founder": {"named_as": "Harmattan AI"}, "hires": {"named_as": "Hiring"}},
            "beats": beats, "music": {"track_id": "macleod-test", "bpm": 120, "in_at_frame": 0,
                                      "ending": "button", "edits_on_downbeats": True},
            "ending": {"last_line_id": "L3", "loops_to_frame_0": True}, "length_s": SECONDS, "room": room}


def board():
    """A board whose narration is the three lines, one scene each."""
    return {"date": "2026-12-09", "scenes": [{"id": f"s{i + 1}", "vo": line} for i, line in enumerate(LINES)]}


def meter(x):
    with tempfile.TemporaryDirectory() as d:
        p = Path(d) / "m.wav"
        mixlib.write_wav(p, x, RATE)
        return lean.loudness(p)


class RoomBeforeRender(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        self.runs = Path(self.tmp.name)
        self.plan = self.runs / "2026-12-09" / "scene_plan.json"
        self.plan.parent.mkdir(parents=True)
        p = patch.object(lean, "run_dir", lambda date: self.runs / date)
        p.start()
        self.addCleanup(p.stop)

    def test_an_unsealed_plan_never_renders(self):
        self.plan.write_text(json.dumps(good_plan()))
        with self.assertRaisesRegex(lean.Problem, "has not approved"):
            lean.room_cleared("2026-12-09", board(), words())

    def test_a_plan_edited_after_the_seal_never_renders(self):
        self.plan.write_text(json.dumps(good_plan()))
        director_room.approve(self.plan, SCRIPT)
        edited = json.loads(self.plan.read_text())
        edited["beats"][0]["lines"][0]["shots"][0]["what_the_viewer_sees"] += " and smiles"
        self.plan.write_text(json.dumps(edited))
        with self.assertRaisesRegex(lean.Problem, "changed after the moderator approved"):
            lean.room_cleared("2026-12-09", board(), words())

    def test_a_sealed_plan_for_other_words_never_renders(self):
        self.plan.write_text(json.dumps(good_plan()))
        director_room.approve(self.plan, SCRIPT)
        other = board()
        other["scenes"][2]["vo"] = "Hiring starts in the summer, the company said."
        with self.assertRaisesRegex(lean.Problem, "word for word"):
            lean.room_cleared("2026-12-09", other, words())

    def test_the_sealed_plan_clears_with_beats_on_the_words(self):
        self.plan.write_text(json.dumps(good_plan()))
        digest = director_room.approve(self.plan, SCRIPT)
        path, sha, beats = lean.room_cleared("2026-12-09", board(), words())
        self.assertEqual((path, sha), (self.plan, digest))
        self.assertIn(1.6, [b["at_s"] for b in beats])


class GateBeforePost(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.tmp = tempfile.TemporaryDirectory()
        cls.d = Path(cls.tmp.name)
        plan = cls.d / "scene_plan.json"
        plan.write_text(json.dumps(good_plan()))
        cls.plan_sha = director_room.approve(plan, SCRIPT)
        cls.plan = plan
        t = np.arange(int(SECONDS * RATE)) / RATE
        voice = np.zeros_like(t)
        for a, b in SPANS:
            m = (t >= a) & (t < b)
            fade = np.clip(np.minimum(t - a, b - t) / 0.02, 0, 1)
            voice += m * fade * 0.3 * np.sin(2 * np.pi * 180 * t) * (0.75 + 0.25 * np.sin(2 * np.pi * 4 * t))
        bed = 0.2 * (np.sin(2 * np.pi * 110 * t) + 0.6 * np.sin(2 * np.pi * 165 * t)) / 1.6
        music, cls.bus = mixlib.music_bus(voice, bed, np.zeros_like(t), RATE, [list(s) for s in SPANS])
        v, mu, cls.master = mixlib.master_parts(voice, music, RATE, measure=meter)
        cls.stems = {"voice": cls.d / "stem_voice.wav", "music": cls.d / "stem_music.wav"}
        mixlib.write_wav(cls.stems["voice"], v, RATE)
        mixlib.write_wav(cls.stems["music"], mu, RATE)
        mixlib.write_wav(cls.d / "mix.wav", v + mu, RATE)
        cls.video = cls.d / "film.mp4"
        r = subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", MOVING.format(d=SECONDS),
                            "-i", str(cls.d / "mix.wav"), "-map", "0:v", "-map", "1:a", "-c:v", "libx264",
                            "-preset", "ultrafast", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "256k",
                            "-t", str(SECONDS), str(cls.video)], capture_output=True, text=True)
        assert r.returncode == 0, r.stderr[-300:]

    @classmethod
    def tearDownClass(cls):
        cls.tmp.cleanup()

    def manifest(self):
        """The manifest `lean.py cut` writes (render_manifest), from the same helpers."""
        w = words()
        beats = director_room.timing(json.loads(self.plan.read_text()), w)["beats"]
        caps = [{"start": a, "end": b, "text": line} for (a, b), line in zip(SPANS, LINES)]
        return {"lane": "film", "kind": "main", "script": SCRIPT, "voice_spans": lean.voice_spans(w),
                "stems": {k: str(v) for k, v in self.stems.items()}, "music": "macleod-test",
                "sfx_cues": [], "plan": str(self.plan), "plan_sha256": self.plan_sha, "beats": beats,
                "captions": lean.caption_boxes(lean.fit_cues(caps, w, "grotesk"), "grotesk"), "text": [],
                "take": {"voice_sha256": video_gate.sha256(self.stems["voice"]), "transcript": SCRIPT}}

    def review(self):
        return {"video_sha256": video_gate.sha256(self.video), "verdict": "ship", "plan_sha256": self.plan_sha,
                "score": 90, "hard_fails": [],
                "frames_seen": [f"t{i}.jpg" for i in range(video_gate.WATCH_FRAMES)],
                "items": {k: {"yes": True, "evidence": "watched every sampled frame for this and it holds"}
                          for k in video_gate.REVIEW_RULES}}

    def test_the_master_meets_the_playbook(self):
        self.assertAlmostEqual(self.master["lufs"], -14.0, delta=0.5)              # A1
        self.assertLessEqual(self.master["true_peak_dbtp"], -1.0)                  # A1
        self.assertGreaterEqual(self.bus["voice_over_music_db"], 12.0)             # A3
        self.assertLessEqual(self.bus["voice_over_music_db"], 15.0)

    def test_a_film_with_no_manifest_is_refused(self):
        res = video_gate.check(self.video, review=self.review(), transcript=SCRIPT)
        self.assertFalse(res["ok"])
        self.assertIn("director_room_before_render", {k for k, _ in res["problems"]})

    def test_the_mastered_cut_with_its_manifest_passes(self):
        res = video_gate.check(self.video, manifest=self.manifest(), review=self.review(), transcript=SCRIPT)
        self.assertTrue(res["ok"], res["problems"])
        self.assertEqual(res["facts"].get("first_word_s"), 0.2)

    def test_a_cut_nobody_watched_is_refused(self):
        res = video_gate.check(self.video, manifest=self.manifest(), review=None, transcript=SCRIPT)
        self.assertIn("cut_review_ship", {k for k, _ in res["problems"]})


if __name__ == "__main__":
    unittest.main()
