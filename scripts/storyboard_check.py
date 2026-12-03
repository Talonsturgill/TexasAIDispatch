#!/usr/bin/env python3
"""storyboard_check.py — Gate 0. The last cheap place to fix a film.

WHY THIS EXISTS

Everything after this point costs a render. A board that passes here and is wrong
costs an hour; the same fault caught here costs a paragraph. So this runs BEFORE any
scene code exists, and the `storyboard-critic` agent runs after it, on the objective
facts this establishes rather than on vibes.

It checks what can be checked mechanically. Taste is the critic's job and this file
does not pretend to have any.

THE DEFECTS IT IS FOR, each one seen for real.

  A RELABEL PRETENDING TO BE DIVERGENCE. Six scenes that all say dollyThrough over
  the same six planes with the same hero, differing only in the caption. On the page
  it reads as a varied board because the words differ. On screen it is one shot
  played six times. So divergence is measured on the COMPOSITION SIGNATURE, not on
  the label.

  A STATIC CAMERA. The engine's whole value is a composed move through real depth. A
  scene that declares no move wastes it, and a board full of them is a slideshow.

  A FILM THAT PAYS IN ONE CURRENCY. The showstopper standard says every five seconds
  pays in motion, emotion or revelation. A board where every scene says "motion" has
  no turn in it and nobody remembers an image from it.

  A GAP. Scenes that do not tile the runtime leave dead air that nobody notices until
  the mix, when it is expensive.

  A REGION THAT IS NOT A REGION. The first law of drawing Texas is that a Texan does
  not forgive being told they live somewhere they don't, and the region comes from
  the story's county. A typo'd region name silently falls back to a default light.

  A BOARD THAT CANNOT BE TOLD MUTED. Most viewers see it silent first. A scene with
  nothing declared on screen and nothing declared moving is a voiceover with a colour
  behind it.

  AND THE ONE THAT MADE EVERY RULE ABOVE ORNAMENTAL. The board this gated and the
  props Remotion rendered were TWO DIFFERENT DOCUMENTS. This file read scenes whose
  `planes` were the labels a director writes -- sky, far ridge, mid, near band, hero
  -- and `Dispatch.tsx` renders scenes whose `planes` are `{z, items}` carrying named
  components. Nothing converted one into the other and nothing compared them, so
  every divergence rule, every fingerprint and every no-two-films-alike guarantee was
  being enforced against a document THAT WAS NOT THE FILM. A board could pass Gate 0
  and stage nothing at all.

  THE BOARD IS THE PROPS NOW. One document, gated here and handed to Remotion
  unchanged. A plane carries its director's `label` and its `z` and its `items`, and
  the staging half is checked as hard as the planning half: every `kind` is a name
  the registry has, the elements made of data have their data, the planes run far to
  near, nothing is sited where it does not belong, and a scene that stages nothing is
  refused. `Dispatch.tsx` throws on an unknown name at render time; this refuses it an
  hour earlier, which is the whole argument for Gate 0.

    storyboard_check.py --board out/dispatch/storyboard.json
    storyboard_check.py --self-test

Exit 0 clean, 1 the board is not ready, 2 the checker could not run.
"""
from __future__ import annotations

import argparse
from collections import Counter
import json
import hashlib
import math
import re
import sys
import subprocess
from pathlib import Path

import shot_coherence

REPO = Path(__file__).resolve().parents[1]
AXES_FILE = REPO / "config" / "composition_axes.yaml"
HISTORY = REPO / "ledger" / "dispatch_history.json"
RUN_LIMITS = REPO / "config" / "run_limits.json"

REGIONS = {"high_plains", "rolling_plains", "cross_timbers", "blackland", "post_oak",
           "piney_woods", "gulf", "south_texas", "hill_country", "trans_pecos"}

MOVES = {"dollyThrough", "orbitReveal", "craneDown", "truckAcross", "riseWith"}

def source_footage_problems(board: dict, scene: dict, public: Path | None = None,
                            evidence_root: Path | None = None) -> list[str]:
    """Verify the concrete native source route; never license a static generated plate."""
    public = public or REPO / "video-engine" / "public"
    media = scene.get("source_footage")
    prefix = f"scene {scene.get('id')}: sourceFootage "
    if not isinstance(media, dict):
        return [prefix + "requires a source_footage binding"]
    errors = []
    if scene.get("generated_media"):
        errors.append(prefix + "cannot be a generated plate")
    editorial = media.get("editorial_excerpt") is True
    if "editorial_excerpt" in media and media["editorial_excerpt"] is not True:
        errors.append(prefix + "unknown editorial source category")
    expected_motion = "source-native/no-digital-motion" if editorial else "static-native/no-digital-motion"
    if media.get("camera_motion") != expected_motion:
        errors.append(prefix + "must declare " + expected_motion)
    if media.get("playback_rate") != 1 or media.get("muted") is not True:
        errors.append(prefix + "requires natural playback and an explicit muted source track")
    relative = str(media.get("file") or "")
    path = Path(relative)
    sha = str(media.get("sha256") or "")
    if (path.is_absolute() or ".." in path.parts or not relative.startswith("evidence/")
            or path.suffix.lower() not in {".mp4", ".mov", ".webm"}):
        return errors + [prefix + "must bind a video inside public/evidence"]
    bound = next((m for m in board.get("native_media", [])
                  if m.get("file") == relative and m.get("sha256") == sha), None)
    if not bound or len(str(bound.get("basis") or "")) < 30:
        errors.append(prefix + "requires matching native_media SHA and provenance")
    if not re.fullmatch(r"[0-9a-f]{64}", sha):
        errors.append(prefix + "requires a SHA256 digest")
    try:
        if hashlib.sha256((public / path).read_bytes()).hexdigest() != sha:
            errors.append(prefix + "asset SHA256 does not match its binding")
    except OSError:
        errors.append(prefix + "asset is missing or unreadable")
    provenance_keys = ("source_url", "creator") if editorial else ("source_url", "creator", "license_url")
    if not all(str(media.get(k) or "").strip() for k in provenance_keys):
        errors.append(prefix + "requires source, creator and license provenance" if not editorial
                      else prefix + "requires source and creator provenance")
    if editorial:
        errors.extend(editorial_source_problems(media, bound, evidence_root or REPO, prefix))
    try:
        start, end = float(media["trim_start_s"]), float(media["trim_end_s"])
        duration = float(scene.get("duration_s") or 0)
        covers = end - start >= duration
        if editorial and math.isfinite(start) and math.isfinite(end):
            # Match Root.tsx (30fps) and BrushCameraEpisode Sequence/trim quantization.
            scene_start = float(scene.get("start_s") or 0)
            covers = (math.ceil(end * 30) - round(start * 30) >=
                      math.ceil((scene_start + duration) * 30) - math.ceil(scene_start * 30))
        if not (math.isfinite(start) and math.isfinite(end) and 0 <= start < end and covers):
            errors.append(prefix + "trim does not cover the scene at natural speed")
    except (KeyError, TypeError, ValueError):
        errors.append(prefix + "requires finite source trim bounds")
    return errors


def editorial_source_problems(media: dict, bound: dict | None, root: Path,
                              prefix: str) -> list[str]:
    """Require retained editorial evidence without treating quotation as a license."""
    errors = []
    def retained(relative):
        path = Path(str(relative or ""))
        allowed = ("out/", "video-engine/public/evidence/")
        if (not str(relative or "").startswith(allowed) or path.is_absolute()
                or ".." in path.parts):
            raise ValueError("evidence must be a retained repository-relative path")
        resolved = (root / path).resolve()
        if not resolved.is_relative_to(root.resolve()):
            raise ValueError("evidence resolves outside the repository")
        return resolved

    try:
        manifest_path = retained(media.get("provenance_manifest"))
        raw = manifest_path.read_bytes()
        if hashlib.sha256(raw).hexdigest() != media.get("provenance_sha256"):
            errors.append(prefix + "editorial provenance SHA256 does not match retained evidence")
        manifest = json.loads(raw)
        if not isinstance(manifest, dict):
            raise ValueError("editorial provenance must be an object")
        for key in ("source_url", "creator"):
            if manifest.get(key) != media.get(key):
                errors.append(prefix + "editorial " + key + " does not match provenance")
        if manifest.get("prepared_sha256") != media.get("sha256"):
            errors.append(prefix + "editorial prepared asset SHA256 does not match provenance")
        if (manifest.get("rights_basis") != "editorial quotation"
                or not bound or not str(bound.get("rights_basis", "")).startswith("editorial quotation")):
            errors.append(prefix + "requires explicit editorial quotation rights basis")
        assessment = manifest.get("rights_assessment")
        if not isinstance(assessment, dict):
            assessment = {}
        if any(len(str(assessment.get(k) or "").strip()) < 15
               for k in ("purpose", "nature", "amount", "market", "limit")):
            errors.append(prefix + "requires a complete four-factor editorial rights assessment")
        if assessment.get("reference") != "https://www.copyright.gov/fair-use/":
            errors.append(prefix + "requires the official fair-use assessment reference")
        if not re.search(r"not (?:a granted |a |an? asserted )?license|no license permission",
                         str(assessment.get("limit", "")) + " " + str(manifest.get("reuse_basis", "")), re.I):
            errors.append(prefix + "editorial quotation must explicitly disclaim a granted license")
        if len(str(manifest.get("source_limits") or "").strip()) < 30:
            errors.append(prefix + "requires explicit editorial source limits")
        section = retained(manifest.get("native_section_file"))
        if hashlib.sha256(section.read_bytes()).hexdigest() != manifest.get("native_section_sha256"):
            errors.append(prefix + "editorial native source SHA256 does not match retained evidence")
        probe = subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0",
                                "-show_entries", "stream=width,height", "-of", "json", str(section)],
                               capture_output=True, text=True, timeout=20, check=True)
        streams = json.loads(probe.stdout).get("streams", [])
        if not streams:
            raise ValueError("retained editorial source has no video stream")
        for dimension in ("width", "height"):
            actual = streams[0].get(dimension)
            declared = manifest.get("source_native_" + dimension)
            if (type(declared) is not int or declared <= 0 or declared != actual
                    or media.get("native_" + dimension) != actual):
                errors.append(prefix + "editorial native " + dimension + " does not match actual source")
    except (OSError, ValueError, TypeError, subprocess.SubprocessError) as exc:
        errors.append(prefix + "editorial evidence unavailable or invalid: " + str(exc))
    return errors


CURRENCIES = {"motion", "emotion", "revelation"}

PAYLOAD_MODES = {"picture", "mixed", "text_panel"}
HOOK_STRATEGIES = {"visual_anomaly", "result_first", "scale_reveal", "human_stakes",
                   "before_after"}
STORY_ROLES = {"hook", "movement", "mechanism", "scale", "consequence", "limit", "agency",
               "close"}

# A scene that holds longer than this without paying is a held slide, which the
# rubric lists as a hard fail.
#
# READ THE RUBRIC'S WORDING, because this gate did not. The hard fail is "a held slide
# longer than five seconds WITH NO MOTION, EMOTION OR REVELATION", and this refused on
# duration alone while printing that sentence back as its reason. The two are not the same
# rule and the difference is not academic: once the board is re-timed to the measured read,
# a scene is as long as its own sentence takes to say, and the film's closing line takes
# 5.1 seconds. Under duration-alone there is no board that both marries the words to the
# pictures and passes, so the gate was quietly forcing a choice the rubric never asked for.
#
# A scene over the ceiling now has to EARN it: a composed camera move, and a beat landing
# in its back half so the shot is not dead in its tail. That is what "with no motion" means
# and it is checkable. Nothing earns its way past the absolute ceiling.
MAX_SCENE_S = 5.0
HARD_MAX_SCENE_S = 9.5

# A long scene's last beat must land at least this far through it. A shot whose events all
# fire in the first third and then holds for six seconds is the held slide the rule is for,
# whatever its camera is doing.
LATE_BEAT_FRACTION = 0.55

# Motifs that are retired, from knowledge/texas/CULTURE.md. Named here so a board
# carrying one is refused before it is drawn rather than after.
RETIRED = {"six flags", "confederate", "loteria", "lotería", "calavera", "headdress",
           "wood type", "rope border", "cowhide"}


SITING_FILE = REPO / "config" / "siting.yaml"


def board_limits() -> dict:
    """The structural ceiling, read from the run contract rather than restated here."""
    raw = json.loads(RUN_LIMITS.read_text(encoding="utf-8"))
    out = raw.get("board") or {}
    required = {
        "min_runtime_s", "max_runtime_s", "min_scenes", "max_scenes",
        "max_visual_family_share", "max_top_two_family_share", "max_text_panel_share",
        "max_same_family_in_last_three", "hook_payoff_by_s",
    }
    missing = sorted(required - set(out))
    if missing:
        raise ValueError(f"{RUN_LIMITS} is missing board limit(s): {', '.join(missing)}")
    return out


def structural_problems(board: dict, cfg: dict) -> list[str]:
    """The Phase 4 ceiling, before voice, music, agents, or a full render are paid for.

    The first Dispatch proved that scene-to-scene signature checks are not enough. Nine of
    twelve scenes could still collapse into two visual constructions, six could still deliver
    their payload as text, and the final three could still return to the same building. These
    are film-level ratios. A per-scene gate cannot see them.
    """
    scenes = board.get("scenes") or []
    if not scenes:
        return ["the board has no scenes"]
    p: list[str] = []
    n = len(scenes)
    minimum, maximum = int(cfg["min_scenes"]), int(cfg["max_scenes"])
    if n < minimum or n > maximum:
        p.append(f"the board has {n} scenes. The bounded format is {minimum} to {maximum}; "
                 f"a larger shot list multiplies every later render and review pass.")

    runtime = float(board.get("runtime_s") or 0)
    lo, hi = float(cfg["min_runtime_s"]), float(cfg["max_runtime_s"])
    if runtime < lo or runtime > hi:
        p.append(f"runtime {runtime:.1f}s is outside the bounded {lo:.0f} to {hi:.0f}s format. "
                 f"Change the script and board before synthesis rather than paying to trim later.")

    families: list[str] = []
    scene_ids: list[str] = []
    text_panels = 0
    for i, scene in enumerate(scenes):
        sid = str(scene.get("id") or "")
        if not re.fullmatch(r"s[1-9][0-9]*", sid):
            p.append(f"scene #{i + 1}: id {sid!r} must be s followed by a positive integer. "
                     "Scene ids become artifact filenames, so paths and arbitrary prose are "
                     "not accepted here.")
        else:
            scene_ids.append(sid)
        display_id = sid or f"#{i + 1}"
        family = str(scene.get("visual_family") or "").strip()
        if not family:
            p.append(f"scene {display_id}: no visual_family. The run cannot count repeated locations "
                     f"or constructions when the board declines to name them.")
        elif not re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", family):
            p.append(f"scene {display_id}: visual_family {family!r} is not a stable lower-case slug.")
        else:
            families.append(family)

        payload = str(scene.get("payload_mode") or "")
        if payload not in PAYLOAD_MODES:
            p.append(f"scene {display_id}: payload_mode {payload!r} is not one of "
                     f"{', '.join(sorted(PAYLOAD_MODES))}.")
        if payload == "text_panel":
            text_panels += 1

    duplicates = sorted(sid for sid, count in Counter(scene_ids).items() if count > 1)
    if duplicates:
        p.append(f"scene ids are not unique: {', '.join(duplicates)}. Frame extraction and "
                 "review reports would overwrite one scene with another.")

    if len(families) == n:
        counts = Counter(families)
        largest_name, largest = counts.most_common(1)[0]
        share = largest / n
        if share > float(cfg["max_visual_family_share"]) + 1e-9:
            p.append(f"visual family {largest_name!r} carries {largest} of {n} scenes "
                     f"({share:.0%}). That is a repeated set, not a visual progression.")
        top = counts.most_common(2)
        top_total = sum(value for _, value in top)
        top_share = top_total / n
        if len(top) == 2 and top_share > float(cfg["max_top_two_family_share"]) + 1e-9:
            p.append(f"the top two visual families carry {top_total} of {n} scenes "
                     f"({top_share:.0%}). The August 18th film was nine of twelve, and no "
                     f"prop pass could raise that ceiling.")
        tail = families[-3:]
        if len(tail) == 3:
            tail_name, tail_count = Counter(tail).most_common(1)[0]
            if tail_count > int(cfg["max_same_family_in_last_three"]):
                p.append(f"the final three scenes use {tail_name!r} {tail_count} times. A close "
                         f"that returns to one image three times is repetition, not a bookend.")

    text_share = text_panels / n
    if text_share > float(cfg["max_text_panel_share"]) + 1e-9:
        p.append(f"{text_panels} of {n} scenes deliver their payload as a text panel "
                 f"({text_share:.0%}). Figures may support a picture; they cannot become the film.")

    first = scenes[0]
    first_id = first.get("id") or "#1"
    strategy = str(first.get("hook_strategy") or "")
    if strategy not in HOOK_STRATEGIES:
        p.append(f"scene {first_id}: hook_strategy {strategy!r} is not one of "
                 f"{', '.join(sorted(HOOK_STRATEGIES))}. An establishing shot is not a hook.")
    try:
        payoff = float(first.get("hook_payoff_s"))
    except (TypeError, ValueError):
        payoff = -1
    ceiling = float(cfg["hook_payoff_by_s"])
    if payoff < 0 or payoff > ceiling:
        p.append(f"scene {first_id}: hook_payoff_s must land from 0 to {ceiling:.1f}s. "
                 f"The first frame is the scroll decision, not setup for one later.")
    if first.get("payload_mode") == "text_panel":
        p.append(f"scene {first_id}: the hook is a text panel. The picture must make the first "
                 f"claim with the sound off.")
    if first.get("beat") not in {"motion", "revelation"}:
        p.append(f"scene {first_id}: the hook pays in {first.get('beat')!r}. Open on visible "
                 f"change or revelation, then earn the emotional context.")
    return p


def story_arc_problems(scenes: list[dict]) -> list[str]:
    """The editorial flow: movement -> consequence -> limit -> agency, not eight facts.

    A board can have varied compositions and still feel incoherent because each scene answers a
    different question. Stable story roles make the turn inspectable without dictating the
    number of scenes between them.
    """
    if not scenes:
        return []
    out: list[str] = []
    roles: list[str] = []
    for scene in scenes:
        sid = str(scene.get("id") or "?")
        role = str(scene.get("story_role") or "")
        roles.append(role)
        if role not in STORY_ROLES:
            out.append(f"scene {sid}: story_role {role!r} is not one of "
                       f"{', '.join(sorted(STORY_ROLES))}. The film needs an editorial arc, "
                       "not only a shot list.")
    if roles[0] != "hook":
        out.append("scene one must carry story_role 'hook': the first picture is the decision")
    if roles[-1] != "close":
        out.append("the final scene must carry story_role 'close': agency needs a destination")
    for required in ("movement", "consequence", "limit", "agency"):
        if required not in roles:
            out.append(f"the story arc has no {required!r} beat")
    # The important causality. A limit before consequence has nothing to limit, and agency
    # before the limit reads as a call to action before the viewer knows what the tool cannot do.
    positions = {role: roles.index(role) for role in ("movement", "consequence", "limit", "agency")
                 if role in roles}
    if len(positions) == 4 and not (
            positions["movement"] < positions["consequence"] < positions["limit"]
            < positions["agency"]):
        out.append("story roles must progress movement -> consequence -> limit -> agency")
    for i in range(2, len(roles)):
        if roles[i] and roles[i] == roles[i - 1] == roles[i - 2]:
            out.append(f"scenes {scenes[i - 2].get('id')}, {scenes[i - 1].get('id')} and "
                       f"{scenes[i].get('id')} all carry story_role {roles[i]!r}. One beat held "
                       "across three cuts is one scene or three ideas, not flow.")
    return out


def plane_signature(planes: list) -> tuple:
    """A hashable, comparable shape for one scene's plane stack.

    It carries the director's LABEL and the KINDS staged on each plane, which makes
    it a stronger divergence signal than the labels alone: two scenes that put the
    same components on the same planes are the same shot whatever the planes are
    called. It also has to be hashable, because the divergence rule puts these in a
    set, and a list of dicts is not -- which is how unifying the two board shapes
    would have crashed this file rather than weakening it.
    """
    out = []
    for pl in planes:
        if isinstance(pl, dict):
            kinds = tuple(sorted(str(i.get("kind", "")) for i in (pl.get("items") or [])))
            out.append((str(pl.get("label", "")), kinds))
        else:
            out.append((str(pl), ()))
    return tuple(out)


def signature(scene: dict) -> tuple:
    """What a scene actually looks like, ignoring the words used to describe it.

    Two scenes with the same move, the same plane stack and the same hero are the
    same shot however differently their prose reads. This is the whole reason the
    divergence check is not a set of camera_strategy strings.
    """
    if scene.get("picture"):
        return ("source-picture", json.dumps(scene["picture"], sort_keys=True))
    return (scene.get("camera_strategy", ""),
            plane_signature(scene.get("planes", []) or []),
            scene.get("hero", ""))


def registry_facts() -> tuple[set[str], dict[str, list[str]]]:
    """The placeable names and their required props, READ FROM THE REGISTRY.

    Never restated here. `registry.tsx` is where a name becomes a component, so it
    is the only place that knows what the names are, and a second list in this file
    would be right on the day it was written and wrong on the next one.
    """
    src = (REPO / "video-engine" / "src" / "lib" / "registry.tsx").read_text(encoding="utf-8")
    m = re.search(r"export const ELEMENTS: Record<string, React\.FC<any>> = \{(.*?)\n\};",
                  src, re.S)
    if not m:
        raise ValueError("registry.tsx has no ELEMENTS map in the shape this reads. "
                         "Gate 0 cannot check a board's element names without it.")
    names = set(re.findall(r"^\s*([A-Za-z][A-Za-z0-9]*):", m.group(1), re.M))

    req: dict[str, list[str]] = {}
    r = re.search(r"export const REQUIRED: Record<string, string\[\]> = \{(.*?)\n\};",
                  src, re.S)
    if r:
        for name, body in re.findall(r"^\s*([A-Za-z][A-Za-z0-9]*):\s*\[(.*?)\],",
                                     r.group(1), re.M):
            req[name] = re.findall(r"'([^']+)'", body)
    return names, req


def staging_problems(sid: str, scene: dict, planes: list, names: set[str],
                     required: dict[str, list[str]], siting: dict) -> list[str]:
    """THE HALF THAT WAS NEVER CHECKED, because it lived in a different document.

    Everything here is a fault `Dispatch.tsx` would hit at RENDER time with the run's
    research, script and voice already paid for. Gate 0 is the cheap place, so it is
    checked here instead.
    """
    out: list[str] = []
    staged = 0
    zs: list[float] = []

    for pi, pl in enumerate(planes):
        where = f"scene {sid} plane {pi}"
        if not isinstance(pl, dict):
            out.append(
                f"{where}: a plane is {pl!r}, a bare label. A plane is `{{z, label, items}}` "
                f"now: THE BOARD IS THE PROPS, so a plane that carries no z and no items "
                f"cannot be rendered. This shape used to pass here and produce an empty "
                f"film, which is the fault that made every other rule in this file "
                f"ornamental.")
            continue
        if not isinstance(pl.get("z"), (int, float)):
            out.append(f"{where}: no numeric z. Depth is what the camera moves through and "
                       f"a plane without one has no place in the stack.")
        else:
            zs.append(float(pl["z"]))
        if not str(pl.get("label") or "").strip():
            out.append(f"{where}: no label. The label is what a director boards and what the "
                       f"divergence signature reads, so a stack of unnamed planes reads as "
                       f"the same stack every time.")

        items = pl.get("items")
        if items is None:
            out.append(f"{where}: no items key at all. An empty list is a deliberate empty "
                       f"plane and is fine; a missing key is a plane nobody finished.")
            continue
        if not isinstance(items, list):
            out.append(f"{where}: items is {type(items).__name__}, not a list.")
            continue

        for ii, it in enumerate(items):
            at = f"scene {sid} plane {pi} item {ii}"
            if not isinstance(it, dict):
                out.append(f"{at}: not an object.")
                continue
            kind = str(it.get("kind") or "")
            if not kind:
                out.append(f"{at}: no kind.")
                continue
            staged += 1
            if kind not in names:
                near = sorted(n for n in names if n[:4].lower() == kind[:4].lower())
                out.append(
                    f"{at}: \"{kind}\" is not a name the registry has, so the render throws "
                    f"here with the whole run already paid for."
                    + (f" Did you mean {', '.join(near[:4])}?" if near else
                       " Add it to ELEMENTS or stage something that exists."))
                continue
            need = required.get(kind, [])
            bag = {**it, **(it.get("props") or {})}
            missing = [k for k in need if bag.get(k) is None]
            if missing:
                out.append(
                    f"{at}: {kind} is missing {', '.join(missing)}. Without "
                    f"{'them' if len(missing) > 1 else 'it'} the element computes NaN geometry "
                    f"and draws NOTHING, which renders without error and loses the plane "
                    f"silently. Put {'them' if len(missing) > 1 else 'it'} in \"props\".")
            rule = siting.get(kind)
            if rule and scene.get("region") in set(rule.get("regions") or []):
                out.append(
                    f"{at}: {kind} in {scene.get('region')}. {str(rule.get('why', '')).strip()} "
                    f"A Texan reads a mis-sited machine as fast as a mis-sited animal.")

    if zs and zs != sorted(zs, reverse=True):
        out.append(f"scene {sid}: the planes are not ordered far to near ({zs}). They are drawn "
                   f"in board order, so a shuffled stack puts the foreground behind the sky.")
    if len(set(zs)) != len(zs):
        out.append(f"scene {sid}: two planes share a z ({zs}). Coplanar layers have no parallax "
                   f"between them, which is the one thing the depth was for.")
    if staged == 0:
        out.append(f"scene {sid}: stages nothing. Every plane is empty, so this renders as a "
                   f"biome with a caption over it and reports success.")
    return out


def load_siting() -> dict[str, dict]:
    """Where a machine does not belong. Absent file means no siting rule, not a pass
    dressed as one, so its absence is reported by the caller rather than swallowed."""
    if not SITING_FILE.exists():
        raise FileNotFoundError(f"no siting rules at {SITING_FILE}")
    import yaml
    data = yaml.safe_load(SITING_FILE.read_text(encoding="utf-8")) or {}
    return data.get("never_in", {}) or {}


def load_rule() -> dict:
    """The divergence rule, READ from config. Never restated here."""
    try:
        import yaml
        return yaml.safe_load(AXES_FILE.read_text(encoding="utf-8")) or {}
    except Exception:                                                   # noqa: BLE001
        return {}


def load_history() -> tuple[list[dict], str | None]:
    """(entries, error). An UNREADABLE ledger is an error, never an empty history.

    The first version returned [] for both, and check_divergence returns early on an empty
    history with the comment "nothing to diverge FROM yet, which is fine". That is true for the
    very first Dispatch and false for a read failure, and the two were indistinguishable to the
    caller: one trailing comma from a hand-edit disabled the entire cross-run variety engine and
    the run shipped a shot-for-shot re-skin of yesterday with Gate 0 green.

    load_rule() already got this right by returning an explicit stop, so the asymmetry lived
    inside one file.
    """
    if not HISTORY.exists():
        return [], None                      # a genuinely fresh repo, which is fine
    try:
        return json.loads(HISTORY.read_text(encoding="utf-8")).get("dispatches", []), None
    except (OSError, json.JSONDecodeError) as exc:
        try:
            where = HISTORY.relative_to(REPO)
        except ValueError:
            where = HISTORY                  # a test may point this outside the repo
        return [], (f"cannot read {where}: {exc}. The variety engine's whole "
                    f"memory lives there, so an unreadable ledger silently turns off every "
                    f"cross-run check. That is a stop, not an empty history.")


def check_divergence(board: dict, history: list[dict], cfg: dict) -> list[str]:
    """Is this a DIFFERENT FILM from the last few, or the same one wearing a costume?

    THE DEFECT. The sibling shipped "a salmon video that looked just like the damn beluga video",
    and its free-text archetype label never caught it because both read as "single-hero portrait".
    A NEW SUBJECT IS NOT A NEW COMPOSITION.

    The first version of THIS file checked divergence between scenes inside one board and had no
    memory at all, so Dispatch 7 could be a shot-for-shot re-skin of Dispatch 6 and every gate
    stayed green. Scene-to-scene divergence is necessary and it is not this.
    """
    rule = (cfg.get("rule") or {})
    axes = list((cfg.get("axes") or {}).keys())
    if not axes:
        return [f"cannot read the composition axes from {AXES_FILE.relative_to(REPO)}. The "
                f"divergence rule lives there and nowhere else, so an unreadable file is a stop."]

    p: list[str] = []
    fp = board.get("fingerprint") or {}

    missing = [a for a in axes if not str(fp.get(a) or "").strip()]
    if missing:
        p.append(f"the fingerprint does not declare {', '.join(missing)}. All {len(axes)} axes are "
                 f"required, because an axis left blank is an axis that can never differ.")

    if rule.get("require_derived_from_scratch") and board.get("derived_from") != "scratch":
        p.append(f"derived_from is {board.get('derived_from')!r}. A scene copied from a prior file "
                 f"and re-skinned is the banned shortcut, and this gate refuses a board that admits "
                 f"to it. Design the composition from a blank page for THIS story.")

    note = str(board.get("divergence_note") or "")
    need = int(rule.get("divergence_note_min_chars") or 0)
    if len(note) < need:
        p.append(f"divergence_note is {len(note)} characters against a {need} minimum. Writing the "
                 f"sentence is what forces the thinking, and a run that cannot say how this differs "
                 f"has not designed anything.")

    if not history:
        return p                                    # nothing to diverge FROM yet, which is fine

    # 1) enough axes different from each of the last N
    n = int(rule.get("compare_last_n") or 2)
    need_diff = int(rule.get("min_diff_axes") or 4)
    for prev in history[-n:]:
        pf = prev.get("fingerprint") or {}
        if not pf:
            continue
        differ = [a for a in axes if str(fp.get(a) or "") != str(pf.get(a) or "")]
        if len(differ) < need_diff:
            same = [a for a in axes if a not in differ]
            p.append(f"only {len(differ)} of {len(axes)} axes differ from {prev.get('date')} "
                     f"\"{prev.get('topic', '')[:44]}\", against a minimum of {need_diff}. "
                     f"Identical on {', '.join(same)}. That is the same film wearing a costume.")

    # 2) THE SPATIAL SIGNATURE, which is the specific thing that made the salmon a clone
    sig_axes = rule.get("signature_axes") or []
    win = int(rule.get("signature_window") or 4)
    if sig_axes:
        mine = tuple(str(fp.get(a) or "") for a in sig_axes)
        for prev in history[-win:]:
            pf = prev.get("fingerprint") or {}
            if pf and tuple(str(pf.get(a) or "") for a in sig_axes) == mine:
                p.append(f"the spatial signature ({', '.join(sig_axes)}) = {mine} is identical to "
                         f"{prev.get('date')}. This exact triple is what made the sibling's salmon "
                         f"a clone of its beluga. Change where the camera stands, where the "
                         f"information sits, or which way the picture moves.")
                break

    # 3) the palette
    pwin = int(rule.get("palette_window") or 2)
    mine_pal = re.sub(r"[^a-z0-9]+", " ", str(fp.get("palette") or "").lower()).strip()
    for prev in history[-pwin:]:
        prev_pal = re.sub(r"[^a-z0-9]+", " ", str(
            (prev.get("fingerprint") or {}).get("palette") or prev.get("palette") or "").lower()
        ).strip()
        if mine_pal and prev_pal and mine_pal == prev_pal:
            p.append(f"the palette {mine_pal!r} is the one used on {prev.get('date')}. Two films "
                     f"in the same colour world read as one film in two parts.")
            break
    return p


def check_beat_mix(beat: str, history: list[dict], cfg: dict) -> list[str]:
    """Is this show still about the application layer, or has it drifted back to filings?

    knowledge/texas/APPLICATIONS.md is emphatic that the default Dispatch is somebody using a tool
    and that a decision is context. Left alone a routine drifts toward whatever is easiest to
    source, and what is easiest to source is a filing. So the mix is checked the same way the
    pictures are, over a rolling window.
    """
    mix = cfg.get("beat_mix") or {}
    if not mix:
        return ["config/composition_axes.yaml declares no beat_mix, so the application-layer "
                "drift rule is running on nothing."]
    if not beat:
        return ["the board declares no top-level `beat`, so the beat-mix rule cannot run at all. "
                "Omitting the field turned off the entire 'has this show drifted back to filings' "
                "check while Gate 0 reported clean. Name the beat this Dispatch leads with."]
    app = set(mix.get("application_beats") or [])
    ctx = set(mix.get("context_beats") or [])
    if beat not in app | ctx:
        return [f"beat {beat!r} is not in config/composition_axes.yaml's beat_mix. Either it is a "
                f"typo or the mix needs a decision about it."]
    win = int(mix.get("window") or 7)
    recent = [e.get("beat") for e in history[-(win - 1):] if e.get("beat")] + [beat]
    p: list[str] = []
    share = sum(1 for b in recent if b in app) / max(1, len(recent))
    floor = float(mix.get("min_application_share") or 0)
    if share < floor:
        p.append(f"only {share:.0%} of the last {len(recent)} Dispatches lead with an application "
                 f"beat, against a {floor:.0%} floor. This show is about the application layer and "
                 f"it has drifted back toward the record. The docket next door already covers that.")
    cap = int(mix.get("max_same_beat") or 99)
    same = recent.count(beat)
    if same > cap:
        p.append(f"{beat!r} would lead {same} times in the last {len(recent)}, against a cap of "
                 f"{cap}. Variety is about the subject as well as the picture.")
    return p


def check(board: dict) -> list[str]:
    p: list[str] = []
    scenes = board.get("scenes") or []
    if not scenes:
        return ["the board has no scenes"]

    # The registry and the siting rules are READ, never restated. A failure to read
    # either is a STOP rather than a skip: a Gate 0 that quietly drops half its rules
    # because a file moved is the fail-open this repo keeps finding.
    try:
        names, required = registry_facts()
    except (OSError, ValueError) as exc:
        return [f"cannot read the registry: {exc}. Gate 0 cannot check what a board stages "
                f"without it, and running the rest would report a pass on half the rules."]
    try:
        siting = load_siting()
    except (OSError, ImportError) as exc:
        return [f"cannot read config/siting.yaml: {exc}. Same reason: a missing rule file is "
                f"a stop, not a silent pass."]
    try:
        quality = board_limits()
    except (OSError, ValueError, json.JSONDecodeError) as exc:
        return [f"cannot read the structural limits: {exc}. A missing ceiling is an unbounded "
                f"run, which is the fault this gate exists to prevent."]

    p += structural_problems(board, quality)
    p += story_arc_problems(scenes)
    # The old "say it, show it" rule read on_screen and what_moves, which Remotion never
    # renders. This resolves the narrated idea to the same item objects handed to the engine.
    p += shot_coherence.check(board)
    runtime = float(board.get("runtime_s") or 0)

    # ---- structure, per scene
    for i, s in enumerate(scenes, 1):
        sid = s.get("id") or f"#{i}"
        move = s.get("camera_strategy", "")
        footage_errors = source_footage_problems(board, s) if move == "sourceFootage" else []
        import creative_production as creative
        picture = creative.picture_scene(board, s)
        if picture and (s.get("picture") or {}).get("medium") == "source-footage":
            media = s["picture"]
            legacy = {**s, "source_footage": {**media, "playback_rate": 1, "muted": True,
                       "camera_motion": "source-native/no-digital-motion" if media.get("editorial_excerpt") else "static-native/no-digital-motion"}}
            footage_errors += source_footage_problems(board, legacy)
        source_verified = (move == "sourceFootage" and not footage_errors) or (picture and not footage_errors)
        p += footage_errors
        if move not in MOVES and not source_verified:
            p.append(f"scene {sid}: camera_strategy {move!r} is not a composed move. "
                     f"Pick one of {', '.join(sorted(MOVES))}. A scene with a static camera "
                     f"wastes the engine.")
        if s.get("region") not in REGIONS:
            p.append(f"scene {sid}: region {s.get('region')!r} is not one of the ten. A name "
                     f"that is not a region falls back to a default light, so the frame is lit "
                     f"for somewhere else and nothing says so.")
        if not str(s.get("county") or "").strip():
            p.append(f"scene {sid}: no county. The region comes FROM the county, so a region "
                     f"without one was chosen for how it looks.")
        planes = s.get("planes") or []
        # AN EMPTY PLANE IS THE RESIDUE OF A BAD EDIT, and it counts toward the four-to-six
        # depth budget while contributing no depth, so it hides the very shortfall the budget
        # exists to catch. A judge reported one outright ("the aisle mouth plane is literally
        # items: []"), and a later edit in the same run emptied two more by removing a plane's
        # last item instead of moving it, which silently deleted the near floor from two
        # interiors while every gate stayed green.
        for pl in planes:
            # Some self-test fixtures write a plane as a bare label string, which is the older
            # shorthand this file still accepts. Only a real plane object can be empty.
            if not isinstance(pl, dict):
                continue
            if not (pl.get("items") or []):
                p.append(f"scene {sid}: the plane at z={pl.get('z')} "
                         f"({pl.get('label') or 'unlabelled'!r}) holds no items. It counts "
                         f"toward the depth budget and draws nothing, so it hides a shortfall "
                         f"rather than causing one. Delete it, or put back whatever an edit "
                         f"took out of it.")
        if not source_verified and not 4 <= len(planes) <= 6:
            p.append(f"scene {sid}: {len(planes)} planes. Four to six, or there is no depth "
                     f"for the camera to move through.")
        if not source_verified:
            p += staging_problems(sid, s, planes, names, required, siting)
        if s.get("beat") not in CURRENCIES:
            p.append(f"scene {sid}: beat {s.get('beat')!r} is not one of "
                     f"{', '.join(sorted(CURRENCIES))}. Every five seconds pays in one of them.")
        dur = float(s.get("duration_s") or 0)
        if dur <= 0:
            p.append(f"scene {sid}: no duration")
        elif dur > MAX_SCENE_S + 0.001:
            moves = s.get("camera_strategy") in MOVES or source_verified
            beats = [float(e.get("at_s") or 0) for e in (s.get("visual_events") or [])]
            pays_late = any(t >= dur * LATE_BEAT_FRACTION for t in beats)
            if dur > HARD_MAX_SCENE_S + 0.001:
                p.append(f"scene {sid}: {dur:.1f}s is past the {HARD_MAX_SCENE_S:.1f}s "
                         f"ceiling, which nothing earns its way past. Split it.")
            elif not moves:
                p.append(f"scene {sid}: {dur:.1f}s is longer than {MAX_SCENE_S:.0f}s and its "
                         f"camera is {s.get('camera_strategy')!r}, which is not a composed "
                         f"move. That is the held slide the rubric hard-fails. Split it or "
                         f"make it move.")
            elif not pays_late:
                last = max(beats) if beats else 0.0
                p.append(f"scene {sid}: {dur:.1f}s is longer than {MAX_SCENE_S:.0f}s and its "
                         f"last beat lands at {last:.1f}s, in the first "
                         f"{LATE_BEAT_FRACTION * 100:.0f}% of it. The shot is dead in its "
                         f"tail, which is a held slide however the camera is moving. Give it "
                         f"a beat past {dur * LATE_BEAT_FRACTION:.1f}s or split it.")
        # SILENT FIRST. Most viewers see it muted.
        if not str(s.get("on_screen") or "").strip():
            p.append(f"scene {sid}: nothing declared on screen. It cannot be told muted.")
        if not str(s.get("what_moves") or "").strip():
            p.append(f"scene {sid}: nothing declared moving. A frame that does not move is a "
                     f"slide with a voice over it.")
        blob = " ".join(str(s.get(k, "")) for k in ("on_screen", "what_moves", "note")).lower()
        for bad in sorted(RETIRED):
            if bad in blob:
                p.append(f"scene {sid}: carries a retired motif ({bad}). "
                         f"knowledge/texas/CULTURE.md says why.")

    # ---- the tiling. Gaps become dead air nobody finds until the mix.
    ordered = sorted(scenes, key=lambda s: float(s.get("start_s") or 0))
    cursor = 0.0
    for s in ordered:
        sid = s.get("id") or "?"
        start = float(s.get("start_s") or 0)
        if abs(start - cursor) > 0.05:
            kind = "a gap" if start > cursor else "an overlap"
            p.append(f"scene {sid}: {kind} of {abs(start - cursor):.2f}s at {start:.2f}s. "
                     f"The scenes must tile the runtime with no dead air.")
        cursor = start + float(s.get("duration_s") or 0)
    if abs(cursor - runtime) > 0.05:
        p.append(f"the scenes cover {cursor:.2f}s but the runtime is {runtime:.2f}s")

    # ---- DIVERGENCE, on the signature rather than the label
    sigs = [signature(s) for s in ordered]
    for i in range(1, len(sigs)):
        if sigs[i] == sigs[i - 1]:
            a, b = ordered[i - 1].get("id"), ordered[i].get("id")
            p.append(f"scenes {a} and {b} are the SAME SHOT: same move, same planes, same hero. "
                     f"Different prose is not different composition.")
    if len(sigs) > 2 and len(set(sigs)) < max(2, len(sigs) // 2):
        p.append(f"{len(set(sigs))} distinct compositions across {len(sigs)} scenes. The board "
                 f"reads as varied because the captions differ; on screen it is one shot "
                 f"repeated.")
    moves = [s.get("camera_strategy") for s in ordered]
    if len(set(moves)) == 1 and len(moves) > 2 and not all(creative.picture_scene(board, s) for s in ordered):
        p.append(f"every scene uses {moves[0]}. One move for a whole film is a house style "
                 f"nobody chose.")

    # ---- currency mix. A film that pays only in motion has no turn in it.
    beats = [s.get("beat") for s in ordered]
    if len(ordered) >= 3 and len(set(beats) & CURRENCIES) < 2:
        p.append(f"every scene pays in the same currency ({beats[0]!r}). The showstopper "
                 f"standard trades in three, and a film with no revelation in it is a summary "
                 f"of the news with pictures on top.")
    if len(ordered) >= 4 and "revelation" not in beats:
        p.append("no scene is a revelation. Nobody remembers an image from a film that never "
                 "shows them something they did not already have.")

    # ---- a face somewhere. "If a stretch has no face on screen, ask why."
    if not any(s.get("cast") for s in ordered) and not creative.required(board):
        p.append("no scene has cast. Emotion is what makes information land as story, and a "
                 "film with no face in it has nowhere to put any.")
    return p


def self_test() -> int:
    failures = 0

    def ok(label, cond, extra=""):
        nonlocal failures
        print(f"  {'ok  ' if cond else 'FAIL'}  {label}{'' if cond else '  ' + extra}")
        if not cond:
            failures += 1

    # This is the approved cheap-stage format contract. It is duplicated here on purpose:
    # run_limits.json is the runtime source of truth, while this assertion makes any future
    # relaxation an explicit test change rather than an invisible way to force a weak board
    # through. mutation_check.py proves every value is held by this test.
    expected_board_limits = {
        "min_runtime_s": 35,
        # 55 -> 62 on 2026-08-28, owner directed, and THIS ASSERTION IS WHY THE CHANGE IS
        # VISIBLE. The tripwire did its job: it refused to let a format relaxation happen
        # quietly and made it an explicit edit here, which is exactly what it was written
        # for. The band is a FORMAT choice; nothing about the rubric, the hard fails or the
        # evidence rules moved with it.
        "max_runtime_s": 62,
        "min_scenes": 6,
        "max_scenes": 10,
        "max_visual_family_share": 0.4,
        "max_top_two_family_share": 0.67,
        "max_text_panel_share": 0.34,
        "max_same_family_in_last_three": 2,
        "hook_payoff_by_s": 2.0,
    }
    actual_board_limits = board_limits()
    ok("the approved bounded-film format has not drifted",
       actual_board_limits == expected_board_limits,
       f"expected {expected_board_limits}, got {actual_board_limits}")

    def planes(i):
        """A real staged stack, because THE BOARD IS THE PROPS.

        The fixture used to be `["sky", "ridge", "mid", "near", "hero"]` -- the shape
        this file gated and Remotion could not render. Keeping it here would have
        meant the self-test proving the checker works on a document the product does
        not use, which is the same fault one layer up.
        """
        return [
            {"z": 900, "label": "sky", "items": [
                {"kind": "turkeyVulture", "x": 700, "y": 300, "scale": 0.5}]},
            {"z": 600, "label": "ridge", "items": [
                {"kind": "windTurbine", "x": 900, "y": 950, "scale": 0.6}]},
            {"z": 380, "label": "mid", "items": [
                {"kind": "centrePivot", "x": 60, "y": 1020, "scale": 1.0},
                {"kind": "soilProbe", "x": 520, "y": 1080, "scale": 1.0}]},
            {"z": 180, "label": "near", "items": [
                {"kind": "person", "x": 340, "y": 1400, "scale": 0.8,
                 "props": {"cast": "rancher", "pose": "hands-hips"}}]},
            {"z": 60, "label": "hero", "items": [
                {"kind": "mesquite", "x": -80, "y": 2040, "scale": 5.0,
                 "props": {"seedNote": i}}]},
        ]

    def scene(i, **kw):
        roles = ["hook", "movement", "mechanism", "scale", "consequence", "limit", "agency",
                 "close"]
        s = {"id": f"s{i}", "start_s": (i - 1) * 5.0, "duration_s": 5.0,
             "region": "high_plains", "county": "Taylor", "camera_strategy": "dollyThrough",
             "planes": planes(i), "hero": f"h{i}",
             "cast": [{"id": "rancher", "emotion": "worried"}], "beat": "motion",
             "on_screen": "a substation yard", "what_moves": "the camera pushes past a pole",
             "visual_family": f"location-{i}", "payload_mode": "picture",
             "story_role": roles[min(i - 1, len(roles) - 1)]}
        if i == 1:
            s.update({"hook_strategy": "visual_anomaly", "hook_payoff_s": 0.8})
        s.update(kw)
        return s

    def board(n=8, **kw):
        moves = sorted(MOVES)
        scenes = [scene(i, camera_strategy=moves[i % len(moves)],
                        beat=["motion", "emotion", "revelation"][(i - 1) % 3])
                  for i in range(1, n + 1)]
        b = {"runtime_s": n * 5.0, "scenes": scenes}
        b.update(kw)
        return b

    ok("a good board passes", not check(board()), str(check(board())))

    # The exception proves bytes and provenance, and leaves all other board checks active.
    import tempfile
    from copy import deepcopy
    with tempfile.TemporaryDirectory() as directory:
        public = Path(directory)
        (public / "evidence").mkdir()
        clip = public / "evidence" / "licensed.mp4"
        clip.write_bytes(b"source-binding-test-fixture")
        digest = hashlib.sha256(clip.read_bytes()).hexdigest()
        native = {"file": "evidence/licensed.mp4", "sha256": digest,
                  "basis": "Licensed source fixture used only to exercise byte binding."}
        sample = {"id": "stock", "duration_s": 7.54, "camera_strategy": "sourceFootage",
                  "source_footage": {**native, "camera_motion": "static-native/no-digital-motion",
                    "playback_rate": 1, "muted": True, "trim_start_s": 0, "trim_end_s": 7.54,
                    "source_url": "https://example.com/source", "creator": "Fixture",
                    "license_url": "https://example.com/license"}}
        binding = {"native_media": [native]}
        ok("source footage accepts matching bytes and provenance",
           not source_footage_problems(binding, sample, public))
        ok("source footage rejects absent native binding",
           bool(source_footage_problems({}, sample, public)))
        clip.write_bytes(b"changed-source-fixture")
        ok("source footage rejects changed asset bytes",
           any("does not match" in x for x in source_footage_problems(binding, sample, public)))
        clip.write_bytes(b"source-binding-test-fixture")
        generated = deepcopy(sample); generated["generated_media"] = {"file": "plate.png"}
        ok("source footage rejects a static generated plate",
           any("generated plate" in x for x in source_footage_problems(binding, generated, public)))
        unlicensed = deepcopy(sample); unlicensed["source_footage"].pop("license_url")
        ok("ordinary stock still requires its license",
           any("license provenance" in x for x in source_footage_problems(binding, unlicensed, public)))
        # The ffprobe response is isolated here; production probes retained source bytes.
        from unittest.mock import patch
        from types import SimpleNamespace
        (public / "out").mkdir()
        native_section = public / "out" / "native.mp4"
        native_section.write_bytes(b"retained-native-source")
        manifest_path = public / "out" / "editorial.json"
        manifest = {"source_url": "https://example.com/source", "creator": "Fixture",
                    "prepared_sha256": digest, "rights_basis": "editorial quotation",
                    "native_section_file": "out/native.mp4",
                    "native_section_sha256": hashlib.sha256(native_section.read_bytes()).hexdigest(),
                    "source_native_width": 1920, "source_native_height": 1080,
                    "source_limits": "This source does not show the reported cleanup or its outcome.",
                    "reuse_basis": "Editorial quotation. No license permission is asserted.",
                    "rights_assessment": {"reference": "https://www.copyright.gov/fair-use/",
                        "purpose": "Analysis of the specific report and its evidence.",
                        "nature": "Already published factual news reporting.",
                        "amount": "A short excerpt restricted to the analyzed evidence.",
                        "market": "The excerpt does not replace the complete source report.",
                        "limit": "An editorial assessment, not a granted license or certainty."}}
        editorial = deepcopy(unlicensed)
        editorial["source_footage"].update({"editorial_excerpt": True,
            "camera_motion": "source-native/no-digital-motion", "provenance_manifest": "out/editorial.json",
            "native_width": 1920, "native_height": 1080})
        editorial_binding = deepcopy(binding)
        editorial_binding["native_media"][0]["rights_basis"] = "editorial quotation"
        def bind_manifest(value, target=editorial):
            manifest_path.write_text(json.dumps(value))
            target["source_footage"]["provenance_sha256"] = hashlib.sha256(manifest_path.read_bytes()).hexdigest()
        def editorial_errors(target=editorial, native_binding=editorial_binding):
            return source_footage_problems(native_binding, target, public, public)
        with patch("subprocess.run", return_value=SimpleNamespace(
                stdout=json.dumps({"streams": [{"width": 1920, "height": 1080}]}))):
            bind_manifest(manifest)
            ok("editorial footage accepts exact retained provenance", not editorial_errors())
            published_manifest = public / "video-engine/public/evidence/editorial.json"
            published_manifest.parent.mkdir(parents=True)
            published_manifest.write_bytes(manifest_path.read_bytes())
            durable = deepcopy(editorial)
            durable["source_footage"]["provenance_manifest"] = "video-engine/public/evidence/editorial.json"
            ok("editorial provenance can be retained in the public evidence package", not editorial_errors(durable))
            escaped = deepcopy(editorial)
            escaped["source_footage"]["provenance_manifest"] = "video-engine/public/evidence/../../../../outside.json"
            ok("editorial provenance rejects path traversal", bool(editorial_errors(escaped)))
            quantized = deepcopy(editorial); quantized.update(start_s=25.92, duration_s=9.08)
            quantized["source_footage"]["trim_end_s"] = 272 / 30
            ok("editorial trim covers the actual composition frames", not editorial_errors(quantized))
            quantized["source_footage"]["trim_end_s"] = 271 / 30
            ok("editorial trim rejects a missing composition frame", bool(editorial_errors(quantized)))
            manifest_path.write_text(json.dumps({**manifest, "source_limits": "Changed retained evidence without board rebind."}))
            ok("editorial footage rejects changed provenance bytes", any("provenance SHA256" in x for x in editorial_errors()))
            bind_manifest(manifest)
            native_section.write_bytes(b"counterfeit-source")
            ok("editorial footage rejects changed native source bytes", any("native source SHA256" in x for x in editorial_errors()))
            native_section.write_bytes(b"retained-native-source")
            for field, value in [("source_url", "https://example.com/other"),
                                 ("prepared_sha256", "0" * 64), ("source_native_width", 123),
                                 ("source_limits", ""), ("rights_basis", "licensed stock"),
                                 ("native_section_file", "../outside.mp4")]:
                bind_manifest({**manifest, field: value})
                ok("editorial footage rejects invalid " + field, bool(editorial_errors()))
            for field in ("purpose", "nature", "amount", "market", "reference", "limit"):
                changed = deepcopy(manifest); changed["rights_assessment"].pop(field)
                bind_manifest(changed)
                ok("editorial footage requires rights assessment " + field, bool(editorial_errors()))
            changed = deepcopy(manifest)
            changed["rights_assessment"]["limit"] = "Editorial assessment with uncertain future interpretation."
            changed["reuse_basis"] = "Editorial quotation for analysis."
            bind_manifest(changed)
            ok("editorial footage requires explicit non-license statement", bool(editorial_errors()))
            bind_manifest(manifest)
            unknown = deepcopy(editorial); unknown["source_footage"]["editorial_excerpt"] = "true"
            ok("editorial footage rejects unknown category", bool(editorial_errors(unknown)))
            wrong_dimensions = deepcopy(editorial); wrong_dimensions["source_footage"]["native_width"] = 1080
            ok("editorial footage rejects false board dimensions", bool(editorial_errors(wrong_dimensions)))
            manifest_path.unlink()
            ok("editorial footage rejects missing provenance", bool(editorial_errors()))
        static_scene = board(); static_scene["scenes"][2]["camera_strategy"] = "static"
        ok("ordinary static generated scenes still fail",
           any("not a composed move" in x for x in check(static_scene)))



    no_limit = board()
    no_limit["scenes"][5]["story_role"] = "mechanism"
    got = check(no_limit)
    ok("a polished sequence with no honest limit is refused",
       any("no 'limit' beat" in x for x in got), str(got[:3]))

    wrong_arc = board()
    wrong_arc["scenes"][4]["story_role"], wrong_arc["scenes"][5]["story_role"] = (
        wrong_arc["scenes"][5]["story_role"], wrong_arc["scenes"][4]["story_role"])
    ok("agency cannot arrive before the consequence and limit are understood",
       any("movement -> consequence -> limit -> agency" in x for x in check(wrong_arc)))

    # THE AUGUST 18TH CEILING, expressed at the board level rather than as a note after
    # twenty-seven panels. The individual scenes are legal. The distribution is the fault.
    repeated = board(10)
    for i, s in enumerate(repeated["scenes"]):
        s["visual_family"] = "cold-aisle" if i < 4 else (
            "round-rock-exterior" if i < 7 else f"other-{i}")
    got = check(repeated)
    ok("two visual constructions carrying most of the film are refused before rendering",
       any("top two visual families" in x for x in got), str(got[:3]))

    closing = board()
    for s in closing["scenes"][-3:]:
        s["visual_family"] = "the-same-building"
    ok("three closing scenes on the same building are refused",
       any("final three scenes" in x for x in check(closing)))

    panels = board()
    for s in panels["scenes"][:4]:
        s["payload_mode"] = "text_panel"
    ok("a film that turns its payload into text panels is refused",
       any("deliver their payload as a text panel" in x for x in check(panels)))

    weak_hook = board()
    weak_hook["scenes"][0].pop("hook_strategy")
    weak_hook["scenes"][0].pop("hook_payoff_s")
    weak_hook["scenes"][0]["payload_mode"] = "text_panel"
    got = check(weak_hook)
    ok("an establishing card with no two-second visual payoff is not a hook",
       any("establishing shot is not a hook" in x for x in got)
       and any("first frame is the scroll decision" in x for x in got)
       and any("hook is a text panel" in x for x in got), str(got[:4]))

    oversized = board(11)
    ok("a shot list above the bounded ceiling is refused",
       any("bounded format" in x for x in check(oversized)))

    unsafe_id = board()
    unsafe_id["scenes"][2]["id"] = "../../poster"
    ok("a scene id that could escape an artifact filename is refused",
       any("artifact filenames" in x for x in check(unsafe_id)))
    duplicate_id = board()
    duplicate_id["scenes"][2]["id"] = duplicate_id["scenes"][1]["id"]
    ok("duplicate scene ids cannot overwrite review frames",
       any("not unique" in x for x in check(duplicate_id)))

    # THE DEFECT THIS FILE IS FOR: a relabel pretending to be divergence.
    same = board()
    for s in same["scenes"]:
        s["camera_strategy"] = "dollyThrough"
        s["hero"] = "the same pumpjack"
        s["on_screen"] = f"a different sentence number {s['id']}"
    r = check(same)
    ok("six scenes that are one shot with different prose are REFUSED", bool(r))
    ok("...and the report says composition, not wording",
       any("SAME SHOT" in x or "one shot" in x for x in r), str(r[:2]))

    st = board()
    st["scenes"][2]["camera_strategy"] = "static"
    ok("a static camera is refused",
       any("static camera" in x for x in check(st)), str(check(st)))

    one = board()
    for s in one["scenes"]:
        s["beat"] = "motion"
    ok("a film that pays only in motion is refused",
       any("same currency" in x for x in check(one)))

    nr = board(5)
    for i, s in enumerate(nr["scenes"]):
        s["beat"] = ["motion", "emotion"][i % 2]
    ok("...and a film with no revelation in it is named separately",
       any("no scene is a revelation" in x for x in check(nr)))

    gap = board()
    gap["scenes"][3]["start_s"] += 1.5
    ok("a gap in the tiling is refused", any("a gap of" in x for x in check(gap)),
       str(check(gap)[:2]))

    lap = board()
    lap["scenes"][3]["start_s"] -= 1.5
    ok("...and so is an overlap", any("an overlap of" in x for x in check(lap)))

    bad_region = board()
    bad_region["scenes"][1]["region"] = "hill country"          # a space, not an underscore
    ok("a region name that is not a region is refused",
       any("is not one of the ten" in x for x in check(bad_region)))
    ok("...because it would silently fall back to a default light",
       any("nothing says so" in x for x in check(bad_region)))

    no_county = board()
    no_county["scenes"][0]["county"] = ""
    ok("a region with no county behind it is refused",
       any("chosen for how it looks" in x for x in check(no_county)))

    mute = board()
    mute["scenes"][2]["on_screen"] = "   "
    ok("a scene that cannot be told muted is refused",
       any("told muted" in x for x in check(mute)))

    still = board()
    still["scenes"][2]["what_moves"] = ""
    ok("a scene with nothing moving is refused",
       any("slide with a voice over it" in x for x in check(still)))

    # THE HELD SLIDE RULE, broken on purpose from four directions. Duration alone is not
    # the fault and never was: the rubric names duration PLUS stillness.
    held = board()
    held["scenes"][2]["duration_s"] = 7.0
    held["scenes"][2]["camera_strategy"] = "hold"
    ok("a scene held past five seconds with no composed move is refused",
       any("held slide" in x for x in check(held)))

    dead = board()
    dead["scenes"][2]["duration_s"] = 7.0
    dead["scenes"][2]["visual_events"] = [{"at_s": 0.6, "what": "a"}, {"at_s": 1.8, "what": "b"}]
    ok("...and so is one whose beats all fire in its first third, however it moves",
       any("dead in its tail" in x for x in check(dead)))
    ok("...and the message names the second the next beat has to beat",
       any("Give it a beat past" in x for x in check(dead)))

    earned = board()
    earned["scenes"][2]["duration_s"] = 7.0
    earned["scenes"][2]["visual_events"] = [{"at_s": 1.4, "what": "a"}, {"at_s": 5.2, "what": "b"}]
    ok("...but a long scene with a composed move and a beat in its back half is allowed",
       not any("held slide" in x or "dead in its tail" in x for x in check(earned)))

    absurd = board()
    absurd["scenes"][2]["duration_s"] = 14.0
    absurd["scenes"][2]["visual_events"] = [{"at_s": 1.0, "what": "a"}, {"at_s": 12.0, "what": "b"}]
    ok("...and nothing earns its way past the absolute ceiling",
       any("ceiling, which nothing earns" in x for x in check(absurd)))

    short = board(6)
    short["runtime_s"] = 30.0
    short["scenes"] = short["scenes"][:6]
    ok("a film under the 35s floor is refused",
       any("outside the bounded" in x for x in check(short)))

    motif = board()
    motif["scenes"][4]["on_screen"] = "a rope border around the six flags of Texas"
    r = check(motif)
    ok("a retired motif is refused before it is drawn", any("retired motif" in x for x in r))

    faceless = board()
    for s in faceless["scenes"]:
        s["cast"] = []
    ok("a film with no face anywhere is refused",
       any("nowhere to put any" in x for x in check(faceless)))

    thin = board()
    thin["scenes"][1]["planes"] = ["sky", "hero"]
    ok("two planes is not depth", any("no depth" in x for x in check(thin)))

    ok("an empty board is refused", bool(check({"runtime_s": 60, "scenes": []})))

    # ------------------------------------------------------------- THE BOARD IS THE PROPS
    #
    # Everything below here checks the STAGING half, which used to live in a second
    # document nothing gated. Each case is a fault Dispatch.tsx would hit at render
    # time with the run's research, script and voice already paid for.
    names, required = registry_facts()
    ok("the registry's names are READ rather than restated here",
       "centrePivot" in names and "pumpjack" in names and len(names) > 40, f"{len(names)}")
    ok("...and so are the props the data-driven elements need",
       required.get("sweep") == ["x", "y", "w", "h", "p"], str(required.get("sweep")))
    ok("the siting rules are readable",
       "centrePivot" in load_siting(), str(sorted(load_siting())))

    old_shape = board()
    old_shape["scenes"][2]["planes"] = ["sky", "ridge", "mid", "near", "hero"]
    ok("THE OLD PLANNING-ONLY BOARD IS REFUSED, because it renders an empty film",
       any("a bare label" in x for x in check(old_shape)))

    ghost = board()
    ghost["scenes"][1]["planes"][2]["items"][0]["kind"] = "windPivot"
    got = check(ghost)
    ok("a kind the registry does not have is refused BEFORE the render",
       any("is not a name the registry has" in x for x in got))
    ok("...and the message suggests what was meant",
       any("Did you mean" in x and "windTurbine" in x for x in got), str(got[:2]))

    bare = board()
    bare["scenes"][1]["planes"][2]["items"].append({"kind": "sweep", "x": 40, "y": 60})
    ok("an element made of data, staged without its data, is refused",
       any("missing w, h, p" in x for x in check(bare)), str(check(bare)[:2]))

    empty = board()
    for pl in empty["scenes"][3]["planes"]:
        pl["items"] = []
    ok("a scene that stages nothing is refused",
       any("stages nothing" in x for x in check(empty)))

    shuffled = board()
    shuffled["scenes"][1]["planes"][0]["z"] = 10
    ok("planes out of far-to-near order are refused",
       any("not ordered far to near" in x for x in check(shuffled)))

    coplanar = board()
    coplanar["scenes"][1]["planes"][1]["z"] = coplanar["scenes"][1]["planes"][0]["z"]
    ok("two planes at the same z are refused, because parallax was the point",
       any("share a z" in x for x in check(coplanar)))

    unlabelled = board()
    unlabelled["scenes"][1]["planes"][2]["label"] = ""
    ok("a plane with no label is refused", any("no label" in x for x in check(unlabelled)))

    # SITING. The same class of error as a pronghorn in the Piney Woods.
    mis = board()
    for s in mis["scenes"]:
        s["region"] = "gulf"
        s["county"] = "Chambers"
    got = check(mis)
    ok("a centre pivot in the Gulf marsh is refused",
       any("centrePivot in gulf" in x for x in got), str([g for g in got if "gulf" in g][:1]))
    ok("...and the refusal explains the geography rather than citing a rule number",
       any("rice under levee" in x for x in got))
    ok("...while the same pivot on the High Plains is fine",
       not any("centrePivot in" in x for x in check(board())))

    # ---------------------------------------------------------------- THE VARIETY ENGINE
    #
    # These exercise the CROSS-RUN memory, which is the part that did not exist at all
    # until the maintainer asked where the variety engine was. Everything above this
    # line checks one board against itself, and a board can be internally varied and
    # still be yesterday's film with a new hero in it.
    cfg = load_rule()
    ok("the axes and the rule are readable from config",
       bool(cfg.get("axes")) and bool(cfg.get("rule")),
       f"cannot read {AXES_FILE}")
    axes = list((cfg.get("axes") or {}).keys())
    ok("...and there are enough axes for the min_diff rule to be satisfiable",
       len(axes) >= int((cfg.get("rule") or {}).get("min_diff_axes") or 0),
       f"{len(axes)} axes against a min_diff of {(cfg.get('rule') or {}).get('min_diff_axes')}")

    def fp(**kw):
        base = {a: f"{a}-A" for a in axes}
        base.update(kw)
        return base

    def bd(**kw):
        b = {"derived_from": "scratch", "divergence_note": "x" * 200, "fingerprint": fp()}
        b.update(kw)
        return b

    hist = [{"date": "2026-08-10", "topic": "yesterday", "fingerprint": fp()}]
    ok("an IDENTICAL fingerprint is refused",
       any("wearing a costume" in x for x in check_divergence(bd(), hist, cfg)),
       str(check_divergence(bd(), hist, cfg)[:1]))

    # Change enough axes and it passes. This is the one that proves the gate can go GREEN,
    # which matters as much as proving it can go red: a gate that always fails gets ignored.
    #
    # The palette has to be among what changes, and that is the RULE rather than a fixture
    # convenience: the first version of this test varied the four cheapest axes and left the
    # colour world alone, and the palette rule correctly refused it. A different film in
    # yesterday's palette reads as one film in two parts.
    need = int(cfg["rule"]["min_diff_axes"])
    changed = {a: f"{a}-B" for a in axes[:need]}
    changed["palette"] = "a genuinely different colour world"
    ok("...and changing enough axes, palette included, clears it",
       not check_divergence(bd(fingerprint=fp(**changed)), hist, cfg),
       str(check_divergence(bd(fingerprint=fp(**changed)), hist, cfg)))

    # THE SALMON AND THE BELUGA. Differ on plenty of axes but keep the spatial triple.
    sig = cfg["rule"]["signature_axes"]
    lots = {a: f"{a}-B" for a in axes if a not in sig}
    r = check_divergence(bd(fingerprint=fp(**lots)), hist, cfg)
    ok("a board that differs everywhere EXCEPT the spatial signature is still refused",
       any("spatial signature" in x for x in r), str(r))
    ok("...and the message names the triple that decided it",
       any(all(a in x for a in sig) for x in r if "spatial signature" in x))

    # The palette.
    ph = [{"date": "2026-08-10", "topic": "y", "fingerprint": fp(palette="caliche + sodium vapour")}]
    pb = bd(fingerprint=fp(**{a: f"{a}-B" for a in axes[:need]}, palette="Caliche + Sodium Vapour"))
    ok("the same palette in different case is still the same palette",
       any("colour world" in x for x in check_divergence(pb, ph, cfg)),
       str(check_divergence(pb, ph, cfg)))

    ok("a board copied from a prior file is refused",
       any("banned shortcut" in x for x in check_divergence(bd(derived_from="last week"), [], cfg)))
    ok("a stub divergence note is refused",
       any("has not designed anything" in x
           for x in check_divergence(bd(divergence_note="different"), [], cfg)))
    miss = check_divergence(bd(fingerprint={axes[0]: "x"}), [], cfg)
    ok("a fingerprint missing axes is refused",
       any("can never differ" in x for x in miss), str(miss[:1]))
    ok("the FIRST ever Dispatch has nothing to diverge from and is allowed",
       not check_divergence(bd(), [], cfg))

    # ---- A CORRUPT LEDGER IS A STOP, NOT AN EMPTY HISTORY
    import tempfile as _tf
    import os as _os
    global HISTORY
    _real = HISTORY
    try:
        with _tf.TemporaryDirectory() as td:
            bad = Path(td) / "dispatch_history.json"
            bad.write_text('{"dispatches": [ , ]}', encoding="utf-8")
            HISTORY = bad
            entries, err = load_history()
            ok("a corrupt ledger returns an ERROR, not an empty history",
               entries == [] and err is not None, f"{entries} / {err}")
            ok("...and the message says the variety engine is off",
               bool(err) and "silently turns off" in err, str(err))
            good = Path(td) / "ok.json"
            good.write_text('{"dispatches": [{"date": "2026-08-10"}]}', encoding="utf-8")
            HISTORY = good
            ok("a readable ledger loads", load_history() == ([{"date": "2026-08-10"}], None))
            HISTORY = Path(td) / "absent.json"
            ok("a MISSING ledger is a fresh repo and is fine", load_history() == ([], None))
    finally:
        HISTORY = _real
    _os.environ.pop("_", None)

    # ---- THE BEAT MIX, which is variety of SUBJECT rather than of picture
    mix = cfg.get("beat_mix") or {}
    app = (mix.get("application_beats") or ["oilfield"])[0]
    ctx = (mix.get("context_beats") or ["record-and-rule"])[0]
    drift = [{"date": f"2026-08-0{i}", "beat": ctx} for i in range(1, 7)]
    r = check_beat_mix(ctx, drift, cfg)
    ok("a show that has drifted back to filings is refused",
       any("drifted back toward the record" in x for x in r), str(r))
    ok("...and a run led by an application beat is fine",
       not any("drifted" in x for x in check_beat_mix(
           app, [{"date": "2026-08-0" + str(i), "beat": app} for i in range(1, 5)], cfg)))
    ok("...though the SAME application beat too many times is still refused",
       any("Variety is about the subject" in x for x in check_beat_mix(
           app, [{"date": f"2026-08-0{i}", "beat": app} for i in range(1, 7)], cfg)))
    ok("a beat that is not in the mix at all is refused",
       any("not in config" in x for x in check_beat_mix("vibes", [], cfg)))
    ok("a board that declares NO beat is refused rather than skipped",
       any("cannot run at all" in x for x in check_beat_mix("", [], cfg)),
       str(check_beat_mix("", [], cfg)))
    ok("...and the message says omitting it turned the whole rule off",
       any("drifted back to filings" in x or "turned off" in x
           for x in check_beat_mix("", [], cfg)))

    if failures:
        print(f"\nstoryboard_check self-test: {failures} FAILED", file=sys.stderr)
        return 1
    print("\nstoryboard_check self-test: all passed")
    return 0


def delivery_history(history, board_path, state_path, slug):
    """Compare a registered unshipped edition with other films during delivery."""
    import hashlib
    board_path, state_path = Path(board_path), Path(state_path)
    board = json.loads(board_path.read_text())
    state = json.loads(state_path.read_text())
    binding = state.get('deliverable') or {}
    if (state.get('mode') != 'production' or state.get('phase') != 'publishing'
            or state.get('release_status') != 'publishable' or state.get('terminal_state') is not None
            or board.get('run_id',board.get('edition_id')) != state.get('run_id')
            or board.get('date') != str(state.get('run_id',''))[:10]
            or hashlib.sha256(board_path.read_bytes()).hexdigest() != binding.get('board_sha256')
            or (state.get('final_report') or {}).get('film_sha256') != binding.get('film_sha256')):
        raise ValueError('delivery history requires the exact registered unshipped release')
    root = state_path.resolve().parents[2]
    film = Path(binding.get('film',''))
    film = film if film.is_absolute() else root/film
    film.resolve().relative_to(root)
    if hashlib.sha256(film.read_bytes()).hexdigest() != binding.get('film_sha256'):
        raise ValueError('registered delivery film changed')
    matches = [(i,row) for i,row in enumerate(history)
               if row.get('date') == board['date'] and row.get('slug') == slug]
    if not matches:
        return history
    if (len(matches) != 1 or matches[0][1].get('fingerprint') != board.get('fingerprint')
            or matches[0][1].get('palette') != (board.get('fingerprint') or {}).get('palette')):
        raise ValueError('current delivery entry has different or duplicate composition evidence')
    return [row for i,row in enumerate(history) if i != matches[0][0]]


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--board", help="out/dispatch/storyboard.json")
    ap.add_argument("--self-test", action="store_true")
    ap.add_argument("--delivery-state")
    ap.add_argument("--delivery-slug")
    ap.add_argument("--without-history", action="store_true",
                    help="check the board as if it were the first Dispatch. For CI's fixture board "
                         "only: the live ledger moves with every edition, so a fixture judged "
                         "against it turns every pull request red whenever the show drifts. The "
                         "routine's own board is always judged against the real ledger.")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    if not a.board:
        print("storyboard_check: pass --board, or --self-test", file=sys.stderr)
        return 2
    if a.without_history and a.delivery_state:
        ap.error('--without-history is for the fixture board, never a delivery board')
    if bool(a.delivery_state) != bool(a.delivery_slug):
        ap.error('delivery state and slug must be supplied together')
    try:
        board = json.loads(Path(a.board).read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as exc:
        print(f"storyboard_check: cannot read the board: {exc}", file=sys.stderr)
        return 2
    cfg = load_rule()
    history, hist_err = ([], None) if a.without_history else load_history()
    if not hist_err and a.delivery_state:
        history = delivery_history(history,a.board,a.delivery_state,a.delivery_slug)
    problems = check(board)
    if hist_err:
        problems.append(hist_err)
    problems += check_divergence(board, history, cfg)
    problems += check_beat_mix(str(board.get("beat") or ""), history, cfg)
    if problems:
        print(f"storyboard: {len(problems)} problem(s). This is the CHEAP place to fix "
              f"them.\n", file=sys.stderr)
        for x in problems:
            print(f"  - {x}", file=sys.stderr)
        return 1
    print(f"storyboard: clean, {len(board.get('scenes', []))} scenes, "
          f"{float(board.get('runtime_s', 0)):.0f}s. Now spawn storyboard-critic for taste.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:                                            # noqa: BLE001
        print(f"storyboard_check: broke: {exc}", file=sys.stderr)
        sys.exit(2)
