#!/usr/bin/env python3
"""The render manifest lists the picture's own words (December 10th, 2026).

On December 9th the manifest's "text" list held only the board's shot labels, and a stage film has
none, so video_gate.py measured captions alone while the film-judge measured the hook at x 76, plates
at x 56 and 37 px, and a monitor's lines at 10 to 12 px. lean.label_boxes now also lists the hook band,
every plate and every word a stage prop sets, measured by video-engine/scripts/text-boxes.mjs from the
code that draws them. These tests hold that:

  - the December 9th board's manifest lists its hook, plates and monitor words, and every one of them
    passes the gate's own safe-area and size rule (the engine set them to)
  - the board's own labels are still listed
  - measurement never stops a run: no node, a failing or broken engine call, all fall back to the
    labels alone without raising

    python3 scripts/lean_text_boxes_test.py
"""
from __future__ import annotations

import json
import os
import subprocess
import sys
import unittest
from pathlib import Path
from unittest.mock import patch

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import lean  # noqa: E402
import video_gate  # noqa: E402

REPO = Path(__file__).resolve().parent.parent
BOARD = REPO / "runs" / "2026-12-09" / "storyboard.json"
ENGINE_READY = (REPO / "video-engine" / "node_modules" / "esbuild").is_dir()
LABEL = {"text": "FORT WORTH", "x": 200, "y": 400, "w": 300, "h": 60, "px": 56, "at": 1.0}


def board_with_label() -> dict:
    b = json.loads(BOARD.read_text(encoding="utf-8"))
    b["shots"][0]["labels"] = [dict(LABEL, at=float(b["shots"][0]["start_s"]))]
    return b


class EngineWords(unittest.TestCase):
    @unittest.skipUnless(ENGINE_READY, "video-engine/node_modules is not installed (npm ci)")
    def test_hook_plates_and_prop_words_are_listed_and_pass_the_gate(self):
        boxes = lean.label_boxes(board_with_label())
        kinds = {b.get("source") for b in boxes}
        self.assertTrue({"hook", "plate", "prop"} <= kinds, kinds)
        self.assertEqual([b for b in boxes if b["text"] == "FORT WORTH" and not b.get("source")][0]["px"], 56.0)
        for b in boxes:
            self.assertGreaterEqual(b["x"], video_gate.SAFE_X[0], b)
            self.assertLessEqual(b["x"] + b["w"], video_gate.SAFE_X[1], b)
            self.assertGreaterEqual(b["y"], video_gate.SAFE_Y[0], b)
            self.assertLessEqual(b["y"] + b["h"], video_gate.SAFE_Y[1], b)
            self.assertGreaterEqual(b["px"], video_gate.TEXT_PX_MIN, b)
            self.assertGreater(b["end"], b["start"], b)
        json.dumps(boxes)    # the manifest writes them as JSON


class NeverStopsARun(unittest.TestCase):
    def test_no_node_means_labels_alone(self):
        with patch.object(lean.shutil, "which", return_value=None):
            boxes = lean.label_boxes(board_with_label())
        self.assertEqual([b["text"] for b in boxes], ["FORT WORTH"])

    def test_a_failing_engine_call_means_labels_alone(self):
        bad = subprocess.CompletedProcess(args=[], returncode=1, stdout="", stderr="boom")
        with patch.object(lean.shutil, "which", return_value="/usr/bin/node"), \
                patch.object(lean.subprocess, "run", return_value=bad):
            boxes = lean.label_boxes(board_with_label())
        self.assertEqual([b["text"] for b in boxes], ["FORT WORTH"])

    def test_garbage_or_a_timeout_means_labels_alone(self):
        junk = subprocess.CompletedProcess(args=[], returncode=0, stdout="not json", stderr="")
        with patch.object(lean.shutil, "which", return_value="/usr/bin/node"), \
                patch.object(lean.subprocess, "run", return_value=junk):
            self.assertEqual(len(lean.label_boxes(board_with_label())), 1)
        with patch.object(lean.shutil, "which", return_value="/usr/bin/node"), \
                patch.object(lean.subprocess, "run", side_effect=subprocess.TimeoutExpired("node", 120)):
            self.assertEqual(len(lean.label_boxes(board_with_label())), 1)
        partial = subprocess.CompletedProcess(args=[], returncode=0, stdout='[{"text": "x"}]', stderr="")
        with patch.object(lean.shutil, "which", return_value="/usr/bin/node"), \
                patch.object(lean.subprocess, "run", return_value=partial):
            self.assertEqual(len(lean.label_boxes(board_with_label())), 1)

    def test_a_board_with_no_stage_and_no_v3_lists_nothing_extra(self):
        board = {"shots": [{"id": "a", "start_s": 0, "duration_s": 2, "labels": [dict(LABEL)]}]}
        self.assertEqual(len(lean.label_boxes(board)), 1)


if __name__ == "__main__":
    unittest.main(verbosity=2)
