#!/usr/bin/env bash
# Stage "final" for the day's velocity posts, run from the TexasAIDocket root by velocity-render.yml.
# Per post (POSTS, default 1 2 3): render scenes, hero and moving plates from the sealed HTML, fetch the
# track, build reel.mp4 with --plan (the sealed scene plan), run video_fix and its fix loop, align the
# voice, cut the reviewer's frames, and build the Pinterest pin. Any post's failure is logged.
set -u
DAY="${DAY:?}"
ROOT="out/velocity/$DAY"
POSTS="${POSTS:-1 2 3}"
fail=0
for n in $POSTS; do
  d="$ROOT/$n"; eid="velocity-$DAY-$n"
  echo "=================== post $n ($eid) final"
  (
    set -e
    python3 scripts/director_room.py require "$d/scene_plan.json"
    tmp=$(mktemp -d)
    rm -f "$d"/scene-*-plate.png "$d"/scene-*-plate.mp4 "$d"/scene-??.png
    mkdir -p "$tmp/slides" "$tmp/hero"
    for f in "$d"/scene-*.html; do b=$(basename "$f" .html); cp "$f" "$tmp/slides/slide-${b#scene-}.html"; done
    cp "$d/hero.html" "$tmp/hero/slide-01.html"
    python3 .claude/skills/carousel-engine/render.py --slides-dir "$tmp/slides" --out-dir "$tmp/render"
    for f in "$tmp"/render/slide-*.png; do b=$(basename "$f" .png); cp "$f" "$d/scene-${b#slide-}.png"; done
    cp "$tmp/render/render_report.json" "$d/render_report.json"
    python3 .claude/skills/carousel-engine/render.py --slides-dir "$tmp/hero" --out-dir "$tmp/herorender"
    cp "$tmp/herorender/slide-01.png" "$d/hero.png"
    python3 scripts/carousel/motion_plates.py "$d"/scene-*.html --out-dir "$d" | tee "$d/motion_plates.json"
    python3 scripts/velocity/velocity.py track --edition "$eid" --out "$d/track.json"
    fixarg=()
    for round in 1 2 3 4; do
      python3 scripts/velocity/velocity.py reel "$d"/scene-??.png --plates-dir "$d" --copy "$d/copy.json" \
        --track-json "$d/track.json" --out "$d/reel.mp4" --pinterest-out "$d/reel_pinterest.mp4" \
        --plan "$d/scene_plan.json" "${fixarg[@]}" > "$d/reel.json"
      if ! python3 -c "import json,sys; v=json.load(open('$d/reel.json'))['voice']; print('voice:', v.get('used'), v.get('reason', '')); sys.exit(0 if v.get('used') else 1)"; then
        echo "voice dropped on build $round; building again (the takes are kept, only the soundcheck reruns)"
        [ "$round" -lt 4 ] || { echo "voice still dropped after 4 builds"; exit 4; }
        continue
      fi
      if python3 scripts/video_fix.py check "$d/reel.mp4" --facts "$d/reel.json" --out "$d/fix.json"; then
        echo "video_fix passed on build $round"; break
      fi
      echo "video_fix orders on build $round"; cp "$d/fix.json" "$d/fix-$round.json"; fixarg=(--fix "$d/fix.json")
      [ "$round" -lt 4 ] || { echo "video_fix still failing after 4 builds"; exit 3; }
    done
    voice="$d/reel.voice.wav"
    if [ -f "$voice" ]; then
      ffmpeg -y -v error -i "$voice" -ar 16000 -ac 1 "$tmp/v16.wav"
      whisper-cli -m "$DISPATCH_WHISPER_MODEL" -f "$tmp/v16.wav" -ml 1 -sow -oj -of "$tmp/words_raw" >/dev/null 2>&1
      python3 - "$tmp/words_raw.json" "$d/reel_words.json" <<'PY'
import json, sys
raw = json.load(open(sys.argv[1]))
out = [{"word": s["text"].strip(), "start": s["offsets"]["from"] / 1000.0, "end": s["offsets"]["to"] / 1000.0}
       for s in raw.get("transcription", []) if s.get("text", "").strip()]
json.dump(out, open(sys.argv[2], "w"), indent=0)
print(f"words: {len(out)}")
PY
    fi
    rm -rf "$d/reel_frames"; mkdir -p "$d/reel_frames"
    python3 scripts/video_gate.py frames "$d/reel.mp4" --out "$d/reel_frames"
    art=$(python3 -c "import json;print(json.load(open('$d/pin.json')).get('art','scene-01-plate.png'))")
    python3 - "$d/pin.json" > "$tmp/pinargs" <<'PY'
import json, sys, shlex
p = json.load(open(sys.argv[1]))
print(shlex.join(["--title", p["title"], "--subtitle", p.get("subtitle", ""), "--accent", p.get("accent", "#CDA85C")]))
PY
    eval python3 scripts/pinterest_pin.py pin --art "$d/$art" $(cat "$tmp/pinargs") --out "$d/pin.png"
    rm -rf "$tmp"
  )
  rc=$?
  if [ $rc -ne 0 ]; then echo "post $n FAILED ($rc)"; fail=1; fi
done
exit $fail
