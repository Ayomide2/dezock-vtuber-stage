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

    # 6. WebGL context recovery guard in TurntableStage3D.ts
    ts3d = read_text("src/engine/TurntableStage3D.ts")
    for token in ("webglcontextlost", "webglcontextrestored", "this.contextLost"):
        if token not in ts3d:
            errors.append(f"TurntableStage3D.ts missing WebGL recovery guard: {token}")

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
