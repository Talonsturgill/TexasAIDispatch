#!/usr/bin/env python3
"""The film's Facebook copy (owner, December 6th, 2026): no library track, a credit-free end card,
an original bed or none, and a sidecar the Upload-Post helper accepts. No network, no Remotion."""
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

RUN = subprocess.run   # the real one; the tests stand in for the Remotion call only
CREDIT = 'MUSIC\n"Amazing Plan" by Kevin MacLeod (incompetech.com)'


def ffmpeg(*args):
    RUN(["ffmpeg", "-v", "error", "-y", *map(str, args)], check=True)


class FacebookCut(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.TemporaryDirectory()
        self.addCleanup(self.tmp.cleanup)
        root = Path(self.tmp.name)
        self.out, self.dest = root / "out", root / "runs" / "2026-12-07"
        self.out.mkdir()
        self.dest.mkdir(parents=True)
        # a 4 s story (red) then a 2 s credits card (blue), with a voice-like tone
        ffmpeg("-f", "lavfi", "-i", "color=c=red:s=216x384:r=30:d=4", "-f", "lavfi", "-i",
               "color=c=blue:s=216x384:r=30:d=2", "-filter_complex", "[0:v][1:v]concat=n=2:v=1[v]",
               "-map", "[v]", "-c:v", "libx264", "-pix_fmt", "yuv420p", self.dest / "picture.mp4")
        ffmpeg("-f", "lavfi", "-i", "sine=frequency=330:sample_rate=48000:duration=6,volume=0.3",
               self.out / "mix_pinterest.wav")
        ffmpeg("-i", self.dest / "picture.mp4", "-i", self.out / "mix_pinterest.wav", "-map", "0:v", "-map", "1:a",
               "-c:v", "copy", "-c:a", "aac", self.dest / "dispatch.mp4")
        self.board = {"title": "Robots deliver dinner in Spring", "runtime_s": 4.0, "credits_s": 2.0,
                      "scenes": [{"start_s": 0.0, "duration_s": 4.0}],
                      "credits": "SOURCES\nCity of Spring\n" + CREDIT}
        for p in (patch.object(lean, "OUT", self.out), patch.object(lean, "music_credit", lambda b: CREDIT),
                  patch.object(lean, "cfg", lambda: {"render": {"final": {"crf": 18, "image_format": "jpeg",
                                                                          "scale": 1, "concurrency": 1}}})):
            p.start()
            self.addCleanup(p.stop)
        self.seen = {}

    def fake_render(self, cmd, **kw):
        if cmd[0] != "npx":
            return RUN(cmd, **kw)
        self.seen["props"] = json.loads(Path(next(c for c in cmd if c.startswith("--props=")).split("=", 1)[1]).read_text())
        self.seen["frames"] = next(c for c in cmd if c.startswith("--frames="))
        ffmpeg("-f", "lavfi", "-i", "color=c=green:s=216x384:r=30:d=2", "-c:v", "libx264", "-pix_fmt", "yuv420p", cmd[6])
        return subprocess.CompletedProcess(cmd, 0, "", "")

    def colour_at(self, path, t):
        raw = RUN(["ffmpeg", "-v", "error", "-ss", str(t), "-i", str(path), "-frames:v", "1", "-vf",
                              "scale=1:1", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True).stdout
        return tuple(raw[:3])

    def test_the_copy_drops_the_credit_and_carries_a_cleared_bed(self):
        def stand_in(prompt, out):
            p = Path(out).with_suffix(".wav")
            ffmpeg("-f", "lavfi", "-i", "sine=frequency=110:sample_rate=44100:duration=8", "-ac", "2", p)
            return p
        real = facebook_music.make_copy
        with patch.object(lean.subprocess, "run", self.fake_render), \
                patch.object(facebook_music, "make_copy", lambda *a, **k: real(*a, generator=stand_in, **k)), \
                contextlib.redirect_stdout(io.StringIO()):
            got = lean.facebook_cut(self.dest, self.board, "2026-12-07")
        out = self.dest / "dispatch-facebook.mp4"
        self.assertEqual(got["source"], "lyria")
        self.assertEqual(got["end_card"], "credit-free")
        self.assertEqual(self.seen["frames"], "--frames=120-179")
        self.assertNotIn("MacLeod", self.seen["props"]["credits"])
        self.assertIn("City of Spring", self.seen["props"]["credits"])
        self.assertEqual(facebook_music.cleared(out), [])
        r, g, b = self.colour_at(out, 1.0)
        self.assertGreater(r, g)            # the story frames are the master's own
        r, g, b = self.colour_at(out, 5.0)
        self.assertGreater(g, r)            # the end card is the credit-free render
        self.assertAlmostEqual(facebook_music.seconds_of(out), 6.0, delta=0.15)

    def test_a_failed_render_keeps_the_master_picture_and_no_key_means_no_music(self):
        def broken(cmd, **kw):
            if cmd[0] == "npx":
                return subprocess.CompletedProcess(cmd, 1, "", "no engine")
            return RUN(cmd, **kw)
        with patch.object(lean.subprocess, "run", broken), patch.dict("os.environ", {"GEMINI_API_KEY": ""}), \
                contextlib.redirect_stdout(io.StringIO()):
            got = lean.facebook_cut(self.dest, self.board, "2026-12-07")
        out = self.dest / "dispatch-facebook.mp4"
        self.assertEqual(got["source"], "none")
        self.assertTrue(got["end_card"].startswith("master"))
        self.assertEqual(facebook_music.cleared(out), [])
        self.assertTrue(facebook_music.has_audio(out))   # the voice stays


if __name__ == "__main__":
    unittest.main()
