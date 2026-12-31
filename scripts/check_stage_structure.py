#!/usr/bin/env python3
"""Structural, sprite-pack, static-mask, cadence, z-index & agent-routing invariant checker."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent


def read_text(rel: str) -> str:
    return (ROOT / rel).read_text(encoding="utf-8")


def main() -> int:
    errors: list[str] = []

    # 1. Required routing & graph files
    required_files = [
        "AGENTS.md",
        "CLAUDE.md",
        "STAGE_ARCHITECTURE.md",
        "STAGE_STRUCTURE_GRAPH.json",
        ".agents/rules/architecture-routing.md",
    ]
    for rel in required_files:
        if not (ROOT / rel).is_file():
            errors.append(f"Missing required routing/graph file: {rel}")

    # 2. Validate STAGE_STRUCTURE_GRAPH.json references
    graph_path = ROOT / "STAGE_STRUCTURE_GRAPH.json"
    graph = {}
    if graph_path.is_file():
        try:
            graph = json.loads(graph_path.read_text(encoding="utf-8"))
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in STAGE_STRUCTURE_GRAPH.json: {exc}")
        else:
            for item in graph.get("components", []) + graph.get("engines", []):
                if not (ROOT / item).is_file():
                    errors.append(f"Graph references missing file: {item}")
            for route in graph.get("routes", []):
                comp = route.get("component")
                if comp and not (ROOT / comp).is_file():
                    errors.append(f"Graph route references missing component: {comp}")
            for rel in graph.get("routingFiles", []):
                if not (ROOT / rel).is_file():
                    errors.append(f"Graph routingFiles missing: {rel}")

    # 3. Validate all SPIDERVERSE_FRAME_URLS assets exist & never reference unmasked frames
    sp_src = read_text("src/engine/spiderversePack.ts")
    pack_base = "/assets/packs/team_blue_kitsune_dj_spiderverse"
    mina_base = "/assets/packs/kitsune_mina_genre"
    urls = re.findall(r"\$\{(PACK_BASE|MINA_GENRE_BASE)\}/([^`'\"]+)", sp_src)
    if len(urls) < 45:
        errors.append(f"Expected >= 45 Kitsune sprite URLs in spiderversePack.ts, found {len(urls)}")
    for var, sub in urls:
        base = pack_base if var == "PACK_BASE" else mina_base
        disk = ROOT / "public" / base.lstrip("/") / sub
        if not disk.is_file():
            errors.append(f"Missing sprite file referenced by spiderversePack.ts: {base}/{sub}")
    if "team_blue_girl_spiderverse" in sp_src:
        errors.append("spiderversePack.ts must NOT reference legacy unmasked team_blue_girl_spiderverse assets")

    # 4. Static-mask & smooth cadence checks in genreActions.ts
    ga_src = read_text("src/engine/genreActions.ts")
    if "Math.max(1, step.beats)" in ga_src or "Math.max(1, s.beats)" in ga_src:
        errors.append("genreActions.ts clamps steps to >= 1 beat (causes choppy ~1 fps playback)")
    if re.search(r"frameKey:\s*'idle_blink'", ga_src):
        errors.append("genreActions.ts must NOT use idle_blink (static porcelain mask rule)")
    beats = [float(b) for b in re.findall(r"beats:\s*([0-9.]+)", ga_src)]
    if not beats or max(beats) > 1.0:
        errors.append(f"genreActions.ts has slow step duration(s) > 1.0 beat: max={max(beats) if beats else 'none'}")

    # 5. Deterministic z-index stacking in stage.css
    css = read_text("src/styles/stage.css")
    expected_z = {
        ".concert-backdrop-wrap": 0,
        ".vt-layer": 1,
        ".stage-canvas": 2,
        ".concert-foreground": 3,
        ".spiderverse-halftone": 4,
        ".hud": 10,
        ".audio-gate": 20,
        ".shatter-root": 40,
    }
    for selector, z_val in expected_z.items():
        pattern = re.escape(selector) + r"\s*\{[^}]*z-index:\s*" + str(z_val) + r"\s*;"
        if not re.search(pattern, css, re.DOTALL):
            errors.append(f"stage.css missing expected z-index: {z_val} for {selector}")

    # 6. WebGL context recovery guard & ConcertStageSet3D mount in TurntableStage3D.ts
    ts3d = read_text("src/engine/TurntableStage3D.ts")
    for token in ("webglcontextlost", "webglcontextrestored", "this.contextLost", "ConcertStageSet3D"):
        if token not in ts3d:
            errors.append(f"TurntableStage3D.ts missing required guard/mount: {token}")

    # 7. Modular ConcertStageSet3D.ts guard
    cs_path = ROOT / "src/engine/ConcertStageSet3D.ts"
    if not cs_path.is_file():
        errors.append("Missing src/engine/ConcertStageSet3D.ts")
    else:
        cs_src = cs_path.read_text(encoding="utf-8")
        for token in ("class ConcertStageSet3D", "loadExternalStageGlb", "dispose("):
            if token not in cs_src:
                errors.append(f"ConcertStageSet3D.ts missing required symbol: {token}")

    # 8. Action <-> Turntable Control Event contract guards
    canonical_scenes = [
        "hiphop_bounce_scene_1",
        "hiphop_scratch_scene_2",
        "rnb_groove_scene_1",
        "afro_amapiano_scene_1",
        "house_groove_scene_1",
        "edm_peak_drop_scene_1",
    ]
    for scene_id in canonical_scenes:
        if scene_id not in ga_src:
            errors.append(f"genreActions.ts missing canonical MINA scene ID: {scene_id}")
    step_lines = re.findall(r"\{\s*frameKey:\s*'[^']+'[^}]*\}", ga_src)
    missing_event_steps = [s for s in step_lines if "turntableEvent:" not in s]
    if missing_event_steps:
        errors.append(f"genreActions.ts has {len(missing_event_steps)} step(s) missing turntableEvent")
    if "setActionControl" not in ts3d:
        errors.append("TurntableStage3D.ts missing setActionControl() method")
    dj_src = read_text("src/components/DjVtuberLayer.tsx")
    if "setActionControl" not in dj_src:
        errors.append("DjVtuberLayer.tsx must invoke setActionControl() on active turntableEvent changes")
    graph_scenes = graph.get("minaSceneSequences", [])
    if len(graph_scenes) != 6:
        errors.append(f"STAGE_STRUCTURE_GRAPH.json minaSceneSequences must list 6 canonical scenes, found {len(graph_scenes)}")
    graph_events = graph.get("turntableControlEvents", [])
    if len(graph_events) < 11:
        errors.append(f"STAGE_STRUCTURE_GRAPH.json turntableControlEvents must list >= 11 events, found {len(graph_events)}")

    result = {
        "routing_files_checked": len(required_files),
        "sprites_verified": len(urls),
        "genre_steps_checked": len(beats),
        "max_step_beats": max(beats) if beats else None,
        "z_index_layers_checked": len(expected_z),
        "errors": errors,
    }
    print(json.dumps(result, indent=2))
    if errors:
        print("\nSTAGE STRUCTURE CHECK FAILED.", file=sys.stderr)
        return 1
    print("\nALL STAGE STRUCTURE, MASK, CADENCE & Z-INDEX INVARIANT CHECKS PASSED.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
