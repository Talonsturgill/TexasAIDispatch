#!/usr/bin/env python3
"""The film's music on Facebook and on Lyria days (owner, December 6th, 2026).

Facebook gets the released master itself with its music and a sidecar the Upload-Post helper
accepts. On a Lyria day the film plays a fresh beat under the voice with no credit, Pinterest stays
silent, and a beat that cannot be made leaves the rotation track to play. No network, no Remotion."""
import contextlib
import io
import json
from pathlib import Path
import subprocess
import tempfile
import unittest
from unittest.mock import patch

import facebook_music
import lean

RUN = subprocess.run
CREDIT = 'MUSIC\n"Amazing Plan" by Kevin MacLeod (incompetech.com)'


def ffmpeg(*args):
    RUN(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


def stand_in(prompt, out):
    p = Path(out).with_suffix(".wav")
    ffmpeg("-f", "lavfi", "-i", "sine=frequency=110:sample_rate=44100:duration=8", "-ac", "2", p)
    return p


class FilmMusic(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.out, self.dest = root / "out", root / "runs" / "2026-12-08"
        self.out.mkdir()
        self.dest.mkdir(parents=True)
        ffmpeg("-f", "lavfi", "-i", "color=c=red:s=216x384:r=30:d=6", "-f", "lavfi", "-i",
               "sine=frequency=330:sample_rate=48000:duration=6,volume=0.3", "-map", "0:v", "-map", "1:a",
               "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", self.dest / "dispatch.mp4")
        self.board = {"title": "Robots deliver dinner in Spring", "date": "2026-12-08", "runtime_s": 4.0,
                      "credits_s": 2.0, "music": {"track": "amazing_plan"},
                      "credits": "SOURCES\nCity of Spring\n" + CREDIT}
        for p in (patch.object(lean, "OUT", self.out), patch.object(lean, "music_credit", lambda b: CREDIT)):
            p.start()
            self.addCleanup(p.stop)

    def cut(self, board):
        with contextlib.redirect_stdout(io.StringIO()):
            return lean.facebook_cut(self.dest, board, board["date"])

    def test_facebook_gets_the_master_with_its_library_track(self):
        got = self.cut(self.board)
        out = self.dest / "dispatch-facebook.mp4"
        self.assertEqual(got["source"], "library")
        self.assertEqual(got["track"], "amazing_plan")
        self.assertEqual(lean.sha(out), lean.sha(self.dest / "dispatch.mp4"))
        self.assertEqual(facebook_music.cleared(out), [])

    def test_a_film_whose_bed_fell_out_says_none(self):
        board = dict(self.board, credits="SOURCES\nCity of Spring")
        self.assertEqual(self.cut(board)["source"], "none")
        self.assertEqual(facebook_music.cleared(self.dest / "dispatch-facebook.mp4"), [])

    def test_a_lyria_day_mixes_a_fresh_beat_and_facebook_says_lyria(self):
        self.assertTrue(lean.lyria_turn("2026-12-08"))
        self.assertFalse(lean.lyria_turn("2026-12-07"))   # the deck Reel's Lyria day, never the film's
        audio = self.out / "audio"
        audio.mkdir()
        voice = audio / "mix.wav"

        def fake_run(cmd, quiet=False):   # mix.py with no bed: voice and sound effects
            ffmpeg("-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000:duration=6,volume=0.3,apulsator=hz=1.5",
                   "-ac", "2", voice)
        real = facebook_music.make_beat
        with patch.object(lean, "run", fake_run), \
                patch.object(facebook_music, "make_beat", lambda *a, **k: real(*a, generator=stand_in, **k)), \
                contextlib.redirect_stdout(io.StringIO()):
            self.assertTrue(lean.lyria_mix(self.board, ["mix.py"], audio, 6.0))
            first = json.loads((self.out / "music_lyria.json").read_text())
            self.assertTrue(lean.lyria_mix(self.board, ["mix.py"], audio, 6.0))
        again = json.loads((self.out / "music_lyria.json").read_text())
        self.assertEqual(first["beat_sha256"], again["beat_sha256"])   # a re-cut keeps its own beat
        self.assertIn(first["lane"], facebook_music.PLATFORM_LANES["linkedin"])
        self.assertAlmostEqual(first["mix"]["lufs"], -14.0, delta=0.5)            # playbook A1
        mix = json.loads((self.out / "mix.json").read_text())
        self.assertLessEqual(mix["master"]["true_peak_dbtp"], -1.0)
        self.assertEqual(mix["music"]["source"], "lyria")
        self.assertTrue((self.out / "stem_voice.wav").is_file() and (self.out / "stem_music.wav").is_file())
        self.assertFalse((self.out / "music_bed.wav").exists())        # so cmd_cut takes the credit off
        self.assertNotEqual(lean.sha(self.out / "mix.wav"), lean.sha(self.out / "mix_pinterest.wav"))
        board = dict(self.board, credits="SOURCES\nCity of Spring")
        got = self.cut(board)
        self.assertEqual((got["source"], got["lane"]), ("lyria", first["lane"]))
        self.assertEqual(facebook_music.cleared(self.dest / "dispatch-facebook.mp4"), [])

    def test_no_beat_means_the_rotation_track_plays(self):
        audio = self.out / "audio"
        audio.mkdir()
        (self.out / "music_lyria.json").write_text("{}")

        def fake_run(cmd, quiet=False):
            ffmpeg("-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000:duration=6", audio / "mix.wav")
        with patch.object(lean, "run", fake_run), patch.dict("os.environ", {"GEMINI_API_KEY": ""}), \
                contextlib.redirect_stdout(io.StringIO()):
            self.assertFalse(lean.lyria_mix(self.board, ["mix.py"], audio, 6.0))
        self.assertFalse((self.out / "music_lyria.json").exists())

    def test_a_lyria_film_never_counts_as_its_rotation_track(self):
        runs = Path(self.tmp.name)
        (runs / "runs" / "2026-12-05").mkdir(parents=True)
        (runs / "runs" / "2026-12-05" / "storyboard.json").write_text(json.dumps({"music": {"track": "carefree"}}))
        (self.dest / "storyboard.json").write_text(json.dumps({"music": {"track": "sincerely", "played": "lyria"}}))
        with patch.object(lean, "REPO", runs):
            self.assertEqual(lean.released_film_tracks("2026-12-09"), {"2026-12-05": "carefree"})


if __name__ == "__main__":
    unittest.main()
