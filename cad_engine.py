"""
Salma Studio — Zero-Dependency Parametric CNC CAD, Square Kufic Vector,
DFM Preflight, 2D Sheet Nester, and Multi-Layer DXF/SVG/ZIP Engine.

Pure Python 3.9+ stdlib only (math, io, re, json, zipfile, xml.etree.ElementTree).
Units: millimeters (mm), Y-up in CAD/DXF coordinates ($INSUNITS = 4).
"""
from __future__ import annotations

import datetime
import html
import io
import json
import math
import re
import xml.etree.ElementTree as ET
import zipfile
from typing import Any, Dict, List, Optional, Tuple

# ---------------------------------------------------------------------------
# Layer Specification (Exact names & AutoCAD Color Index [ACI] + SVG hex)
# ---------------------------------------------------------------------------
LAYERS: Dict[str, Dict[str, Any]] = {
    "01_POCKET_ALIGN": {
        "aci": 5,
        "color": "#2563EB",
        "label": "Align Pockets (1.0mm)",
        "depth_mm": 1.0,
    },
    "02_LED_CHANNEL": {
        "aci": 3,
        "color": "#16A34A",
        "label": "Rear COB LED Channel (10.5mm)",
        "depth_mm": 6.5,
    },
    "03_INNER_CUT": {
        "aci": 30,
        "color": "#EA580C",
        "label": "3mm Mirror Gold Acrylic Cut",
        "depth_mm": 3.2,
    },
    "04_OUTER_PROFILE": {
        "aci": 1,
        "color": "#DC2626",
        "label": "Outer Profile & Keyholes",
        "depth_mm": 18.2,
    },
    "05_GLUE_JIG": {
        "aci": 6,
        "color": "#C026D3",
        "label": "3mm MDF Glue Jig (+0.25mm)",
        "depth_mm": 3.2,
    },
    "06_FLUTE_GROOVES": {
        "aci": 2,
        "color": "#CA8A04",
        "label": "Vertical Wood Flutes",
        "depth_mm": 3.5,
    },
    "07_REG_PINS": {
        "aci": 4,
        "color": "#0891B2",
        "label": "3mm Reg Dowel Pins",
        "depth_mm": 10.0,
    },
}

TEMPLATE_DEFAULTS: Dict[str, Dict[str, Any]] = {
    "allah_muhammad_pair": {
        "name": "Allah & Muhammad Pair",
        "w_mm": 305.0,
        "h_mm": 305.0,
        "frame_border_mm": 22.0,
        "corner_radius_mm": 8.0,
        "flute_pitch_mm": 14.0,
        "panels_per_unit": 2,
    },
    "bismillah_foyer": {
        "name": "Bismillah Foyer Frame",
        "w_mm": 406.0,
        "h_mm": 203.0,
        "frame_border_mm": 20.0,
        "corner_radius_mm": 8.0,
        "flute_pitch_mm": 14.0,
        "panels_per_unit": 1,
    },
    "masyaallah_entrance": {
        "name": "MasyaAllah Entrance Plaque",
        "w_mm": 355.0,
        "h_mm": 203.0,
        "frame_border_mm": 18.0,
        "corner_radius_mm": 8.0,
        "flute_pitch_mm": 13.0,
        "panels_per_unit": 1,
    },
    "nikah_gift_stand": {
        "name": "Nikah & Eid Gift Stand",
        "w_mm": 152.0,
        "h_mm": 152.0,
        "frame_border_mm": 16.0,
        "corner_radius_mm": 6.0,
        "flute_pitch_mm": 11.0,
        "panels_per_unit": 1,
    },
    "allah_muhammad_arch": {
        "name": "Allah & Muhammad Arch Pair",
        "w_mm": 305.0,
        "h_mm": 406.0,
        "frame_border_mm": 22.0,
        "corner_radius_mm": 6.0,
        "flute_pitch_mm": 14.0,
        "panels_per_unit": 2,
    },
    "allah_muhammad_round": {
        "name": "Allah & Muhammad Round Pair",
        "w_mm": 355.0,
        "h_mm": 355.0,
        "frame_border_mm": 24.0,
        "corner_radius_mm": 0.0,
        "flute_pitch_mm": 14.0,
        "panels_per_unit": 2,
    },
    "makkah_madinah_pair": {
        "name": "Makkah & Madinah Pair",
        "w_mm": 305.0,
        "h_mm": 406.0,
        "frame_border_mm": 22.0,
        "corner_radius_mm": 8.0,
        "flute_pitch_mm": 14.0,
        "panels_per_unit": 2,
    },
    "custom_nameplate": {
        "name": "Custom Apartment Nameplate",
        "w_mm": 355.0,
        "h_mm": 203.0,
        "frame_border_mm": 18.0,
        "corner_radius_mm": 8.0,
        "flute_pitch_mm": 13.0,
        "panels_per_unit": 1,
    },
}

SHEET_SIZES: Dict[str, Tuple[float, float]] = {
    "1325": (1220.0, 2440.0),
    "6090": (600.0, 900.0),
}

# ---------------------------------------------------------------------------
# Classic Orthogonal Square Kufic Grids (Right-to-Left Arabic)
# Every stroke = 1 grid unit; every gap >= 1 grid unit; zero diagonal pinches.
# ---------------------------------------------------------------------------

# الله (Allah) — 9 cols x 9 rows
# Col 8: Alif (ا), Col 6: Lam1 (ل), Col 4: Lam2 (ل), Cols 0..2: Ha (ه)
KUFIC_ALLAH_GRID: List[str] = [
    "....#.#.#",
    "....#.#.#",
    "....#.#.#",
    "###.#.#.#",
    "#.#.#.#.#",
    "#.#.#.#.#",
    "#.#.#.#.#",
    "#.#.#.#.#",
    "#######.#",
]

# محمد (Muhammad) — 13 cols x 9 rows
# Cols 10..12: Mim1 (م), Col 8 + roof 8..12: Ha (ح), Cols 4..6: Mim2 (م), Cols 0..2: Dal (د)
KUFIC_MUHAMMAD_GRID: List[str] = [
    "........#####",
    "........#...#",
    "........#...#",
    "###.....#....",
    "..#.....#....",
    "..#.....#....",
    "..#.###.#.###",
    "..#.#.#.#.#.#",
    "#############",
]

# بسم الله — Stylized symmetrical Square Kufic horizontal calligraphic crest (19 cols x 5 rows)
KUFIC_BISMILLAH_CREST_GRID: List[str] = [
    "#.#...###.#.#...#.#",
    "#.#...#.#.#.#...#.#",
    "#.#.###.#.#.###.#.#",
    "#.#.#...#.#...#.#.#",
    "#####.#######.#####",
]

# ماشاء الله — Stylized Square Kufic entrance plaque bar motif (15 cols x 5 rows)
KUFIC_MASYAALLAH_GRID: List[str] = [
    "###.#.#.###.#.#",
    "#.#.#.#.#.#.#.#",
    "#.#.###.#.#.###",
    "#.#...#.#.#...#",
    "#######.#######",
]

# ---------------------------------------------------------------------------
# Pure-Python Geometric CNC Vector Font (A-Z, 0-9, -, ., /, &, #, space)
# 7 rows tall, variable width (2-5 cols), 100% 4-connected (zero pinch corners)
# so grid_to_closed_polylines emits watertight CCW outers & CW inner holes.
# ---------------------------------------------------------------------------
CNC_FONT_5X7: Dict[str, List[str]] = {
    "A": [".###.", "##.##", "#...#", "#####", "#...#", "#...#", "#...#"],
    "B": ["####.", "#..##", "#..##", "####.", "#..##", "#..##", "####."],
    "C": [".####", "##...", "#....", "#....", "#....", "##...", ".####"],
    "D": ["####.", "#..##", "#..##", "#..##", "#..##", "#..##", "####."],
    "E": ["#####", "#....", "#....", "####.", "#....", "#....", "#####"],
    "F": ["#####", "#....", "#....", "####.", "#....", "#....", "#...."],
    "G": [".####", "##...", "#....", "#.###", "#..##", "##.##", ".####"],
    "H": ["#...#", "#...#", "#...#", "#####", "#...#", "#...#", "#...#"],
    "I": ["###", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    "J": ["..###", "....#", "....#", "....#", "#...#", "##.##", ".###."],
    "K": ["#...#", "#..##", "#.###", "###..", "#.###", "#..##", "#...#"],
    "L": ["#....", "#....", "#....", "#....", "#....", "#....", "#####"],
    "M": ["#...#", "##.##", "#####", "#.#.#", "#...#", "#...#", "#...#"],
    "N": ["#...#", "##..#", "###.#", "#.###", "#..##", "#...#", "#...#"],
    "O": [".###.", "##.##", "#...#", "#...#", "#...#", "##.##", ".###."],
    "P": ["####.", "#..##", "#..##", "####.", "#....", "#....", "#...."],
    "Q": [".###.", "##.##", "#...#", "#...#", "#..##", "##.##", ".####"],
    "R": ["####.", "#..##", "#..##", "####.", "#.##.", "#..##", "#..##"],
    "S": [".####", "##...", "##...", ".###.", "...##", "...##", "####."],
    "T": ["#####", "..#..", "..#..", "..#..", "..#..", "..#..", "..#.."],
    "U": ["#...#", "#...#", "#...#", "#...#", "#...#", "##.##", ".###."],
    "V": ["#...#", "#...#", "#...#", "#...#", "##.##", ".###.", "..#.."],
    "W": ["#...#", "#...#", "#...#", "#.#.#", "#####", "##.##", "#...#"],
    "X": ["#...#", "##.##", ".###.", "..#..", ".###.", "##.##", "#...#"],
    "Y": ["#...#", "#...#", "##.##", ".###.", "..#..", "..#..", "..#.."],
    "Z": ["#####", "...##", "..##.", ".###.", ".##..", "##...", "#####"],
    "0": [".###.", "##.##", "#...#", "#...#", "#...#", "##.##", ".###."],
    "1": ["##.", ".#.", ".#.", ".#.", ".#.", ".#.", "###"],
    "2": ["####.", "...##", "...##", ".###.", "##...", "##...", "#####"],
    "3": ["####.", "...##", "...##", ".###.", "...##", "...##", "####."],
    "4": ["#..#.", "#..#.", "#..#.", "#####", "...#.", "...#.", "...#."],
    "5": ["#####", "#....", "####.", "...##", "...##", "...##", "####."],
    "6": [".####", "##...", "####.", "#..##", "#..##", "##.##", ".###."],
    "7": ["#####", "...##", "..##.", "..#..", "..#..", "..#..", "..#.."],
    "8": [".###.", "##.##", "##.##", ".###.", "##.##", "##.##", ".###."],
    "9": [".###.", "##.##", "##..#", ".####", "...##", "...##", "####."],
    "-": ["....", "....", "....", "####", "....", "....", "...."],
    ".": ["..", "..", "..", "..", "..", "##", "##"],
    "/": ["..##", "..##", ".##.", ".##.", "##..", "##..", "#..."],
    "&": [".###.", "##.#.", ".###.", "##...", "##.##", "##.##", ".####"],
    "#": [".#.#.", ".#.#.", "#####", ".#.#.", "#####", ".#.#.", ".#.#."],
    " ": ["..", "..", "..", "..", "..", "..", ".."],
}


def render_cnc_text_polylines(
    text: str,
    cx: float,
    cy: float,
    max_w: float,
    max_h: float,
    char_gap_cells: float = 1.2,
    allow_wrap: bool = False,
) -> Tuple[List[List[List[float]]], float]:
    """
    Render an ASCII string into real closed-loop CNC vector polylines using CNC_FONT_5X7.
    Centered on (cx, cy) inside (max_w, max_h). Returns (polylines, cell_size_mm).
    """
    cleaned_chars: List[str] = []
    for ch in str(text or "").upper():
        if ch in CNC_FONT_5X7:
            cleaned_chars.append(ch)
        elif ch in (",", "'", "`"):
            cleaned_chars.append(" ")
        elif ch in ("_", "–", "—"):
            cleaned_chars.append("-")
    norm = re.sub(r"\s+", " ", "".join(cleaned_chars)).strip()
    if not norm or max_w <= 2.0 or max_h <= 2.0:
        return [], 0.0

    def _line_width_cells(line_str: str) -> float:
        total = 0.0
        for idx, ch in enumerate(line_str):
            g = CNC_FONT_5X7.get(ch, CNC_FONT_5X7[" "])
            total += len(g[0])
            if idx < len(line_str) - 1:
                total += char_gap_cells
        return max(1.0, total)

    lines = [norm]
    if allow_wrap and len(norm) > 15 and " " in norm:
        # Try splitting near midpoint on a space if 2 lines give larger character cells
        single_cell = min(max_w / _line_width_cells(norm), max_h / 7.0)
        words = norm.split(" ")
        best_split = None
        best_max_w = 1e9
        for i in range(1, len(words)):
            l1 = " ".join(words[:i])
            l2 = " ".join(words[i:])
            mw = max(_line_width_cells(l1), _line_width_cells(l2))
            if mw < best_max_w:
                best_max_w = mw
                best_split = [l1, l2]
        if best_split:
            line_gap_cells = 2.0
            two_cell = min(max_w / best_max_w, max_h / (14.0 + line_gap_cells))
            if two_cell > single_cell * 1.05:
                lines = best_split

    line_gap_cells = 2.0
    max_line_cells = max(_line_width_cells(ln) for ln in lines)
    total_h_cells = len(lines) * 7.0 + (len(lines) - 1) * line_gap_cells
    cell = min(max_w / max_line_cells, max_h / total_h_cells)
    if cell <= 0.15:
        return [], 0.0

    block_h = total_h_cells * cell
    top_y = cy + block_h * 0.5
    all_polys: List[List[List[float]]] = []

    for l_idx, line_str in enumerate(lines):
        lw_mm = _line_width_cells(line_str) * cell
        x_cur = cx - lw_mm * 0.5
        y_base = top_y - (l_idx + 1) * (7.0 * cell) - l_idx * (line_gap_cells * cell)
        for ch in line_str:
            grid = CNC_FONT_5X7.get(ch, CNC_FONT_5X7[" "])
            gw = len(grid[0])
            if ch != " ":
                polys = grid_to_closed_polylines(grid, x_cur, y_base, cell)
                all_polys.extend(polys)
            x_cur += (gw + char_gap_cells) * cell

    return all_polys, round(cell, 3)


# ---------------------------------------------------------------------------
# Geometry Helpers
# ---------------------------------------------------------------------------

def _round_pt(x: float, y: float) -> List[float]:
    return [round(float(x), 4), round(float(y), 4)]


def polygon_signed_area(pts: List[List[float]]) -> float:
    """Shoelace signed area. Positive = CCW, Negative = CW."""
    n = len(pts)
    if n < 3:
        return 0.0
    area = 0.0
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        area += x1 * y2 - x2 * y1
    return 0.5 * area


def rounded_rect_points(
    x: float, y: float, w: float, h: float, r: float = 0.0, arc_segs: int = 8
) -> List[List[float]]:
    """Generate CCW closed polyline points for a rectangle with optional corner radius."""
    r = max(0.0, min(r, w * 0.45, h * 0.45))
    if r < 1e-4:
        return [
            _round_pt(x, y),
            _round_pt(x + w, y),
            _round_pt(x + w, y + h),
            _round_pt(x, y + h),
        ]
    pts: List[List[float]] = []
    corners = [
        (x + w - r, y + r, -math.pi / 2.0, 0.0),          # bottom-right
        (x + w - r, y + h - r, 0.0, math.pi / 2.0),       # top-right
        (x + r, y + h - r, math.pi / 2.0, math.pi),       # top-left
        (x + r, y + r, math.pi, 1.5 * math.pi),           # bottom-left
    ]
    for cx, cy, a0, a1 in corners:
        for i in range(arc_segs + 1):
            ang = a0 + (a1 - a0) * (i / arc_segs)
            pts.append(_round_pt(cx + r * math.cos(ang), cy + r * math.sin(ang)))
    return _dedupe_consecutive(pts)


def _dedupe_consecutive(pts: List[List[float]], tol: float = 1e-4) -> List[List[float]]:
    if not pts:
        return []
    out = [pts[0]]
    for p in pts[1:]:
        if abs(p[0] - out[-1][0]) > tol or abs(p[1] - out[-1][1]) > tol:
            out.append(p)
    if len(out) > 1 and abs(out[0][0] - out[-1][0]) <= tol and abs(out[0][1] - out[-1][1]) <= tol:
        out.pop()
    return out


def rub_el_hizb_star_points(cx: float, cy: float, outer_r: float) -> List[List[float]]:
    """
    Construct the exact 16-vertex outer boundary of an 8-point Rub el Hizb star
    formed by the union of two axis/45-deg overlapping squares of circumradius outer_r.
    Inner concave radius is outer_r / (1 + sqrt(2)) * sqrt(2) = outer_r * tan(pi/8) / sin(pi/8) ...
    Specifically: half-side of square s = outer_r / sqrt(2).
    Intersection of x = s and (x + y)/sqrt(2) = s lies at angle pi/8 with radius r_in = s / cos(pi/8).
    """
    s = outer_r / math.sqrt(2.0)
    r_in = s / math.cos(math.pi / 8.0)
    pts: List[List[float]] = []
    for k in range(16):
        ang = k * (math.pi / 8.0)
        rad = outer_r if (k % 2 == 0) else r_in
        pts.append(_round_pt(cx + rad * math.cos(ang), cy + rad * math.sin(ang)))
    return pts


def regular_polygon_points(
    cx: float, cy: float, r: float, sides: int, phase_rad: float = 0.0
) -> List[List[float]]:
    pts: List[List[float]] = []
    for k in range(sides):
        ang = phase_rad + (2.0 * math.pi * k) / sides
        pts.append(_round_pt(cx + r * math.cos(ang), cy + r * math.sin(ang)))
    return pts


def _arch_geom_params(
    ox: float, oy: float, w: float, h: float, pointed_ratio: float = 0.0
) -> Dict[str, Any]:
    """Compute exact springline & arc parameters for semi-circular or 2-center pointed arch."""
    cx = ox + w * 0.5
    rx = w * 0.5
    max_arch_h = h * 0.62
    if pointed_ratio > 1e-4:
        e = rx * pointed_ratio
        ra = rx + e
        arch_h = math.sqrt(max(1.0, ra * ra - e * e))
        if arch_h <= max_arch_h:
            return {
                "mode": "pointed",
                "cx": cx,
                "rx": rx,
                "e": e,
                "ra": ra,
                "arch_h": arch_h,
                "y_spring": oy + h - arch_h,
            }
    ry = min(rx, h * 0.56)
    return {
        "mode": "ellipse",
        "cx": cx,
        "rx": rx,
        "ry": ry,
        "arch_h": ry,
        "y_spring": oy + h - ry,
    }


def arch_y_at_x(
    x: float,
    ox: float,
    oy: float,
    w: float,
    h: float,
    inset: float = 0.0,
    pointed_ratio: float = 0.0,
) -> Optional[float]:
    """Return top arch Y coordinate at a given X (or None if X is outside the arch span)."""
    g = _arch_geom_params(ox, oy, w, h, pointed_ratio)
    cx = g["cx"]
    rx_i = g["rx"] - inset
    if rx_i <= 1e-4 or x < cx - rx_i - 1e-6 or x > cx + rx_i + 1e-6:
        return None
    if g["mode"] == "pointed":
        ri = g["ra"] - inset
        e = g["e"]
        if ri <= e + 1e-4:
            return g["y_spring"]
        dx = (x - (cx - e)) if x >= cx else ((cx + e) - x)
        rad2 = ri * ri - dx * dx
        return g["y_spring"] + math.sqrt(max(0.0, rad2))
    ry_i = g["ry"] - inset
    if ry_i <= 1e-4:
        return g["y_spring"]
    t = max(-1.0, min(1.0, (x - cx) / rx_i))
    return g["y_spring"] + ry_i * math.sqrt(max(0.0, 1.0 - t * t))


def arch_profile_points(
    ox: float,
    oy: float,
    w: float,
    h: float,
    inset: float = 0.0,
    bottom_r: float = 4.0,
    pointed_ratio: float = 0.0,
    arc_segs: int = 36,
) -> List[List[float]]:
    """
    Generate exact CCW closed polyline for a vertical arch (semi-circular when pointed_ratio=0,
    two-center Mihrab pointed arch when pointed_ratio>0) with uniform exact inward inset.
    """
    g = _arch_geom_params(ox, oy, w, h, pointed_ratio)
    cx = g["cx"]
    y_spring = g["y_spring"]
    x_left = ox + inset
    x_right = ox + w - inset
    y_bot = oy + inset
    if x_right - x_left < 2.0 or y_spring < y_bot + 1.0:
        return rounded_rect_points(x_left, y_bot, max(2.0, x_right - x_left), max(2.0, h - 2 * inset), 0.0)

    br = max(0.0, min(bottom_r, (x_right - x_left) * 0.25, (y_spring - y_bot) * 0.45))
    pts: List[List[float]] = []

    # 1) Bottom-left to bottom-right
    if br > 1e-3:
        for i in range(6):
            ang = -math.pi * 0.5 + (math.pi * 0.5) * (i / 5.0)
            pts.append(_round_pt(x_right - br + br * math.cos(ang), y_bot + br + br * math.sin(ang)))
    else:
        pts.append(_round_pt(x_right, y_bot))

    # 2) Arch curve CCW from right springpoint (x_right, y_spring) to left springpoint (x_left, y_spring)
    if g["mode"] == "pointed":
        ri = g["ra"] - inset
        e = g["e"]
        half_segs = max(8, arc_segs // 2)
        ang_apex = math.acos(max(-1.0, min(1.0, e / max(ri, 1e-4))))
        # Right arc around (cx - e, y_spring): 0 -> ang_apex
        for i in range(half_segs + 1):
            ang = ang_apex * (i / half_segs)
            pts.append(_round_pt((cx - e) + ri * math.cos(ang), y_spring + ri * math.sin(ang)))
        # Left arc around (cx + e, y_spring): (pi - ang_apex) -> pi
        for i in range(1, half_segs + 1):
            ang = (math.pi - ang_apex) + ang_apex * (i / half_segs)
            pts.append(_round_pt((cx + e) + ri * math.cos(ang), y_spring + ri * math.sin(ang)))
    else:
        rx_i = g["rx"] - inset
        ry_i = g["ry"] - inset
        for i in range(arc_segs + 1):
            ang = math.pi * (i / arc_segs)
            pts.append(_round_pt(cx + rx_i * math.cos(ang), y_spring + ry_i * math.sin(ang)))

    # 3) Left vertical edge down to bottom-left corner
    if br > 1e-3:
        for i in range(6):
            ang = math.pi + (math.pi * 0.5) * (i / 5.0)
            pts.append(_round_pt(x_left + br + br * math.cos(ang), y_bot + br + br * math.sin(ang)))
    else:
        pts.append(_round_pt(x_left, y_bot))

    return _dedupe_consecutive(pts)


def _build_kaaba_relief_groups(
    fx: float, fy: float, fw: float, fh: float
) -> Tuple[List[Tuple[str, List[List[List[float]]]]], float]:
    """
    Mathematically trace minimalist Holy Kaaba architectural closed-vector relief inside (fx, fy, fw, fh):
    - Pointed Mihrab arch frame (hollow outer CCW + inner CW)
    - Grounded plinth terrace
    - Slanted Shadherwan marble base
    - Main Kaaba cube with elevated arched Bab al-Kaaba door cutout
    - Kiswah Hizam calligraphic belt band
    - Upper parapet crown
    - Sacred 8-point Rub el Hizb star in arch crown
    Returns (list of (group_tag, polylines), min_feature_mm).
    """
    pad = max(10.0, min(fw, fh) * 0.046)
    arch_t = max(5.8, min(fw, fh) * 0.025)
    pointed = 0.28

    arch_outer = arch_profile_points(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, 0.0, 3.0, pointed, 28)
    arch_inner = list(
        reversed(arch_profile_points(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, arch_t, 2.0, pointed, 28))
    )

    ix = fx + pad + arch_t
    iy = fy + pad + arch_t
    iw = fw - 2.0 * (pad + arch_t)
    ih = fh - 2.0 * (pad + arch_t)
    cx = fx + fw * 0.5
    u = min(iw, ih * 0.68)
    gap_y = max(5.0, u * 0.026)

    groups: List[Tuple[str, List[List[List[float]]]]] = [
        ("makkah_arch", [arch_outer, arch_inner]),
    ]

    # 1) Grounded plinth / Hatim terrace line
    plinth_w = iw * 0.78
    plinth_h = max(5.5, u * 0.027)
    plinth_y = iy + ih * 0.055
    groups.append((
        "makkah_plinth",
        [rounded_rect_points(cx - plinth_w * 0.5, plinth_y, plinth_w, plinth_h, 1.5)],
    ))

    # 2) Slanted Shadherwan base trapezoid
    sh_y = plinth_y + plinth_h + gap_y
    sh_h = max(11.0, u * 0.062)
    sh_wb = iw * 0.68
    sh_wt = iw * 0.58
    shadherwan = [
        _round_pt(cx - sh_wb * 0.5, sh_y),
        _round_pt(cx + sh_wb * 0.5, sh_y),
        _round_pt(cx + sh_wt * 0.5, sh_y + sh_h),
        _round_pt(cx - sh_wt * 0.5, sh_y + sh_h),
    ]
    groups.append(("makkah_shadherwan", [shadherwan]))

    # 3) Main Kaaba cube body with elevated Bab al-Kaaba arched door cutout
    kw = iw * 0.55
    kx0 = cx - kw * 0.5
    body_y = sh_y + sh_h + gap_y
    body_h = u * 0.375
    body_outer = rounded_rect_points(kx0, body_y, kw, body_h, 1.5)

    door_w = max(16.0, kw * 0.21)
    door_h = body_h * 0.54
    door_cx = cx + kw * 0.13
    door_y = body_y + body_h * 0.17
    door_hole = list(
        reversed(arch_profile_points(door_cx - door_w * 0.5, door_y, door_w, door_h, 0.0, 0.5, 0.0, 14))
    )
    groups.append(("makkah_body", [body_outer, door_hole]))

    # 4) Kiswah Hizam belt band
    hiz_y = body_y + body_h + gap_y
    hiz_h = max(12.0, u * 0.072)
    hiz_poly = rounded_rect_points(kx0, hiz_y, kw, hiz_h, 1.5)
    groups.append(("makkah_hizam", [hiz_poly]))

    # 5) Upper parapet crown
    top_y = hiz_y + hiz_h + gap_y
    top_h = max(13.0, u * 0.080)
    top_poly = rounded_rect_points(kx0, top_y, kw, top_h, 1.5)
    groups.append(("makkah_crown", [top_poly]))

    # 6) Sacred 8-point Rub el Hizb star nestled in pointed arch crown
    star_r = min(iw * 0.12, u * 0.115)
    star_cy = max(top_y + top_h + star_r * 1.45, iy + ih * 0.76)
    star_outer = rub_el_hizb_star_points(cx, star_cy, star_r)
    star_inner = list(reversed(regular_polygon_points(cx, star_cy, star_r * 0.42, 8, math.pi / 8.0)))
    groups.append(("makkah_star", [star_outer, star_inner]))

    min_feat = min(arch_t, plinth_h, gap_y, max(4.5, star_r * 0.28))
    return groups, min_feat


def _build_nabawi_relief_groups(
    fx: float, fy: float, fw: float, fh: float
) -> Tuple[List[Tuple[str, List[List[List[float]]]]], float]:
    """
    Mathematically trace minimalist Masjid an-Nabawi Dome & Twin Minarets architectural relief:
    - Matching pointed Mihrab arch frame (hollow outer CCW + inner CW)
    - Grounded plinth terrace (aligned horizontally with Kaaba panel)
    - 3-bay arched colonnade arcade (outer CCW + 3 CW arched openings)
    - Central Green Dome (Al-Qubbah al-Khadra) with drum & spire finial (single closed CCW silhouette)
    - Left & right slender stepped minarets with balconies & pointed caps (closed CCW polygons)
    Returns (list of (group_tag, polylines), min_feature_mm).
    """
    pad = max(10.0, min(fw, fh) * 0.046)
    arch_t = max(5.8, min(fw, fh) * 0.025)
    pointed = 0.28

    arch_outer = arch_profile_points(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, 0.0, 3.0, pointed, 28)
    arch_inner = list(
        reversed(arch_profile_points(fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad, arch_t, 2.0, pointed, 28))
    )

    ix = fx + pad + arch_t
    iy = fy + pad + arch_t
    iw = fw - 2.0 * (pad + arch_t)
    ih = fh - 2.0 * (pad + arch_t)
    cx = fx + fw * 0.5
    u = min(iw, ih * 0.68)
    gap_y = max(5.0, u * 0.026)

    groups: List[Tuple[str, List[List[List[float]]]]] = [
        ("madinah_arch", [arch_outer, arch_inner]),
    ]

    # 1) Grounded terrace plinth (matches Kaaba baseline exactly)
    plinth_w = iw * 0.78
    plinth_h = max(5.5, u * 0.027)
    plinth_y = iy + ih * 0.055
    groups.append((
        "madinah_plinth",
        [rounded_rect_points(cx - plinth_w * 0.5, plinth_y, plinth_w, plinth_h, 1.5)],
    ))

    # 2) Arched Colonnade Arcade (3 slender arched openings)
    col_y = plinth_y + plinth_h + gap_y
    col_w = iw * 0.70
    col_h = u * 0.295
    col_x0 = cx - col_w * 0.5
    col_outer = rounded_rect_points(col_x0, col_y, col_w, col_h, 1.5)

    bay_w = col_w * 0.175
    bay_h = col_h * 0.64
    bay_y = col_y + col_h * 0.14
    col_polys = [col_outer]
    for off_frac in (-0.29, 0.0, 0.29):
        bx = cx + col_w * off_frac - bay_w * 0.5
        bay_hole = list(reversed(arch_profile_points(bx, bay_y, bay_w, bay_h, 0.0, 0.5, 0.15, 14)))
        col_polys.append(bay_hole)
    groups.append(("madinah_colonnade", col_polys))

    # 3) Central Green Dome (drum + classic ogee dome + integral spire finial)
    dome_y0 = col_y + col_h + gap_y
    drum_w = iw * 0.36
    drum_h = max(10.0, u * 0.065)
    dome_r = drum_w * 0.53
    dome_h = u * 0.315
    fin_r = max(2.6, u * 0.015)
    fin_h = max(14.0, u * 0.085)

    dome_pts: List[List[float]] = [
        _round_pt(cx - drum_w * 0.5, dome_y0),
        _round_pt(cx + drum_w * 0.5, dome_y0),
        _round_pt(cx + drum_w * 0.5, dome_y0 + drum_h),
        _round_pt(cx + dome_r, dome_y0 + drum_h),
    ]
    segs = 18
    # Right ogee dome shoulder rising to finial base
    for i in range(1, segs + 1):
        t = i / segs
        x_off = fin_r + (dome_r - fin_r) * (math.cos(t * math.pi * 0.5) ** 0.76)
        y_off = dome_h * math.sin(t * math.pi * 0.5)
        dome_pts.append(_round_pt(cx + x_off, dome_y0 + drum_h + y_off))
    # Finial neck + small integral finial crown
    fin_base_y = dome_y0 + drum_h + dome_h
    bulb_r = fin_r * 1.45
    dome_pts.extend([
        _round_pt(cx + fin_r, fin_base_y + fin_h * 0.45),
        _round_pt(cx + bulb_r, fin_base_y + fin_h * 0.68),
        _round_pt(cx + fin_r * 0.75, fin_base_y + fin_h),
        _round_pt(cx - fin_r * 0.75, fin_base_y + fin_h),
        _round_pt(cx - bulb_r, fin_base_y + fin_h * 0.68),
        _round_pt(cx - fin_r, fin_base_y + fin_h * 0.45),
    ])
    # Left ogee dome shoulder descending back to drum
    for i in range(segs, 0, -1):
        t = i / segs
        x_off = fin_r + (dome_r - fin_r) * (math.cos(t * math.pi * 0.5) ** 0.76)
        y_off = dome_h * math.sin(t * math.pi * 0.5)
        dome_pts.append(_round_pt(cx - x_off, dome_y0 + drum_h + y_off))
    dome_pts.extend([
        _round_pt(cx - dome_r, dome_y0 + drum_h),
        _round_pt(cx - drum_w * 0.5, dome_y0 + drum_h),
    ])
    dome_pts = _dedupe_consecutive(dome_pts)
    groups.append(("madinah_dome", [dome_pts]))

    # 4) Twin Slender Minarets (left & right of the dome)
    min_y0 = col_y + col_h + gap_y
    sh1_w = max(10.0, iw * 0.058)
    bal1_w = sh1_w * 1.52
    sh2_w = sh1_w * 0.84
    bal2_w = sh2_w * 1.50
    tip_w = max(4.2, sh2_w * 0.44)

    h1 = u * 0.195
    hb1 = max(5.5, u * 0.029)
    h2 = u * 0.155
    hb2 = max(5.2, u * 0.027)
    h_cap = u * 0.130

    for side_tag, sign in (("madinah_minaret_l", -1.0), ("madinah_minaret_r", 1.0)):
        mx = cx + sign * (col_w * 0.425)
        y_a = min_y0
        y_b = y_a + h1
        y_c = y_b + hb1
        y_d = y_c + h2
        y_e = y_d + hb2
        y_top = y_e + h_cap
        m_pts = _dedupe_consecutive([
            _round_pt(mx - sh1_w * 0.5, y_a),
            _round_pt(mx + sh1_w * 0.5, y_a),
            _round_pt(mx + sh1_w * 0.5, y_b),
            _round_pt(mx + bal1_w * 0.5, y_b),
            _round_pt(mx + bal1_w * 0.5, y_c),
            _round_pt(mx + sh2_w * 0.5, y_c),
            _round_pt(mx + sh2_w * 0.5, y_d),
            _round_pt(mx + bal2_w * 0.5, y_d),
            _round_pt(mx + bal2_w * 0.5, y_e),
            _round_pt(mx + sh2_w * 0.46, y_e),
            _round_pt(mx + tip_w * 0.5, y_top),
            _round_pt(mx - tip_w * 0.5, y_top),
            _round_pt(mx - sh2_w * 0.46, y_e),
            _round_pt(mx - bal2_w * 0.5, y_e),
            _round_pt(mx - bal2_w * 0.5, y_d),
            _round_pt(mx - sh2_w * 0.5, y_d),
            _round_pt(mx - sh2_w * 0.5, y_c),
            _round_pt(mx - bal1_w * 0.5, y_c),
            _round_pt(mx - bal1_w * 0.5, y_b),
            _round_pt(mx - sh1_w * 0.5, y_b),
        ])
        groups.append((side_tag, [m_pts]))

    min_feat = min(arch_t, plinth_h, gap_y, hb1, hb2, fin_r * 2.0, tip_w)
    return groups, min_feat


def offset_polygon(pts: List[List[float]], delta: float) -> List[List[float]]:
    """
    Exact miter offset for simple closed polygons (CCW outer expands when delta > 0,
    CW inner hole shrinks when delta > 0 — ideal for CNC pocket clearances!).
    """
    n = len(pts)
    if n < 3 or abs(delta) < 1e-6:
        return [list(p) for p in pts]

    # Build shifted edge lines: point + direction + outward normal
    edges: List[Tuple[float, float, float, float]] = []
    for i in range(n):
        x1, y1 = pts[i]
        x2, y2 = pts[(i + 1) % n]
        dx, dy = x2 - x1, y2 - y1
        length = math.hypot(dx, dy)
        if length < 1e-9:
            continue
        # Interior is on the LEFT of directed edges -> outward normal is (dy/L, -dx/L)
        nx, ny = dy / length, -dx / length
        edges.append((x1 + nx * delta, y1 + ny * delta, dx / length, dy / length))

    m = len(edges)
    if m < 3:
        return [list(p) for p in pts]

    out: List[List[float]] = []
    for i in range(m):
        p1x, p1y, d1x, d1y = edges[(i - 1) % m]
        p2x, p2y, d2x, d2y = edges[i]
        denom = d1x * d2y - d1y * d2x
        if abs(denom) < 1e-7:
            out.append(_round_pt(p2x, p2y))
        else:
            t = ((p2x - p1x) * d2y - (p2y - p1y) * d2x) / denom
            ix = p1x + t * d1x
            iy = p1y + t * d1y
            # Guard extreme acute spikes
            if math.hypot(ix - p2x, iy - p2y) > abs(delta) * 5.0:
                out.append(_round_pt(p2x, p2y))
            else:
                out.append(_round_pt(ix, iy))
    return _dedupe_consecutive(out)


def grid_to_closed_polylines(
    grid_rows: List[str],
    origin_x: float,
    origin_y: float,
    cell_size: float,
) -> List[List[List[float]]]:
    """
    Convert a 2D ASCII binary grid ('#' = solid, '.' = empty) into exact,
    watertight, simplified closed orthogonal polylines in Y-up mm coordinates.
    Outer boundaries are CCW; interior holes are CW.
    """
    rows = len(grid_rows)
    cols = max(len(r) for r in grid_rows) if rows else 0
    # Convert row-0-top to Y-up integer grid (r_up = 0 at bottom)
    filled = set()
    for r_top, line in enumerate(grid_rows):
        r_up = rows - 1 - r_top
        for c, ch in enumerate(line):
            if ch == "#":
                filled.add((c, r_up))

    # Build directed boundary edges (solid always on LEFT of directed edge)
    outgoing: Dict[Tuple[int, int], List[Tuple[int, int]]] = {}

    def _add_edge(u: Tuple[int, int], v: Tuple[int, int]) -> None:
        outgoing.setdefault(u, []).append(v)

    for (c, r) in filled:
        if (c, r - 1) not in filled:
            _add_edge((c, r), (c + 1, r))
        if (c + 1, r) not in filled:
            _add_edge((c + 1, r), (c + 1, r + 1))
        if (c, r + 1) not in filled:
            _add_edge((c + 1, r + 1), (c, r + 1))
        if (c - 1, r) not in filled:
            _add_edge((c, r + 1), (c, r))

    # Trace closed loops
    loops: List[List[Tuple[int, int]]] = []
    # Keep track of remaining unused edges
    remaining: Dict[Tuple[int, int], List[Tuple[int, int]]] = {
        k: list(v) for k, v in outgoing.items()
    }

    def _pop_next_edge(
        curr: Tuple[int, int], prev_dir: Optional[Tuple[int, int]]
    ) -> Optional[Tuple[int, int]]:
        cands = remaining.get(curr)
        if not cands:
            return None
        if len(cands) == 1 or prev_dir is None:
            nxt = cands.pop(0)
            if not cands:
                remaining.pop(curr, None)
            return nxt
        # Turn right-most to prevent self-intersection at checkerboard vertices
        px, py = prev_dir
        best_idx = 0
        best_score = -999
        for idx, cand in enumerate(cands):
            dx, dy = cand[0] - curr[0], cand[1] - curr[1]
            # Cross product: negative = right turn (prefer), 0 = straight, positive = left
            cross = px * dy - py * dx
            dot = px * dx + py * dy
            if cross < 0:
                score = 3
            elif cross == 0 and dot > 0:
                score = 2
            else:
                score = 1
            if score > best_score:
                best_score = score
                best_idx = idx
        nxt = cands.pop(best_idx)
        if not cands:
            remaining.pop(curr, None)
        return nxt

    while remaining:
        start = next(iter(remaining.keys()))
        nxt = _pop_next_edge(start, None)
        if nxt is None:
            break
        loop = [start]
        prev = start
        curr = nxt
        guard = 0
        while curr != start and guard < 10000:
            loop.append(curr)
            pdir = (curr[0] - prev[0], curr[1] - prev[1])
            nn = _pop_next_edge(curr, pdir)
            if nn is None:
                break
            prev = curr
            curr = nn
            guard += 1
        if len(loop) >= 4:
            loops.append(loop)

    # Simplify collinear vertices and scale to mm
    polylines: List[List[List[float]]] = []
    for loop in loops:
        simplified: List[Tuple[int, int]] = []
        n = len(loop)
        for i in range(n):
            p_prev = loop[(i - 1) % n]
            p_curr = loop[i]
            p_next = loop[(i + 1) % n]
            d1 = (p_curr[0] - p_prev[0], p_curr[1] - p_prev[1])
            d2 = (p_next[0] - p_curr[0], p_next[1] - p_curr[1])
            if d1[0] * d2[1] - d1[1] * d2[0] != 0:
                simplified.append(p_curr)
        if len(simplified) >= 3:
            poly = [
                _round_pt(origin_x + gx * cell_size, origin_y + gy * cell_size)
                for gx, gy in simplified
            ]
            polylines.append(poly)
    return polylines


def keyhole_slot_entities(cx: float, cy: float, layer: str = "04_OUTER_PROFILE") -> List[Dict[str, Any]]:
    """
    Standard CNC keyhole hanger slot: 10mm entry hole at bottom + 5mm neck extending 12mm upward.
    Represented as a closed stadium/keyhole polyline for clean toolpath preview & routing.
    """
    r_big = 5.0
    r_small = 2.5
    neck_h = 12.0
    pts: List[List[float]] = []
    # Angle where 2.5mm neck meets 5.0mm circle: x = +-2.5 -> sin(theta) = 2.5/5.0 = 0.5 -> 30 deg
    a_neck = math.asin(r_small / r_big)  # pi/6
    # Bottom arc of big circle from (pi/2 + a_neck) around bottom to (pi/2 - a_neck + 2pi)
    start_a = math.pi / 2.0 + a_neck
    end_a = 2.5 * math.pi - a_neck
    steps = 16
    for i in range(steps + 1):
        ang = start_a + (end_a - start_a) * (i / steps)
        pts.append(_round_pt(cx + r_big * math.cos(ang), cy + r_big * math.sin(ang)))
    # Top semicircle of neck centered at (cx, cy + neck_h) from 0 to pi
    top_steps = 8
    for i in range(top_steps + 1):
        ang = math.pi * (i / top_steps)
        pts.append(_round_pt(cx + r_small * math.cos(ang), cy + neck_h + r_small * math.sin(ang)))
    return [
        {
            "type": "polyline",
            "layer": layer,
            "points": _dedupe_consecutive(pts),
            "closed": True,
            "meta": {"kind": "keyhole"},
        }
    ]


def dogbone_slot_reliefs(
    x: float, y: float, w: float, h: float, bit_mm: float, layer: str = "04_OUTER_PROFILE"
) -> List[Dict[str, Any]]:
    """
    Generate 4 internal 90-degree dogbone relief circles at the corners of a rectangular slot.
    Circle radius = bit_mm / 2, center shifted diagonally outward from the corner by bit_mm / (2*sqrt(2))
    so the cutter tangency clears the sharp 90-degree tenon corner.
    """
    r = max(0.5, bit_mm / 2.0)
    # Center placed on the 45-deg bisector inside the corner such that the circle passes through the corner
    # Actually: a circle of radius r passing through (x, y) centered at (x + r/sqrt(2), y + r/sqrt(2))
    # would lie inside the slot and only touch the corner! To overcut so the square corner fits cleanly,
    # place the circle center AT the corner shifted slightly inward? No:
    # A circle of radius r centered at (x, y) overcuts by r, or standard dogbone center is at:
    # (x + offset, y + offset) where distance to (x, y) = r -> passes through corner AND cuts past both walls!
    # Wait: if center is at (x + r/sqrt(2), y + r/sqrt(2)), its distance to (x, y) IS r, and its distance
    # to the left wall (x) is r/sqrt(2) < r, so it bulges outward past both walls by r*(1 - 1/sqrt(2))!
    # And the straight walls stay intact away from the corner! Let's verify:
    # Distance from (x + 0.707r, y + 0.707r) to (x, y) = sqrt(0.5 r^2 + 0.5 r^2) = r! YES!
    d = r / math.sqrt(2.0)
    corners = [
        (x + d, y + d),
        (x + w - d, y + d),
        (x + w - d, y + h - d),
        (x + d, y + h - d),
    ]
    return [
        {
            "type": "circle",
            "layer": layer,
            "cx": round(cx, 4),
            "cy": round(cy, 4),
            "r": round(r, 4),
            "meta": {"kind": "dogbone"},
        }
        for cx, cy in corners
    ]


# ---------------------------------------------------------------------------
# Custom SVG Importer
# ---------------------------------------------------------------------------

def _parse_svg_number(val: Optional[str], default: float = 0.0) -> float:
    if not val:
        return default
    m = re.match(r"^\s*([+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?)", val)
    return float(m.group(1)) if m else default


def _parse_points_attr(points_str: str) -> List[Tuple[float, float]]:
    nums = [float(x) for x in re.findall(r"[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?", points_str)]
    pts: List[Tuple[float, float]] = []
    for i in range(0, len(nums) - 1, 2):
        pts.append((nums[i], nums[i + 1]))
    return pts


def _parse_svg_path_d(d: str) -> List[Tuple[List[Tuple[float, float]], bool]]:
    """Parse SVG path data supporting M/m, L/l, H/h, V/v, C/c, Q/q, Z/z."""
    tokens = re.findall(
        r"[MmLlHhVvCcQqZz]|[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?", d
    )
    subpaths: List[Tuple[List[Tuple[float, float]], bool]] = []
    curr_pts: List[Tuple[float, float]] = []
    cx, cy = 0.0, 0.0
    sx, sy = 0.0, 0.0
    idx = 0
    cmd = ""
    n = len(tokens)

    def _is_cmd(t: str) -> bool:
        return len(t) == 1 and t.isalpha()

    while idx < n:
        if _is_cmd(tokens[idx]):
            cmd = tokens[idx]
            idx += 1
        elif not cmd:
            idx += 1
            continue

        if cmd in ("M", "m"):
            if curr_pts:
                subpaths.append((curr_pts, False))
                curr_pts = []
            if idx + 1 >= n:
                break
            x, y = float(tokens[idx]), float(tokens[idx + 1])
            idx += 2
            if cmd == "m":
                cx += x
                cy += y
            else:
                cx, cy = x, y
            sx, sy = cx, cy
            curr_pts.append((cx, cy))
            # Subsequent pairs after M/m are implicit L/l
            cmd = "l" if cmd == "m" else "L"
        elif cmd in ("L", "l"):
            if idx + 1 >= n:
                break
            x, y = float(tokens[idx]), float(tokens[idx + 1])
            idx += 2
            if cmd == "l":
                cx += x
                cy += y
            else:
                cx, cy = x, y
            curr_pts.append((cx, cy))
        elif cmd in ("H", "h"):
            x = float(tokens[idx])
            idx += 1
            cx = cx + x if cmd == "h" else x
            curr_pts.append((cx, cy))
        elif cmd in ("V", "v"):
            y = float(tokens[idx])
            idx += 1
            cy = cy + y if cmd == "v" else y
            curr_pts.append((cx, cy))
        elif cmd in ("Q", "q"):
            if idx + 3 >= n:
                break
            qx, qy, x, y = (
                float(tokens[idx]),
                float(tokens[idx + 1]),
                float(tokens[idx + 2]),
                float(tokens[idx + 3]),
            )
            idx += 4
            if cmd == "q":
                qx += cx
                qy += cy
                x += cx
                y += cy
            x0, y0 = cx, cy
            for s in range(1, 9):
                t = s / 8.0
                mt = 1.0 - t
                px = mt * mt * x0 + 2 * mt * t * qx + t * t * x
                py = mt * mt * y0 + 2 * mt * t * qy + t * t * y
                curr_pts.append((px, py))
            cx, cy = x, y
        elif cmd in ("C", "c"):
            if idx + 5 >= n:
                break
            c1x, c1y, c2x, c2y, x, y = [float(tokens[idx + k]) for k in range(6)]
            idx += 6
            if cmd == "c":
                c1x += cx
                c1y += cy
                c2x += cx
                c2y += cy
                x += cx
                y += cy
            x0, y0 = cx, cy
            for s in range(1, 11):
                t = s / 10.0
                mt = 1.0 - t
                px = (
                    mt ** 3 * x0
                    + 3 * mt * mt * t * c1x
                    + 3 * mt * t * t * c2x
                    + t ** 3 * x
                )
                py = (
                    mt ** 3 * y0
                    + 3 * mt * mt * t * c1y
                    + 3 * mt * t * t * c2y
                    + t ** 3 * y
                )
                curr_pts.append((px, py))
            cx, cy = x, y
        elif cmd in ("Z", "z"):
            if curr_pts:
                subpaths.append((curr_pts, True))
                curr_pts = []
            cx, cy = sx, sy
            cmd = ""
        else:
            idx += 1

    if curr_pts:
        subpaths.append((curr_pts, False))
    return subpaths


def parse_custom_svg(
    svg_text: str,
    target_box: Tuple[float, float, float, float],
) -> Tuple[List[List[List[float]]], Dict[str, Any]]:
    """
    Parse custom SVG (<rect>, <polygon>, <polyline>, <circle>, <ellipse>, <line>, <path>)
    into closed Y-up polylines scaled uniformly and centered into target_box (x, y, w, h).
    """
    raw_shapes: List[List[Tuple[float, float]]] = []
    svg_text = svg_text.strip()
    if not svg_text:
        return [], {"shape_count": 0, "error": "Empty SVG"}

    try:
        root = ET.fromstring(svg_text)
    except ET.ParseError as exc:
        return [], {"shape_count": 0, "error": f"Invalid SVG XML: {exc}"}

    for elem in root.iter():
        tag = elem.tag.split("}")[-1].lower()
        if tag == "rect":
            rx_x = _parse_svg_number(elem.attrib.get("x"))
            rx_y = _parse_svg_number(elem.attrib.get("y"))
            rw = _parse_svg_number(elem.attrib.get("width"))
            rh = _parse_svg_number(elem.attrib.get("height"))
            rr = _parse_svg_number(elem.attrib.get("rx") or elem.attrib.get("ry"))
            if rw > 0 and rh > 0:
                pts = rounded_rect_points(rx_x, rx_y, rw, rh, rr, arc_segs=6)
                raw_shapes.append([(p[0], p[1]) for p in pts])
        elif tag in ("polygon", "polyline"):
            pts = _parse_points_attr(elem.attrib.get("points", ""))
            if len(pts) >= 3:
                raw_shapes.append(pts)
        elif tag == "circle":
            cx = _parse_svg_number(elem.attrib.get("cx"))
            cy = _parse_svg_number(elem.attrib.get("cy"))
            r = _parse_svg_number(elem.attrib.get("r"))
            if r > 0:
                pts = [
                    (cx + r * math.cos(2 * math.pi * k / 32), cy + r * math.sin(2 * math.pi * k / 32))
                    for k in range(32)
                ]
                raw_shapes.append(pts)
        elif tag == "ellipse":
            cx = _parse_svg_number(elem.attrib.get("cx"))
            cy = _parse_svg_number(elem.attrib.get("cy"))
            rx = _parse_svg_number(elem.attrib.get("rx"))
            ry = _parse_svg_number(elem.attrib.get("ry"))
            if rx > 0 and ry > 0:
                pts = [
                    (cx + rx * math.cos(2 * math.pi * k / 32), cy + ry * math.sin(2 * math.pi * k / 32))
                    for k in range(32)
                ]
                raw_shapes.append(pts)
        elif tag == "line":
            x1 = _parse_svg_number(elem.attrib.get("x1"))
            y1 = _parse_svg_number(elem.attrib.get("y1"))
            x2 = _parse_svg_number(elem.attrib.get("x2"))
            y2 = _parse_svg_number(elem.attrib.get("y2"))
            sw = max(1.0, _parse_svg_number(elem.attrib.get("stroke-width"), 2.0))
            dx, dy = x2 - x1, y2 - y1
            L = math.hypot(dx, dy)
            if L > 1e-4:
                nx, ny = -dy / L * (sw * 0.5), dx / L * (sw * 0.5)
                raw_shapes.append(
                    [(x1 + nx, y1 + ny), (x2 + nx, y2 + ny), (x2 - nx, y2 - ny), (x1 - nx, y1 - ny)]
                )
        elif tag == "path":
            d = elem.attrib.get("d", "")
            for sp_pts, _closed in _parse_svg_path_d(d):
                if len(sp_pts) >= 3:
                    raw_shapes.append(sp_pts)

    if not raw_shapes:
        return [], {"shape_count": 0, "error": "No supported vector shapes found in SVG"}

    all_x = [p[0] for sh in raw_shapes for p in sh]
    all_y = [p[1] for sh in raw_shapes for p in sh]
    min_x, max_x = min(all_x), max(all_x)
    min_y, max_y = min(all_y), max(all_y)
    src_w = max(1e-4, max_x - min_x)
    src_h = max(1e-4, max_y - min_y)

    tx, ty, tw, th = target_box
    scale = min(tw / src_w, th / src_h)
    scaled_w = src_w * scale
    scaled_h = src_h * scale
    off_x = tx + (tw - scaled_w) * 0.5
    off_y = ty + (th - scaled_h) * 0.5

    polylines: List[List[List[float]]] = []
    min_dim = 9999.0
    for sh in raw_shapes:
        # Flip SVG Y-down to CAD Y-up
        pts = [
            _round_pt(off_x + (px - min_x) * scale, off_y + (max_y - py) * scale)
            for px, py in sh
        ]
        pts = _dedupe_consecutive(pts)
        if len(pts) >= 3:
            # Ensure CCW for outer shapes so offset_polygon expands outward
            if polygon_signed_area(pts) < 0:
                pts.reverse()
            xs = [p[0] for p in pts]
            ys = [p[1] for p in pts]
            min_dim = min(min_dim, max(xs) - min(xs), max(ys) - min(ys))
            polylines.append(pts)

    return polylines, {
        "shape_count": len(polylines),
        "scale_factor": round(scale, 4),
        "min_feature_mm": round(min_dim, 2) if min_dim < 9999 else 0.0,
    }


# ---------------------------------------------------------------------------
# Parametric Panel & Template Builder
# ---------------------------------------------------------------------------

def normalize_params(raw: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    raw = raw or {}
    template_id = str(raw.get("template_id") or "allah_muhammad_pair")
    if template_id not in TEMPLATE_DEFAULTS:
        template_id = "allah_muhammad_pair"
    tdef = TEMPLATE_DEFAULTS[template_id]

    w_mm = float(raw.get("w_mm") or tdef["w_mm"])
    h_mm = float(raw.get("h_mm") or tdef["h_mm"])
    w_mm = max(80.0, min(2400.0, w_mm))
    h_mm = max(80.0, min(2400.0, h_mm))

    frame_border_mm = float(
        raw.get("frame_border_mm")
        if raw.get("frame_border_mm") is not None
        else tdef["frame_border_mm"]
    )
    frame_border_mm = max(6.0, min(min(w_mm, h_mm) * 0.32, frame_border_mm))

    bit_mm = float(raw.get("bit_mm") or 3.175)
    clearance_mm = float(
        raw.get("clearance_mm") if raw.get("clearance_mm") is not None else 0.2
    )
    flute_pitch_mm = float(raw.get("flute_pitch_mm") or tdef["flute_pitch_mm"])
    flute_pitch_mm = max(6.0, min(40.0, flute_pitch_mm))

    corner_radius_mm = float(
        raw.get("corner_radius_mm")
        if raw.get("corner_radius_mm") is not None
        else tdef["corner_radius_mm"]
    )
    sheet_size = str(raw.get("sheet_size") or "1325")
    if sheet_size not in SHEET_SIZES:
        sheet_size = "1325"

    def _to_bool(val: Any, default: bool) -> bool:
        if val is None:
            return default
        if isinstance(val, bool):
            return val
        if isinstance(val, (int, float)):
            return bool(val)
        return str(val).strip().lower() in ("1", "true", "yes", "on")

    return {
        "template_id": template_id,
        "w_mm": round(w_mm, 2),
        "h_mm": round(h_mm, 2),
        "frame_border_mm": round(frame_border_mm, 2),
        "bit_mm": round(bit_mm, 3),
        "clearance_mm": round(max(0.0, min(1.5, clearance_mm)), 3),
        "flute_pitch_mm": round(flute_pitch_mm, 2),
        "corner_radius_mm": round(max(0.0, corner_radius_mm), 2),
        "include_led": _to_bool(raw.get("include_led"), True),
        "led_power": "cordless" if str(raw.get("led_power", "")).lower() == "cordless" else "plug_in",
        "include_align_pocket": _to_bool(raw.get("include_align_pocket"), True),
        "include_glue_jig": _to_bool(raw.get("include_glue_jig"), True),
        "mirror_acrylic": _to_bool(raw.get("mirror_acrylic"), True),
        "dogbone": _to_bool(raw.get("dogbone"), True),
        "custom_svg": str(raw.get("custom_svg") or "").strip(),
        "qty": max(1, min(200, int(raw.get("qty") or 1))),
        "sheet_size": sheet_size,
        "kerf_mm": max(4.0, min(30.0, float(raw.get("kerf_mm") or 10.0))),
        "order_id": re.sub(r"[^A-Za-z0-9_-]", "", str(raw.get("order_id") or "SLM-DRAFT")) or "SLM-DRAFT",
        "panel_gap_mm": float(raw.get("panel_gap_mm") or 24.0),
        "finish": str(raw.get("finish") or "Burmese Teak").strip() or "Burmese Teak",
        "flat_no": "B-402" if raw.get("flat_no") is None else str(raw.get("flat_no") or "").strip()[:32],
        "family_name": "BAITUL RAHMAN" if raw.get("family_name") is None else str(raw.get("family_name") or "").strip()[:40],
        "blessing": "مَا شَاءَ اللَّهُ" if raw.get("blessing") is None else str(raw.get("blessing") or "").strip()[:40],
        "arabic_text": str(raw.get("arabic_text") or "").strip()[:48],
        "product_name": str(raw.get("product_name") or "").strip()[:80],
    }


def _add_acrylic_artwork_polylines(
    entities: List[Dict[str, Any]],
    mockup_acrylic: List[Dict[str, Any]],
    polylines: List[List[List[float]]],
    params: Dict[str, Any],
    mirror_axis_x: float,
    tag: str,
    group: Optional[str] = None,
) -> None:
    """
    Emit acrylic geometry onto:
    - mockup_acrylic (always right-reading for Lit Mockup view)
    - 03_INNER_CUT (X-mirrored around mirror_axis_x when params['mirror_acrylic'] is True!)
    - 01_POCKET_ALIGN (+clearance_mm offset, always right-reading on front face of backer!)
    - 05_GLUE_JIG (+0.25mm offset, always right-reading!)
    """
    clearance = params["clearance_mm"]
    do_mirror = params["mirror_acrylic"]
    grp_key = group or tag

    for poly in polylines:
        is_hole = polygon_signed_area(poly) < 0
        # 1) Right-reading mockup copy
        mockup_acrylic.append({
            "type": "polyline",
            "layer": "03_INNER_CUT",
            "points": [list(p) for p in poly],
            "closed": True,
            "meta": {"kind": tag, "group": grp_key, "is_hole": is_hole},
        })

        # 2) CNC acrylic cut layer (03_INNER_CUT) — X-mirrored when face-down cutting
        if do_mirror:
            m_pts = [_round_pt(2.0 * mirror_axis_x - p[0], p[1]) for p in poly]
            m_pts.reverse()  # Preserve orientation after reflection
        else:
            m_pts = [list(p) for p in poly]
        entities.append({
            "type": "polyline",
            "layer": "03_INNER_CUT",
            "points": m_pts,
            "closed": True,
            "meta": {"kind": tag, "group": grp_key, "mirrored": do_mirror, "is_hole": is_hole},
        })

        # 3) Front alignment pocket (01_POCKET_ALIGN) — right-reading, +clearance_mm
        if params["include_align_pocket"]:
            pkt_pts = offset_polygon(poly, clearance)
            entities.append({
                "type": "polyline",
                "layer": "01_POCKET_ALIGN",
                "points": pkt_pts,
                "closed": True,
                "meta": {"kind": f"{tag}_pocket", "group": grp_key, "clearance_mm": clearance},
            })

        # 4) 3mm MDF Glue Jig stencil (05_GLUE_JIG) — right-reading, +0.25mm
        if params["include_glue_jig"]:
            jig_pts = offset_polygon(poly, 0.25)
            entities.append({
                "type": "polyline",
                "layer": "05_GLUE_JIG",
                "points": jig_pts,
                "closed": True,
                "meta": {"kind": f"{tag}_jig", "group": grp_key, "clearance_mm": 0.25},
            })


def _add_standard_panel_shell(
    entities: List[Dict[str, Any]],
    ox: float,
    oy: float,
    w: float,
    h: float,
    felt_box: Tuple[float, float, float, float],
    flute_zones: List[Tuple[float, float, float, float]],
    params: Dict[str, Any],
    add_keyholes: bool = True,
) -> Dict[str, Any]:
    """Add outer profile, keyholes, rear COB LED channel, reg pins, felt pocket, and flutes."""
    cr = params["corner_radius_mm"]
    fb = params["frame_border_mm"]
    pitch = params["flute_pitch_mm"]

    # 1) Outer frame profile (04_OUTER_PROFILE)
    entities.append({
        "type": "polyline",
        "layer": "04_OUTER_PROFILE",
        "points": rounded_rect_points(ox, oy, w, h, cr),
        "closed": True,
        "meta": {"kind": "outer_profile"},
    })

    # 2) Rear keyhole hanging slots (04_OUTER_PROFILE)
    if add_keyholes:
        kh_inset_x = max(24.0, min(w * 0.18, 45.0))
        kh_y = oy + h - max(22.0, min(h * 0.16, 36.0))
        if w >= 180.0:
            entities.extend(keyhole_slot_entities(ox + kh_inset_x, kh_y))
            entities.extend(keyhole_slot_entities(ox + w - kh_inset_x, kh_y))
        else:
            entities.extend(keyhole_slot_entities(ox + w * 0.5, kh_y))

    # 3) Recessed acoustic felt pocket boundary (01_POCKET_ALIGN)
    fx, fy, fw, fh = felt_box
    if params["include_align_pocket"]:
        entities.append({
            "type": "polyline",
            "layer": "01_POCKET_ALIGN",
            "points": rounded_rect_points(fx, fy, fw, fh, max(2.0, cr * 0.4)),
            "closed": True,
            "meta": {"kind": "felt_recess"},
        })

    # 4) Rear COB LED channel (10.5mm wide groove perimeter + 8mm wire exit circle)
    led_bridge_mm = 99.0
    if params["include_led"]:
        led_w = 10.5
        inset_outer = max(6.0, min(fb * 0.42, 11.0))
        inset_inner = inset_outer + led_w
        if w - 2 * inset_inner > 30.0 and h - 2 * inset_inner > 30.0:
            entities.append({
                "type": "polyline",
                "layer": "02_LED_CHANNEL",
                "points": rounded_rect_points(
                    ox + inset_outer,
                    oy + inset_outer,
                    w - 2 * inset_outer,
                    h - 2 * inset_outer,
                    max(2.0, cr - 2.0),
                ),
                "closed": True,
                "meta": {"kind": "led_channel_outer", "width_mm": led_w},
            })
            entities.append({
                "type": "polyline",
                "layer": "02_LED_CHANNEL",
                "points": rounded_rect_points(
                    ox + inset_inner,
                    oy + inset_inner,
                    w - 2 * inset_inner,
                    h - 2 * inset_inner,
                    max(1.0, cr - 4.0),
                ),
                "closed": True,
                "meta": {"kind": "led_channel_inner", "width_mm": led_w},
            })
            # 8mm wire exit hole at bottom center of LED groove
            entities.append({
                "type": "circle",
                "layer": "02_LED_CHANNEL",
                "cx": round(ox + w * 0.5, 4),
                "cy": round(oy + inset_outer + led_w * 0.5, 4),
                "r": 4.0,
                "meta": {"kind": "led_wire_exit", "diameter_mm": 8.0},
            })
            led_bridge_mm = inset_outer

    # 5) Vertical wood slat flute grooves (06_FLUTE_GROOVES)
    flute_count = 0
    for (zx, zy, zw, zh) in flute_zones:
        x_cursor = zx + pitch * 0.5
        while x_cursor < zx + zw - 2.0:
            # Skip flutes that fall cleanly inside the felt cutout area
            if fx + 1.0 < x_cursor < fx + fw - 1.0:
                # Top segment above felt
                if zy + zh > fy + fh + 2.0:
                    entities.append({
                        "type": "line",
                        "layer": "06_FLUTE_GROOVES",
                        "x1": round(x_cursor, 4),
                        "y1": round(fy + fh + 1.0, 4),
                        "x2": round(x_cursor, 4),
                        "y2": round(zy + zh - 1.0, 4),
                        "meta": {"kind": "flute"},
                    })
                    flute_count += 1
                # Bottom segment below felt
                if fy - 2.0 > zy:
                    entities.append({
                        "type": "line",
                        "layer": "06_FLUTE_GROOVES",
                        "x1": round(x_cursor, 4),
                        "y1": round(zy + 1.0, 4),
                        "x2": round(x_cursor, 4),
                        "y2": round(fy - 1.0, 4),
                        "meta": {"kind": "flute"},
                    })
                    flute_count += 1
            else:
                entities.append({
                    "type": "line",
                    "layer": "06_FLUTE_GROOVES",
                    "x1": round(x_cursor, 4),
                    "y1": round(zy + 2.0, 4),
                    "x2": round(x_cursor, 4),
                    "y2": round(zy + zh - 2.0, 4),
                    "meta": {"kind": "flute"},
                })
                flute_count += 1
            x_cursor += pitch

    # 6) 3mm registration dowel holes (07_REG_PINS) at 4 frame corners
    pin_in = max(7.0, min(fb * 0.5, 11.0))
    for px, py in [
        (ox + pin_in, oy + pin_in),
        (ox + w - pin_in, oy + pin_in),
        (ox + w - pin_in, oy + h - pin_in),
        (ox + pin_in, oy + h - pin_in),
    ]:
        entities.append({
            "type": "circle",
            "layer": "07_REG_PINS",
            "cx": round(px, 4),
            "cy": round(py, 4),
            "r": 1.5,
            "meta": {"kind": "reg_pin", "diameter_mm": 3.0},
        })

    return {
        "ox": ox,
        "oy": oy,
        "w_mm": w,
        "h_mm": h,
        "shape": "rect",
        "felt_box": {"x": round(fx, 2), "y": round(fy, 2), "w": round(fw, 2), "h": round(fh, 2)},
        "flute_zones": [
            {"x": round(a, 2), "y": round(b, 2), "w": round(c, 2), "h": round(d, 2)}
            for (a, b, c, d) in flute_zones
        ],
        "led_bridge_mm": round(led_bridge_mm, 2),
        "flute_count": flute_count,
    }


def _add_arch_panel_shell(
    entities: List[Dict[str, Any]],
    ox: float,
    oy: float,
    w: float,
    h: float,
    params: Dict[str, Any],
    pointed_ratio: float = 0.0,
) -> Dict[str, Any]:
    """
    Add true arched (Mihrab semi-circular / pointed-arch top) panel shell:
    - Arched 04_OUTER_PROFILE + rear keyholes safely inside arch
    - Concentric arched 02_LED_CHANNEL + 8mm bottom wire exit
    - Concentric arched 01_POCKET_ALIGN felt recess
    - Vertical flutes on 06_FLUTE_GROOVES clipped accurately to the arch contour & felt curve
    - 4 corner/springline 3mm reg pins on 07_REG_PINS
    """
    cr = params["corner_radius_mm"]
    fb = params["frame_border_mm"]
    pitch = params["flute_pitch_mm"]
    ag = _arch_geom_params(ox, oy, w, h, pointed_ratio)
    y_spring = ag["y_spring"]
    cx = ox + w * 0.5

    # 1) Arched outer frame profile (04_OUTER_PROFILE)
    outer_pts = arch_profile_points(ox, oy, w, h, 0.0, cr, pointed_ratio, arc_segs=40)
    entities.append({
        "type": "polyline",
        "layer": "04_OUTER_PROFILE",
        "points": outer_pts,
        "closed": True,
        "meta": {"kind": "outer_profile", "shape": "arch"},
    })

    # 2) Rear keyhole hanging slots positioned cleanly inside arch curve
    if w >= 180.0:
        kh_off = max(28.0, min(w * 0.23, 72.0))
        y_arch_kh = arch_y_at_x(cx + kh_off, ox, oy, w, h, inset=fb + 12.0, pointed_ratio=pointed_ratio)
        kh_y = min(y_spring + 36.0, (y_arch_kh - 22.0) if y_arch_kh is not None else (y_spring - 10.0))
        kh_y = max(oy + h * 0.52, kh_y)
        entities.extend(keyhole_slot_entities(cx - kh_off, kh_y))
        entities.extend(keyhole_slot_entities(cx + kh_off, kh_y))
    else:
        entities.extend(keyhole_slot_entities(cx, oy + h * 0.65))

    # 3) Concentric arched felt pocket (01_POCKET_ALIGN)
    felt_pts = arch_profile_points(ox, oy, w, h, fb, max(2.0, cr * 0.4), pointed_ratio, arc_segs=36)
    if params["include_align_pocket"]:
        entities.append({
            "type": "polyline",
            "layer": "01_POCKET_ALIGN",
            "points": felt_pts,
            "closed": True,
            "meta": {"kind": "felt_recess", "shape": "arch"},
        })

    # 4) Concentric arched rear COB LED channel (02_LED_CHANNEL)
    led_bridge_mm = 99.0
    if params["include_led"]:
        led_w = 10.5
        inset_outer = max(6.0, min(fb * 0.42, 11.0))
        inset_inner = inset_outer + led_w
        if w - 2 * inset_inner > 30.0 and h - 2 * inset_inner > 30.0:
            entities.append({
                "type": "polyline",
                "layer": "02_LED_CHANNEL",
                "points": arch_profile_points(
                    ox, oy, w, h, inset_outer, max(2.0, cr - 2.0), pointed_ratio, arc_segs=36
                ),
                "closed": True,
                "meta": {"kind": "led_channel_outer", "width_mm": led_w, "shape": "arch"},
            })
            entities.append({
                "type": "polyline",
                "layer": "02_LED_CHANNEL",
                "points": arch_profile_points(
                    ox, oy, w, h, inset_inner, max(1.0, cr - 4.0), pointed_ratio, arc_segs=36
                ),
                "closed": True,
                "meta": {"kind": "led_channel_inner", "width_mm": led_w, "shape": "arch"},
            })
            entities.append({
                "type": "circle",
                "layer": "02_LED_CHANNEL",
                "cx": round(cx, 4),
                "cy": round(oy + inset_outer + led_w * 0.5, 4),
                "r": 4.0,
                "meta": {"kind": "led_wire_exit", "diameter_mm": 8.0},
            })
            led_bridge_mm = inset_outer

    # 5) Vertical flutes clipped accurately to the arch outer curve & arched felt recess
    flute_count = 0
    edge_pad = 2.0
    x_cursor = ox + edge_pad + pitch * 0.5
    while x_cursor < ox + w - edge_pad - 1.5:
        y_outer_top = arch_y_at_x(x_cursor, ox, oy, w, h, inset=edge_pad, pointed_ratio=pointed_ratio)
        if y_outer_top is not None:
            y_bot = oy + edge_pad
            if ox + fb + 1.0 < x_cursor < ox + w - fb - 1.0:
                y_felt_top = arch_y_at_x(x_cursor, ox, oy, w, h, inset=fb, pointed_ratio=pointed_ratio)
                # Top arched crown flute segment
                if y_felt_top is not None and y_outer_top - (y_felt_top + 1.0) >= 3.0:
                    entities.append({
                        "type": "line",
                        "layer": "06_FLUTE_GROOVES",
                        "x1": round(x_cursor, 4),
                        "y1": round(y_felt_top + 1.0, 4),
                        "x2": round(x_cursor, 4),
                        "y2": round(y_outer_top - 1.0, 4),
                        "meta": {"kind": "flute"},
                    })
                    flute_count += 1
                # Bottom border flute segment
                if (oy + fb - 1.0) - y_bot >= 3.0:
                    entities.append({
                        "type": "line",
                        "layer": "06_FLUTE_GROOVES",
                        "x1": round(x_cursor, 4),
                        "y1": round(y_bot, 4),
                        "x2": round(x_cursor, 4),
                        "y2": round(oy + fb - 1.0, 4),
                        "meta": {"kind": "flute"},
                    })
                    flute_count += 1
            else:
                if y_outer_top - y_bot >= 4.0:
                    entities.append({
                        "type": "line",
                        "layer": "06_FLUTE_GROOVES",
                        "x1": round(x_cursor, 4),
                        "y1": round(y_bot, 4),
                        "x2": round(x_cursor, 4),
                        "y2": round(y_outer_top - 1.0, 4),
                        "meta": {"kind": "flute"},
                    })
                    flute_count += 1
        x_cursor += pitch

    # 6) 3mm registration pins (07_REG_PINS) at bottom corners + springline edges
    pin_in = max(7.0, min(fb * 0.5, 11.0))
    for px, py in [
        (ox + pin_in, oy + pin_in),
        (ox + w - pin_in, oy + pin_in),
        (ox + pin_in, y_spring),
        (ox + w - pin_in, y_spring),
    ]:
        entities.append({
            "type": "circle",
            "layer": "07_REG_PINS",
            "cx": round(px, 4),
            "cy": round(py, 4),
            "r": 1.5,
            "meta": {"kind": "reg_pin", "diameter_mm": 3.0},
        })

    fx, fy, fw, fh = ox + fb, oy + fb, w - 2 * fb, h - 2 * fb
    return {
        "ox": ox,
        "oy": oy,
        "w_mm": w,
        "h_mm": h,
        "shape": "arch",
        "pointed_ratio": pointed_ratio,
        "y_spring": round(y_spring, 2),
        "felt_box": {"x": round(fx, 2), "y": round(fy, 2), "w": round(fw, 2), "h": round(fh, 2)},
        "felt_points": felt_pts,
        "flute_zones": [],
        "led_bridge_mm": round(led_bridge_mm, 2),
        "flute_count": flute_count,
    }


def _add_round_panel_shell(
    entities: List[Dict[str, Any]],
    ox: float,
    oy: float,
    diameter: float,
    params: Dict[str, Any],
) -> Dict[str, Any]:
    """
    Add true circular 64-segment ring panel shell:
    - Circular 64-segment 04_OUTER_PROFILE + balanced rear keyholes
    - Circular 64-segment 02_LED_CHANNEL + 8mm bottom wire exit
    - Circular 64-segment recessed 01_POCKET_ALIGN
    - Radial flutes clipped cleanly to the circular rim on 06_FLUTE_GROOVES
    - 4 diagonal 3mm reg pins on 07_REG_PINS
    """
    fb = params["frame_border_mm"]
    pitch = params["flute_pitch_mm"]
    r_out = diameter * 0.5
    r_felt = max(20.0, r_out - fb)
    cx = ox + r_out
    cy = oy + r_out

    # 1) 64-segment circular outer profile (04_OUTER_PROFILE)
    entities.append({
        "type": "polyline",
        "layer": "04_OUTER_PROFILE",
        "points": regular_polygon_points(cx, cy, r_out, 64),
        "closed": True,
        "meta": {"kind": "outer_profile", "shape": "round"},
    })

    # 2) Balanced rear keyhole slots inside upper half
    if diameter >= 180.0:
        kh_dx = r_out * 0.40
        kh_dy = r_out * 0.36
        entities.extend(keyhole_slot_entities(cx - kh_dx, cy + kh_dy))
        entities.extend(keyhole_slot_entities(cx + kh_dx, cy + kh_dy))
    else:
        entities.extend(keyhole_slot_entities(cx, cy + r_out * 0.45))

    # 3) Circular recessed felt pocket (01_POCKET_ALIGN)
    felt_pts = regular_polygon_points(cx, cy, r_felt, 64)
    if params["include_align_pocket"]:
        entities.append({
            "type": "polyline",
            "layer": "01_POCKET_ALIGN",
            "points": felt_pts,
            "closed": True,
            "meta": {"kind": "felt_recess", "shape": "round"},
        })

    # 4) Circular rear COB LED channel (02_LED_CHANNEL)
    led_bridge_mm = 99.0
    if params["include_led"]:
        led_w = 10.5
        inset_outer = max(6.0, min(fb * 0.40, 10.0))
        inset_inner = inset_outer + led_w
        if r_out - inset_inner > 25.0:
            entities.append({
                "type": "polyline",
                "layer": "02_LED_CHANNEL",
                "points": regular_polygon_points(cx, cy, r_out - inset_outer, 64),
                "closed": True,
                "meta": {"kind": "led_channel_outer", "width_mm": led_w, "shape": "round"},
            })
            entities.append({
                "type": "polyline",
                "layer": "02_LED_CHANNEL",
                "points": regular_polygon_points(cx, cy, r_out - inset_inner, 64),
                "closed": True,
                "meta": {"kind": "led_channel_inner", "width_mm": led_w, "shape": "round"},
            })
            r_wire = r_out - inset_outer - led_w * 0.5
            entities.append({
                "type": "circle",
                "layer": "02_LED_CHANNEL",
                "cx": round(cx, 4),
                "cy": round(cy - r_wire, 4),
                "r": 4.0,
                "meta": {"kind": "led_wire_exit", "diameter_mm": 8.0},
            })
            led_bridge_mm = inset_outer

    # 5) Radial flutes clipped cleanly between felt circle & outer circular rim (06_FLUTE_GROOVES)
    flute_count = 0
    r_flute_in = r_felt + 1.5
    r_flute_out = r_out - 2.0
    if r_flute_out - r_flute_in >= 3.0:
        mid_circ = 2.0 * math.pi * ((r_flute_in + r_flute_out) * 0.5)
        n_flutes = max(16, int(round(mid_circ / pitch)))
        for k in range(n_flutes):
            ang = (2.0 * math.pi * k) / n_flutes
            ca, sa = math.cos(ang), math.sin(ang)
            entities.append({
                "type": "line",
                "layer": "06_FLUTE_GROOVES",
                "x1": round(cx + r_flute_in * ca, 4),
                "y1": round(cy + r_flute_in * sa, 4),
                "x2": round(cx + r_flute_out * ca, 4),
                "y2": round(cy + r_flute_out * sa, 4),
                "meta": {"kind": "flute"},
            })
            flute_count += 1

    # 6) 3mm registration pins (07_REG_PINS) at 45°, 135°, 225°, 315° on frame rim
    pin_in = max(7.0, min(fb * 0.5, 11.0))
    r_pin = r_out - pin_in
    for deg in (45.0, 135.0, 225.0, 315.0):
        rad = math.radians(deg)
        entities.append({
            "type": "circle",
            "layer": "07_REG_PINS",
            "cx": round(cx + r_pin * math.cos(rad), 4),
            "cy": round(cy + r_pin * math.sin(rad), 4),
            "r": 1.5,
            "meta": {"kind": "reg_pin", "diameter_mm": 3.0},
        })

    return {
        "ox": ox,
        "oy": oy,
        "w_mm": diameter,
        "h_mm": diameter,
        "cx": round(cx, 2),
        "cy": round(cy, 2),
        "r_out": round(r_out, 2),
        "r_felt": round(r_felt, 2),
        "shape": "round",
        "felt_box": {
            "x": round(cx - r_felt, 2),
            "y": round(cy - r_felt, 2),
            "w": round(2.0 * r_felt, 2),
            "h": round(2.0 * r_felt, 2),
        },
        "felt_points": felt_pts,
        "flute_zones": [],
        "led_bridge_mm": round(led_bridge_mm, 2),
        "flute_count": flute_count,
    }


def build_design(raw_params: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """
    Generate full parametric geometry, DFM report, 2D nesting, and BOM.
    """
    params = normalize_params(raw_params)
    tid = params["template_id"]
    w = params["w_mm"]
    h = params["h_mm"]
    fb = params["frame_border_mm"]
    gap = params["panel_gap_mm"]

    entities: List[Dict[str, Any]] = []
    mockup_acrylic: List[Dict[str, Any]] = []
    panels_meta: List[Dict[str, Any]] = []
    min_stroke_mm = 999.0
    min_gap_mm = 999.0
    svg_info: Optional[Dict[str, Any]] = None

    if tid == "allah_muhammad_pair":
        # Two matching panels side by side: Left = Allah, Right = Muhammad
        specs = [
            ("Allah", 0.0, KUFIC_ALLAH_GRID),
            ("Muhammad", w + gap, KUFIC_MUHAMMAD_GRID),
        ]
        for label, ox, grid in specs:
            felt_box = (ox + fb, fb, w - 2 * fb, h - 2 * fb)
            flute_zones = [(ox + 2.0, 2.0, w - 4.0, h - 4.0)]
            pmeta = _add_standard_panel_shell(entities, ox, 0.0, w, h, felt_box, flute_zones, params)
            pmeta["label"] = f"Panel — {label}"
            panels_meta.append(pmeta)

            fx, fy, fw, fh = felt_box
            mirror_x = ox + w * 0.5

            if params["custom_svg"]:
                pad = min(fw, fh) * 0.12
                svg_polys, svg_info = parse_custom_svg(
                    params["custom_svg"], (fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad)
                )
                if svg_polys:
                    _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                    if svg_info.get("min_feature_mm", 0) > 0:
                        min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                        min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
            else:
                # Subtle 8-point Rub el Hizb star emblem at upper center of felt
                star_r = min(fw, fh) * 0.115
                star_cx = fx + fw * 0.5
                star_cy = fy + fh - star_r * 1.45
                star_outer = rub_el_hizb_star_points(star_cx, star_cy, star_r)
                star_inner = list(reversed(regular_polygon_points(star_cx, star_cy, star_r * 0.42, 8, math.pi / 8.0)))
                _add_acrylic_artwork_polylines(
                    entities, mockup_acrylic, [star_outer, star_inner], params, mirror_x, "rub_el_hizb"
                )
                star_wall = star_r * (1.0 / math.sqrt(2.0) / math.cos(math.pi / 8.0) - 0.42)
                min_stroke_mm = min(min_stroke_mm, max(3.5, star_wall))
                min_gap_mm = min(min_gap_mm, max(3.5, star_r * 0.42 * 1.4))

                # Square Kufic calligraphy centered in lower 72% of felt
                g_rows = len(grid)
                g_cols = max(len(r) for r in grid)
                avail_w = fw * 0.78
                avail_h = fh * 0.58
                cell = min(avail_w / g_cols, avail_h / g_rows)
                kw = g_cols * cell
                kh = g_rows * cell
                kx = fx + (fw - kw) * 0.5
                ky = fy + (fh * 0.74 - kh) * 0.5
                kufic_polys = grid_to_closed_polylines(grid, kx, ky, cell)
                _add_acrylic_artwork_polylines(
                    entities, mockup_acrylic, kufic_polys, params, mirror_x, f"kufic_{label.lower()}"
                )
                min_stroke_mm = min(min_stroke_mm, cell)
                min_gap_mm = min(min_gap_mm, cell)

    elif tid == "bismillah_foyer":
        # Wide horizontal plaque: fluted left/right wings + center felt pocket + 8-point rosette + Kufic crest + border
        wing_w = max(fb * 1.4, w * 0.21)
        felt_box = (wing_w, fb, w - 2 * wing_w, h - 2 * fb)
        flute_zones = [
            (2.0, 2.0, wing_w - 2.0, h - 4.0),
            (w - wing_w, 2.0, wing_w - 2.0, h - 4.0),
        ]
        pmeta = _add_standard_panel_shell(entities, 0.0, 0.0, w, h, felt_box, flute_zones, params)
        pmeta["label"] = "Bismillah Foyer Plaque"
        panels_meta.append(pmeta)

        fx, fy, fw, fh = felt_box
        mirror_x = w * 0.5

        # Geometric inner framing border (outer CCW + inner CW hollow frame)
        b_pad = 8.0
        b_thick = max(5.5, min(fw, fh) * 0.045)
        border_outer = rounded_rect_points(fx + b_pad, fy + b_pad, fw - 2 * b_pad, fh - 2 * b_pad, 4.0)
        border_inner = list(
            reversed(
                rounded_rect_points(
                    fx + b_pad + b_thick,
                    fy + b_pad + b_thick,
                    fw - 2 * (b_pad + b_thick),
                    fh - 2 * (b_pad + b_thick),
                    2.5,
                )
            )
        )
        _add_acrylic_artwork_polylines(
            entities, mockup_acrylic, [border_outer, border_inner], params, mirror_x, "geo_border"
        )
        min_stroke_mm = min(min_stroke_mm, b_thick)

        if params["custom_svg"]:
            in_pad = b_pad + b_thick + 8.0
            svg_polys, svg_info = parse_custom_svg(
                params["custom_svg"], (fx + in_pad, fy + in_pad, fw - 2 * in_pad, fh - 2 * in_pad)
            )
            if svg_polys:
                _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                if svg_info.get("min_feature_mm", 0) > 0:
                    min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                    min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
        else:
            # 8-point Islamic star rosette at top-center + Square Kufic Bismillah crest below
            star_r = min(fw, fh) * 0.21
            star_cx = fx + fw * 0.5
            star_cy = fy + fh * 0.64
            star_outer = rub_el_hizb_star_points(star_cx, star_cy, star_r)
            star_inner = list(reversed(regular_polygon_points(star_cx, star_cy, star_r * 0.44, 8, math.pi / 8.0)))
            _add_acrylic_artwork_polylines(
                entities, mockup_acrylic, [star_outer, star_inner], params, mirror_x, "rosette_star"
            )

            g_rows = len(KUFIC_BISMILLAH_CREST_GRID)
            g_cols = max(len(r) for r in KUFIC_BISMILLAH_CREST_GRID)
            avail_w = fw - 2 * (b_pad + b_thick + 10.0)
            avail_h = fh * 0.28
            cell = min(avail_w / g_cols, avail_h / g_rows)
            kw, kh = g_cols * cell, g_rows * cell
            kx = fx + (fw - kw) * 0.5
            ky = fy + b_pad + b_thick + 8.0
            crest_polys = grid_to_closed_polylines(KUFIC_BISMILLAH_CREST_GRID, kx, ky, cell)
            _add_acrylic_artwork_polylines(
                entities, mockup_acrylic, crest_polys, params, mirror_x, "kufic_bismillah"
            )
            min_stroke_mm = min(min_stroke_mm, cell)
            min_gap_mm = min(min_gap_mm, cell)

    elif tid == "masyaallah_entrance":
        # Apartment entrance plaque: fluted left third + 8-point star crest + right acoustic felt panel
        left_w = max(fb * 2.0, w * 0.34)
        felt_box = (left_w, fb, w - left_w - fb, h - 2 * fb)
        flute_zones = [(2.0, 2.0, left_w - 2.0, h - 4.0)]
        pmeta = _add_standard_panel_shell(entities, 0.0, 0.0, w, h, felt_box, flute_zones, params)
        pmeta["label"] = "MasyaAllah Entrance Plaque"
        panels_meta.append(pmeta)

        fx, fy, fw, fh = felt_box
        mirror_x = w * 0.5

        # 8-point star crest centered on the fluted left-third band
        star_r = min(left_w * 0.36, h * 0.24)
        star_cx = left_w * 0.5
        star_cy = h * 0.5
        star_outer = rub_el_hizb_star_points(star_cx, star_cy, star_r)
        star_inner = list(reversed(regular_polygon_points(star_cx, star_cy, star_r * 0.42, 8, math.pi / 8.0)))
        _add_acrylic_artwork_polylines(
            entities, mockup_acrylic, [star_outer, star_inner], params, mirror_x, "entrance_star"
        )
        min_stroke_mm = min(min_stroke_mm, max(4.0, star_r * 0.25))

        # Geometric border on the right acoustic felt panel
        b_pad = 7.0
        b_thick = 5.5
        border_outer = rounded_rect_points(fx + b_pad, fy + b_pad, fw - 2 * b_pad, fh - 2 * b_pad, 3.0)
        border_inner = list(
            reversed(
                rounded_rect_points(
                    fx + b_pad + b_thick,
                    fy + b_pad + b_thick,
                    fw - 2 * (b_pad + b_thick),
                    fh - 2 * (b_pad + b_thick),
                    1.5,
                )
            )
        )
        _add_acrylic_artwork_polylines(
            entities, mockup_acrylic, [border_outer, border_inner], params, mirror_x, "felt_border"
        )

        if params["custom_svg"]:
            in_pad = b_pad + b_thick + 8.0
            svg_polys, svg_info = parse_custom_svg(
                params["custom_svg"], (fx + in_pad, fy + in_pad, fw - 2 * in_pad, fh - 2 * in_pad)
            )
            if svg_polys:
                _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                if svg_info.get("min_feature_mm", 0) > 0:
                    min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                    min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
        else:
            # Square Kufic MasyaAllah bar + architectural name accent bar inside right felt
            g_rows = len(KUFIC_MASYAALLAH_GRID)
            g_cols = max(len(r) for r in KUFIC_MASYAALLAH_GRID)
            avail_w = fw - 2 * (b_pad + b_thick + 10.0)
            avail_h = fh * 0.42
            cell = min(avail_w / g_cols, avail_h / g_rows)
            kw, kh = g_cols * cell, g_rows * cell
            kx = fx + (fw - kw) * 0.5
            ky = fy + fh * 0.52 - kh * 0.2
            kufic_polys = grid_to_closed_polylines(KUFIC_MASYAALLAH_GRID, kx, ky, cell)
            _add_acrylic_artwork_polylines(
                entities, mockup_acrylic, kufic_polys, params, mirror_x, "kufic_masyaallah"
            )
            # Decorative lower accent bar for flat/house number engraving
            bar_w = kw * 0.65
            bar_h = max(6.0, cell * 0.9)
            bar_poly = rounded_rect_points(
                fx + (fw - bar_w) * 0.5, fy + b_pad + b_thick + 12.0, bar_w, bar_h, 2.0
            )
            _add_acrylic_artwork_polylines(
                entities, mockup_acrylic, [bar_poly], params, mirror_x, "accent_bar"
            )
            min_stroke_mm = min(min_stroke_mm, cell)
            min_gap_mm = min(min_gap_mm, cell)

    elif tid == "nikah_gift_stand":
        # Part A (Upper): Tabletop square fluted medallion plaque (positioned above base)
        base_h = 56.0
        base_gap = 18.0
        plaque_oy = base_h + base_gap

        felt_box = (fb, plaque_oy + fb, w - 2 * fb, h - 2 * fb)
        flute_zones = [(2.0, plaque_oy + 2.0, w - 4.0, h - 4.0)]
        pmeta = _add_standard_panel_shell(
            entities, 0.0, plaque_oy, w, h, felt_box, flute_zones, params, add_keyholes=False
        )
        pmeta["label"] = "Nikah Stand Plaque"
        panels_meta.append(pmeta)

        fx, fy, fw, fh = felt_box
        mirror_x = w * 0.5

        if params["custom_svg"]:
            pad = min(fw, fh) * 0.12
            svg_polys, svg_info = parse_custom_svg(
                params["custom_svg"], (fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad)
            )
            if svg_polys:
                _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                if svg_info.get("min_feature_mm", 0) > 0:
                    min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                    min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
        else:
            # 8-point Rub el Hizb star medallion + nested diamond star
            star_r = min(fw, fh) * 0.42
            scx = fx + fw * 0.5
            scy = fy + fh * 0.5
            star_outer = rub_el_hizb_star_points(scx, scy, star_r)
            star_inner = list(reversed(regular_polygon_points(scx, scy, star_r * 0.56, 8, math.pi / 8.0)))
            center_star = rub_el_hizb_star_points(scx, scy, star_r * 0.34)
            _add_acrylic_artwork_polylines(
                entities,
                mockup_acrylic,
                [star_outer, star_inner, center_star],
                params,
                mirror_x,
                "medallion_star",
            )
            min_stroke_mm = min(min_stroke_mm, max(4.5, star_r * 0.18))
            min_gap_mm = min(min_gap_mm, max(4.5, star_r * 0.22))

        # Part B (Lower): Slotted wooden base piece with dogbone slot relief!
        base_w = w
        entities.append({
            "type": "polyline",
            "layer": "04_OUTER_PROFILE",
            "points": rounded_rect_points(0.0, 0.0, base_w, base_h, params["corner_radius_mm"]),
            "closed": True,
            "meta": {"kind": "stand_base"},
        })
        # Slot in base for 18mm HDHMR plaque (+clearance_mm)
        slot_w = min(base_w - 28.0, w * 0.72) + params["clearance_mm"]
        slot_h = 18.0 + params["clearance_mm"]
        slot_x = (base_w - slot_w) * 0.5
        slot_y = (base_h - slot_h) * 0.5
        entities.append({
            "type": "polyline",
            "layer": "04_OUTER_PROFILE",
            "points": rounded_rect_points(slot_x, slot_y, slot_w, slot_h, 0.0),
            "closed": True,
            "meta": {"kind": "stand_slot"},
        })
        if params["dogbone"]:
            entities.extend(
                dogbone_slot_reliefs(slot_x, slot_y, slot_w, slot_h, params["bit_mm"], "04_OUTER_PROFILE")
            )
        # Reg pins on base
        for px in (10.0, base_w - 10.0):
            entities.append({
                "type": "circle",
                "layer": "07_REG_PINS",
                "cx": round(px, 4),
                "cy": round(base_h * 0.5, 4),
                "r": 1.5,
                "meta": {"kind": "reg_pin", "diameter_mm": 3.0},
            })
        panels_meta.append({
            "label": "Slotted Wooden Base",
            "ox": 0.0,
            "oy": 0.0,
            "w_mm": base_w,
            "h_mm": base_h,
            "shape": "rect",
            "felt_box": None,
            "flute_zones": [],
            "led_bridge_mm": round((base_h - slot_h) * 0.5, 2),
            "flute_count": 0,
        })

    elif tid == "allah_muhammad_arch":
        # Two matching Mihrab semi-circular arched panels: Left = Allah, Right = Muhammad
        specs = [
            ("Allah", 0.0, KUFIC_ALLAH_GRID),
            ("Muhammad", w + gap, KUFIC_MUHAMMAD_GRID),
        ]
        for label, ox, grid in specs:
            pmeta = _add_arch_panel_shell(entities, ox, 0.0, w, h, params, pointed_ratio=0.0)
            pmeta["label"] = f"Arch Panel — {label}"
            panels_meta.append(pmeta)

            fb_d = pmeta["felt_box"]
            fx, fy, fw, fh = fb_d["x"], fb_d["y"], fb_d["w"], fb_d["h"]
            y_spring = pmeta["y_spring"]
            mirror_x = ox + w * 0.5

            if params["custom_svg"]:
                pad = min(fw, fh) * 0.12
                svg_polys, svg_info = parse_custom_svg(
                    params["custom_svg"], (fx + pad, fy + pad, fw - 2 * pad, (y_spring - fy) + fw * 0.25)
                )
                if svg_polys:
                    _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                    if svg_info.get("min_feature_mm", 0) > 0:
                        min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                        min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
            else:
                # 8-point Rub el Hizb star nestled in the arched crown
                rx_f = fw * 0.5
                star_r = min(fw, fh) * 0.115
                star_cx = fx + fw * 0.5
                star_cy = min(fy + fh - star_r * 1.45, y_spring + rx_f * 0.44)
                star_outer = rub_el_hizb_star_points(star_cx, star_cy, star_r)
                star_inner = list(reversed(regular_polygon_points(star_cx, star_cy, star_r * 0.42, 8, math.pi / 8.0)))
                _add_acrylic_artwork_polylines(
                    entities,
                    mockup_acrylic,
                    [star_outer, star_inner],
                    params,
                    mirror_x,
                    "rub_el_hizb",
                    group=f"arch_star_{label.lower()}",
                )
                star_wall = star_r * (1.0 / math.sqrt(2.0) / math.cos(math.pi / 8.0) - 0.42)
                min_stroke_mm = min(min_stroke_mm, max(3.5, star_wall))
                min_gap_mm = min(min_gap_mm, max(3.5, star_r * 0.42 * 1.4))

                # Square Kufic calligraphy centered in the arched lower body
                g_rows = len(grid)
                g_cols = max(len(r) for r in grid)
                body_h = max(fh * 0.52, (y_spring - fy) + 12.0)
                avail_w = fw * 0.78
                avail_h = body_h * 0.74
                cell = min(avail_w / g_cols, avail_h / g_rows)
                kw, kh = g_cols * cell, g_rows * cell
                kx = fx + (fw - kw) * 0.5
                ky = fy + (body_h - kh) * 0.46
                kufic_polys = grid_to_closed_polylines(grid, kx, ky, cell)
                _add_acrylic_artwork_polylines(
                    entities, mockup_acrylic, kufic_polys, params, mirror_x, f"kufic_{label.lower()}"
                )
                min_stroke_mm = min(min_stroke_mm, cell)
                min_gap_mm = min(min_gap_mm, cell)

    elif tid == "allah_muhammad_round":
        # Two circular 64-segment ring panels: Left = Allah, Right = Muhammad
        diam = min(w, h)
        specs = [
            ("Allah", 0.0, KUFIC_ALLAH_GRID),
            ("Muhammad", diam + gap, KUFIC_MUHAMMAD_GRID),
        ]
        for label, ox, grid in specs:
            pmeta = _add_round_panel_shell(entities, ox, 0.0, diam, params)
            pmeta["label"] = f"Round Panel — {label}"
            panels_meta.append(pmeta)

            cx_p = pmeta["cx"]
            cy_p = pmeta["cy"]
            r_felt = pmeta["r_felt"]
            mirror_x = cx_p

            if params["custom_svg"]:
                in_s = r_felt * 1.24
                svg_polys, svg_info = parse_custom_svg(
                    params["custom_svg"], (cx_p - in_s * 0.5, cy_p - in_s * 0.5, in_s, in_s)
                )
                if svg_polys:
                    _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                    if svg_info.get("min_feature_mm", 0) > 0:
                        min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                        min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
            else:
                # 8-point Rub el Hizb star near upper crown of circle
                star_r = r_felt * 0.165
                star_cy = cy_p + r_felt * 0.54
                star_outer = rub_el_hizb_star_points(cx_p, star_cy, star_r)
                star_inner = list(reversed(regular_polygon_points(cx_p, star_cy, star_r * 0.42, 8, math.pi / 8.0)))
                _add_acrylic_artwork_polylines(
                    entities,
                    mockup_acrylic,
                    [star_outer, star_inner],
                    params,
                    mirror_x,
                    "rub_el_hizb",
                    group=f"round_star_{label.lower()}",
                )
                star_wall = star_r * (1.0 / math.sqrt(2.0) / math.cos(math.pi / 8.0) - 0.42)
                min_stroke_mm = min(min_stroke_mm, max(3.5, star_wall))
                min_gap_mm = min(min_gap_mm, max(3.5, star_r * 0.42 * 1.4))

                # Centered Square Kufic safely inside the inscribed circle
                g_rows = len(grid)
                g_cols = max(len(r) for r in grid)
                avail_w = r_felt * 1.28
                avail_h = r_felt * 0.86
                cell = min(avail_w / g_cols, avail_h / g_rows)
                kw, kh = g_cols * cell, g_rows * cell
                kx = cx_p - kw * 0.5
                ky = cy_p - r_felt * 0.12 - kh * 0.5
                kufic_polys = grid_to_closed_polylines(grid, kx, ky, cell)
                _add_acrylic_artwork_polylines(
                    entities, mockup_acrylic, kufic_polys, params, mirror_x, f"kufic_{label.lower()}"
                )
                min_stroke_mm = min(min_stroke_mm, cell)
                min_gap_mm = min(min_gap_mm, cell)

    elif tid == "makkah_madinah_pair":
        # Two vertical frames: Left = Holy Kaaba (Makkah), Right = Masjid an-Nabawi (Madinah)
        panel_specs = [
            ("Makkah (Kaaba)", 0.0, _build_kaaba_relief_groups),
            ("Madinah (Nabawi)", w + gap, _build_nabawi_relief_groups),
        ]
        for label, ox, builder in panel_specs:
            felt_box = (ox + fb, fb, w - 2 * fb, h - 2 * fb)
            flute_zones = [(ox + 2.0, 2.0, w - 4.0, h - 4.0)]
            pmeta = _add_standard_panel_shell(entities, ox, 0.0, w, h, felt_box, flute_zones, params)
            pmeta["label"] = f"Panel — {label}"
            panels_meta.append(pmeta)

            fx, fy, fw, fh = felt_box
            mirror_x = ox + w * 0.5

            if params["custom_svg"]:
                pad = min(fw, fh) * 0.10
                svg_polys, svg_info = parse_custom_svg(
                    params["custom_svg"], (fx + pad, fy + pad, fw - 2 * pad, fh - 2 * pad)
                )
                if svg_polys:
                    _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                    if svg_info.get("min_feature_mm", 0) > 0:
                        min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                        min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
            else:
                groups, min_feat = builder(fx, fy, fw, fh)
                for grp_tag, grp_polys in groups:
                    _add_acrylic_artwork_polylines(
                        entities, mockup_acrylic, grp_polys, params, mirror_x, grp_tag, group=grp_tag
                    )
                min_stroke_mm = min(min_stroke_mm, min_feat)
                min_gap_mm = min(min_gap_mm, min_feat)

    elif tid == "custom_nameplate":
        # Custom Apartment Nameplate: fluted wood left band + 8-point star crest + right recessed panel
        # with real closed-vector CNC text polylines for Flat No. & Family Name + optional Arabic Kufic header!
        left_w = max(fb * 2.0, w * 0.32)
        felt_box = (left_w, fb, w - left_w - fb, h - 2 * fb)
        flute_zones = [(2.0, 2.0, left_w - 2.0, h - 4.0)]
        pmeta = _add_standard_panel_shell(entities, 0.0, 0.0, w, h, felt_box, flute_zones, params)
        pmeta["label"] = f"Nameplate — {params['flat_no'] or 'Custom'}"
        panels_meta.append(pmeta)

        fx, fy, fw, fh = felt_box
        mirror_x = w * 0.5

        # 8-point Rub el Hizb star crest centered on left fluted band
        star_r = min(left_w * 0.35, h * 0.24)
        star_cx = left_w * 0.5
        star_cy = h * 0.5
        star_outer = rub_el_hizb_star_points(star_cx, star_cy, star_r)
        star_inner = list(reversed(regular_polygon_points(star_cx, star_cy, star_r * 0.42, 8, math.pi / 8.0)))
        _add_acrylic_artwork_polylines(
            entities, mockup_acrylic, [star_outer, star_inner], params, mirror_x, "entrance_star"
        )
        min_stroke_mm = min(min_stroke_mm, max(4.0, star_r * 0.25))

        # Geometric inner framing border on right recessed panel
        b_pad = max(5.0, min(fw, fh) * 0.04)
        b_thick = max(4.5, min(fw, fh) * 0.032)
        border_outer = rounded_rect_points(fx + b_pad, fy + b_pad, fw - 2 * b_pad, fh - 2 * b_pad, 3.0)
        border_inner = list(
            reversed(
                rounded_rect_points(
                    fx + b_pad + b_thick,
                    fy + b_pad + b_thick,
                    fw - 2 * (b_pad + b_thick),
                    fh - 2 * (b_pad + b_thick),
                    1.5,
                )
            )
        )
        _add_acrylic_artwork_polylines(
            entities, mockup_acrylic, [border_outer, border_inner], params, mirror_x, "felt_border"
        )

        in_x = fx + b_pad + b_thick + 6.0
        in_y = fy + b_pad + b_thick + 6.0
        in_w = max(20.0, fw - 2.0 * (b_pad + b_thick + 6.0))
        in_h = max(20.0, fh - 2.0 * (b_pad + b_thick + 6.0))
        in_cx = in_x + in_w * 0.5

        if params["custom_svg"]:
            svg_polys, svg_info = parse_custom_svg(
                params["custom_svg"], (in_x, in_y, in_w, in_h)
            )
            if svg_polys:
                _add_acrylic_artwork_polylines(entities, mockup_acrylic, svg_polys, params, mirror_x, "custom_svg")
                if svg_info.get("min_feature_mm", 0) > 0:
                    min_stroke_mm = min(min_stroke_mm, svg_info["min_feature_mm"])
                    min_gap_mm = min(min_gap_mm, svg_info["min_feature_mm"] * 0.5)
        else:
            blessing = params.get("blessing", "")
            flat_no = params.get("flat_no", "")
            family_name = params.get("family_name", "")

            has_blessing = bool(blessing)
            has_flat = bool(flat_no)
            has_family = bool(family_name)

            # 1) Optional top Arabic blessing Kufic crest
            if has_blessing:
                b_grid = (
                    KUFIC_BISMILLAH_CREST_GRID
                    if ("بسم" in blessing or "بِسْم" in blessing)
                    else KUFIC_MASYAALLAH_GRID
                )
                g_rows = len(b_grid)
                g_cols = max(len(r) for r in b_grid)
                b_avail_w = in_w * 0.72
                b_avail_h = in_h * 0.21
                b_cell = min(b_avail_w / g_cols, b_avail_h / g_rows)
                b_kw, b_kh = g_cols * b_cell, g_rows * b_cell
                b_kx = in_cx - b_kw * 0.5
                b_ky = in_y + in_h - b_kh - 2.0
                b_polys = grid_to_closed_polylines(b_grid, b_kx, b_ky, b_cell)
                _add_acrylic_artwork_polylines(
                    entities, mockup_acrylic, b_polys, params, mirror_x, "nameplate_blessing"
                )
                min_stroke_mm = min(min_stroke_mm, b_cell)
                min_gap_mm = min(min_gap_mm, b_cell)

            # Compute vertical bands for Flat No. & Family Name
            top_avail_y = in_y + (in_h * 0.74 if has_blessing else in_h * 0.96)
            bot_avail_y = in_y + in_h * 0.04
            span_h = max(12.0, top_avail_y - bot_avail_y)

            text_rendered = False
            if has_flat and has_family:
                flat_h = span_h * 0.50
                flat_cy = top_avail_y - flat_h * 0.52
                fam_h = span_h * 0.36
                fam_cy = bot_avail_y + fam_h * 0.52

                flat_polys, flat_cell = render_cnc_text_polylines(
                    flat_no, in_cx, flat_cy, in_w * 0.92, flat_h, char_gap_cells=1.15, allow_wrap=False
                )
                if flat_polys:
                    _add_acrylic_artwork_polylines(
                        entities, mockup_acrylic, flat_polys, params, mirror_x, "nameplate_flat_no"
                    )
                    min_stroke_mm = min(min_stroke_mm, flat_cell)
                    min_gap_mm = min(min_gap_mm, flat_cell)
                    text_rendered = True

                fam_polys, fam_cell = render_cnc_text_polylines(
                    family_name, in_cx, fam_cy, in_w * 0.94, fam_h, char_gap_cells=1.05, allow_wrap=True
                )
                if fam_polys:
                    _add_acrylic_artwork_polylines(
                        entities, mockup_acrylic, fam_polys, params, mirror_x, "nameplate_family_name"
                    )
                    min_stroke_mm = min(min_stroke_mm, fam_cell)
                    min_gap_mm = min(min_gap_mm, fam_cell)
                    text_rendered = True
            elif has_flat:
                flat_polys, flat_cell = render_cnc_text_polylines(
                    flat_no, in_cx, bot_avail_y + span_h * 0.5, in_w * 0.92, span_h * 0.66, char_gap_cells=1.15
                )
                if flat_polys:
                    _add_acrylic_artwork_polylines(
                        entities, mockup_acrylic, flat_polys, params, mirror_x, "nameplate_flat_no"
                    )
                    min_stroke_mm = min(min_stroke_mm, flat_cell)
                    min_gap_mm = min(min_gap_mm, flat_cell)
                    text_rendered = True
            elif has_family:
                fam_polys, fam_cell = render_cnc_text_polylines(
                    family_name, in_cx, bot_avail_y + span_h * 0.5, in_w * 0.94, span_h * 0.64,
                    char_gap_cells=1.05, allow_wrap=True,
                )
                if fam_polys:
                    _add_acrylic_artwork_polylines(
                        entities, mockup_acrylic, fam_polys, params, mirror_x, "nameplate_family_name"
                    )
                    min_stroke_mm = min(min_stroke_mm, fam_cell)
                    min_gap_mm = min(min_gap_mm, fam_cell)
                    text_rendered = True

            if not text_rendered and not has_blessing:
                # Fallback clean divider accent bar if all text fields were explicitly emptied
                bar_w = in_w * 0.62
                bar_h = max(6.0, in_h * 0.10)
                bar_poly = rounded_rect_points(
                    in_cx - bar_w * 0.5, in_y + (in_h - bar_h) * 0.5, bar_w, bar_h, 2.0
                )
                _add_acrylic_artwork_polylines(
                    entities, mockup_acrylic, [bar_poly], params, mirror_x, "accent_bar"
                )

    # Also apply optional dogbone relief markers on rectangular alignment slots when dogbone=True
    # (already applied on nikah_gift_stand slot; keep slot check clean)

    bounds = compute_bounds(entities)
    acrylic_outer_count = sum(
        1
        for e in entities
        if e["layer"] == "03_INNER_CUT" and not e.get("meta", {}).get("is_hole", False)
    )

    metrics = {
        "min_stroke_mm": round(min_stroke_mm if min_stroke_mm < 900 else 8.0, 2),
        "min_gap_mm": round(min_gap_mm if min_gap_mm < 900 else 8.0, 2),
        "min_bridge_mm": round(
            min([p["led_bridge_mm"] for p in panels_meta] + [params["frame_border_mm"]]), 2
        ),
        "acrylic_piece_count": acrylic_outer_count,
        "entity_count": len(entities),
        "custom_svg_info": svg_info,
    }

    geometry = {
        "template_id": tid,
        "template_name": TEMPLATE_DEFAULTS[tid]["name"],
        "bounds": bounds,
        "panels": panels_meta,
        "layers": LAYERS,
        "entities": entities,
        "mockup_acrylic": mockup_acrylic,
        "metrics": metrics,
    }

    dfm = run_dfm_check(params, geometry)
    nesting, bom = compute_nesting_and_bom(params, geometry)
    svg_preview = export_svg(geometry, params)

    return {
        "params": params,
        "geometry": geometry,
        "dfm": dfm,
        "nesting": nesting,
        "bom": bom,
        "svg_preview": svg_preview,
    }


def compute_bounds(entities: List[Dict[str, Any]]) -> Dict[str, float]:
    xs: List[float] = []
    ys: List[float] = []
    for e in entities:
        t = e["type"]
        if t == "polyline":
            for p in e["points"]:
                xs.append(p[0])
                ys.append(p[1])
        elif t == "line":
            xs.extend([e["x1"], e["x2"]])
            ys.extend([e["y1"], e["y2"]])
        elif t == "circle":
            xs.extend([e["cx"] - e["r"], e["cx"] + e["r"]])
            ys.extend([e["cy"] - e["r"], e["cy"] + e["r"]])
    if not xs:
        return {"min_x": 0.0, "min_y": 0.0, "max_x": 100.0, "max_y": 100.0, "width_mm": 100.0, "height_mm": 100.0}
    min_x, max_x = min(xs), max(xs)
    min_y, max_y = min(ys), max(ys)
    return {
        "min_x": round(min_x, 2),
        "min_y": round(min_y, 2),
        "max_x": round(max_x, 2),
        "max_y": round(max_y, 2),
        "width_mm": round(max_x - min_x, 2),
        "height_mm": round(max_y - min_y, 2),
    }


# ---------------------------------------------------------------------------
# SendCutSend-Style DFM Preflight Validator
# ---------------------------------------------------------------------------

def run_dfm_check(params: Dict[str, Any], geometry: Dict[str, Any]) -> Dict[str, Any]:
    checks: List[Dict[str, str]] = []
    bit = params["bit_mm"]
    metrics = geometry["metrics"]
    min_stroke = metrics["min_stroke_mm"]
    min_gap = metrics["min_gap_mm"]
    fb = params["frame_border_mm"]
    min_bridge = metrics["min_bridge_mm"]
    piece_count = metrics["acrylic_piece_count"]
    w = params["w_mm"]
    h = params["h_mm"]

    # 1. Bit diameter vs minimum vector stroke & gap
    if min_gap < bit:
        checks.append({
            "level": "fail",
            "code": "BIT_TOO_WIDE",
            "title": f"{bit}mm bit exceeds {min_gap:.1f}mm min gap",
            "detail": f"Switch to a 1.59mm or 2.0mm O-flute bit, or scale panel width up so inner calligraphy gaps exceed {bit}mm.",
        })
    elif min_gap < bit * 1.25 or min_stroke < bit * 1.1:
        checks.append({
            "level": "warn",
            "code": "BIT_TIGHT",
            "title": f"Tight clearance for {bit}mm bit",
            "detail": f"Min stroke {min_stroke:.1f}mm / gap {min_gap:.1f}mm is close to {bit}mm cutter. A 2.0mm bit gives crisper inner corners.",
        })
    else:
        checks.append({
            "level": "pass",
            "code": "BIT_CLEAR",
            "title": f"{bit}mm endmill clears all vectors",
            "detail": f"Min stroke {min_stroke:.1f}mm and min gap {min_gap:.1f}mm clear the {bit}mm bit with margin.",
        })

    # 2. HDHMR frame wall thickness (>= 12mm safe)
    if fb < 8.0:
        checks.append({
            "level": "fail",
            "code": "WALL_TOO_THIN",
            "title": f"HDHMR border {fb:.1f}mm is too fragile",
            "detail": "Increase frame border to at least 12mm to prevent chipping during flute profiling.",
        })
    elif fb < 12.0:
        checks.append({
            "level": "warn",
            "code": "WALL_THIN",
            "title": f"HDHMR border {fb:.1f}mm (< 12mm recommended)",
            "detail": "12mm+ border prevents delamination along outer wood flutes.",
        })
    else:
        checks.append({
            "level": "pass",
            "code": "WALL_OK",
            "title": f"HDHMR frame wall {fb:.1f}mm is solid",
            "detail": "Exceeds 12mm safe minimum for 18mm green HDHMR routing.",
        })

    # 3. Thin bridge width (>= 4mm safe)
    if min_bridge < 4.0:
        checks.append({
            "level": "fail",
            "code": "BRIDGE_THIN",
            "title": f"Thin bridge {min_bridge:.1f}mm (< 4mm min)",
            "detail": "Material wall between rear LED groove / slot and outer edge is under 4mm.",
        })
    elif min_bridge < 6.0:
        checks.append({
            "level": "warn",
            "code": "BRIDGE_TIGHT",
            "title": f"Narrow bridge {min_bridge:.1f}mm",
            "detail": "Keep climb-cut feed moderate near the rear LED channel.",
        })
    else:
        checks.append({
            "level": "pass",
            "code": "BRIDGE_OK",
            "title": f"Minimum bridge {min_bridge:.1f}mm (>= 4mm)",
            "detail": "Safe web thickness around LED channel, keyholes, and slots.",
        })

    # 4. CNC bed fit against 6090 (600x900) and 1325 (1220x2440)
    fits_6090 = (w <= 580.0 and h <= 880.0) or (h <= 580.0 and w <= 880.0)
    fits_1325 = (w <= 1200.0 and h <= 2420.0) or (h <= 1200.0 and w <= 2420.0)
    if not fits_1325:
        checks.append({
            "level": "fail",
            "code": "BED_EXCEEDED",
            "title": f"{w:.0f}×{h:.0f}mm exceeds 1325 (4×8 ft) bed",
            "detail": "Split into modular panels under 1200×2420mm.",
        })
    elif params["sheet_size"] == "6090" and not fits_6090:
        checks.append({
            "level": "fail",
            "code": "BED_6090_EXCEEDED",
            "title": f"{w:.0f}×{h:.0f}mm does not fit 6090 bed",
            "detail": "Switch sheet/router bed to 1325 (1220×2440mm) or scale down below 580×880mm.",
        })
    elif not fits_6090:
        checks.append({
            "level": "pass",
            "code": "BED_1325_OK",
            "title": "Fits 1325 router bed (exceeds 6090)",
            "detail": f"Panel {w:.0f}×{h:.0f}mm nests on 1220×2440mm industrial bed.",
        })
    else:
        checks.append({
            "level": "pass",
            "code": "BED_ALL_OK",
            "title": "Fits both 6090 & 1325 CNC beds",
            "detail": f"Panel {w:.0f}×{h:.0f}mm clears 600×900mm and 1220×2440mm working envelopes.",
        })

    # 5. Floating acrylic pieces & alignment aid
    if piece_count > 1 and not params["include_glue_jig"] and not params["include_align_pocket"]:
        checks.append({
            "level": "warn",
            "code": "FLOATING_PIECES",
            "title": f"{piece_count} separate acrylic pieces with no locating aid",
            "detail": "Enable 1.0mm Align Pocket or 3mm MDF Glue Jig so Alif/star elements align dead straight.",
        })
    else:
        aid = "Align Pocket + Glue Jig" if (params["include_align_pocket"] and params["include_glue_jig"]) else (
            "1.0mm Align Pocket" if params["include_align_pocket"] else "3mm MDF Glue Jig"
        )
        checks.append({
            "level": "pass",
            "code": "FLOATING_INDEXED",
            "title": f"{piece_count} acrylic pieces indexed via {aid}",
            "detail": "Drop-in alignment keeps spacing crisp during hand assembly.",
        })

    # 6. Mirror acrylic check
    if params["mirror_acrylic"]:
        checks.append({
            "level": "pass",
            "code": "ACRYLIC_MIRRORED",
            "title": "03_INNER_CUT mirrored for face-down cutting",
            "detail": "Protects mirror gold backing from hold-down & chip scratches.",
        })
    else:
        checks.append({
            "level": "warn",
            "code": "ACRYLIC_NOT_MIRRORED",
            "title": "Acrylic cut is face-up (not X-mirrored)",
            "detail": "Keep protective film intact or enable Mirror Acrylic for face-down O-flute cutting.",
        })

    fail_c = sum(1 for c in checks if c["level"] == "fail")
    warn_c = sum(1 for c in checks if c["level"] == "warn")
    pass_c = sum(1 for c in checks if c["level"] == "pass")
    status = "fail" if fail_c else ("warn" if warn_c else "pass")
    return {
        "status": status,
        "pass_count": pass_c,
        "warn_count": warn_c,
        "fail_count": fail_c,
        "checks": checks,
    }


# ---------------------------------------------------------------------------
# 2D Sheet Nester & Margin-Lock BOM (INR & MYR)
# ---------------------------------------------------------------------------

def _pack_shelf(
    pieces: List[Dict[str, Any]], sheet_w: float, sheet_h: float, kerf: float
) -> Tuple[int, List[Dict[str, Any]], Dict[str, Any]]:
    """
    2D shelf packer with orientation optimization across multiple sheets.
    Preserves optional batch metadata (order_id, finish, color, product_name) on each placement.
    Returns (sheet_count, placements, remnant_on_last_sheet).
    """
    if not pieces:
        rem_sqft = round((sheet_w * sheet_h) / 92903.04, 2)
        return 0, [], {
            "w_mm": round(sheet_w, 1),
            "h_mm": round(sheet_h, 1),
            "area_sqft": rem_sqft,
            "suggested_use": "Full sheet available",
        }

    placements: List[Dict[str, Any]] = []
    sheet_idx = 0
    cursor_x = kerf
    cursor_y = kerf
    row_h = 0.0

    # Sort pieces tallest-first for tight shelf rows
    ordered = sorted(pieces, key=lambda p: (max(p["w"], p["h"]), p["w"] * p["h"]), reverse=True)

    for p in ordered:
        pw, ph = p["w"], p["h"]
        # Try normal vs 90-deg rotated to see which fits best in current row
        chosen = None
        for rot, (cw, ch) in ((False, (pw, ph)), (True, (ph, pw))):
            if cursor_x + cw + kerf <= sheet_w + 1e-6 and cursor_y + ch + kerf <= sheet_h + 1e-6:
                chosen = (rot, cw, ch)
                break
        if chosen is None:
            # Start new shelf row on same sheet
            cursor_x = kerf
            cursor_y += row_h + kerf
            row_h = 0.0
            for rot, (cw, ch) in ((False, (pw, ph)), (True, (ph, pw))):
                if cursor_x + cw + kerf <= sheet_w + 1e-6 and cursor_y + ch + kerf <= sheet_h + 1e-6:
                    chosen = (rot, cw, ch)
                    break
        if chosen is None:
            # Open new sheet
            sheet_idx += 1
            cursor_x = kerf
            cursor_y = kerf
            row_h = 0.0
            if pw + 2 * kerf <= sheet_w and ph + 2 * kerf <= sheet_h:
                chosen = (False, pw, ph)
            elif ph + 2 * kerf <= sheet_w and pw + 2 * kerf <= sheet_h:
                chosen = (True, ph, pw)
            else:
                chosen = (False, min(pw, sheet_w - 2 * kerf), min(ph, sheet_h - 2 * kerf))

        rot, cw, ch = chosen
        pl: Dict[str, Any] = {
            "sheet": sheet_idx,
            "x": round(cursor_x, 2),
            "y": round(cursor_y, 2),
            "w": round(cw, 2),
            "h": round(ch, 2),
            "rotated": rot,
            "label": p["label"],
        }
        for extra_k in ("order_id", "finish", "color", "product_name"):
            if extra_k in p:
                pl[extra_k] = p[extra_k]
        placements.append(pl)
        cursor_x += cw + kerf
        row_h = max(row_h, ch)

    sheet_count = sheet_idx + 1
    used_h_last = cursor_y + row_h + kerf
    rem_h = max(0.0, sheet_h - used_h_last)
    rem_w = max(0.0, sheet_w - 2 * kerf)
    rem_sqft = (rem_w * rem_h) / 92903.04

    # Check right-side strip if top strip is tiny
    right_rem_w = max(0.0, sheet_w - cursor_x)
    right_rem_sqft = (right_rem_w * row_h) / 92903.04
    if right_rem_sqft > rem_sqft:
        rem_w, rem_h, rem_sqft = right_rem_w, row_h, right_rem_sqft

    nikah_fit = int(rem_w // 165.0) * int(rem_h // 240.0)
    if nikah_fit >= 1:
        suggestion = f"Fits {nikah_fit}× Nikah Gift Stands (zero waste)"
    elif rem_sqft >= 1.5:
        suggestion = "Save to Remnant Rack for 3mm/18mm small plaques"
    else:
        suggestion = "Small trim strip (test cuts / glue blocks)"

    remnant = {
        "w_mm": round(rem_w, 1),
        "h_mm": round(rem_h, 1),
        "area_sqft": round(rem_sqft, 2),
        "suggested_use": suggestion,
    }
    return sheet_count, placements, remnant


def compute_nesting_and_bom(
    params: Dict[str, Any], geometry: Dict[str, Any]
) -> Tuple[Dict[str, Any], Dict[str, Any]]:
    sheet_w, sheet_h = SHEET_SIZES[params["sheet_size"]]
    kerf = params["kerf_mm"]
    qty = params["qty"]
    tid = params["template_id"]
    w = params["w_mm"]
    h = params["h_mm"]

    pieces: List[Dict[str, Any]] = []
    for i in range(1, qty + 1):
        if tid == "allah_muhammad_pair":
            pieces.append({"w": w, "h": h, "label": f"Allah #{i}"})
            pieces.append({"w": w, "h": h, "label": f"Muhammad #{i}"})
        elif tid == "allah_muhammad_arch":
            pieces.append({"w": w, "h": h, "label": f"Allah Arch #{i}"})
            pieces.append({"w": w, "h": h, "label": f"Muhammad Arch #{i}"})
        elif tid == "allah_muhammad_round":
            diam = min(w, h)
            pieces.append({"w": diam, "h": diam, "label": f"Allah Round #{i}"})
            pieces.append({"w": diam, "h": diam, "label": f"Muhammad Round #{i}"})
        elif tid == "makkah_madinah_pair":
            pieces.append({"w": w, "h": h, "label": f"Makkah #{i}"})
            pieces.append({"w": w, "h": h, "label": f"Madinah #{i}"})
        elif tid == "nikah_gift_stand":
            pieces.append({"w": w, "h": h, "label": f"Stand #{i}"})
            pieces.append({"w": w, "h": 56.0, "label": f"Base #{i}"})
        elif tid == "bismillah_foyer":
            pieces.append({"w": w, "h": h, "label": f"Bismillah #{i}"})
        elif tid == "custom_nameplate":
            lbl = params.get("flat_no") or "Nameplate"
            pieces.append({"w": w, "h": h, "label": f"{lbl} #{i}"})
        else:
            pieces.append({"w": w, "h": h, "label": f"MasyaAllah #{i}"})

    sheet_count, placements, remnant = _pack_shelf(pieces, sheet_w, sheet_h, kerf)
    used_area_mm2 = sum(p["w"] * p["h"] for p in placements)
    total_sheet_area_mm2 = sheet_count * sheet_w * sheet_h
    util_pct = round(min(99.5, (used_area_mm2 / total_sheet_area_mm2) * 100.0), 1) if total_sheet_area_mm2 else 0.0

    nesting = {
        "sheet_size": params["sheet_size"],
        "sheet_w_mm": sheet_w,
        "sheet_h_mm": sheet_h,
        "kerf_mm": kerf,
        "qty_units": qty,
        "piece_count": len(pieces),
        "sheet_count": sheet_count,
        "utilization_pct": util_pct,
        "placements": placements,
        "remnant": remnant,
    }

    # --- Margin-Lock BOM (per 1 unit/set, Chennai Parrys Corner batch-nested wholesale rates) ---
    mm2_per_sqft = 92903.04
    unit_wood_mm2 = sum(p["w_mm"] * p["h_mm"] for p in geometry["panels"])
    unit_wood_sqft = (unit_wood_mm2 / mm2_per_sqft) * 1.12  # 12% batch-nested kerf/trim allowance

    unit_felt_mm2 = sum(
        (p["felt_box"]["w"] * p["felt_box"]["h"])
        for p in geometry["panels"]
        if p.get("felt_box")
    )
    unit_felt_sqft = (unit_felt_mm2 / mm2_per_sqft) * 1.10
    unit_acrylic_sqft = max(0.18, unit_felt_sqft * 0.56)  # Batch-nested 3mm cast mirror acrylic

    # LED perimeter in meters
    led_m = 0.0
    if params["include_led"]:
        for p in geometry["panels"]:
            if p.get("felt_box"):
                led_m += (2.0 * (p["w_mm"] + p["h_mm"]) - 80.0) / 1000.0

    # Machine & finishing minutes estimate (batch-nested run time)
    total_flutes = sum(p.get("flute_count", 0) for p in geometry["panels"])
    mach_mins = round(5.0 + unit_wood_sqft * 3.2 + total_flutes * 0.12 + (2.5 if params["include_led"] else 0.0), 1)

    # Unit costs in INR (Chennai Parrys Corner / Richie St bulk wholesale rates)
    c_hdhmr_inr = round(unit_wood_sqft * 78.0, 0)
    c_felt_inr = round(unit_felt_sqft * 68.0, 0)
    c_acrylic_inr = round(unit_acrylic_sqft * 155.0, 0)
    c_led_strip_inr = round(led_m * 65.0, 0) if params["include_led"] else 0.0
    if params["include_led"]:
        c_power_inr = 220.0 if params["led_power"] == "cordless" else 95.0
        power_label = "Cordless USB-C Battery Pack" if params["led_power"] == "cordless" else "12V Slim Plug-In Adapter"
    else:
        c_power_inr = 0.0
        power_label = "No LED Power Supply"
    c_glue_pack_inr = round(55.0 + unit_wood_sqft * 8.0, 0)
    c_machine_inr = round(mach_mins * 2.5, 0)

    # INR -> MYR workshop rate (MY costs ~1/16.5 of INR due to higher local overheads)
    inr_to_myr_cost = 1.0 / 16.5
    items = [
        {
            "name": "18mm Green HDHMR",
            "qty_label": f"{unit_wood_sqft:.2f} sqft",
            "cost_inr": c_hdhmr_inr,
            "cost_myr": round(c_hdhmr_inr * inr_to_myr_cost, 2),
        },
        {
            "name": "9mm Charcoal PET Acoustic Felt",
            "qty_label": f"{unit_felt_sqft:.2f} sqft",
            "cost_inr": c_felt_inr,
            "cost_myr": round(c_felt_inr * inr_to_myr_cost, 2),
        },
        {
            "name": "3mm Mirror Gold Cast Acrylic",
            "qty_label": f"{unit_acrylic_sqft:.2f} sqft",
            "cost_inr": c_acrylic_inr,
            "cost_myr": round(c_acrylic_inr * inr_to_myr_cost, 2),
        },
        {
            "name": "3000K Dotless COB LED Strip",
            "qty_label": f"{led_m:.2f} m" if params["include_led"] else "Off",
            "cost_inr": c_led_strip_inr,
            "cost_myr": round(c_led_strip_inr * inr_to_myr_cost, 2),
        },
        {
            "name": power_label,
            "qty_label": "1 pc" if params["include_led"] else "Off",
            "cost_inr": c_power_inr,
            "cost_myr": round(c_power_inr * inr_to_myr_cost, 2),
        },
        {
            "name": "Adhesive, Keyholes & Safe Pack",
            "qty_label": "1 kit",
            "cost_inr": c_glue_pack_inr,
            "cost_myr": round(c_glue_pack_inr * inr_to_myr_cost, 2),
        },
        {
            "name": "CNC Router & Finishing Time",
            "qty_label": f"{mach_mins:.0f} min",
            "cost_inr": c_machine_inr,
            "cost_myr": round(c_machine_inr * inr_to_myr_cost, 2),
        },
    ]

    unit_cost_inr = round(sum(it["cost_inr"] for it in items), 0)
    unit_cost_myr = round(sum(it["cost_myr"] for it in items), 2)

    # Volume-tuned ~2.15x multiplier (52-62% gross margin), rounded to friendly *99 (INR) and *9 (MYR)
    raw_sell_inr = unit_cost_inr * 2.15
    suggested_sell_inr = max(499.0, round(raw_sell_inr / 100.0) * 100.0 - 1.0)
    gross_profit_inr = round(suggested_sell_inr - unit_cost_inr, 0)
    margin_pct = round((gross_profit_inr / suggested_sell_inr) * 100.0, 1) if suggested_sell_inr else 0.0

    raw_sell_myr = max(unit_cost_myr * 2.15, suggested_sell_inr / 10.0)
    suggested_sell_myr = max(49.0, round(raw_sell_myr / 10.0) * 10.0 - 1.0)
    gross_profit_myr = round(suggested_sell_myr - unit_cost_myr, 2)
    margin_pct_myr = round((gross_profit_myr / suggested_sell_myr) * 100.0, 1) if suggested_sell_myr else 0.0

    bom = {
        "qty": qty,
        "machine_minutes_per_unit": mach_mins,
        "items": items,
        "unit_cost_inr": unit_cost_inr,
        "suggested_sell_inr": suggested_sell_inr,
        "gross_profit_inr": gross_profit_inr,
        "margin_pct": margin_pct,
        "batch_cost_inr": round(unit_cost_inr * qty, 0),
        "batch_revenue_inr": round(suggested_sell_inr * qty, 0),
        "batch_profit_inr": round(gross_profit_inr * qty, 0),
        "unit_cost_myr": unit_cost_myr,
        "suggested_sell_myr": suggested_sell_myr,
        "gross_profit_myr": gross_profit_myr,
        "margin_pct_myr": margin_pct_myr,
        "batch_cost_myr": round(unit_cost_myr * qty, 2),
        "batch_revenue_myr": round(suggested_sell_myr * qty, 2),
    }
    return nesting, bom


# ---------------------------------------------------------------------------
# Color-Coded Multi-Layer DXF Exporter (AutoCAD R12 / AC1009, mm)
# ---------------------------------------------------------------------------

def export_dxf(
    geometry: Dict[str, Any],
    include_layers: Optional[List[str]] = None,
    force_mirror_acrylic: Optional[bool] = None,
) -> str:
    """
    Export geometry to a clean AutoCAD R12/R2000-compatible multi-layer DXF string
    with $INSUNITS=4 (mm), full LAYER table with ACI colors, POLYLINE/VERTEX/SEQEND,
    LINE, and CIRCLE entities.
    """
    entities = geometry["entities"]
    if include_layers is not None:
        layer_set = set(include_layers)
        filtered = [e for e in entities if e["layer"] in layer_set]
    else:
        filtered = list(entities)

    # Optionally override mirroring on 03_INNER_CUT (e.g. for guaranteed face-down pack DXF)
    if force_mirror_acrylic is not None:
        bounds = geometry["bounds"]
        cx_all = (bounds["min_x"] + bounds["max_x"]) * 0.5
        adjusted: List[Dict[str, Any]] = []
        for e in filtered:
            if e["layer"] == "03_INNER_CUT":
                currently_mirrored = bool(e.get("meta", {}).get("mirrored", False))
                if currently_mirrored != force_mirror_acrylic and e["type"] == "polyline":
                    pts = [_round_pt(2.0 * cx_all - p[0], p[1]) for p in e["points"]]
                    pts.reverse()
                    e = dict(e, points=pts, meta=dict(e.get("meta", {}), mirrored=force_mirror_acrylic))
            adjusted.append(e)
        filtered = adjusted

    b = compute_bounds(filtered) if filtered else geometry["bounds"]
    active_layers = [
        name for name in LAYERS.keys() if (include_layers is None or name in include_layers)
    ]

    lines: List[str] = []

    def _pair(code: int, value: Any) -> None:
        lines.append(str(code))
        lines.append(str(value))

    # --- HEADER ---
    _pair(0, "SECTION")
    _pair(2, "HEADER")
    _pair(9, "$ACADVER")
    _pair(1, "AC1009")
    _pair(9, "$INSUNITS")
    _pair(70, 4)  # 4 = millimeters
    _pair(9, "$MEASUREMENT")
    _pair(70, 1)  # 1 = metric
    _pair(9, "$EXTMIN")
    _pair(10, f"{b['min_x']:.4f}")
    _pair(20, f"{b['min_y']:.4f}")
    _pair(30, "0.0000")
    _pair(9, "$EXTMAX")
    _pair(10, f"{b['max_x']:.4f}")
    _pair(20, f"{b['max_y']:.4f}")
    _pair(30, "0.0000")
    _pair(0, "ENDSEC")

    # --- TABLES ---
    _pair(0, "SECTION")
    _pair(2, "TABLES")

    # LTYPE table
    _pair(0, "TABLE")
    _pair(2, "LTYPE")
    _pair(70, 1)
    _pair(0, "LTYPE")
    _pair(2, "CONTINUOUS")
    _pair(70, 0)
    _pair(3, "Solid line")
    _pair(72, 65)
    _pair(73, 0)
    _pair(40, "0.0")
    _pair(0, "ENDTAB")

    # LAYER table
    _pair(0, "TABLE")
    _pair(2, "LAYER")
    _pair(70, len(active_layers))
    for lname in active_layers:
        linfo = LAYERS[lname]
        _pair(0, "LAYER")
        _pair(2, lname)
        _pair(70, 0)
        _pair(62, linfo["aci"])
        _pair(6, "CONTINUOUS")
    _pair(0, "ENDTAB")

    _pair(0, "ENDSEC")

    # --- ENTITIES ---
    _pair(0, "SECTION")
    _pair(2, "ENTITIES")

    for e in filtered:
        lname = e["layer"]
        etype = e["type"]
        if etype == "line":
            _pair(0, "LINE")
            _pair(8, lname)
            _pair(10, f"{e['x1']:.4f}")
            _pair(20, f"{e['y1']:.4f}")
            _pair(30, "0.0000")
            _pair(11, f"{e['x2']:.4f}")
            _pair(21, f"{e['y2']:.4f}")
            _pair(31, "0.0000")
        elif etype == "circle":
            _pair(0, "CIRCLE")
            _pair(8, lname)
            _pair(10, f"{e['cx']:.4f}")
            _pair(20, f"{e['cy']:.4f}")
            _pair(30, "0.0000")
            _pair(40, f"{e['r']:.4f}")
        elif etype == "polyline":
            pts = e["points"]
            if len(pts) < 2:
                continue
            closed = bool(e.get("closed", True))
            _pair(0, "POLYLINE")
            _pair(8, lname)
            _pair(66, 1)
            _pair(10, "0.0000")
            _pair(20, "0.0000")
            _pair(30, "0.0000")
            _pair(70, 1 if closed else 0)
            for px, py in pts:
                _pair(0, "VERTEX")
                _pair(8, lname)
                _pair(10, f"{px:.4f}")
                _pair(20, f"{py:.4f}")
                _pair(30, "0.0000")
            _pair(0, "SEQEND")
            _pair(8, lname)

    _pair(0, "ENDSEC")
    _pair(0, "EOF")
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------------------
# DXF Self-Validator
# ---------------------------------------------------------------------------

def validate_dxf(dxf_text: str) -> Dict[str, Any]:
    """
    Parse and verify DXF structural integrity:
    - HEADER, TABLES, ENTITIES, EOF present
    - $INSUNITS = 4 (mm)
    - Entity count > 0, valid finite numeric coordinates, balanced POLYLINE/SEQEND
    - Declared & used layers
    """
    raw_lines = [ln.strip() for ln in dxf_text.splitlines() if ln.strip() != ""]
    errors: List[str] = []
    if len(raw_lines) % 2 != 0:
        errors.append("Odd number of DXF lines (broken code/value pairing)")

    pairs: List[Tuple[int, str]] = []
    for i in range(0, len(raw_lines) - 1, 2):
        try:
            code = int(raw_lines[i])
        except ValueError:
            errors.append(f"Non-integer group code at line {i + 1}: {raw_lines[i]}")
            continue
        pairs.append((code, raw_lines[i + 1]))

    sections_seen: List[str] = []
    layers_defined: List[str] = []
    layers_used: Dict[str, int] = {}
    entity_counts: Dict[str, int] = {}
    insunits: Optional[int] = None
    has_eof = False
    in_section = ""
    in_table = ""
    in_polyline = False
    poly_vertices = 0
    xs: List[float] = []
    ys: List[float] = []

    i = 0
    n = len(pairs)
    while i < n:
        code, val = pairs[i]
        if code == 0 and val == "SECTION" and i + 1 < n and pairs[i + 1][0] == 2:
            in_section = pairs[i + 1][1]
            sections_seen.append(in_section)
            i += 2
            continue
        if code == 0 and val == "ENDSEC":
            in_section = ""
            i += 1
            continue
        if code == 0 and val == "EOF":
            has_eof = True
            i += 1
            continue

        if in_section == "HEADER":
            if code == 9 and val == "$INSUNITS" and i + 1 < n and pairs[i + 1][0] == 70:
                try:
                    insunits = int(pairs[i + 1][1])
                except ValueError:
                    errors.append("Invalid $INSUNITS value")
        elif in_section == "TABLES":
            if code == 0 and val == "TABLE" and i + 1 < n and pairs[i + 1][0] == 2:
                in_table = pairs[i + 1][1]
            elif code == 0 and val == "ENDTAB":
                in_table = ""
            elif in_table == "LAYER" and code == 0 and val == "LAYER":
                # Look ahead for layer name (code 2)
                if i + 1 < n and pairs[i + 1][0] == 2:
                    layers_defined.append(pairs[i + 1][1])
        elif in_section == "ENTITIES":
            if code == 0:
                if val in ("LINE", "CIRCLE", "POLYLINE", "LWPOLYLINE"):
                    entity_counts[val] = entity_counts.get(val, 0) + 1
                    if val == "POLYLINE":
                        if in_polyline:
                            errors.append("Nested POLYLINE without SEQEND")
                        in_polyline = True
                        poly_vertices = 0
                elif val == "VERTEX":
                    if not in_polyline:
                        errors.append("VERTEX outside POLYLINE")
                    poly_vertices += 1
                elif val == "SEQEND":
                    if not in_polyline:
                        errors.append("SEQEND without POLYLINE")
                    elif poly_vertices < 2:
                        errors.append("POLYLINE has fewer than 2 vertices")
                    in_polyline = False
            elif code == 8:
                layers_used[val] = layers_used.get(val, 0) + 1
            elif code in (10, 11, 20, 21, 30, 31, 40):
                try:
                    num = float(val)
                    if not math.isfinite(num):
                        errors.append(f"Non-finite coordinate {val}")
                    elif code in (10, 11):
                        xs.append(num)
                    elif code in (20, 21):
                        ys.append(num)
                except ValueError:
                    errors.append(f"Invalid float coordinate at code {code}: {val}")
        i += 1

    if in_polyline:
        errors.append("Unclosed POLYLINE at end of ENTITIES")
    for req in ("HEADER", "TABLES", "ENTITIES"):
        if req not in sections_seen:
            errors.append(f"Missing required section: {req}")
    if not has_eof:
        errors.append("Missing EOF marker")
    if insunits != 4:
        errors.append(f"Expected $INSUNITS=4 (mm), got {insunits}")
    total_entities = sum(entity_counts.values())
    if total_entities == 0:
        errors.append("No geometric entities found")

    return {
        "valid": len(errors) == 0,
        "errors": errors,
        "sections": sections_seen,
        "insunits": insunits,
        "entity_count": total_entities,
        "entity_counts": entity_counts,
        "layers_defined": layers_defined,
        "layers_used": sorted(layers_used.keys()),
        "bounds": {
            "min_x": round(min(xs), 3) if xs else 0.0,
            "max_x": round(max(xs), 3) if xs else 0.0,
            "min_y": round(min(ys), 3) if ys else 0.0,
            "max_y": round(max(ys), 3) if ys else 0.0,
        },
    }


# ---------------------------------------------------------------------------
# Color-Coded 1:1 mm SVG Exporter
# ---------------------------------------------------------------------------

def export_svg(geometry: Dict[str, Any], params: Dict[str, Any]) -> str:
    """Export 1:1 mm color-coded vector SVG (Y-flipped to standard SVG Y-down)."""
    b = geometry["bounds"]
    pad = 12.0
    vw = b["width_mm"] + 2 * pad
    vh = b["height_mm"] + 2 * pad
    ox = b["min_x"] - pad
    max_y = b["max_y"] + pad

    def _ty(y: float) -> float:
        return round(max_y - y, 3)

    def _tx(x: float) -> float:
        return round(x - ox, 3)

    # Group entities by layer in logical drawing order
    by_layer: Dict[str, List[Dict[str, Any]]] = {k: [] for k in LAYERS}
    for e in geometry["entities"]:
        by_layer.setdefault(e["layer"], []).append(e)

    draw_order = [
        "06_FLUTE_GROOVES",
        "02_LED_CHANNEL",
        "05_GLUE_JIG",
        "01_POCKET_ALIGN",
        "03_INNER_CUT",
        "07_REG_PINS",
        "04_OUTER_PROFILE",
    ]

    safe_title = html.escape(f"Salma Studio CNC Vector — {geometry['template_name']} ({params['order_id']})")
    parts: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{vw:.2f}mm" height="{vh:.2f}mm" '
        f'viewBox="0 0 {vw:.2f} {vh:.2f}">',
        f"  <title>{safe_title}</title>",
        '  <rect x="0" y="0" width="100%" height="100%" fill="#FAF7F2"/>',
    ]

    stroke_widths = {
        "04_OUTER_PROFILE": 1.1,
        "03_INNER_CUT": 0.9,
        "01_POCKET_ALIGN": 0.7,
        "02_LED_CHANNEL": 0.85,
        "05_GLUE_JIG": 0.65,
        "06_FLUTE_GROOVES": 0.55,
        "07_REG_PINS": 0.8,
    }
    dash_arrays = {
        "02_LED_CHANNEL": ' stroke-dasharray="4 2.5"',
        "05_GLUE_JIG": ' stroke-dasharray="3 2"',
    }

    for lname in draw_order:
        ents = by_layer.get(lname, [])
        if not ents:
            continue
        color = LAYERS[lname]["color"]
        sw = stroke_widths.get(lname, 0.8)
        dash = dash_arrays.get(lname, "")
        parts.append(
            f'  <g id="{lname}" fill="none" stroke="{color}" stroke-width="{sw}" '
            f'stroke-linecap="round" stroke-linejoin="round"{dash}>'
        )
        for e in ents:
            et = e["type"]
            if et == "polyline":
                pts_str = " ".join(f"{_tx(p[0])},{_ty(p[1])}" for p in e["points"])
                tag = "polygon" if e.get("closed", True) else "polyline"
                parts.append(f'    <{tag} points="{pts_str}"/>')
            elif et == "line":
                parts.append(
                    f'    <line x1="{_tx(e["x1"])}" y1="{_ty(e["y1"])}" '
                    f'x2="{_tx(e["x2"])}" y2="{_ty(e["y2"])}"/>'
                )
            elif et == "circle":
                parts.append(
                    f'    <circle cx="{_tx(e["cx"])}" cy="{_ty(e["cy"])}" r="{e["r"]:.3f}"/>'
                )
        parts.append("  </g>")

    parts.append("</svg>")
    return "\n".join(parts)


def _resolve_finish_palette(finish_raw: Any) -> Dict[str, str]:
    """Map Salma Designs colorway names to exact mockup rendering palettes."""
    f_low = str(finish_raw or "Burmese Teak").strip().lower()
    if "white" in f_low and "black" in f_low:
        if f_low.index("white") < f_low.index("black"):
            # White & Black: slim matte-black fluted frame, alabaster white panel, matte jet-black art
            return {
                "id": "white_black",
                "wood_base": "#1A1918",
                "wood_dark": "#0D0C0B",
                "panel_fill": "#F5F2EC",
                "panel_stroke": "#D8D2C6",
                "art_fill": "#181716",
                "art_stroke": "#181716",
                "hairline": "#181716",
                "wall_led": "#2A2623",
                "wall_off": "#E4DED4",
            }
        # Black & White: matte jet-black fluted frame, obsidian panel, crisp pearl-white art
        return {
            "id": "black_white",
            "wood_base": "#151414",
            "wood_dark": "#090909",
            "panel_fill": "#1D1C1C",
            "panel_stroke": "#333131",
            "art_fill": "#F7F5F0",
            "art_stroke": "#FFFFFF",
            "hairline": "#F7F5F0",
            "wall_led": "#191614",
            "wall_off": "#2C2825",
        }
    if "ivory" in f_low or "oak" in f_low:
        return {
            "id": "ivory_oak",
            "wood_base": "#C9A87C",
            "wood_dark": "#9E7C52",
            "panel_fill": "#F4EFE6",
            "panel_stroke": "#DDD3C2",
            "art_fill": "url(#champagneGrad)",
            "art_stroke": "#C69F59",
            "hairline": "url(#champagneGrad)",
            "wall_led": "#2B2621",
            "wall_off": "#E9E3D9",
        }
    if "obsidian" in f_low or "matte black" in f_low:
        return {
            "id": "matte_obsidian",
            "wood_base": "#262320",
            "wood_dark": "#141210",
            "panel_fill": "#1E1C1B",
            "panel_stroke": "#36322F",
            "art_fill": "url(#goldGrad)",
            "art_stroke": "#FCE8B2",
            "hairline": "url(#goldGrad)",
            "wall_led": "#171310",
            "wall_off": "#25201C",
        }
    if "walnut" in f_low:
        return {
            "id": "smoked_walnut",
            "wood_base": "#523522",
            "wood_dark": "#321F13",
            "panel_fill": "#22201F",
            "panel_stroke": "#3D3834",
            "art_fill": "url(#goldGrad)",
            "art_stroke": "#FCE8B2",
            "hairline": "url(#goldGrad)",
            "wall_led": "#171310",
            "wall_off": "#25201C",
        }
    if "white" in f_low:
        return {
            "id": "white_black",
            "wood_base": "#1A1918",
            "wood_dark": "#0D0C0B",
            "panel_fill": "#F5F2EC",
            "panel_stroke": "#D8D2C6",
            "art_fill": "#181716",
            "art_stroke": "#181716",
            "hairline": "#181716",
            "wall_led": "#2A2623",
            "wall_off": "#E4DED4",
        }
    if "black" in f_low:
        return {
            "id": "black_white",
            "wood_base": "#151414",
            "wood_dark": "#090909",
            "panel_fill": "#1D1C1C",
            "panel_stroke": "#333131",
            "art_fill": "#F7F5F0",
            "art_stroke": "#FFFFFF",
            "hairline": "#F7F5F0",
            "wall_led": "#191614",
            "wall_off": "#2C2825",
        }
    # Default: Burmese Teak / Teak & Gold
    return {
        "id": "burmese_teak",
        "wood_base": "#7A4B2A",
        "wood_dark": "#4A2B16",
        "panel_fill": "#22201F",
        "panel_stroke": "#3D3834",
        "art_fill": "url(#goldGrad)",
        "art_stroke": "#FCE8B2",
        "hairline": "url(#goldGrad)",
        "wall_led": "#171310",
        "wall_off": "#25201C",
    }


def export_mockup_svg(geometry: Dict[str, Any], params: Dict[str, Any]) -> str:
    """
    Render a colorway-aware Lit Wall Mockup SVG across ALL 7 templates:
    - Burmese Teak / Teak & Gold, White & Black, Black & White, Ivory & Oak, Smoked Walnut, Matte Obsidian
    - True arched silhouettes (allah_muhammad_arch), circular frames with circular halos (allah_muhammad_round),
      and crisp compound-vector Holy Kaaba & Masjid an-Nabawi reliefs (makkah_madinah_pair).
    """
    b = geometry["bounds"]
    min_x, min_y, max_x, max_y = b["min_x"], b["min_y"], b["max_x"], b["max_y"]
    pad = max(28.0, (max_x - min_x) * 0.09)
    vw = (max_x - min_x) + pad * 2
    vh = (max_y - min_y) + pad * 2

    def _tx(x: float) -> str:
        return f"{(x - min_x + pad):.2f}"

    def _ty(y: float) -> str:
        return f"{(max_y - y + pad):.2f}"

    pal = _resolve_finish_palette(params.get("finish"))
    wood_base = pal["wood_base"]
    wood_dark = pal["wood_dark"]
    panel_fill = pal["panel_fill"]
    panel_stroke = pal["panel_stroke"]
    art_fill = pal["art_fill"]
    art_stroke = pal["art_stroke"]
    hairline = pal["hairline"]

    led_on = bool(params.get("include_led", True) and params.get("led", True))
    wall_bg = pal["wall_led"] if led_on else pal["wall_off"]

    by_layer: Dict[str, List[Dict[str, Any]]] = {}
    for e in geometry["entities"]:
        by_layer.setdefault(e["layer"], []).append(e)

    front_outers = [
        e for e in by_layer.get("04_OUTER_PROFILE", [])
        if e["type"] == "polyline" and e.get("meta", {}).get("kind") not in ("keyhole", "stand_slot")
    ]
    stand_slots = [
        e for e in by_layer.get("04_OUTER_PROFILE", [])
        if e["type"] == "polyline" and e.get("meta", {}).get("kind") == "stand_slot"
    ]

    parts: List[str] = [
        f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {vw:.2f} {vh:.2f}" '
        f'data-finish="{pal["id"]}" style="width:100%;height:auto;display:block;">',
        "  <defs>",
        '    <linearGradient id="goldGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
        '      <stop offset="0%" stop-color="#FCE5A8"/>',
        '      <stop offset="50%" stop-color="#D7A74E"/>',
        '      <stop offset="100%" stop-color="#9A7127"/>',
        "    </linearGradient>",
        '    <linearGradient id="champagneGrad" x1="0%" y1="0%" x2="100%" y2="100%">',
        '      <stop offset="0%" stop-color="#EBD5A3"/>',
        '      <stop offset="50%" stop-color="#C8A25A"/>',
        '      <stop offset="100%" stop-color="#9E7B3B"/>',
        "    </linearGradient>",
        '    <filter id="ledHalo" x="-30%" y="-30%" width="160%" height="160%">',
        '      <feGaussianBlur stdDeviation="12" result="blur"/>',
        '      <feMerge><feMergeNode in="blur"/><feMergeNode in="SourceGraphic"/></feMerge>',
        "    </filter>",
        "  </defs>",
        f'  <rect x="0" y="0" width="100%" height="100%" fill="{wall_bg}"/>',
    ]

    # 1. Warm 3000K LED Halo behind outer panels (follows rect, arch, or round profile!)
    if led_on:
        parts.append('  <g filter="url(#ledHalo)" opacity="0.88">')
        for e in front_outers:
            if e.get("meta", {}).get("kind") == "stand_base":
                continue
            pts = " ".join(f"{_tx(p[0])},{_ty(p[1])}" for p in e["points"])
            parts.append(f'    <polygon points="{pts}" fill="none" stroke="#FFB95C" stroke-width="10"/>')
        parts.append("  </g>")

    # 2. Wood / Matte Frame Outer Profile
    parts.append('  <g id="04_OUTER_PROFILE">')
    for e in front_outers:
        pts = " ".join(f"{_tx(p[0])},{_ty(p[1])}" for p in e["points"])
        parts.append(f'    <polygon points="{pts}" fill="{wood_base}" stroke="{wood_dark}" stroke-width="2.2"/>')
    for e in stand_slots:
        pts = " ".join(f"{_tx(p[0])},{_ty(p[1])}" for p in e["points"])
        parts.append(f'    <polygon points="{pts}" fill="{wood_dark}" stroke="{wood_dark}" stroke-width="1.2"/>')
    parts.append("  </g>")

    # 3. Fluted Wood Grooves
    parts.append('  <g id="06_FLUTE_GROOVES">')
    for e in by_layer.get("06_FLUTE_GROOVES", []):
        if e["type"] == "line":
            parts.append(
                f'    <line x1="{_tx(e["x1"])}" y1="{_ty(e["y1"])}" '
                f'x2="{_tx(e["x2"])}" y2="{_ty(e["y2"])}" stroke="{wood_dark}" stroke-width="2.2" opacity="0.72"/>'
            )
    parts.append("  </g>")

    # 4. Recessed Panel Face (true rect, arch, or round shape in selected colorway!)
    tid = str(params.get("template_id") or geometry.get("template_id") or "allah_muhammad_pair")
    border_mm = float(params.get("frame_border_mm") or TEMPLATE_DEFAULTS.get(tid, {}).get("frame_border_mm", 22.0))
    felt_panels = [p for p in geometry.get("panels", []) if p.get("felt_box")]

    parts.append('  <g id="01_POCKET_ALIGN">')
    for pmeta in felt_panels:
        shape = pmeta.get("shape", "rect")
        if shape == "round" and pmeta.get("r_felt"):
            parts.append(
                f'    <circle cx="{_tx(pmeta["cx"])}" cy="{_ty(pmeta["cy"])}" r="{pmeta["r_felt"]:.2f}" '
                f'fill="{panel_fill}" stroke="{panel_stroke}" stroke-width="1.4"/>'
            )
        elif shape == "arch" and pmeta.get("felt_points"):
            pts = " ".join(f"{_tx(p[0])},{_ty(p[1])}" for p in pmeta["felt_points"])
            parts.append(
                f'    <polygon points="{pts}" fill="{panel_fill}" stroke="{panel_stroke}" stroke-width="1.4"/>'
            )
        else:
            fb_box = pmeta["felt_box"]
            parts.append(
                f'    <rect x="{_tx(fb_box["x"])}" y="{_ty(fb_box["y"] + fb_box["h"])}" '
                f'width="{fb_box["w"]:.2f}" height="{fb_box["h"]:.2f}" rx="2" '
                f'fill="{panel_fill}" stroke="{panel_stroke}" stroke-width="1.4"/>'
            )
    parts.append("  </g>")

    # Helper to emit compound evenodd SVG paths from right-reading mockup_acrylic polylines
    def _emit_vector_artwork() -> None:
        acrylic_src = geometry.get("mockup_acrylic") or by_layer.get("03_INNER_CUT", [])
        grouped: Dict[str, List[List[List[float]]]] = {}
        group_order: List[str] = []
        for idx_e, e in enumerate(acrylic_src):
            if e["type"] != "polyline" or len(e["points"]) < 3:
                continue
            gkey = str(e.get("meta", {}).get("group") or f"poly_{idx_e}")
            if gkey not in grouped:
                grouped[gkey] = []
                group_order.append(gkey)
            grouped[gkey].append(e["points"])
        for gkey in group_order:
            subpaths: List[str] = []
            for poly in grouped[gkey]:
                coords = " ".join(
                    f"{'M' if i == 0 else 'L'}{_tx(pt[0])},{_ty(pt[1])}"
                    for i, pt in enumerate(poly)
                )
                subpaths.append(coords + " Z")
            d_attr = " ".join(subpaths)
            parts.append(
                f'    <path d="{d_attr}" fill="{art_fill}" fill-rule="evenodd" '
                f'stroke="{art_stroke}" stroke-width="0.65" stroke-linejoin="round"/>'
            )

    # 5. Calligraphy / Architectural Relief Layer
    parts.append('  <g id="03_INNER_CUT">')
    has_custom_svg = bool(str(params.get("custom_svg") or "").strip())
    if has_custom_svg or tid == "makkah_madinah_pair":
        _emit_vector_artwork()
    elif tid == "allah_muhammad_arch" and len(felt_panels) >= 2:
        labels = ["الله", "محمد"]
        for idx, pmeta in enumerate(felt_panels[:2]):
            ox, oy = pmeta["ox"], pmeta["oy"]
            pw, ph = pmeta["w_mm"], pmeta["h_mm"]
            pr = float(pmeta.get("pointed_ratio", 0.0))
            fb_box = pmeta["felt_box"]
            fw, fh = fb_box["w"], fb_box["h"]
            hair_inset = border_mm + min(fw, fh) * 0.055
            hair_pts = arch_profile_points(ox, oy, pw, ph, hair_inset, 2.0, pr, arc_segs=32)
            pts_str = " ".join(f"{_tx(p[0])},{_ty(p[1])}" for p in hair_pts)
            parts.append(
                f'    <polygon points="{pts_str}" fill="none" stroke="{hairline}" '
                f'stroke-width="2.2" opacity="0.90"/>'
            )
            cx_mm = fb_box["x"] + fw * 0.5
            cy_mm = fb_box["y"] + fh * 0.44
            fsize = min(fw * 0.46, fh * 0.34)
            parts.append(
                f'    <text x="{_tx(cx_mm)}" y="{float(_ty(cy_mm)) + fsize * 0.24:.2f}" '
                f'text-anchor="middle" direction="rtl" unicode-bidi="embed" '
                f'font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" '
                f'font-size="{fsize:.1f}" font-weight="700" fill="{art_fill}" '
                f'stroke="{art_stroke}" stroke-width="0.2">{labels[idx]}</text>'
            )
    elif tid == "allah_muhammad_round" and len(felt_panels) >= 2:
        labels = ["الله", "محمد"]
        for idx, pmeta in enumerate(felt_panels[:2]):
            cx_mm = pmeta["cx"]
            cy_mm = pmeta["cy"]
            r_felt = pmeta["r_felt"]
            r_ring = r_felt * 0.87
            fsize = r_felt * 0.72
            parts.append(
                f'    <circle cx="{_tx(cx_mm)}" cy="{_ty(cy_mm)}" r="{r_ring:.2f}" '
                f'fill="none" stroke="{hairline}" stroke-width="2.2" opacity="0.90"/>'
            )
            parts.append(
                f'    <text x="{_tx(cx_mm)}" y="{float(_ty(cy_mm)) + fsize * 0.25:.2f}" '
                f'text-anchor="middle" direction="rtl" unicode-bidi="embed" '
                f'font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" '
                f'font-size="{fsize:.1f}" font-weight="700" fill="{art_fill}" '
                f'stroke="{art_stroke}" stroke-width="0.2">{labels[idx]}</text>'
            )
    elif tid == "allah_muhammad_pair" and len(felt_panels) >= 2:
        labels = ["الله", "محمد"]
        for idx, pmeta in enumerate(felt_panels[:2]):
            fb_box = pmeta["felt_box"]
            fx, fy, fw, fh = fb_box["x"], fb_box["y"], fb_box["w"], fb_box["h"]
            cx_mm = fx + fw * 0.5
            cy_mm = fy + fh * 0.5
            inset = min(fw, fh) * 0.08
            bx = float(_tx(fx + inset))
            by = float(_ty(fy + fh - inset))
            bw = fw - inset * 2
            bh = fh - inset * 2
            fsize = min(fw, fh) * 0.46
            parts.append(
                f'    <rect x="{bx:.2f}" y="{by:.2f}" width="{bw:.2f}" height="{bh:.2f}" '
                f'fill="none" stroke="{hairline}" stroke-width="2.4" opacity="0.92"/>'
            )
            parts.append(
                f'    <text x="{_tx(cx_mm)}" y="{float(_ty(cy_mm)) + fsize * 0.24:.2f}" '
                f'text-anchor="middle" direction="rtl" unicode-bidi="embed" '
                f'font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" '
                f'font-size="{fsize:.1f}" font-weight="700" fill="{art_fill}" '
                f'stroke="{art_stroke}" stroke-width="0.2">{labels[idx]}</text>'
            )
    elif tid == "custom_nameplate" and felt_panels:
        # 1) Left 8-point star crest on fluted wood band (from right-reading mockup_acrylic)
        acrylic_src = geometry.get("mockup_acrylic") or by_layer.get("03_INNER_CUT", [])
        star_polys = [
            e["points"]
            for e in acrylic_src
            if e["type"] == "polyline" and e.get("meta", {}).get("kind") == "entrance_star" and len(e["points"]) >= 3
        ]
        if star_polys:
            subpaths: List[str] = []
            for poly in star_polys:
                coords = " ".join(
                    f"{'M' if i == 0 else 'L'}{_tx(pt[0])},{_ty(pt[1])}"
                    for i, pt in enumerate(poly)
                )
                subpaths.append(coords + " Z")
            parts.append(
                f'    <path d="{" ".join(subpaths)}" fill="{art_fill}" fill-rule="evenodd" '
                f'stroke="{art_stroke}" stroke-width="0.65" stroke-linejoin="round"/>'
            )

        # 2) Right recessed panel hairline border + Arabic blessing + Flat No. + Family Name
        fb_box = felt_panels[0]["felt_box"]
        fx, fy, fw, fh = fb_box["x"], fb_box["y"], fb_box["w"], fb_box["h"]
        cx_mm = fx + fw * 0.5
        inset = min(fw, fh) * 0.065
        bx = float(_tx(fx + inset))
        by = float(_ty(fy + fh - inset))
        bw = max(10.0, fw - inset * 2)
        bh = max(10.0, fh - inset * 2)
        parts.append(
            f'    <rect x="{bx:.2f}" y="{by:.2f}" width="{bw:.2f}" height="{bh:.2f}" rx="2.5" '
            f'fill="none" stroke="{hairline}" stroke-width="2.0" opacity="0.90"/>'
        )

        blessing_txt = str(params.get("blessing") if params.get("blessing") is not None else "ما شاء الله").strip()
        flat_txt = str(params.get("flat_no") if params.get("flat_no") is not None else "B-402").strip()
        fam_txt = str(params.get("family_name") if params.get("family_name") is not None else "BAITUL RAHMAN").strip()

        if blessing_txt:
            b_size = min(bw * 0.14, bh * 0.20)
            b_y = float(_ty(fy + fh - inset - bh * 0.19)) + b_size * 0.28
            parts.append(
                f'    <text x="{_tx(cx_mm)}" y="{b_y:.2f}" '
                f'text-anchor="middle" direction="rtl" unicode-bidi="embed" '
                f'font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" '
                f'font-size="{b_size:.1f}" font-weight="700" fill="{art_fill}" '
                f'stroke="{art_stroke}" stroke-width="0.25">{html.escape(blessing_txt)}</text>'
            )

        if flat_txt:
            flat_chars = max(1, len(flat_txt))
            f_size = min(bh * (0.31 if blessing_txt else 0.38), (bw * 0.86) / (flat_chars * 0.62))
            f_size = max(8.0, f_size)
            f_y_frac = 0.54 if blessing_txt else (0.44 if fam_txt else 0.54)
            f_y = float(_ty(fy + fh - inset - bh * f_y_frac)) + f_size * 0.34
            parts.append(
                f'    <text x="{_tx(cx_mm)}" y="{f_y:.2f}" '
                f'text-anchor="middle" letter-spacing="1.4" '
                f'font-family="\'Plus Jakarta Sans\', \'Inter\', \'Helvetica Neue\', Arial, sans-serif" '
                f'font-size="{f_size:.1f}" font-weight="800" fill="{art_fill}" '
                f'stroke="{art_stroke}" stroke-width="0.25">{html.escape(flat_txt)}</text>'
            )

        if flat_txt and fam_txt:
            div_y = float(_ty(fy + fh - inset - bh * (0.70 if blessing_txt else 0.62)))
            div_w = bw * 0.52
            div_x1 = float(_tx(cx_mm)) - div_w * 0.5
            parts.append(
                f'    <line x1="{div_x1:.2f}" y1="{div_y:.2f}" x2="{div_x1 + div_w:.2f}" y2="{div_y:.2f}" '
                f'stroke="{hairline}" stroke-width="1.2" opacity="0.65"/>'
            )

        if fam_txt:
            fam_chars = max(1, len(fam_txt))
            nm_size = min(bh * 0.145, (bw * 0.88) / (fam_chars * 0.64))
            nm_size = max(6.5, nm_size)
            nm_y_frac = 0.84 if blessing_txt else (0.78 if flat_txt else 0.54)
            nm_y = float(_ty(fy + fh - inset - bh * nm_y_frac)) + nm_size * 0.34
            parts.append(
                f'    <text x="{_tx(cx_mm)}" y="{nm_y:.2f}" '
                f'text-anchor="middle" letter-spacing="1.6" '
                f'font-family="\'Plus Jakarta Sans\', \'Inter\', \'Helvetica Neue\', Arial, sans-serif" '
                f'font-size="{nm_size:.1f}" font-weight="600" fill="{art_fill}" '
                f'opacity="0.94">{html.escape(fam_txt.upper())}</text>'
            )
    elif tid in ("bismillah_foyer", "masyaallah_entrance", "nikah_gift_stand") and felt_panels:
        fb_box = felt_panels[0]["felt_box"]
        fx, fy, fw, fh = fb_box["x"], fb_box["y"], fb_box["w"], fb_box["h"]
        cx_mm = fx + fw * 0.5
        cy_mm = fy + fh * 0.5
        inset = min(fw, fh) * 0.08
        bx = float(_tx(fx + inset))
        by = float(_ty(fy + fh - inset))
        bw = fw - inset * 2
        bh = fh - inset * 2
        text_map = {
            "bismillah_foyer": ("بسم الله", min(fw * 0.26, fh * 0.46)),
            "masyaallah_entrance": ("ما شاء الله", min(fw * 0.24, fh * 0.44)),
            "nikah_gift_stand": ("الله", min(fw, fh) * 0.48),
        }
        ar_text, fsize = text_map[tid]
        explicit_ar = str(params.get("arabic_text") or "").strip()
        pname_l = str(params.get("product_name") or "").lower()
        if explicit_ar:
            ar_text = explicit_ar
            fsize = min(fw * 0.22, fh * 0.42)
        elif tid == "bismillah_foyer":
            if "alhamdulillah" in pname_l:
                ar_text = "الحمد لله"
                fsize = min(fw * 0.24, fh * 0.44)
            elif "subhanallah" in pname_l and "3-pc" not in pname_l:
                ar_text = "سبحان الله"
                fsize = min(fw * 0.22, fh * 0.42)
            elif "allahu akbar" in pname_l:
                ar_text = "الله أكبر"
                fsize = min(fw * 0.24, fh * 0.44)
        parts.append(
            f'    <rect x="{bx:.2f}" y="{by:.2f}" width="{bw:.2f}" height="{bh:.2f}" '
            f'fill="none" stroke="{hairline}" stroke-width="2.2" opacity="0.92"/>'
        )
        parts.append(
            f'    <text x="{_tx(cx_mm)}" y="{float(_ty(cy_mm)) + fsize * 0.24:.2f}" '
            f'text-anchor="middle" direction="rtl" unicode-bidi="embed" '
            f'font-family="Amiri, \'Traditional Arabic\', \'Geeza Pro\', serif" '
            f'font-size="{fsize:.1f}" font-weight="700" fill="{art_fill}" '
            f'stroke="{art_stroke}" stroke-width="0.2">{html.escape(ar_text)}</text>'
        )
    else:
        _emit_vector_artwork()
    parts.append("  </g>")

    parts.append("</svg>")
    return "\n".join(parts)


# ---------------------------------------------------------------------------
# ZIP Cut Pack Builder
# ---------------------------------------------------------------------------

def _build_shop_floor_specs(design: Dict[str, Any]) -> str:
    p = design["params"]
    g = design["geometry"]
    dfm = design["dfm"]
    nest = design["nesting"]
    bom = design["bom"]
    now = datetime.datetime.now().strftime("%Y-%m-%d %H:%M")

    lines = [
        "======================================================================",
        f"SALMA STUDIO — CNC SHOP-FLOOR CUT PACK ({p['order_id']})",
        "======================================================================",
        f"Generated:      {now}",
        f"Template:       {g['template_name']} ({p['template_id']})",
        f"Panel Size:     {p['w_mm']} mm x {p['h_mm']} mm  |  Order Qty: {p['qty']}",
        f"Frame Border:   {p['frame_border_mm']} mm  |  Flute Pitch: {p['flute_pitch_mm']} mm",
        f"Endmill Bit:    {p['bit_mm']} mm  |  Pocket Clearance: +{p['clearance_mm']} mm",
        f"LED Spec:       {'3000K Dotless COB LED (' + p['led_power'] + ')' if p['include_led'] else 'No LED'}",
        f"Dogbone Relief: {'ON' if p['dogbone'] else 'OFF'}  |  Acrylic Mirror: {'FACE-DOWN' if p['mirror_acrylic'] else 'FACE-UP'}",
        "",
        "--- FILES IN THIS PACK ---",
        f"1. {p['order_id']}_01_Backer_HDHMR.dxf       -> 18mm Green HDHMR (Flutes, Align Pockets, Rear LED, Keyholes, Profile)",
        f"2. {p['order_id']}_02_GoldAcrylic_FaceDown.dxf -> 3mm Mirror Gold Cast Acrylic (X-Mirrored for O-Flute Face-Down Cut)",
        f"3. {p['order_id']}_03_GlueJig_3mmMDF.dxf     -> 3mm Scrap MDF Drop-In Locating Stencil (+0.25mm)",
        f"4. {p['order_id']}_Preview.svg               -> 1:1 mm Color-Coded Vector Proof",
        "",
        "--- TOOLPATH DEPTHS & LAYER COLOR MAP (ArtCAM / Vectric / LightBurn) ---",
        "  01_POCKET_ALIGN  (Blue / ACI 5)    : Pocket 1.0mm deep (aligns felt & acrylic)",
        "  02_LED_CHANNEL   (Green / ACI 3)   : Rear pocket 6.5mm deep, 10.5mm wide + 8mm wire thru-hole",
        "  03_INNER_CUT     (Orange / ACI 30) : Thru-cut 3.2mm on 3mm Mirror Gold Acrylic (O-flute, face-down)",
        "  04_OUTER_PROFILE (Red / ACI 1)     : Thru-cut 18.2mm + rear keyhole slots (10mm entry, 5mm neck)",
        "  05_GLUE_JIG      (Magenta / ACI 6) : Thru-cut 3.2mm on 3mm scrap MDF (+0.25mm drop-in stencil)",
        "  06_FLUTE_GROOVES (Yellow / ACI 2)  : On-vector 3.5mm deep (6mm ballnose or 90-deg V-bit)",
        "  07_REG_PINS      (Cyan / ACI 4)    : Drill 3.0mm dia x 10mm deep for flip/jig dowels",
        "",
        f"--- DFM PREFLIGHT STATUS: {dfm['status'].upper()} ({dfm['pass_count']} pass / {dfm['warn_count']} warn / {dfm['fail_count']} fail) ---",
    ]
    for chk in dfm["checks"]:
        lines.append(f"  [{chk['level'].upper():4s}] {chk['title']} — {chk['detail']}")

    lines.extend([
        "",
        "--- SHEET NESTING & REMNANT ---",
        f"  Bed / Sheet:  {nest['sheet_size']} ({nest['sheet_w_mm']} x {nest['sheet_h_mm']} mm) | Kerf: {nest['kerf_mm']} mm",
        f"  Sheets Used:  {nest['sheet_count']}  |  Pieces: {nest['piece_count']}  |  Utilization: {nest['utilization_pct']}%",
        f"  Remnant Strip: {nest['remnant']['w_mm']} x {nest['remnant']['h_mm']} mm ({nest['remnant']['area_sqft']} sqft) — {nest['remnant']['suggested_use']}",
        "",
        "--- MARGIN-LOCK BOM SUMMARY ---",
        f"  Unit Cost:      INR {bom['unit_cost_inr']:.0f}  |  MYR {bom['unit_cost_myr']:.2f}",
        f"  Suggested Sell: INR {bom['suggested_sell_inr']:.0f}  |  MYR {bom['suggested_sell_myr']:.2f}",
        f"  Gross Margin:   {bom['margin_pct']}% (Profit INR {bom['gross_profit_inr']:.0f} / unit)",
        "======================================================================",
    ])
    return "\n".join(lines) + "\n"


def build_cut_pack_zip(raw_params: Optional[Dict[str, Any]] = None) -> Tuple[bytes, str]:
    """
    Build complete CNC shop-floor ZIP cut pack in memory.
    Returns (zip_bytes, suggested_filename).
    """
    design = build_design(raw_params)
    p = design["params"]
    g = design["geometry"]
    oid = p["order_id"]

    dxf_backer = export_dxf(
        g,
        include_layers=[
            "01_POCKET_ALIGN",
            "02_LED_CHANNEL",
            "04_OUTER_PROFILE",
            "06_FLUTE_GROOVES",
            "07_REG_PINS",
        ],
    )
    dxf_acrylic = export_dxf(
        g,
        include_layers=["03_INNER_CUT", "07_REG_PINS"],
        force_mirror_acrylic=True,
    )
    dxf_jig = export_dxf(
        g,
        include_layers=["04_OUTER_PROFILE", "05_GLUE_JIG", "07_REG_PINS"],
    )
    svg_str = design["svg_preview"]
    specs_txt = _build_shop_floor_specs(design)

    buf = io.BytesIO()
    with zipfile.ZipFile(buf, "w", compression=zipfile.ZIP_DEFLATED) as zf:
        zf.writestr(f"{oid}_01_Backer_HDHMR.dxf", dxf_backer)
        zf.writestr(f"{oid}_02_GoldAcrylic_FaceDown.dxf", dxf_acrylic)
        zf.writestr(f"{oid}_03_GlueJig_3mmMDF.dxf", dxf_jig)
        zf.writestr(f"{oid}_Preview.svg", svg_str)
        zf.writestr(f"{oid}_ShopFloor_Specs.txt", specs_txt)

    return buf.getvalue(), f"{oid}_CutPack.zip"


# ---------------------------------------------------------------------------
# Live Animated Toolpath Simulator Data
# ---------------------------------------------------------------------------

CNC_MACHINING_SEQUENCE: List[Tuple[str, str, str, float, float, float, float]] = [
    # (layer, op_label, bit_hint, feed_mm_min, plunge_mm_min, target_depth_mm, stepdown_mm)
    ("07_REG_PINS", "Drill 3mm Reg Dowel Pins", "3.0mm Drill / Endmill", 1200.0, 400.0, -10.0, 5.0),
    ("01_POCKET_ALIGN", "Mill 1.0mm Alignment Pockets", "3.175mm Downcut", 1800.0, 600.0, -1.0, 1.0),
    ("06_FLUTE_GROOVES", "Carve Vertical Wood Flutes", "6.0mm Ballnose / 90° V-Bit", 1800.0, 600.0, -3.5, 3.5),
    ("02_LED_CHANNEL", "Route 10.5mm Rear COB Channel", "6.0mm Downcut", 1800.0, 600.0, -6.5, 3.25),
    ("03_INNER_CUT", "Cut 3mm Mirror Gold Acrylic", "2.0mm O-Flute (Face-Down)", 2200.0, 500.0, -3.2, 1.6),
    ("04_OUTER_PROFILE", "Profile Outer Frame & Keyholes", "6.0mm Compression + Keyhole", 1800.0, 600.0, -18.2, 6.1),
]


def _entity_to_cad_path(e: Dict[str, Any], cur_pos: Tuple[float, float]) -> List[Tuple[float, float]]:
    """Convert any CAD entity (line, circle, polyline) to an ordered list of (x, y) mm points."""
    et = e["type"]
    if et == "line":
        p1 = (float(e["x1"]), float(e["y1"]))
        p2 = (float(e["x2"]), float(e["y2"]))
        d1 = math.hypot(p1[0] - cur_pos[0], p1[1] - cur_pos[1])
        d2 = math.hypot(p2[0] - cur_pos[0], p2[1] - cur_pos[1])
        return [p1, p2] if d1 <= d2 else [p2, p1]
    if et == "circle":
        cx, cy, r = float(e["cx"]), float(e["cy"]), float(e["r"])
        segs = 12 if r <= 2.5 else 24
        pts = [
            (cx + r * math.cos(2.0 * math.pi * k / segs), cy + r * math.sin(2.0 * math.pi * k / segs))
            for k in range(segs + 1)
        ]
        return pts
    if et == "polyline":
        pts = [(float(p[0]), float(p[1])) for p in e.get("points", [])]
        if len(pts) < 2:
            return pts
        if e.get("closed", True) and (abs(pts[0][0] - pts[-1][0]) > 1e-4 or abs(pts[0][1] - pts[-1][1]) > 1e-4):
            pts.append(pts[0])
        return pts
    return []


def _entity_anchor(e: Dict[str, Any]) -> Tuple[float, float]:
    et = e["type"]
    if et == "line":
        return (float(e["x1"]), float(e["y1"]))
    if et == "circle":
        return (float(e["cx"]) + float(e["r"]), float(e["cy"]))
    if et == "polyline" and e.get("points"):
        p0 = e["points"][0]
        return (float(p0[0]), float(p0[1]))
    return (0.0, 0.0)


def _polyline_length_mm(pts: List[Tuple[float, float]]) -> float:
    total = 0.0
    for i in range(1, len(pts)):
        total += math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1])
    return total


def _order_layer_entities_nearest(
    ents: List[Dict[str, Any]], start_pos: Tuple[float, float]
) -> List[Dict[str, Any]]:
    """Greedy nearest-neighbor sort to minimize air-cut rapids inside a layer."""
    remaining = list(ents)
    ordered: List[Dict[str, Any]] = []
    cx, cy = start_pos
    while remaining:
        best_idx = 0
        best_d = 1e18
        for idx, e in enumerate(remaining):
            ax, ay = _entity_anchor(e)
            d = (ax - cx) * (ax - cx) + (ay - cy) * (ay - cy)
            if d < best_d:
                best_d = d
                best_idx = idx
        chosen = remaining.pop(best_idx)
        ordered.append(chosen)
        path = _entity_to_cad_path(chosen, (cx, cy))
        if path:
            cx, cy = path[-1]
    return ordered


def build_toolpath_simulation(
    geometry: Dict[str, Any], params: Optional[Dict[str, Any]] = None
) -> Dict[str, Any]:
    """
    Order all geometry entities in real CNC machining sequence and pre-map every point
    into the exact SVG viewBox coordinates used by export_svg() for live router-bit playback.
    """
    b = geometry["bounds"]
    pad = 12.0
    vw = b["width_mm"] + 2.0 * pad
    vh = b["height_mm"] + 2.0 * pad
    ox = b["min_x"] - pad
    max_y = b["max_y"] + pad

    def _to_svg(pt: Tuple[float, float]) -> List[float]:
        return [round(pt[0] - ox, 2), round(max_y - pt[1], 2)]

    by_layer: Dict[str, List[Dict[str, Any]]] = {}
    for e in geometry.get("entities", []):
        by_layer.setdefault(e["layer"], []).append(e)

    steps: List[Dict[str, Any]] = []
    seq = 1
    cur_pos: Tuple[float, float] = (b["min_x"], b["min_y"])
    total_cut_mm = 0.0
    total_rapid_mm = 0.0
    est_minutes = 0.0

    for lname, op_label, bit_hint, feed, _plunge, depth_mm, stepdown in CNC_MACHINING_SEQUENCE:
        ents = by_layer.get(lname, [])
        if not ents:
            continue
        color = LAYERS[lname]["color"]
        passes = max(1, int(math.ceil(abs(depth_mm) / max(0.5, stepdown))))
        ordered = _order_layer_entities_nearest(ents, cur_pos)
        # Small tool-change / spindle ramp overhead per active operation
        est_minutes += 0.35

        for e in ordered:
            cad_pts = _entity_to_cad_path(e, cur_pos)
            if len(cad_pts) < 2:
                continue
            start_pt = cad_pts[0]
            rapid_dist = math.hypot(start_pt[0] - cur_pos[0], start_pt[1] - cur_pos[1])
            if rapid_dist > 0.5:
                steps.append({
                    "seq": seq,
                    "layer": lname,
                    "color": color,
                    "op_label": f"Rapid → {op_label}",
                    "bit_hint": bit_hint,
                    "points": [_to_svg(cur_pos), _to_svg(start_pt)],
                    "is_rapid": True,
                    "length_mm": round(rapid_dist, 2),
                })
                seq += 1
                total_rapid_mm += rapid_dist
                est_minutes += rapid_dist / 6000.0

            cut_len = _polyline_length_mm(cad_pts)
            steps.append({
                "seq": seq,
                "layer": lname,
                "color": color,
                "op_label": op_label,
                "bit_hint": bit_hint,
                "points": [_to_svg(p) for p in cad_pts],
                "is_rapid": False,
                "length_mm": round(cut_len, 2),
            })
            seq += 1
            total_cut_mm += cut_len
            est_minutes += (cut_len * passes) / feed + (0.04 * passes)
            cur_pos = cad_pts[-1]

    return {
        "steps": steps,
        "step_count": len(steps),
        "total_cut_m": round(total_cut_mm / 1000.0, 3),
        "total_rapid_m": round(total_rapid_mm / 1000.0, 3),
        "est_minutes": round(est_minutes, 2),
        "bounds": {
            "min_x": b["min_x"],
            "min_y": b["min_y"],
            "max_x": b["max_x"],
            "max_y": b["max_y"],
            "width_mm": b["width_mm"],
            "height_mm": b["height_mm"],
            "vw": round(vw, 2),
            "vh": round(vh, 2),
            "pad": pad,
            "viewBox": f"0 0 {vw:.2f} {vh:.2f}",
        },
    }


# ---------------------------------------------------------------------------
# GRBL / Mach3 / NcStudio .nc G-Code Exporter
# ---------------------------------------------------------------------------

def export_gcode(
    geometry: Dict[str, Any], params: Optional[Dict[str, Any]] = None
) -> str:
    """
    Generate clean metric (G21 G90 G17) GRBL / Mach3 / NcStudio G-Code with safe-Z
    retracts (Z5.0), spindle M3 S16000, per-layer feedrates (HDHMR 1800, acrylic 2200),
    layer comments, and M5 / G0 Z15.0 / M30 end sequence.
    """
    p = params or {}
    oid = str(p.get("order_id") or "SLM-DRAFT")
    tid = str(p.get("template_id") or geometry.get("template_id") or "custom")
    bit_mm = float(p.get("bit_mm") or 3.175)
    w_mm = float(p.get("w_mm") or geometry["bounds"]["width_mm"])
    h_mm = float(p.get("h_mm") or geometry["bounds"]["height_mm"])

    by_layer: Dict[str, List[Dict[str, Any]]] = {}
    for e in geometry.get("entities", []):
        by_layer.setdefault(e["layer"], []).append(e)

    lines: List[str] = [
        "(SALMA STUDIO CNC G-CODE - GRBL / MACH3 / NCSTUDIO)",
        f"(ORDER: {oid} | TEMPLATE: {tid} | SIZE: {w_mm:.1f}x{h_mm:.1f}MM | BIT: {bit_mm:.3f}MM)",
        "G21 G90 G17",
        "G0 Z15.0",
        "M3 S16000",
        "G4 P2.0",
        "G0 Z5.0",
    ]

    cur_pos: Tuple[float, float] = (0.0, 0.0)
    for lname, op_label, bit_hint, feed, plunge, target_z, stepdown in CNC_MACHINING_SEQUENCE:
        ents = by_layer.get(lname, [])
        if not ents:
            continue
        lines.append("")
        lines.append(f"(--- LAYER: {lname} ---)")
        lines.append(f"(OP: {op_label} | BIT: {bit_hint} | FEED: {int(feed)} MM/MIN | DEPTH: {target_z:.1f}MM)")

        passes: List[float] = []
        z_cur = 0.0
        while z_cur > target_z + 1e-4:
            z_cur = max(target_z, round(z_cur - stepdown, 3))
            passes.append(z_cur)
        if not passes:
            passes = [target_z]

        ordered = _order_layer_entities_nearest(ents, cur_pos)
        for e in ordered:
            pts = _entity_to_cad_path(e, cur_pos)
            if len(pts) < 2:
                continue
            x0, y0 = pts[0]
            lines.append("G0 Z5.0")
            lines.append(f"G0 X{x0:.3f} Y{y0:.3f}")
            for z_pass in passes:
                lines.append(f"G1 Z{z_pass:.3f} F{int(plunge)}")
                first_xy = True
                for px, py in pts[1:]:
                    if first_xy:
                        lines.append(f"G1 X{px:.3f} Y{py:.3f} F{int(feed)}")
                        first_xy = False
                    else:
                        lines.append(f"G1 X{px:.3f} Y{py:.3f}")
                # If multi-pass on an open path, rapid back to start before next pass
                if len(passes) > 1 and (abs(pts[-1][0] - x0) > 1e-3 or abs(pts[-1][1] - y0) > 1e-3):
                    lines.append("G0 Z5.0")
                    lines.append(f"G0 X{x0:.3f} Y{y0:.3f}")
            lines.append("G0 Z5.0")
            cur_pos = pts[-1]

    lines.extend([
        "",
        "(--- END OF PROGRAM ---)",
        "M5",
        "G0 Z15.0",
        "G0 X0.000 Y0.000",
        "M30",
    ])
    return "\n".join(lines) + "\n"


# ---------------------------------------------------------------------------
# Multi-Order Batch Sheet Nester
# ---------------------------------------------------------------------------

BATCH_ORDER_COLORS: List[str] = [
    "#C27A3E",
    "#2563EB",
    "#16A34A",
    "#9333EA",
    "#DC2626",
    "#0891B2",
    "#CA8A04",
    "#DB2777",
]

PAIR_TEMPLATES = {
    "allah_muhammad_pair",
    "allah_muhammad_arch",
    "allah_muhammad_round",
    "makkah_madinah_pair",
}


def nest_multiple_orders(
    orders: List[Dict[str, Any]],
    sheet_size: str = "1325",
    kerf_mm: float = 10.0,
) -> Dict[str, Any]:
    """
    Shelf-pack multiple studio orders together onto shared 1325 (1220x2440mm) or
    6090 (600x900mm) boards, expanding pairs into 2 panels and color-coding per order.
    """
    if sheet_size not in SHEET_SIZES:
        sheet_size = "1325"
    sheet_w, sheet_h = SHEET_SIZES[sheet_size]
    kerf = max(4.0, min(30.0, float(kerf_mm or 10.0)))

    pieces: List[Dict[str, Any]] = []
    for o_idx, order in enumerate(orders or []):
        oid = str(order.get("id") or f"ORD-{o_idx + 1}")
        tid = str(order.get("template_id") or "allah_muhammad_pair")
        tdef = TEMPLATE_DEFAULTS.get(tid, TEMPLATE_DEFAULTS["allah_muhammad_pair"])
        w = max(60.0, float(order.get("w_mm") or tdef["w_mm"]))
        h = max(60.0, float(order.get("h_mm") or tdef["h_mm"]))
        qty = max(1, min(100, int(order.get("qty") or 1)))
        pname = str(order.get("product_name") or tdef["name"])
        finish = str(order.get("finish") or "Burmese Teak")
        color = BATCH_ORDER_COLORS[o_idx % len(BATCH_ORDER_COLORS)]

        for q in range(1, qty + 1):
            sfx = f" #{q}" if qty > 1 else ""
            if tid == "allah_muhammad_round":
                diam = min(w, h)
                pieces.append({"w": diam, "h": diam, "order_id": oid, "label": f"{oid} · Allah{sfx}", "finish": finish, "color": color, "product_name": pname})
                pieces.append({"w": diam, "h": diam, "order_id": oid, "label": f"{oid} · Muhammad{sfx}", "finish": finish, "color": color, "product_name": pname})
            elif tid in PAIR_TEMPLATES:
                l_tag, r_tag = ("Makkah", "Madinah") if tid == "makkah_madinah_pair" else ("Allah", "Muhammad")
                pieces.append({"w": w, "h": h, "order_id": oid, "label": f"{oid} · {l_tag}{sfx}", "finish": finish, "color": color, "product_name": pname})
                pieces.append({"w": w, "h": h, "order_id": oid, "label": f"{oid} · {r_tag}{sfx}", "finish": finish, "color": color, "product_name": pname})
            elif tid == "nikah_gift_stand":
                pieces.append({"w": w, "h": h, "order_id": oid, "label": f"{oid} · Stand{sfx}", "finish": finish, "color": color, "product_name": pname})
                pieces.append({"w": w, "h": 56.0, "order_id": oid, "label": f"{oid} · Base{sfx}", "finish": finish, "color": color, "product_name": pname})
            else:
                short_p = pname.split("·")[0].strip()[:18]
                pieces.append({"w": w, "h": h, "order_id": oid, "label": f"{oid} · {short_p}{sfx}", "finish": finish, "color": color, "product_name": pname})

    sheet_count, placements, remnant = _pack_shelf(pieces, sheet_w, sheet_h, kerf)
    used_area = sum(pl["w"] * pl["h"] for pl in placements)
    total_area = sheet_count * sheet_w * sheet_h
    util_pct = round(min(99.5, (used_area / total_area) * 100.0), 1) if total_area > 0 else 0.0

    return {
        "sheet_size": sheet_size,
        "sheet_w_mm": sheet_w,
        "sheet_h_mm": sheet_h,
        "kerf_mm": kerf,
        "order_count": len(orders or []),
        "sheet_count": sheet_count,
        "piece_count": len(pieces),
        "utilization_pct": util_pct,
        "placements": placements,
        "remnant": remnant,
    }


# ---------------------------------------------------------------------------
# Remnant-First Auto-Matcher
# ---------------------------------------------------------------------------

def match_remnants(
    w_mm: float,
    h_mm: float,
    qty: int,
    template_id: str,
    remnants: List[Dict[str, Any]],
    margin_mm: float = 10.0,
) -> Dict[str, Any]:
    """
    Check saved rack remnants (both normal and 90° rotated with 10mm margin) and return
    the best-fit rack offcut along with estimated wood savings in INR and MYR.
    """
    pw = float(min(w_mm, h_mm) if template_id == "allah_muhammad_round" else w_mm)
    ph = float(min(w_mm, h_mm) if template_id == "allah_muhammad_round" else h_mm)
    panels_needed = (2 if template_id in PAIR_TEMPLATES else 1) * max(1, int(qty or 1))
    margin = max(0.0, float(margin_mm))

    candidates: List[Dict[str, Any]] = []
    for r in remnants or []:
        rw = float(r.get("w_mm") or 0)
        rh = float(r.get("h_mm") or 0)
        if rw <= 0 or rh <= 0:
            continue

        # Check normal orientation & 90-degree rotated orientation with margin
        fit_norm = 0
        if rw >= pw + margin - 1e-6 and rh >= ph + margin - 1e-6:
            fit_norm = int((rw - margin + 1e-6) // pw) * int((rh - margin + 1e-6) // ph)
            fit_norm = max(1, fit_norm)

        fit_rot = 0
        if rw >= ph + margin - 1e-6 and rh >= pw + margin - 1e-6:
            fit_rot = int((rw - margin + 1e-6) // ph) * int((rh - margin + 1e-6) // pw)
            fit_rot = max(1, fit_rot)

        if fit_norm == 0 and fit_rot == 0:
            continue

        if fit_rot > fit_norm:
            best_fit, rotated = fit_rot, True
        else:
            best_fit, rotated = fit_norm, False

        covered = min(panels_needed, best_fit)
        rem_area = rw * rh
        used_area = covered * pw * ph
        waste_pct = max(0.0, min(99.9, (1.0 - used_area / rem_area) * 100.0)) if rem_area > 0 else 0.0

        mat_low = str(r.get("material") or "").lower()
        is_board = any(tok in mat_low for tok in ("hdhmr", "mdf", "ply", "wood", "teak", "board")) or float(r.get("thickness_mm") or 0) >= 12.0
        rate_sqft_inr = 78.0 if is_board else (155.0 if "acrylic" in mat_low else 68.0)
        covered_sqft = (used_area / 92903.04) * 1.12
        savings_inr = round(covered_sqft * rate_sqft_inr, 0)
        savings_myr = round(savings_inr / 16.5, 2)

        candidates.append({
            "id": r.get("id"),
            "material": r.get("material") or "18mm Green HDHMR",
            "w_mm": round(rw, 1),
            "h_mm": round(rh, 1),
            "thickness_mm": float(r.get("thickness_mm") or 18.0),
            "location": str(r.get("location") or "Rack A"),
            "source_order": str(r.get("source_order") or ""),
            "notes": str(r.get("notes") or ""),
            "rotated": rotated,
            "panels_fit": best_fit,
            "panels_needed": panels_needed,
            "panels_covered": covered,
            "covers_full_order": best_fit >= panels_needed,
            "waste_pct": round(waste_pct, 1),
            "wood_savings_inr": savings_inr,
            "wood_savings_myr": savings_myr,
            "_priority": (1 if is_board else 0, covered, -waste_pct, -rem_area),
        })

    if not candidates:
        return {
            "matched": False,
            "best": None,
            "matches": [],
            "wood_savings_inr": 0.0,
            "wood_savings_myr": 0.0,
        }

    candidates.sort(key=lambda c: c["_priority"], reverse=True)
    cleaned = [{k: v for k, v in c.items() if k != "_priority"} for c in candidates]
    best = cleaned[0]
    return {
        "matched": True,
        "best": best,
        "matches": cleaned[:5],
        "wood_savings_inr": float(best["wood_savings_inr"]),
        "wood_savings_myr": float(best["wood_savings_myr"]),
    }


# ---------------------------------------------------------------------------
# Volumetric Box & Carrier Calculator
# ---------------------------------------------------------------------------

def compute_shipping_box(
    w_mm: float,
    h_mm: float,
    qty: int,
    template_id: str,
    city: str = "Chennai",
    pincode: str = "",
) -> Dict[str, Any]:
    """
    Compute packed carton dimensions (cm), volumetric weight (L*W*H/5000), actual weight,
    billable weight, and auto-route carrier (Porter 2W Chennai / Lalamove KL /
    Shiprocket Pan-India / EasyParcel MY) with INR & MYR cost estimates.
    """
    pw = float(min(w_mm, h_mm) if template_id == "allah_muhammad_round" else max(80.0, float(w_mm or 305.0)))
    ph = float(min(w_mm, h_mm) if template_id == "allah_muhammad_round" else max(80.0, float(h_mm or 305.0)))
    units = max(1, int(qty or 1))
    panels_per_unit = 2 if template_id in PAIR_TEMPLATES else 1
    total_panels = panels_per_unit * units

    # Double-wall carton + corner foam protection (+50mm L/W, ~24mm per stacked panel + 36mm top/bottom foam)
    extra_base_mm = 22.0 * units if template_id == "nikah_gift_stand" else 0.0
    box_l_cm = round((max(pw, ph) + 50.0) / 10.0, 1)
    box_w_cm = round((min(pw, ph) + 50.0) / 10.0, 1)
    box_h_cm = round((total_panels * 24.0 + extra_base_mm + 36.0) / 10.0, 1)

    vol_weight_kg = round((box_l_cm * box_w_cm * box_h_cm) / 5000.0, 2)
    panel_area_m2 = (pw * ph) / 1_000_000.0
    # 18mm HDHMR + felt + acrylic + LED ≈ 17.5 kg/m² plus 0.45 kg carton & foam
    actual_weight_kg = round(total_panels * panel_area_m2 * 17.5 + 0.45 + (0.18 * units if template_id == "nikah_gift_stand" else 0.0), 2)
    billable_weight_kg = round(max(actual_weight_kg, vol_weight_kg), 2)

    c_low = str(city or "").strip().lower()
    pin = re.sub(r"[^0-9]", "", str(pincode or ""))

    chennai_tokens = (
        "chennai", "royapettah", "anna nagar", "adyar", "velachery", "t. nagar",
        "tnagar", "mylapore", "nungambakkam", "porur", "tambaram", "besant nagar",
        "guindy", "kodambakkam", "triplicane", "alwarpet", "kilpauk", "egmore",
    )
    kl_tokens = (
        "kuala lumpur", "selangor", "bangsar", "petaling jaya", "subang",
        "shah alam", "damansara", "cheras", "ampang", "klang", "putrajaya",
        "cyberjaya", "mont kiara", "puchong", "kajang",
    )
    my_outstation_tokens = (
        "malaysia", "penang", "johor", "melaka", "malacca", "ipoh", "sabah",
        "sarawak", "kuching", "kota kinabalu", "perak", "kedah", "pahang",
        "kelantan", "terengganu", "negeri sembilan", "seremban", "langkawi",
    )

    is_chennai = (len(pin) == 6 and pin.startswith("600")) or any(tok in c_low for tok in chennai_tokens)
    is_kl_pin = len(pin) == 5 and 40000 <= int(pin) <= 68999
    is_kl = is_kl_pin or any(tok in c_low for tok in kl_tokens) or bool(re.search(r"\b(kl|pj)\b", c_low))
    is_my_pin = len(pin) == 5 and 1000 <= int(pin) <= 98999
    is_my_out = (is_my_pin and not is_kl_pin) or any(tok in c_low for tok in my_outstation_tokens) or bool(re.search(r"\b(my|jb)\b", c_low))

    if is_chennai:
        carrier = "Porter 2W Chennai"
        zone = "Chennai Local"
        eta = "Same day (2–4 hrs)"
        est_cost_inr = float(round(90.0 + billable_weight_kg * 18.0))
        est_cost_myr = round(est_cost_inr / 18.0, 2)
    elif is_kl:
        carrier = "Lalamove KL"
        zone = "Klang Valley, MY"
        eta = "Same day (2–4 hrs)"
        est_cost_myr = round(14.0 + billable_weight_kg * 2.5, 2)
        est_cost_inr = float(round(est_cost_myr * 18.5))
    elif is_my_out:
        carrier = "EasyParcel MY"
        zone = "Malaysia Outstation"
        eta = "2–4 business days"
        est_cost_myr = round(12.0 + billable_weight_kg * 4.5, 2)
        est_cost_inr = float(round(est_cost_myr * 18.5))
    else:
        carrier = "Shiprocket Pan-India"
        zone = "Pan-India"
        eta = "3–5 business days"
        est_cost_inr = float(round(120.0 + math.ceil(billable_weight_kg * 2.0) * 35.0))
        est_cost_myr = round(est_cost_inr / 18.0, 2)

    return {
        "box_l_cm": box_l_cm,
        "box_w_cm": box_w_cm,
        "box_h_cm": box_h_cm,
        "box_label": f"{box_l_cm} × {box_w_cm} × {box_h_cm} cm",
        "vol_weight_kg": vol_weight_kg,
        "actual_weight_kg": actual_weight_kg,
        "billable_weight_kg": billable_weight_kg,
        "carrier": carrier,
        "zone": zone,
        "eta": eta,
        "est_cost_inr": est_cost_inr,
        "est_cost_myr": est_cost_myr,
    }
