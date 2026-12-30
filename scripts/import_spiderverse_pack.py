#!/usr/bin/env python3
"""
Import, chroma-key (#00FF00), despill, slice, and scale-normalize a
Spider-Verse 2.5D VTuber animation pack into dezock-vtuber-stage.

Usage:
  python3 scripts/import_spiderverse_pack.py \
      /tmp/spiderverse_pack_in/extracted \
      public/assets/packs/team_blue_girl_spiderverse \
      --install-venues public/assets/venues \
      --qc-out /tmp/spiderverse_pack_in/keyed_qc.png
"""
from __future__ import annotations

import argparse
import json
import pathlib
import shutil
import subprocess
import sys
import tempfile
from PIL import Image, ImageDraw

CANVAS_SIZE = 768
ALPHA_THRESH = 28

# Which frame index in each sheet represents the upright neutral height reference
SHEET_REF_FRAME = {
    "cycle_a_pocket": 0,
    "cycle_b_sway": 0,
    "cycle_c_cue": 1,
    "cycle_d_launch": 2,
}


def run_ffmpeg_key(src: pathlib.Path, dst: pathlib.Path, similarity: float = 0.28, blend: float = 0.08) -> None:
    dst.parent.mkdir(parents=True, exist_ok=True)
    # Sample top-left pixel corner to handle slight AI-generation drift off exact #00FF00
    with Image.open(src) as im:
        rgb = im.convert("RGB")
        r, g, b = rgb.getpixel((4, 4))
    key_hex = f"0x{r:02x}{g:02x}{b:02x}"
    vf = f"format=rgba,colorkey={key_hex}:{similarity:.2f}:{blend:.2f},despill=green:mix=0.55:expand=0.15"
    subprocess.run(
        ["ffmpeg", "-y", "-v", "error", "-i", str(src), "-vf", vf, str(dst)],
        check=True,
    )


def alpha_bbox(im: Image.Image, thresh: int = ALPHA_THRESH) -> tuple[int, int, int, int] | None:
    alpha = im.getchannel("A")
    mask = alpha.point(lambda a: 255 if a > thresh else 0)
    return mask.getbbox()


def find_valley_splits(proj: list[int], count: int) -> list[int]:
    """Find (count - 1) valley split indices inside a 1D alpha projection array."""
    length = len(proj)
    splits = [0]
    for k in range(1, count):
        expected = int(round(length * k / count))
        radius = max(12, int(length / (count * 5)))
        lo = max(splits[-1] + 20, expected - radius)
        hi = min(length - 20, expected + radius)
        # Prefer the minimum-alpha column/row; tie-break closest to expected
        best_i = expected
        best_score = (10**18, 10**18)
        for i in range(lo, hi + 1):
            score = (proj[i], abs(i - expected))
            if score < best_score:
                best_score = score
                best_i = i
        splits.append(best_i)
    splits.append(length)
    return splits


def slice_sheet(
    keyed_path: pathlib.Path,
    sheet_name: str,
    cols: int,
    rows: int,
    out_dir: pathlib.Path,
    target_char_h: float,
    target_bottom_y: int = CANVAS_SIZE,
) -> list[str]:
    im = Image.open(keyed_path).convert("RGBA")
    w, h = im.size
    alpha = im.getchannel("A")
    px = alpha.load()

    # 1. Row splits across full width (respecting real gap between rows)
    row_proj = [0] * h
    for y in range(h):
        cnt = 0
        for x in range(w):
            if px[x, y] > ALPHA_THRESH:
                cnt += 1
        row_proj[y] = cnt
    row_splits = find_valley_splits(row_proj, rows)

    raw_cells: list[tuple[Image.Image, tuple[int, int, int, int] | None]] = []
    for r in range(rows):
        y0, y1 = row_splits[r], row_splits[r + 1]
        # 2. Column splits per row so wide arms in one row never affect another row!
        col_proj = [0] * w
        for x in range(w):
            cnt = 0
            for y in range(y0, y1):
                if px[x, y] > ALPHA_THRESH:
                    cnt += 1
            col_proj[x] = cnt
        col_splits = find_valley_splits(col_proj, cols)
        for c in range(cols):
            x0, x1 = col_splits[c], col_splits[c + 1]
            cell = im.crop((x0, y0, x1, y1))
            bb = alpha_bbox(cell)
            raw_cells.append((cell, bb))

    # 3. Single uniform scale factor per sheet anchored to its upright reference frame
    ref_idx = SHEET_REF_FRAME.get(sheet_name, 0)
    ref_bb = raw_cells[ref_idx][1]
    if ref_bb is None:
        raise RuntimeError(f"Empty reference cell {ref_idx} in {sheet_name}")
    ref_h = ref_bb[3] - ref_bb[1]
    scale = target_char_h / max(1, ref_h)

    frame_rels: list[str] = []
    for idx, (cell, bb) in enumerate(raw_cells):
        canvas = Image.new("RGBA", (CANVAS_SIZE, CANVAS_SIZE), (0, 0, 0, 0))
        if bb is not None:
            # Trim tightly around alpha bbox (leaving 2px safety pad)
            pad = 2
            cx0 = max(0, bb[0] - pad)
            cy0 = max(0, bb[1] - pad)
            cx1 = min(cell.width, bb[2] + pad)
            cy1 = min(cell.height, bb[3] + pad)
            cropped = cell.crop((cx0, cy0, cx1, cy1))

            nw = max(1, int(round(cropped.width * scale)))
            nh = max(1, int(round(cropped.height * scale)))
            # Only downscale slightly if ultra-wide arms exceed CANVAS_SIZE
            if nw > CANVAS_SIZE - 8:
                fit = (CANVAS_SIZE - 8) / nw
                nw = int(round(nw * fit))
                nh = int(round(nh * fit))
            if nh > CANVAS_SIZE - 8:
                fit = (CANVAS_SIZE - 8) / nh
                nw = int(round(nw * fit))
                nh = int(round(nh * fit))

            resized = cropped.resize((nw, nh), Image.Resampling.LANCZOS)
            paste_x = (CANVAS_SIZE - nw) // 2
            paste_y = target_bottom_y - nh
            canvas.alpha_composite(resized, (paste_x, max(0, paste_y)))

        fname = f"{sheet_name}_{idx}.png"
        canvas.save(out_dir / fname, optimize=True)
        frame_rels.append(f"frames/{fname}")

    print(f"  sliced {sheet_name}: {len(frame_rels)} frames (ref_idx={ref_idx}, scale={scale:.3f})")
    return frame_rels


def build_qc_sheet(out_root: pathlib.Path, qc_path: pathlib.Path) -> None:
    if (out_root / "frames/cycle_a_pocket_0.png").exists():
        rows = [
            ("Key Single States", [
                ("idle_groove_1", out_root / "idle_groove_1.png"),
                ("talk_open", out_root / "talk_open.png"),
                ("vinyl_hold", out_root / "vinyl_hold.png"),
                ("shatter_boom", out_root / "shatter_boom.png"),
                ("react_whoa", out_root / "react_whoa.png"),
                ("nye_celebrate", out_root / "nye_celebrate.png"),
            ]),
            ("Cycle A — Pocket (4)", [
                (f"A{i}", out_root / f"frames/cycle_a_pocket_{i}.png") for i in range(4)
            ]),
            ("Cycle B — Sway (6)", [
                (f"B{i}", out_root / f"frames/cycle_b_sway_{i}.png") for i in range(6)
            ]),
            ("Cycle C — Cue (6)", [
                (f"C{i}", out_root / f"frames/cycle_c_cue_{i}.png") for i in range(6)
            ]),
            ("Cycle D — Launch (8)", [
                (f"D{i}", out_root / f"frames/cycle_d_launch_{i}.png") for i in range(8)
            ]),
        ]
        max_cols = 8
    else:
        state_files = sorted(p for p in out_root.glob("*.png") if p.name != "ref_sheet.png")
        per_row = 5
        rows = [
            (f"States {i + 1}–{min(i + per_row, len(state_files))}", [(p.stem, p) for p in state_files[i : i + per_row]])
            for i in range(0, len(state_files), per_row)
        ]
        max_cols = per_row
    thumb = 240
    header_h = 34
    pad = 10
    cw = max_cols * (thumb + pad) + pad
    ch = sum(header_h + thumb + pad for _ in rows) + pad
    sheet = Image.new("RGB", (cw, ch), (16, 20, 29))
    draw = ImageDraw.Draw(sheet)

    y = pad
    for title, items in rows:
        draw.text((pad + 4, y + 8), title, fill=(244, 245, 248))
        y += header_h
        for i, (label, path) in enumerate(items):
            x = pad + i * (thumb + pad)
            # subtle check box border so we see exact waist alignment & top margin
            draw.rectangle([x, y, x + thumb, y + thumb], fill=(24, 30, 44), outline=(56, 70, 96))
            if path.exists():
                with Image.open(path) as im:
                    t = im.convert("RGBA").resize((thumb, thumb), Image.Resampling.LANCZOS)
                    sheet.paste(t, (x, y), t)
            draw.text((x + 6, y + 6), label, fill=(222, 132, 53))
        y += thumb + pad

    qc_path.parent.mkdir(parents=True, exist_ok=True)
    sheet.save(qc_path, optimize=True)
    print(f"QC sheet saved: {qc_path} ({sheet.size[0]}x{sheet.size[1]})")


def main() -> int:
    ap = argparse.ArgumentParser()
    ap.add_argument("src_dir", type=pathlib.Path)
    ap.add_argument("out_dir", type=pathlib.Path)
    ap.add_argument("--manifest", type=pathlib.Path, default=None)
    ap.add_argument("--install-venues", type=pathlib.Path, default=None)
    ap.add_argument("--qc-out", type=pathlib.Path, default=None)
    ap.add_argument("--similarity", type=float, default=0.28)
    ap.add_argument("--blend", type=float, default=0.08)
    args = ap.parse_args()

    manifest_path = args.manifest if args.manifest else (args.src_dir / "pack.json")
    manifest = json.loads(manifest_path.read_text())
    args.out_dir.mkdir(parents=True, exist_ok=True)
    frames_dir = args.out_dir / "frames"
    frames_dir.mkdir(parents=True, exist_ok=True)
    venues_dir = args.out_dir / "venues"
    venues_dir.mkdir(parents=True, exist_ok=True)

    with tempfile.TemporaryDirectory(prefix="sv_key_") as td:
        tmp = pathlib.Path(td)

        # 1. Key single states and resize to canonical 768x768 (preserving pixel lock!)
        print(f"Keying {len(manifest['states'])} single states (sim={args.similarity}, blend={args.blend})...")
        for key, rel in manifest["states"].items():
            src = args.src_dir / rel
            keyed = tmp / rel
            run_ffmpeg_key(src, keyed, args.similarity, args.blend)
            with Image.open(keyed) as im:
                out_im = im.convert("RGBA").resize((CANVAS_SIZE, CANVAS_SIZE), Image.Resampling.LANCZOS)
                out_im.save(args.out_dir / rel, optimize=True)

        # Measure canonical waist-up character height from idle_groove_1.png
        with Image.open(args.out_dir / "idle_groove_1.png") as idle_im:
            idle_bb = alpha_bbox(idle_im)
            assert idle_bb is not None, "idle_groove_1.png is empty after keying!"
            target_char_h = float(idle_bb[3] - idle_bb[1])
            print(f"Canonical idle_groove_1 bbox={idle_bb} height={target_char_h:.1f}px")

        # 2. Key and smart-slice sprite sheets into normalized 768x768 frames
        sheet_frames: dict[str, list[str]] = {}
        sprite_sheets = manifest.get("spriteSheets", {})
        print(f"Keying & slicing {len(sprite_sheets)} sprite sheets...")
        for sname, sinfo in sprite_sheets.items():
            src = args.src_dir / sinfo["file"]
            keyed = tmp / f"{sname}_keyed.png"
            run_ffmpeg_key(src, keyed, args.similarity, args.blend)
            sheet_frames[sname] = slice_sheet(
                keyed_path=keyed,
                sheet_name=sname,
                cols=int(sinfo["cols"]),
                rows=int(sinfo["rows"]),
                out_dir=frames_dir,
                target_char_h=target_char_h,
                target_bottom_y=idle_bb[3],
            )

        # 3. Copy Spider-Verse venues
        for vname, vrel in manifest.get("venues", {}).items():
            vsrc = args.src_dir / vrel
            if vsrc.exists():
                shutil.copy2(vsrc, venues_dir / vsrc.name)
                if args.install_venues:
                    args.install_venues.mkdir(parents=True, exist_ok=True)
                    shutil.copy2(vsrc, args.install_venues / vsrc.name)
                print(f"  installed venue {vname}: {vsrc.name}")

        # 4. Write runtime pack.json with sliced frame lists
        runtime_manifest = dict(manifest)
        runtime_manifest["sheetFrames"] = sheet_frames
        runtime_manifest["canvasSize"] = CANVAS_SIZE
        (args.out_dir / "pack.json").write_text(json.dumps(runtime_manifest, indent=2) + "\n")
        print(f"Wrote runtime pack.json -> {args.out_dir / 'pack.json'}")

    if args.qc_out:
        build_qc_sheet(args.out_dir, args.qc_out)
    return 0


if __name__ == "__main__":
    sys.exit(main())
