#!/usr/bin/env python3
"""wiring_check.py — everything that exists is reachable, and everything named exists.

WHY THIS EXISTS

The failure this whole project was set up to prevent, in the maintainer's own words at the start:
you move stuff from the old repo into the new one **and then forget to wire it up.** A file that
exists and is never invoked is worse than a missing one, because the repo looks complete and the
run silently does less than the prompt says it does.

It happened here. `.claude/agents/scorer.md` sat on disk fully written while Phase 6 of the routine
said only "then the panel" and never named the agent, so no run would ever have spawned it. Every
gate was green. The sibling repo's `port_audit` carries this check and this one did not.

FOUR THINGS, and they are two pairs pointing opposite ways.

  ORPHANS. Every agent in `.claude/agents/` must be invoked BY NAME somewhere in `prompts/`. An
  agent nothing spawns is a capability the run does not have.

  GHOSTS. Every agent named in a prompt must exist on disk. A prompt that spawns an agent which is
  not there fails at the worst possible moment, mid-run, with the work already done.

  The same pair for SCRIPTS: every script in `scripts/` must be invoked by a prompt or a workflow,
  and every script a prompt calls must exist.

A `--self-test` mention is NOT wiring. The sibling learned that one the hard way: counting CI
self-tests as invocation made the orphan check structurally incapable of failing for any gate,
because every gate is in CI by definition. Invocation means the prompt or a workflow actually RUNS
it on real inputs.

    wiring_check.py
    wiring_check.py --self-test

Exit 0 clean, 1 something is unwired, 2 the checker could not run.
"""
from __future__ import annotations

import argparse
import re
import subprocess
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parents[1]

# Scripts that are legitimately run by a person and not by a routine. Each needs a reason,
# because "it is standalone" is what an orphan says about itself.
STANDALONE = {
    "rig_landmarks.py": "Measures the painted library once (face points and body joints per piece) and writes the committed video-engine/src/stage/landmarks.json the stage places and frames every painting by. It runs by hand when the library gains a piece, never per film, and calls no paid model. Its --check runs in CI against the committed landmarks.",
    "shot_plan.py": "Library imported by lean.py plan, check --plan, time and check on every stage film (December 9th, 2026): the per-line shot plan written after the voice, its checks and its merge onto the clock. It has no CLI of its own beyond --selftest, which lean.py selftest runs in CI.",
    "quality_rules.py": "Shared Texas rule list, byte for byte the Docket's working copy (December 9th, 2026): data only, every correction the owner made as a named rule with the function that blocks it. Nothing runs it per film. The functions it names run on every real film here: video_gate.check from lean.py check, lean.py deliver and upload_post_rest.video_cleared, and director_room from lean.py cut. Its replay suite quality_rules_test.py stays in the Docket, because two of the functions it names (deck_reel.hold_for, platform_coverage.report) exist only there. scripts/film_room_test.py covers the Dispatch side in CI.",
    "beat_grid.py": "Measures a music track once and writes the committed table config/music/beats.json. It runs by hand when a track is added to config/music/tracks.json, never per film. lean.py time imports its slice_for on every real board to copy the film's beats onto it, and its --selftest runs in CI on click tracks at three tempos.",
    "music_rotation.py": "Shared Texas music rotation, byte for byte the same file as the Docket repo's. Library imported by lean.py (board check and the time step's swap) and music.py --list --date on every real film, so no two Texas posts share a track back to back (owner, December 5th, 2026). Its own CLI is for one-off posts and lean.py selftest runs its self-test in CI.",
    "lean_hooks.py": "Library imported by cloud_capture_hook and routine_continuation on every real hook call. While scripts/lean.py has a daily run armed it makes the retired lane's hooks stand down and gives the Stop hook its one rule, no film no stop. It has no CLI.",
    "selected_repair.py": "Imported by daily_production, production_quality, vo_synth_gemini and review_limit for actual adopted-source correction admission, and deliver_run for exact retained comparison/repair packaging. This helper confers no film approval and has no standalone CLI; selected_repair_test covers genuine fixture-native provenance and adversarial chain/package mutations.",
    "operation_storage.py": "Imported planning library called by bounded_capture.plan from native_headroom and capture_guard on actual canonical operator commands and boards. claude_motion_review and preship_compute also call its runtime headroom check before work. The byte-frozen preflight inspector is guarded by capture_guard at the command boundary. It has no standalone CLI. operation_storage_test covers actual checkpointed authorization, consumption and a single claim; verify_operation_storage exercises real local checkpoint/fetch/repack in CI.",
    "ci_conda_ffmpeg.py": "Library called by ci_ffmpeg --conda-lock in all three CI media provisioning steps. ci_conda_ffmpeg_test verifies complete SHA256 locks, installed closure, capability refusal and isolated tool exposure; no independent production or daily caller.",
    "motion_review_operations.py": "Dependency-free operation names imported by capture_reservation admission and claude_motion_review extraction. Reservation regressions enforce guard import isolation and v3 phone source binding.",
    "validation_findings.py": "Shared schema library imported by repair_guard, validation_check and validation_completion on real retained reviewer evidence. It has no standalone CLI. validator_capacity_test exercises structured and legacy findings, malformed rejection and exact-byte preservation.",
    "sound_motion_check.py": "Library imported by upload_post_rest on every real Texas video upload (it refuses a video that fails, owner, December 9th, 2026) and by lean.py check on every cut, which turns a failure into work orders. Its CLI is for a one-off video before it is published (prompts/social_delivery.md). Its --selftest runs in CI on synthetic films with known answers.",
    "pacing.py": "Library imported by upload_post_rest on every real upload: it reads the last 25 hours of Upload-Post history and the schedule and moves a post that would land faster than a person posts, past the rolling YouTube cap, or inside a lock refusal (owner, December 8th, 2026). It has no CLI. pacing_test replays the December 6th to 8th history in CI.",
    "pacing_test.py": "Test suite for pacing and its call in upload_post_rest, run in CI next to upload_post_rest_test. It replays the live December 6th to 8th Texas YouTube history; it has no production caller by design.",
    "upload_post_state.py": "Library imported by upload_post_rest for real cross-container social intent claims, receipt persistence and state initialization. It has no standalone CLI. The daily Claude prompt runs upload_post_state_test against real temporary bare Git remotes to verify CAS races, ambiguous outcomes, remote binding and production isolation before social delivery.",
    "cancelled_editions.py": "Explicit owner-only cancellation CLI documented in CLAUDE.md, never an automatic daily step. failed_editions calls its verification library during real pending scans and ownership acquisition. cancelled_editions_test exercises retained checkpoints, expired-lease fencing, race refusal and later-date acquisition in CI.",
    "completion_yield.py": "Native SubagentStop evidence recorder registered by bootstrap_claude_hooks; failed_editions also verifies historical original closures through this module. Its CLI closure routes remain for historical evidence, not a numeric-budget exit from current standing completion. completion_yield_test exercises the native receipt and closure validators in CI.",
    "five_round_fixture.py": "Test-only fixture imported by the review-limit logic suites (review_limit_test, autonomous_completion_test, completion_yield_test and the others that import it) so they keep exercising the historical five-round scenario after the owner lifted the live cap; it has no caller outside tests and no CLI.",
    "review_recovery_packet.py": "Library called by claude_runtime when building and admitting the third code review, and by combined_review before admitting its original conditional replacement. review_limit_test exercises original native handback provenance, unchanged recurrence gates and real begin-repair admission without another critic charge; this library has no standalone CLI.",
    "manual_codex_repair.py": "One explicit human-approved October21 Codex-only repair command in run_controller, with replay and reservation/worker guards. manual_codex_repair_test verifies a finite complete-path grant, original daily five limit, unchanged original charges, private authorization projection and exact checkpoint restore; no automatic daily caller.",
    "checkpoint_image_data.py": "Library called by claude_checkpoint.build_bundle through leaks on actual retained public Codex image records. The existing claude_checkpoint_test CI suite verifies original PNG compressed-pixel false positives, unchanged relocated evidence and refusal of changed bytes, credential-shaped prose, configured secrets and plain/compressed PNG metadata; this library has no standalone CLI.",
    "measured_retime.py": "Timing provenance library called by board_retime --approved-board/--approved-critique on retained approved plans and measured words/captions, then rechecked by modern_film and critic_gate. measured_retime_test reproduces the original 22-shot plan and rejects changed views, bindings, fractions, inserted shots and invalid acoustic timing; this library has no standalone CLI.",
    "archive_source_identity.py": "Library called by production_quality.changed_runs around the complete publication gate. It admits only byte-identical published evidence and an append-only shipment closure, binding the original capture and inspector sources; archive_source_identity_test exercises real Git provenance and tampering rejection.",
    "completion_progress.py": "Controller library invoked on real plans by completion-capacity, repair_guard.plan_problems and production_lifecycle.authorize_repair; its tests prove a real capacity refusal before ledger mutation, complete renderer retirement, stale proof rejection and historical compatibility.",
    "review_limit.py": "Cumulative review planning library invoked before reservations and repair capacity. Tests preserve original counts, require complete remaining-path funding, protect measured phone review, replay historical ceilings and allow only audited mandatory allocations under the dated standing policy.",
    "native_task_wait.py": "Lifecycle library invoked by the actual armed Stop hook on the host task registry. Tests bind the real runtime.plan dispatch description to an owned reservation, reject unpaid or foreign tasks, preserve unfinished controller bytes and resume the ordinary guard after completion; no tool permissions or shipment gate are changed.",
    "claude_session_start.py": "Invoked only by the actual SessionStart startup/resume hook installed before launch by bootstrap_claude_hooks --prelaunch-router. It refreshes the clean owned tools cache from its fixed origin main, preserves production and permission settings, and records actual source digests. claude_session_start_test reproduces stale cached source with real Git clones and rejects dirty, foreign, symlinked, nested and incomplete caches. The saved setup revision forces initial cache rebuild; subsequent scheduled starts must prove native hook execution.",
    "image_read_receipt.py": "Invoked by the actual PostToolUse Read hook registered before launch by bootstrap_claude_hooks. image_read_receipt_test verifies source and returned-byte metadata, immutable event evidence, privacy and scope boundaries, and a separate genuine failure without claiming model visibility or a creative grade.",
    "completion_forecast.py": "Evidence library and recovery CLI used by production-budget, completion-capacity and immutable replay. Its real controller tests cover an omitted complete capture forecast, one separate deficit reconciliation and future refusal before an underfunded source repair.",
    "independent_packet_compaction.py": "Library called by independent_review.bounded_packet on actual provider input before deterministic receipt preparation and paid transport. Its CI test verifies complete treatment reconstruction, active source preservation, idempotence, historical compatibility and the unchanged size refusal.",
    "review_board_projection.py": "Library called by audiovisual_review.source_context and independent_packet_compaction.compact before paid provider transport, and by daily_production/claude_runtime packet creation and both native runtime plans. review_board_projection_test verifies genuine retained proof, exact current content, bound native reading files, unchanged report identity and refusal of changed views; this library has no standalone CLI.",
    "capture_reservation.py": "Library called by capture_guard authorize --prepare and run_controller reserve on actual prepaid operators. capture_reservation_test exercises real authorization/hook consumption, one charge, duplicate refusal and operator/input/ledger tampering rejection.",
    "cloud_capture_hook.py": "Invoked by the native PreToolUse Bash hook registered before launch by bootstrap_claude_hooks --prelaunch-router in claude_environment_setup.sh. It consumes the actual host tool payload on stdin, never a prompt-generated event. cloud_capture_hook_test verifies restored checkout selection and exact authorization consumption.",
    "capture_completion_budget.py": "Evidence library called by production-budget, completion-capacity and frozen envelope replay. Its CI test exercises the real controller CLI, consumed hook/entry capture, exact complete-path deficits, immutable earlier grants and shipment replay.",
    "capture_retry_capacity.py": "Evidence library called by completion-capacity and frozen envelope replay; its CI test exercises the actual helper and controller CLI against spent capture, duplicate, mutation, complete-path and shipment refusals.",
    "motion_capture_retry.py": "Evidence library called by capture_retry_capacity.py --retained-output, completion-capacity and frozen grant replay on the actual consumed native decoder. motion_capture_retry_test exercises the real budget CLI, grant admission, complete-path protection, duplicate and mutation refusal and existing checkpoint projection/restore.",
    "modern_film_proof.py": "Owner-requested engineering-only two-treatment fixture using the immutable October 7th account; reference_only blocks shipment. Never a daily production factory.",
    "art_direction.py": "Library called by creative_production before voice/preview and by daily_production compact reading transport; art_direction_test mutates executable scene, source and timing bindings.",
    "art_direction_test.py": "Loaded by existing CI daily_production_test; tests dated legacy compatibility, real renderer consumers, invalid profiles and cumulative lab capacity.",
    "cinematic_learning_test.py": "Loaded by existing CI daily_production_test; tests five-edition accounting, unfinished costs, exact failure retention and distinct-edition weekly cadence.",
    "alignment_reconciliation.py": "Evidence library imported by vo_align for current acoustic validation and by deliver_run for exact supporting-byte packaging; it is not a standalone command.",
    "alignment_reconciliation_test.py": "Loaded and executed by vo_align --self-test in the existing CI voice-alignment entry point; tests evidence substitution, PCM edits, placement and portable packaging.",
    "creative_release_test.py": "Loaded by the existing CI production_quality_test entry point; directly exercises bounded routing, retained integrity, tampering and exact rejected evidence packaging.",
    "creative_production_test.py": "The existing CI daily_production_test entry point loads this test suite; it also runs directly for focused creative-production repairs.",
    "creative_production.py": "Dated library invoked by selection, storyboard, voice, cinema proof, mix and publication; creative_production_test mutates those production contracts.",
    "action_admission.py": "Library called by daily_production candidate, board and pre-voice admission; action_admission_test exercises source, module, actual renderer and stale review rejection.",
    "production_lifecycle.py": "Library called by run_controller checkpoint/begin-repair/authorize-repair/pending and run_discipline; production_lifecycle_test exercises those paths.",
    "autonomous_completion.py": "Library called by run_controller init and completion-capacity, repair_guard envelope replay and production_lifecycle allowance validation; autonomous_completion_test exercises exact mandatory grants, retained evidence and tampering rejection.",
    "shipment_check.py": "Library called by run_controller finish --result shipped; production_lifecycle_test tests remote and media failures through that closure path.",
    "quality_contract.py": "Library called by critic_gate on production boards and phone reviews, and audiovisual_review on exact-film provider requests; quality_recovery_test exercises missing and stale evidence.",
    "cinema_provenance.py": "Library called by production_quality on current production and archived proof; cinema_cache_test verifies cross-host acceptance and changed content, audio and provenance rejection.",
    "cinema_cache.py": "Dependency library called by cinema_proof and production_quality; cinema_cache_test mutates actual dependency keys and reservation behavior.",
    "master_audio.py": "Library called by mix.py; production_quality_test exercises real mastering and encoded audio.",
    "wiring_check.py": "this file, run by CI and by hand",
    # A DIAGNOSTIC, not a run step. It measures what render concurrency this container is
    # fastest at, which changes when the container changes and not between runs. Wiring it
    # into the routine would spend four minutes of every run re-deriving a constant, which
    # is the opposite of what it exists for. Its answer lives in prompts/dispatch_routine.md
    # and in out/dispatch/render_bench.json.
    "render_bench.py": "a container-level benchmark, run when the machine changes",
    # Historical only. Project-original synthesis is now an explicitly unshippable fallback;
    # source_music.py obtains real, named-artist recordings for every daily run.
    "score.py": "historical generator for an explicitly disabled and unshippable old score",
}


def prompt_paths(repo=None) -> list[Path]:
    """Follow only reachable active phase instructions; historical copies cannot wire a gate."""
    repo = repo or REPO
    root = (repo / "prompts").resolve()
    pending = list(root.glob("*.md"))
    found = set()
    while pending:
        path = pending.pop().resolve()
        if path in found:
            continue
        if not path.is_relative_to(root) or not path.is_file():
            raise ValueError("missing or out-of-scope routine phase: " + str(path))
        found.add(path)
        for relative in re.findall(r"prompts/[A-Za-z0-9_./-]+\.md", path.read_text(encoding="utf-8")):
            pending.append(repo / relative)
    return sorted(found)


def prompt_text() -> str:
    return "\n".join(p.read_text(encoding="utf-8") for p in prompt_paths())


def workflow_text() -> str:
    d = REPO / ".github" / "workflows"
    return "\n".join(p.read_text(encoding="utf-8") for p in sorted(d.glob("*.yml"))) if d.exists() else ""


def command_lines(text: str, path: str) -> list[str]:
    """Every command in `text` that runs this file, with line continuations JOINED.

    `path` is repo-relative and INCLUDES its directory (`scripts/foo.py`,
    `tests/foo.mjs`). It used to be a bare filename with `scripts/` prepended here,
    which quietly meant this file could only ever see the Python gates.

    The first version inspected `([^\\n]*)` — the rest of ONE line — so a command written as

        python3 scripts/mix.py \\
            --self-test

    read as a bare invocation with no --self-test on it. A backslash continuation is one
    command and has to be read as one.
    """
    joined = re.sub(r"\\\s*\n\s*", " ", text)
    out = []
    for m in re.finditer(rf"[^\n]*{re.escape(path)}([^\n]*)", joined):
        out.append(m.group(0).strip())
    return out


def invokes(text: str, path: str) -> bool:
    """A real invocation, NOT a --self-test mention.

    `python3 scripts/foo.py --self-test` proves the checker works. It does not prove anything
    runs it on the product. Counting it as wiring is how an orphan check stops being able to fail.
    """
    return any("--self-test" not in c for c in command_lines(text, path))


def usage_exit(script: str) -> bool:
    """Does running this script with NO arguments exit 2 on a usage message?

    THE EVIDENCE, NOT THE CLAIM. `invokes()` proves a prompt mentions the path. It cannot
    prove the command can do anything, and the difference is not academic: Phase 6 invoked
    `python3 scripts/ship_gate.py` and `python3 scripts/flow_check.py` bare, both exit 2 on
    their usage line, and every rubric hard fail plus the panel score had therefore NEVER
    been evaluated on a real run while this file reported "fully wired".

    So a bare invocation is only wiring for a script that can actually RUN bare. That is a
    fact about the script, so it is measured by running it rather than inferred.
    """
    try:
        r = subprocess.run([sys.executable, str(REPO / "scripts" / script)],
                           capture_output=True, timeout=60, cwd=REPO)
        return r.returncode == 2
    except (OSError, subprocess.SubprocessError):
        return False


def check() -> list[str]:
    p: list[str] = []
    prompts = prompt_text()
    flows = workflow_text()

    # ---- agents
    agent_dir = REPO / ".claude" / "agents"
    on_disk = {f.stem for f in agent_dir.glob("*.md")} if agent_dir.exists() else set()
    for a in sorted(on_disk):
        # SPAWNED, not merely NAMED. The first version accepted a backticked name anywhere
        # in any prompt, so an agent listed in an inventory table counted as wired and the
        # very fault this file was written for would have gone green if the prompt had only
        # mentioned `scorer` in a table.
        if not re.search(rf"[Ss]pawn[^.\n]*`{re.escape(a)}`", prompts):
            p.append(f"ORPHAN AGENT: .claude/agents/{a}.md exists and no prompt spawns it by name. "
                     f"An agent nothing invokes is a capability the run does not have. This is the "
                     f"exact fault that left `scorer` unwired while every gate stayed green.")
    for named in sorted(set(re.findall(r"`([a-z][a-z0-9-]{3,})`", prompts))):
        # only treat it as an agent reference if a prompt says it is spawned
        # `general-purpose` is the host's built-in agent type, so it needs no file here.
        if (re.search(rf"[Ss]pawn[^.\n]*`{re.escape(named)}`", prompts) and named not in on_disk
                and named != "general-purpose"):
            p.append(f"GHOST AGENT: a prompt spawns `{named}` and .claude/agents/{named}.md does "
                     f"not exist. That fails mid-run, with the work already done.")

    # ---- scripts
    for f in sorted((REPO / "scripts").glob("*.py")):
        if f.name in STANDALONE:
            continue
        if not (invokes(prompts, f"scripts/{f.name}") or invokes(flows, f"scripts/{f.name}")):
            p.append(f"ORPHAN SCRIPT: scripts/{f.name} is never run on real inputs by a prompt or "
                     f"a workflow. A --self-test in CI proves the checker works and proves nothing "
                     f"runs it on the product. Wire it, or list it in STANDALONE with a reason.")
            continue
        # A MENTION IS NOT AN INVOCATION EITHER. If a prompt runs it bare and it exits 2
        # on a usage message, that gate has never seen the product.
        bare = [c for c in command_lines(prompts, f"scripts/{f.name}")
                if re.search(rf"scripts/{re.escape(f.name)}\s*$", c)]
        if bare and usage_exit(f.name):
            p.append(
                f"UNARGUED GATE: a prompt runs `{bare[0]}` with no arguments and "
                f"scripts/{f.name} exits 2 on its usage message, so it never evaluates anything. "
                f"It looks wired, it is in CI, and it has never seen the product. Pass it the "
                f"inputs it needs.")
    for name in sorted(set(re.findall(r"scripts/([a-z_]+\.py)", prompts))):
        if not (REPO / "scripts" / name).exists():
            p.append(f"GHOST SCRIPT: a prompt calls scripts/{name} and it does not exist.")

    # ---- node tests
    # The Python gates were the only thing this checked, and the engine's tests are
    # node. A test suite nobody runs is the same orphan as a script nobody runs, and
    # it is a WORSE one to leave uncovered, because a test file reads as proof that
    # the thing it names is checked. `invokes` applies here for the same reason it
    # does above: a workflow that runs only `--self-test` has proved the checker
    # works on planted inputs and has never looked at the engine.
    tests = REPO / "video-engine" / "tests"
    for f in sorted(tests.glob("*.mjs")) if tests.exists() else []:
        rel = f"tests/{f.name}"
        if not (invokes(flows, rel) or invokes(prompts, rel)):
            p.append(f"ORPHAN TEST: video-engine/{rel} is never run on the engine by a workflow "
                     f"or a prompt. A test file nobody runs reads as coverage and is not.")
    for name in sorted(set(re.findall(r"tests/([a-z_]+\.mjs)", flows + prompts))):
        if tests.exists() and not (tests / name).exists():
            p.append(f"GHOST TEST: something runs video-engine/tests/{name} and it does not exist.")
    return p


def self_test() -> int:
    failures = 0

    def ok(label, cond, extra=""):
        nonlocal failures
        print(f"  {'ok  ' if cond else 'FAIL'}  {label}{'' if cond else '  ' + extra}")
        if not cond:
            failures += 1

    # THE LESSON THE SIBLING PAID FOR.
    ok("a --self-test mention is NOT wiring",
       not invokes("python3 scripts/foo.py --self-test", "scripts/foo.py"))
    ok("...but a real invocation is",
       invokes("python3 scripts/foo.py --board out/x.json", "scripts/foo.py"))
    ok("...and a file that has BOTH counts as wired",
       invokes("python3 scripts/foo.py --self-test\npython3 scripts/foo.py --board x",
               "scripts/foo.py"))
    ok("a bare invocation with no arguments counts",
       invokes("python3 scripts/foo.py\n", "scripts/foo.py"))
    ok("a different script's name does not satisfy it",
       not invokes("python3 scripts/foobar.py --board x", "scripts/foo.py"))

    # THE NODE TESTS. `command_lines` prepended "scripts/" to a bare filename, so
    # before this the checker could not see a path outside that one directory even
    # if asked. A checker that is structurally unable to look at half the repo
    # reports the same clean line as one that looked.
    ok("a node test run on the engine counts as wired",
       invokes("node tests/paint_ids.mjs\n", "tests/paint_ids.mjs"))
    ok("...and running only its self-test does NOT",
       not invokes("node tests/paint_ids.mjs --self-test\n", "tests/paint_ids.mjs"))
    ok("...and a different test's name does not satisfy it",
       not invokes("node tests/other.mjs\n", "tests/paint_ids.mjs"))

    real = check()
    ok("the repo itself is fully wired", not real, "\n      " + "\n      ".join(real))

    if failures:
        print(f"\nwiring_check self-test: {failures} FAILED", file=sys.stderr)
        return 1
    print("\nwiring_check self-test: all passed")
    return 0


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.split("\n")[0])
    ap.add_argument("--self-test", action="store_true")
    a = ap.parse_args()
    if a.self_test:
        return self_test()
    try:
        problems = check()
    except OSError as exc:
        print(f"wiring_check: cannot run: {exc}", file=sys.stderr)
        return 2
    if problems:
        print(f"wiring: {len(problems)} problem(s)\n", file=sys.stderr)
        for x in problems:
            print(f"  - {x}", file=sys.stderr)
        return 1
    print("wiring: clean. Every agent and script is invoked, and everything invoked exists.")
    return 0


if __name__ == "__main__":
    try:
        sys.exit(main())
    except Exception as exc:                                            # noqa: BLE001
        print(f"wiring_check: broke: {exc}", file=sys.stderr)
        sys.exit(2)
