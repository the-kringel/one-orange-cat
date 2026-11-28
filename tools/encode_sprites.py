#!/usr/bin/env python3
"""Pack the rendered sheets (art/sheets/*.webp) into the mod's sprite module.

For each of the 19 states this writes one self-animating SVG: the state's loop
frames as pixel runs (one stroked path per colour per frame), shown one after
another by a CSS animation, so the desktop app animates the cat on its own with
no timer in the mod. Each SVG stays well under the 131,072-character limit of
an `Svg` element and the 100,000-character limit of a `Client`'s props.

For the terminal it also writes one still pose per state as half-block cells
(the `Raster` element's base64 `[codePoint, fg, bg]` u32 triplets).

Usage:
  python3 tools/encode_sprites.py            # writes hooks/sprites.ts + hooks/sprites/*.ts
  python3 tools/encode_sprites.py --report   # sizes only

Needs Pillow + numpy (authoring only; nothing here ships at runtime).
"""

from __future__ import annotations

import argparse
import base64
import json
import struct
import sys
from pathlib import Path
from typing import Dict, List, Tuple

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
SHEETS = ROOT / "art" / "sheets"
OUT = ROOT / "hooks" / "sprites.ts"

STATES = [
    "idle", "listening", "thinking", "typing", "working", "exploring", "running",
    "delegating", "asking", "watching", "done", "happy", "dance", "sad", "angry",
    "error", "canceled", "tired", "closed",
]

SCALE = 2            # 150x120 sheet frames -> 75x60 sprite pixels
MAX_FRAMES = 18      # loop frames per state after subsampling
COLOURS = 40         # shared palette per state
SVG_LIMIT = 100_000  # stay under a Client's props budget (and Svg's 131,072)
TERM_COLS = 30       # terminal still: 30 columns x 12 rows of half blocks
TERM_ROWS = 12
DEFAULT_COLOR = 0x01000000


def load(name: str) -> Tuple[dict, List[Image.Image]]:
    meta = json.loads((SHEETS / f"{name}.json").read_text())
    sheet = Image.open(SHEETS / f"{name}.webp").convert("RGBA")
    w, h, cols = meta["w"], meta["h"], meta["cols"]
    frames = []
    for k in range(len(meta["durations"])):
        x, y = (k % cols) * w, (k // cols) * h
        frames.append(sheet.crop((x, y, x + w, y + h)))
    return meta, frames


def downscale(img: Image.Image, size: Tuple[int, int]) -> np.ndarray:
    """Area-average in premultiplied alpha, then a hard alpha cut (pixel art)."""
    small = img.convert("RGBa").resize(size, Image.BOX).convert("RGBA")
    a = np.asarray(small).copy()
    a[..., 3] = np.where(a[..., 3] >= 100, 255, 0)
    return a


def quantize(frames: List[np.ndarray], n: int) -> Tuple[List[np.ndarray], List[str]]:
    h, w = frames[0].shape[:2]
    strip = np.concatenate(frames, axis=0)
    solid = strip[..., 3] > 0
    q = Image.fromarray(np.ascontiguousarray(strip[..., :3])).quantize(
        n, method=Image.Quantize.MEDIANCUT, dither=Image.Dither.NONE)
    idx = np.asarray(q).astype(np.int16)
    idx[~solid] = -1
    pal = q.getpalette()[: 3 * n]
    hexes = ["#%02x%02x%02x" % tuple(pal[3 * i: 3 * i + 3]) for i in range(n)]
    return [idx[i * h:(i + 1) * h] for i in range(len(frames))], hexes


def frame_paths(idx: np.ndarray, hexes: List[str]) -> str:
    h, w = idx.shape
    runs: Dict[int, List[Tuple[int, int, int]]] = {}
    for y in range(h):
        row = idx[y]
        x = 0
        while x < w:
            c = int(row[x])
            if c < 0:
                x += 1
                continue
            x0 = x
            while x < w and row[x] == c:
                x += 1
            runs.setdefault(c, []).append((x0, y, x - x0))
    out = []
    for c in sorted(runs):
        d = []
        px = py = None
        for x0, y, ln in runs[c]:
            if px is None:
                d.append(f"M{x0} {y}.5h{ln}")
            else:
                d.append(f"m{x0 - px} {y - py}h{ln}")
            px, py = x0 + ln, y
        out.append(f'<path stroke="{hexes[c]}" d="{"".join(d)}"/>')
    return "".join(out)


def build_svg(name: str) -> Tuple[str, int, int]:
    meta, frames = load(name)
    lo, hi = meta["loop"]
    loop = frames[lo:hi + 1]
    step = max(1, -(-len(loop) // MAX_FRAMES))
    ms = meta["durations"][lo]
    while True:
        picked = loop[::step]
        w, h = meta["w"] // SCALE, meta["h"] // SCALE
        small = [downscale(f, (w, h)) for f in picked]
        idxs, hexes = quantize(small, COLOURS)
        n = len(idxs)
        dt = ms * step
        total = dt * n
        head = (
            f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" '
            f'width="{w * SCALE}" height="{h * SCALE}" shape-rendering="crispEdges">'
            "<style>path{fill:none}"
        )
        if n > 1:
            pct = 100.0 / n
            head += (
                f"g{{visibility:hidden;animation:f {total}ms linear infinite}}"
                f"@keyframes f{{0%{{visibility:visible}}{pct:.3f}%,100%{{visibility:hidden}}}}"
                "@media (prefers-reduced-motion:reduce){g{animation:none}g:first-of-type{visibility:visible}}"
            )
        head += "</style>"
        body = []
        for k, idx in enumerate(idxs):
            delay = f' style="animation-delay:{k * dt}ms"' if n > 1 and k else ""
            body.append(f"<g{delay}>{frame_paths(idx, hexes)}</g>")
        svg = head + "".join(body) + "</svg>"
        if len(svg) <= SVG_LIMIT or step >= 6:
            return svg, n, dt
        step += 1


def term_cells(name: str) -> str:
    """A still pose (mid-loop frame) as half-block Raster cells."""
    meta, frames = load(name)
    lo, hi = meta["loop"]
    fr = frames[(lo + hi) // 2]
    # crop to the sprite's 150x120 frame, then to TERM_COLS x (2 * TERM_ROWS) pixels
    px = downscale(fr, (TERM_COLS, TERM_ROWS * 2))
    words: List[int] = []
    for r in range(TERM_ROWS):
        for c in range(TERM_COLS):
            top, bot = px[2 * r, c], px[2 * r + 1, c]
            t_on, b_on = top[3] > 0, bot[3] > 0
            rgb = lambda p: (int(p[0]) << 16) | (int(p[1]) << 8) | int(p[2])
            if t_on and b_on:
                words += [0x2580, rgb(top), rgb(bot)]        # upper half block
            elif t_on:
                words += [0x2580, rgb(top), DEFAULT_COLOR]
            elif b_on:
                words += [0x2584, rgb(bot), DEFAULT_COLOR]   # lower half block
            else:
                words += [0x20, DEFAULT_COLOR, DEFAULT_COLOR]
    return base64.b64encode(struct.pack(f"<{len(words)}I", *words)).decode("ascii")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--report", action="store_true", help="print sizes, write nothing")
    ap.add_argument("--out", type=Path, default=OUT)
    args = ap.parse_args(argv)

    svgs: Dict[str, str] = {}
    cells: Dict[str, str] = {}
    for name in STATES:
        svg, n, dt = build_svg(name)
        svgs[name] = svg
        cells[name] = term_cells(name)
        print(f"{name:11s} {n:2d} frames @ {dt:3d} ms  svg {len(svg):6d} chars")
    if args.report:
        return 0

    # One file per state: a module file must stay under 1 MiB.
    out_dir = args.out.parent / "sprites"
    out_dir.mkdir(parents=True, exist_ok=True)
    for old in out_dir.glob("*.ts"):
        old.unlink()
    head = "// Generated by tools/encode_sprites.py from art/sheets. Do not edit by hand.\n"
    for n in STATES:
        body = (
            head
            + f"export const svg = {json.dumps(svgs[n])}\n"
            + f"export const cells = {json.dumps(cells[n])}\n"
        )
        (out_dir / f"{n}.ts").write_text(body, encoding="utf-8")
    lines = [head.rstrip(), "import type { CatState } from './states'"]
    lines += [f"import * as {n} from './sprites/{n}'" for n in STATES]
    lines += [
        "",
        "/** One self-animating SVG per state (75x60 sprite pixels, drawn at 150x120). */",
        "export const SPRITE_SVG: Record<CatState, string> = {",
    ]
    lines += [f"  {n}: {n}.svg," for n in STATES]
    lines += [
        "}",
        "",
        f"/** One still pose per state for the terminal: {TERM_COLS}x{TERM_ROWS} half-block Raster cells. */",
        f"export const TERM_COLUMNS = {TERM_COLS}",
        f"export const TERM_ROWS = {TERM_ROWS}",
        "export const TERM_CELLS: Record<CatState, string> = {",
    ]
    lines += [f"  {n}: {n}.cells," for n in STATES]
    lines += ["}", ""]
    args.out.write_text("\n".join(lines), encoding="utf-8")
    total = sum(f.stat().st_size for f in out_dir.glob("*.ts"))
    print(f"wrote {args.out.relative_to(ROOT)} + hooks/sprites/*.ts ({total // 1024} KB)")
    return 0


if __name__ == "__main__":
    sys.exit(main())
