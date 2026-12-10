#!/usr/bin/env bash
# Stage "draft" for the day's velocity posts, run from the TexasAIDocket root by velocity-render.yml.
# Per post: render scene PNGs and the hero, render the moving plates, fetch the track, build the
# animatic (real Gemini voice, real music, no plan yet), align the voice to words.json, cut frames
# for the room, and run the sound and motion check. Any post's failure is logged; the others go on.
set -u
DAY="${DAY:?}"
ROOT="out/velocity/$DAY"
POSTS="${POSTS:-1 2 3}"
# set -e inside the subshell only works when the subshell is not on the left of || or &&.
fail=0
for n in $POSTS; do
  d="$ROOT/$n"; eid="velocity-$DAY-$n"
  echo "=================== post $n ($eid)"
  (
    set -e
    tmp=$(mktemp -d)
    # motion_plates writes a still plate only when none exists, so a stale one would stand in for a redrawn scene.
    rm -f "$d"/scene-*-plate.png "$d"/scene-*-plate.mp4 "$d"/scene-??.png
    mkdir -p "$tmp/slides" "$tmp/hero"
    for f in "$d"/scene-*.html; do b=$(basename "$f" .html); cp "$f" "$tmp/slides/slide-${b#scene-}.html"; done
    cp "$d/hero.html" "$tmp/hero/slide-01.html"
    python3 .claude/skills/carousel-engine/render.py --slides-dir "$tmp/slides" --out-dir "$tmp/render"
    for f in "$tmp"/render/slide-*.png; do b=$(basename "$f" .png); cp "$f" "$d/scene-${b#slide-}.png"; done
    cp "$tmp/render/render_report.json" "$d/render_report.json"
    python3 .claude/skills/carousel-engine/render.py --slides-dir "$tmp/hero" --out-dir "$tmp/herorender"
    cp "$tmp/herorender/slide-01.png" "$d/hero.png"
    cp "$tmp/herorender/render_report.json" "$d/hero_render_report.json"
    python3 scripts/carousel/motion_plates.py "$d"/scene-*.html --out-dir "$d" | tee "$d/motion_plates.json"
    [ -f "$d/track.json" ] || python3 scripts/velocity/velocity.py track --edition "$eid" --out "$d/track.json"
    python3 scripts/velocity/velocity.py reel "$d"/scene-??.png --plates-dir "$d" --copy "$d/copy.json" \
      --track-json "$d/track.json" --out "$d/animatic.mp4" --pinterest-out "$d/animatic_pinterest.mp4" > "$d/animatic.json"
    voice="$d/animatic.voice.wav"
    if [ -f "$voice" ]; then
      ffmpeg -y -v error -i "$voice" -ar 16000 -ac 1 "$tmp/v16.wav"
      whisper-cli -m "$DISPATCH_WHISPER_MODEL" -f "$tmp/v16.wav" -ml 1 -sow -oj -of "$tmp/words_raw" >/dev/null 2>&1
      python3 - "$tmp/words_raw.json" "$d/words.json" <<'PY'
import json, sys
raw = json.load(open(sys.argv[1]))
out = []
for seg in raw.get("transcription", []):
    w = seg.get("text", "").strip()
    if w:
        out.append({"word": w, "start": seg["offsets"]["from"] / 1000.0, "end": seg["offsets"]["to"] / 1000.0})
json.dump(out, open(sys.argv[2], "w"), indent=0)
print(f"words: {len(out)}")
PY
    else
      echo "no voice stem at $voice"
    fi
    mkdir -p "$d/animatic_frames"
    python3 scripts/video_gate.py frames "$d/animatic.mp4" --out "$d/animatic_frames" || true
    python3 scripts/video_fix.py check "$d/animatic.mp4" --facts "$d/animatic.json" --out "$d/animatic_fix.json" --words "$d/words.json" || true
    rm -rf "$tmp"
  )
  rc=$?
  if [ $rc -ne 0 ]; then echo "post $n FAILED ($rc)"; fail=1; fi
done
exit $fail
