"""
Salma Studio OS v2.0 — 550+ Case Deterministic Fuzz, CAD Matrix & Lifecycle Stress-Test Suite.
Pure Python 3.9+ stdlib only. Run with: python3 stress_test.py
"""
from __future__ import annotations

import csv
import io
import json
import math
import os
import random
import sqlite3
import sys
import tempfile
import time
import xml.etree.ElementTree as ET

import cad_engine
import db
import server

TEMPLATES = [
    "allah_muhammad_pair",
    "bismillah_foyer",
    "masyaallah_entrance",
    "nikah_gift_stand",
    "allah_muhammad_arch",
    "allah_muhammad_round",
    "makkah_madinah_pair",
    "custom_nameplate",
]

COLORWAYS = [
    "Burmese Teak",
    "White & Black",
    "Black & White",
    "Ivory & Oak",
    "Smoked Walnut",
    "Matte Obsidian",
]

BIT_SIZES = [1.587, 2.0, 3.175, 6.0]
BEDS = ["1325", "6090"]

EDGE_DIMS = [
    (100.0, 100.0),
    (152.0, 152.0),
    (200.0, 320.0),
    (305.0, 305.0),
    (355.0, 203.0),
    (457.0, 228.0),
    (560.0, 840.0),
    (900.0, 600.0),
    (1200.0, 600.0),
    (1200.0, 1200.0),
]

NAMEPLATE_STRINGS = [
    ("B-402", "BAITUL RAHMAN", "ما شاء الله"),
    ("FLAT 12A", "SALMA MANZIL", "بِسْمِ اللَّهِ"),
    ("A-101", "AL-NOOR VILLA", ""),
    ("A & Z", "NOOR & ZAINAB", "ما شاء الله"),
    ("", "", ""),
    ("G-09", "", "بِسْمِ اللَّهِ"),
    ("", "DARUS SALAM RESIDENCE", "ما شاء الله"),
    ("PH-01", "MOHAMMED ABDUR RAHMAN FAMILY", "ما شاء الله"),
    ("#14/2-B", "ROYAPETTAH HOUSE", "بِسْمِ اللَّهِ"),
    ("3.5 & 4.0", "AL-BARAKAH TOWER", ""),
    ("UNIT 08-04", "SYED IBRAHIM & FAMILY", "ما شاء الله"),
    ("786", "BAITUL HIKMAH", "بِسْمِ اللَّهِ"),
    ("VILLA 22", "FAROOQ MANZIL", "ما شاء الله"),
    ("2B / EAST", "DR. AYESHA SIDDIQUA", ""),
    ("LOT 19A", "YUSOF & AMINAH", "بِسْمِ اللَّهِ"),
    ("BLOCK C-9", "AL-RAHMAH HOMES", "ما شاء الله"),
    ("NO. 42", "HAJI ISMAIL VILLA", "ما شاء الله"),
    ("1204-W", "ZAKIR HUSSAIN RESIDENCY", "بِسْمِ اللَّهِ"),
    ("F1", "KAREEM", ""),
    ("SUITE #99", "JANNATUL FIRDAUS MANOR", "ما شاء الله"),
    ("01/2026", "SHAIK MOHAMED & SONS", "بِسْمِ اللَّهِ"),
    ("404-B", "QURAISHI HOUSE", ""),
    ("A-Z 0-9", "TESTING ALL CHARS -./&#", "ما شاء الله"),
    ("D-11B", "MUHAMMAD FARHAN & SALMA", "بِسْمِ اللَّهِ"),
    ("M-303", "SHAMSUDDIN MANZIL", "ما شاء الله"),
    ("200-A", "AL-AMIN APARTMENTS CHENNAI", ""),
    ("8B", "HAFEEZ & RUKHSAR", "ما شاء الله"),
    ("K-505", "DARUL AMAN PENTHOUSE SUITE", "بِسْمِ اللَّهِ"),
    ("PLOT #7", "ABU BAKR SIDDIQ VILLA", "ما شاء الله"),
    ("18-C/4", "A & B ENTERPRISES CHENNAI", ""),
]


class StressRunner:
    def __init__(self) -> None:
        self.passed = 0
        self.failed = 0
        self.failures: list[str] = []
        self.section_counts: dict[str, int] = {}

    def check(self, section: str, name: str, fn) -> None:
        self.section_counts[section] = self.section_counts.get(section, 0) + 1
        try:
            fn()
            self.passed += 1
        except Exception as exc:
            self.failed += 1
            self.failures.append(f"[{section}] {name}: {exc}")


def _assert_valid_cad_bundle(params: dict) -> dict:
    design = cad_engine.build_design(params)
    geom = design["geometry"]
    p = design["params"]

    # 1) Valid DXF
    dxf_str = cad_engine.export_dxf(geom)
    val = cad_engine.validate_dxf(dxf_str)
    assert val["valid"], f"DXF invalid: {val['errors']}"
    assert val["insunits"] == 4, f"Expected insunits=4, got {val['insunits']}"
    assert val["entity_count"] > 5, f"Too few DXF entities: {val['entity_count']}"
    assert "\nTEXT\n" not in dxf_str and "\nMTEXT\n" not in dxf_str, "Live TEXT found in DXF"

    # 2) Strict XML-parseable SVG preview & mockup
    ET.fromstring(design["svg_preview"])
    mockup_svg = cad_engine.export_mockup_svg(geom, p)
    ET.fromstring(mockup_svg)

    # 3) Valid Toolpath Simulation
    tp = cad_engine.build_toolpath_simulation(geom, p)
    assert len(tp["steps"]) > 0, "Empty toolpath steps"
    assert math.isfinite(tp["total_cut_m"]) and tp["total_cut_m"] > 0.0, f"Invalid cut_m: {tp['total_cut_m']}"
    assert math.isfinite(tp["total_rapid_m"]) and tp["total_rapid_m"] >= 0.0, f"Invalid rapid_m: {tp['total_rapid_m']}"
    assert math.isfinite(tp["est_minutes"]) and tp["est_minutes"] > 0.0, f"Invalid est_minutes: {tp['est_minutes']}"
    assert "viewBox" in tp["bounds"], "Missing toolpath viewBox"
    for st in tp["steps"]:
        assert len(st["points"]) >= 2, "Toolpath step with <2 points"
        for pt in st["points"]:
            assert math.isfinite(pt[0]) and math.isfinite(pt[1]), f"Non-finite toolpath point: {pt}"

    # 4) Valid GRBL / Mach3 / NcStudio .nc G-Code
    gcode = cad_engine.export_gcode(geom, p)
    for tok in ("G21", "G90", "G17", "M3 S16000", "Z5.0", "M5", "G0 Z15.0", "M30", "(--- LAYER:"):
        assert tok in gcode, f"G-code missing required token: {tok}"

    # 5) Finite non-negative BOM & positive retail margin
    bom = design["bom"]
    assert math.isfinite(bom["unit_cost_inr"]) and bom["unit_cost_inr"] > 0, f"Bad INR cost: {bom['unit_cost_inr']}"
    assert math.isfinite(bom["unit_cost_myr"]) and bom["unit_cost_myr"] > 0, f"Bad MYR cost: {bom['unit_cost_myr']}"
    assert bom["suggested_sell_inr"] > bom["unit_cost_inr"], "Non-positive INR retail margin"
    assert bom["suggested_sell_myr"] > bom["unit_cost_myr"], "Non-positive MYR retail margin"
    assert bom["margin_pct"] > 0, f"Non-positive margin_pct: {bom['margin_pct']}"

    return design


def _inproc_http(db_path: str, method: str, path: str, body: dict | None = None):
    raw_body = json.dumps(body).encode("utf-8") if body is not None else b""

    class _StubServer:
        pass

    stub = _StubServer()
    stub.db_path = db_path
    stub.public_dir = server.PUBLIC_DIR

    handler = object.__new__(server.SalmaRequestHandler)
    handler.server = stub
    handler.path = path
    handler.command = method
    handler.request_version = "HTTP/1.1"
    handler.headers = {
        "Content-Length": str(len(raw_body)),
        "Content-Type": "application/json",
        "Host": "127.0.0.1:8787",
    }
    handler.rfile = io.BytesIO(raw_body)
    handler.wfile = io.BytesIO()
    captured: dict = {"status": 0, "headers": {}}

    def _send_response(code, message=None):
        captured["status"] = int(code)

    def _send_header(k, v):
        captured["headers"][k] = v

    def _end_headers():
        pass

    handler.send_response = _send_response
    handler.send_header = _send_header
    handler.end_headers = _end_headers
    getattr(handler, f"do_{method}")()
    return captured["status"], captured["headers"], handler.wfile.getvalue()


def run_all_stress_tests() -> int:
    t0 = time.perf_counter()
    runner = StressRunner()
    rng = random.Random(20260401)

    # ------------------------------------------------------------------
    # 1. CNC Vector Font Integrity (42 glyphs)
    # ------------------------------------------------------------------
    for ch, grid in cad_engine.CNC_FONT_5X7.items():
        def _test_glyph(ch=ch, grid=grid):
            assert len(grid) == 7, f"Glyph {ch!r} must have 7 rows"
            w0 = len(grid[0])
            assert all(len(r) == w0 for r in grid), f"Glyph {ch!r} non-uniform row widths"
            # Verify ZERO 2x2 diagonal checkerboard pinch corners
            for r in range(len(grid) - 1):
                for c in range(w0 - 1):
                    blk = (grid[r][c], grid[r][c + 1], grid[r + 1][c], grid[r + 1][c + 1])
                    assert blk not in (("#", ".", ".", "#"), (".", "#", "#", ".")), (
                        f"Glyph {ch!r} has diagonal pinch corner at ({r},{c})"
                    )
            if ch != " ":
                polys = cad_engine.grid_to_closed_polylines(grid, 0.0, 0.0, 3.0)
                assert len(polys) >= 1, f"Glyph {ch!r} produced 0 polylines"
                net_area = sum(cad_engine.polygon_signed_area(pl) for pl in polys)
                assert net_area > 0.0, f"Glyph {ch!r} non-positive net area {net_area}"

        runner.check("1_CNC_Vector_Font", f"glyph_{repr(ch)}", _test_glyph)

    # ------------------------------------------------------------------
    # 2. Full 384-Case CAD Matrix (8 templates x 6 colorways x 4 bits x 2 beds)
    # ------------------------------------------------------------------
    case_idx = 0
    for tid in TEMPLATES:
        for finish in COLORWAYS:
            for bit_mm in BIT_SIZES:
                for bed in BEDS:
                    w_mm, h_mm = EDGE_DIMS[case_idx % len(EDGE_DIMS)]
                    # Mix default sizes and extreme edge sizes systematically
                    if case_idx % 3 == 0:
                        tdef = cad_engine.TEMPLATE_DEFAULTS[tid]
                        w_mm, h_mm = tdef["w_mm"], tdef["h_mm"]
                    include_led = (case_idx % 4) != 3
                    led_power = "cordless" if (case_idx % 5 == 0) else "plug_in"
                    qty = (case_idx % 3) + 1
                    params = {
                        "template_id": tid,
                        "finish": finish,
                        "bit_mm": bit_mm,
                        "sheet_size": bed,
                        "w_mm": w_mm,
                        "h_mm": h_mm,
                        "include_led": include_led,
                        "led_power": led_power,
                        "qty": qty,
                        "order_id": f"STR-{case_idx:03d}",
                    }
                    label = f"{tid}|{finish}|bit{bit_mm}|{bed}|{int(w_mm)}x{int(h_mm)}"
                    runner.check("2_CAD_Matrix_384", label, lambda p=params: _assert_valid_cad_bundle(p))
                    case_idx += 1

    # ------------------------------------------------------------------
    # 3. 30 Custom Nameplate Text Strings & Colorways
    # ------------------------------------------------------------------
    for idx, (flat_no, fam_name, blessing) in enumerate(NAMEPLATE_STRINGS):
        finish = COLORWAYS[idx % len(COLORWAYS)]
        w_mm = 355.0 if idx % 3 != 2 else 457.0
        h_mm = 203.0 if idx % 3 != 2 else 228.0

        def _test_np(fn=flat_no, fm=fam_name, bl=blessing, fin=finish, w=w_mm, h=h_mm, i=idx):
            design = _assert_valid_cad_bundle({
                "template_id": "custom_nameplate",
                "flat_no": fn,
                "family_name": fm,
                "blessing": bl,
                "finish": fin,
                "w_mm": w,
                "h_mm": h,
                "order_id": f"NP-{i:02d}",
            })
            ents = design["geometry"]["entities"]
            inner_kinds = {e.get("meta", {}).get("kind") for e in ents if e["layer"] == "03_INNER_CUT"}
            pocket_kinds = {e.get("meta", {}).get("kind") for e in ents if e["layer"] == "01_POCKET_ALIGN"}
            if fn.strip():
                assert "nameplate_flat_no" in inner_kinds, f"Missing flat_no vectors on 03_INNER_CUT for {fn!r}"
                assert "nameplate_flat_no_pocket" in pocket_kinds, f"Missing flat_no vectors on 01_POCKET_ALIGN for {fn!r}"
            if fm.strip():
                assert "nameplate_family_name" in inner_kinds, f"Missing family_name vectors on 03_INNER_CUT for {fm!r}"
                assert "nameplate_family_name_pocket" in pocket_kinds, f"Missing family_name vectors on 01_POCKET_ALIGN for {fm!r}"
            if bl.strip():
                assert "nameplate_blessing" in inner_kinds, f"Missing blessing vectors for {bl!r}"

            mockup = cad_engine.export_mockup_svg(design["geometry"], design["params"])
            ET.fromstring(mockup)
            if fn.strip():
                assert fn.replace("&", "&amp;") in mockup, f"Flat no {fn!r} not in mockup SVG"
            if fm.strip():
                assert fm.upper().replace("&", "&amp;") in mockup, f"Family name {fm!r} not in mockup SVG"

        runner.check("3_Custom_Nameplates_30", f"np_{idx:02d}_{flat_no or 'EMPTY'}", _test_np)

    # ------------------------------------------------------------------
    # 4. Multi-Order Batch Sheet Nesting Stress (16 combinations)
    # ------------------------------------------------------------------
    for count in (0, 1, 4, 12, 25):
        for bed in BEDS:
            for kerf in ((10.0,) if count in (0, 1) else (6.0, 10.0)):
                orders_batch = []
                expected_pieces = 0
                for j in range(count):
                    tid = TEMPLATES[(j + count) % len(TEMPLATES)]
                    tdef = cad_engine.TEMPLATE_DEFAULTS[tid]
                    qty = 1 if count >= 12 else ((j % 2) + 1)
                    orders_batch.append({
                        "id": f"SLM-{2000 + j}",
                        "template_id": tid,
                        "w_mm": tdef["w_mm"],
                        "h_mm": tdef["h_mm"],
                        "qty": qty,
                        "product_name": tdef["name"],
                        "finish": COLORWAYS[j % len(COLORWAYS)],
                    })
                    per_unit = 2 if (tid in cad_engine.PAIR_TEMPLATES or tid == "nikah_gift_stand") else 1
                    expected_pieces += per_unit * qty

                def _test_batch(ob=orders_batch, b=bed, k=kerf, exp_p=expected_pieces):
                    res = cad_engine.nest_multiple_orders(ob, sheet_size=b, kerf_mm=k)
                    assert res["piece_count"] == exp_p, f"Expected {exp_p} pieces, got {res['piece_count']}"
                    assert len(res["placements"]) == exp_p
                    sw, sh = cad_engine.SHEET_SIZES[b]
                    assert 0.0 <= res["utilization_pct"] <= 100.0
                    by_sheet: dict[int, list[dict]] = {}
                    for pl in res["placements"]:
                        assert pl["x"] >= 0 and pl["y"] >= 0
                        assert pl["x"] + pl["w"] <= sw + 0.1, f"X overflow on {b}: {pl}"
                        assert pl["y"] + pl["h"] <= sh + 0.1, f"Y overflow on {b}: {pl}"
                        for key in ("order_id", "label", "finish", "color"):
                            assert key in pl and pl[key], f"Missing {key} in placement"
                        by_sheet.setdefault(pl["sheet"], []).append(pl)
                    # Verify pairwise zero overlap on each sheet
                    for s_idx, pls in by_sheet.items():
                        for a_i in range(len(pls)):
                            a = pls[a_i]
                            for b_i in range(a_i + 1, len(pls)):
                                bb = pls[b_i]
                                overlap_x = a["x"] < bb["x"] + bb["w"] - 0.1 and a["x"] + a["w"] > bb["x"] + 0.1
                                overlap_y = a["y"] < bb["y"] + bb["h"] - 0.1 and a["y"] + a["h"] > bb["y"] + 0.1
                                assert not (overlap_x and overlap_y), f"Overlap on sheet {s_idx}: {a} vs {bb}"

                runner.check("4_Batch_Nesting", f"n={count}_{bed}_k={int(kerf)}", _test_batch)

    # ------------------------------------------------------------------
    # 5. Remnant-First Auto-Matcher Stress (50 deterministic random trials)
    # ------------------------------------------------------------------
    for r_i in range(50):
        tid = TEMPLATES[r_i % len(TEMPLATES)]
        tdef = cad_engine.TEMPLATE_DEFAULTS[tid]
        pw = tdef["w_mm"]
        ph = tdef["h_mm"]
        qty = (r_i % 3) + 1
        rack = []
        for slot in range(rng.randint(2, 6)):
            if r_i % 7 == 0:
                # Deliberately too-small offcuts to assert clean non-match
                rw = round(rng.uniform(40.0, min(pw, ph) - 5.0), 1)
                rh = round(rng.uniform(40.0, min(pw, ph) - 5.0), 1)
            elif r_i % 5 == 0 and slot == 0:
                # Rotated-only exact fit with 10mm margin
                rw = round(ph + 14.0, 1)
                rh = round(pw + 14.0, 1)
            else:
                rw = round(rng.uniform(120.0, 1200.0), 1)
                rh = round(rng.uniform(120.0, 900.0), 1)
            rack.append({
                "id": slot + 1,
                "material": rng.choice(["18mm Green HDHMR", "9mm Charcoal PET Felt", "3mm Mirror Gold Acrylic"]),
                "w_mm": rw,
                "h_mm": rh,
                "thickness_mm": 18,
                "location": f"Rack {chr(65 + slot)}",
            })

        def _test_rem(w=pw, h=ph, q=qty, t=tid, rk=rack, idx=r_i):
            res = cad_engine.match_remnants(w, h, q, t, rk)
            eff_w = min(w, h) if t == "allah_muhammad_round" else w
            eff_h = min(w, h) if t == "allah_muhammad_round" else h
            if idx % 7 == 0:
                assert not res["matched"] and res["best"] is None, f"Expected non-match for tiny rack: {res}"
                assert res["wood_savings_inr"] == 0.0
            if res["matched"]:
                b = res["best"]
                assert b is not None
                rw, rh = b["w_mm"], b["h_mm"]
                fits_norm = rw >= eff_w + 10.0 - 1e-6 and rh >= eff_h + 10.0 - 1e-6
                fits_rot = rw >= eff_h + 10.0 - 1e-6 and rh >= eff_w + 10.0 - 1e-6
                assert fits_norm or fits_rot, f"Matched remnant {rw}x{rh} cannot fit {eff_w}x{eff_h} + 10mm"
                assert res["wood_savings_inr"] > 0 and res["wood_savings_myr"] > 0
                assert b["panels_fit"] >= 1
            else:
                assert res["best"] is None and res["wood_savings_inr"] == 0.0

        runner.check("5_Remnant_Matcher_50", f"rem_{r_i:02d}_{tid}", _test_rem)

    # ------------------------------------------------------------------
    # 6. Volumetric Box & Carrier Auto-Routing Stress (24 cases)
    # ------------------------------------------------------------------
    shipping_cases = [
        ("Chennai", "600014", "Porter 2W Chennai"),
        ("Royapettah, Chennai", "", "Porter 2W Chennai"),
        ("Adyar", "600020", "Porter 2W Chennai"),
        ("Anna Nagar", "", "Porter 2W Chennai"),
        ("", "600004", "Porter 2W Chennai"),
        ("Kuala Lumpur, MY", "50450", "Lalamove KL"),
        ("Bangsar", "", "Lalamove KL"),
        ("Petaling Jaya, Selangor", "46200", "Lalamove KL"),
        ("KL", "", "Lalamove KL"),
        ("PJ", "", "Lalamove KL"),
        ("Shah Alam", "40100", "Lalamove KL"),
        ("", "68100", "Lalamove KL"),
        ("Penang, Malaysia", "10200", "EasyParcel MY"),
        ("Johor Bahru, MY", "80000", "EasyParcel MY"),
        ("Melaka", "75000", "EasyParcel MY"),
        ("Kuching, Sarawak", "93000", "EasyParcel MY"),
        ("Bengaluru", "560001", "Shiprocket Pan-India"),
        ("Mumbai", "400001", "Shiprocket Pan-India"),
        ("Hyderabad", "500034", "Shiprocket Pan-India"),
        ("New Delhi", "110001", "Shiprocket Pan-India"),
        ("Coimbatore", "641001", "Shiprocket Pan-India"),
        ("Kochi", "682011", "Shiprocket Pan-India"),
        ("Pune", "411001", "Shiprocket Pan-India"),
        ("Kolkata", "700001", "Shiprocket Pan-India"),
    ]
    for sc_i, (city, pin, exp_carrier) in enumerate(shipping_cases):
        tid = TEMPLATES[sc_i % len(TEMPLATES)]
        tdef = cad_engine.TEMPLATE_DEFAULTS[tid]
        qty = (sc_i % 3) + 1

        def _test_ship(c=city, p=pin, ec=exp_carrier, t=tid, td=tdef, q=qty):
            res = cad_engine.compute_shipping_box(td["w_mm"], td["h_mm"], q, t, city=c, pincode=p)
            assert res["carrier"] == ec, f"City={c!r} pin={p!r}: expected {ec}, got {res['carrier']}"
            exp_vol = round((res["box_l_cm"] * res["box_w_cm"] * res["box_h_cm"]) / 5000.0, 2)
            assert abs(res["vol_weight_kg"] - exp_vol) < 0.02
            assert res["billable_weight_kg"] == max(res["actual_weight_kg"], res["vol_weight_kg"])
            assert res["est_cost_inr"] > 0 and res["est_cost_myr"] > 0

        runner.check("6_Shipping_Routing_24", f"ship_{sc_i:02d}_{city or pin}", _test_ship)

    # ------------------------------------------------------------------
    # 7. Order Lifecycle, Gates, Radar, Backup & HTTP API Invariants (20 cases)
    # ------------------------------------------------------------------
    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp.close()
    db_path = tmp.name
    try:
        db.init_db(db_path)

        # 7.1 Studio PIN Auth (valid & invalid)
        def _t_pin_ok():
            st, _, raw = _inproc_http(db_path, "POST", "/api/auth/verify", {"pin": "1234"})
            assert st == 200 and json.loads(raw)["ok"] is True

        def _t_pin_bad():
            st, _, raw = _inproc_http(db_path, "POST", "/api/auth/verify", {"pin": "9999"})
            assert st == 401 and json.loads(raw)["ok"] is False

        runner.check("7_Lifecycle_Invariants", "pin_verify_ok", _t_pin_ok)
        runner.check("7_Lifecycle_Invariants", "pin_verify_401", _t_pin_bad)

        # 7.2 Create fresh order + Approve Proof Lock (spec_hash + rev 1)
        st, _, raw = _inproc_http(db_path, "POST", "/api/orders", {
            "customer_name": "Tariq Mahmood",
            "phone": "+91 98400 77112",
            "city": "Royapettah, Chennai",
            "product_name": "Custom Apartment Nameplate",
            "template_id": "custom_nameplate",
            "w_mm": 355,
            "h_mm": 203,
            "qty": 2,
            "led_enabled": 1,
            "led_power": "plug_in",
            "total_amount": 3798,
            "finish": "Burmese Teak",
            "inscription": "B-402 / BAITUL RAHMAN",
        })
        assert st == 201
        test_oid = json.loads(raw)["id"]

        def _t_approve_lock():
            st, _, raw = _inproc_http(db_path, "POST", f"/api/orders/{test_oid}/approve", {
                "advance_sent": True,
                "upi_ref": "UTR20260401999",
            })
            assert st == 200
            ap = json.loads(raw)
            assert ap["proof_approved"] is True
            assert ap["proof_locked"] is True
            assert ap["proof_revision"] == 1
            assert len(ap["spec_hash"]) == 12
            assert ap["stage"] == "Advance Paid"
            assert ap["advance_paid"] == 1899
            assert ap["advance_claimed_at"] != ""

        runner.check("7_Lifecycle_Invariants", "proof_lock_rev1", _t_approve_lock)

        # 7.3 Non-spec update keeps lock intact
        def _t_non_spec_keeps_lock():
            st, _, raw = _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {
                "carrier": "Porter 2W Chennai",
                "pincode": "600014",
                "advance_verified": True,
            })
            assert st == 200
            u = json.loads(raw)
            assert u["proof_locked"] is True and u["proof_approved"] is True and u["proof_revision"] == 1
            assert u["carrier"] == "Porter 2W Chennai" and u["pincode"] == "600014" and u["advance_verified"] is True

        runner.check("7_Lifecycle_Invariants", "non_spec_update_preserves_lock", _t_non_spec_keeps_lock)

        # 7.4 Post-approval spec change auto-invalidates to Rev 2
        def _t_spec_change_invalidates():
            before = db.get_order(test_oid, db_path)
            st, _, raw = _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {
                "finish": "White & Black",
                "w_mm": 406,
            })
            assert st == 200
            after = json.loads(raw)
            assert after["proof_revision"] == 2, f"Expected Rev 2, got {after['proof_revision']}"
            assert after["proof_approved"] is False
            assert after["proof_locked"] is False
            assert after["revision_reset"] is True
            assert after["spec_hash"] != before["spec_hash"]

        runner.check("7_Lifecycle_Invariants", "spec_change_auto_rev2", _t_spec_change_invalidates)

        # 7.5 Re-approve Rev 2 cleanly
        def _t_reapprove_rev2():
            st, _, raw = _inproc_http(db_path, "POST", f"/api/orders/{test_oid}/approve", {"advance_sent": True})
            assert st == 200
            ap = json.loads(raw)
            assert ap["proof_revision"] == 2 and ap["proof_locked"] is True and ap["revision_reset"] is False

        runner.check("7_Lifecycle_Invariants", "reapprove_rev2", _t_reapprove_rev2)

        # 7.6 Cutting auto-deducts stock ONCE (no double deduction!)
        def _t_cutting_deducts_once():
            inv_before = {i["name"]: i["qty"] for i in db.list_inventory(db_path)}
            st, _, raw = _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {"stage": "Cutting"})
            assert st == 200
            u1 = json.loads(raw)
            assert u1["stock_deducted"] is True
            assert u1["stock_deducted_now"] is True
            assert u1["actual_bom_cost_inr"] is not None and u1["actual_bom_cost_inr"] > 0
            assert len(u1["stock_deduction_summary"]) >= 4
            inv_after_1 = {i["name"]: i["qty"] for i in db.list_inventory(db_path)}
            assert inv_after_1["18mm Green HDHMR (4×8 ft)"] < inv_before["18mm Green HDHMR (4×8 ft)"]
            assert inv_after_1["12V Slim Plug-In Adapter"] == inv_before["12V Slim Plug-In Adapter"] - 2

            # Transition away and back to Cutting -> must NOT double-deduct!
            _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {"stage": "LED & Glue"})
            st2, _, raw2 = _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {"stage": "Cutting"})
            assert st2 == 200
            u2 = json.loads(raw2)
            assert u2["stock_deducted"] is True
            assert u2["stock_deducted_now"] is False
            inv_after_2 = {i["name"]: i["qty"] for i in db.list_inventory(db_path)}
            assert inv_after_2 == inv_after_1, "Stock was double-deducted!"

        runner.check("7_Lifecycle_Invariants", "cutting_stock_deduct_once", _t_cutting_deducts_once)

        # 7.7 Hard Dispatch Balance Gate (409 blocked -> 200 allowed when paid or overridden)
        def _t_dispatch_blocked_409():
            st, _, raw = _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {"stage": "Dispatched"})
            assert st == 409, f"Expected 409 Conflict, got {st}"
            err = json.loads(raw)
            assert err["requires_balance_gate"] is True and err["balance_due"] == 1899.0
            assert db.get_order(test_oid, db_path)["stage"] != "Dispatched"

        def _t_dispatch_override_allowed():
            # Create a second order to test override reason separately from balance_paid
            st_c, _, raw_c = _inproc_http(db_path, "POST", "/api/orders", {
                "customer_name": "Override Client",
                "product_name": "Bismillah Foyer Frame",
                "total_amount": 1799,
                "advance_paid": 900,
                "stage": "LED & Glue",
            })
            assert st_c == 201
            oid_ov = json.loads(raw_c)["id"]
            st_ov, _, raw_ov = _inproc_http(db_path, "PUT", f"/api/orders/{oid_ov}", {
                "stage": "Dispatched",
                "dispatch_override_reason": "COD cash collected by Porter rider",
            })
            assert st_ov == 200
            ov = json.loads(raw_ov)
            assert ov["stage"] == "Dispatched"
            assert "Porter" in ov["dispatch_override_reason"]

        def _t_dispatch_balance_paid_allowed():
            st, _, raw = _inproc_http(db_path, "PUT", f"/api/orders/{test_oid}", {
                "stage": "Dispatched",
                "balance_paid": True,
                "tracking_id": "PRT-CHN-8821",
                "packing_qc": {"film_intact": True, "led_tested": True, "foam_corners": True},
            })
            assert st == 200
            u = json.loads(raw)
            assert u["stage"] == "Dispatched"
            assert u["balance_paid"] == 1899.0
            assert u["balance_due"] == 0.0
            assert u["tracking_id"] == "PRT-CHN-8821"
            assert u["packing_qc"]["led_tested"] is True

        runner.check("7_Lifecycle_Invariants", "dispatch_gate_409", _t_dispatch_blocked_409)
        runner.check("7_Lifecycle_Invariants", "dispatch_override_200", _t_dispatch_override_allowed)
        runner.check("7_Lifecycle_Invariants", "dispatch_balance_paid_200", _t_dispatch_balance_paid_allowed)

        # 7.8 True BOM Analytics includes balance_collected_inr & total_collected_inr
        def _t_analytics_v2():
            st, _, raw = _inproc_http(db_path, "GET", "/api/analytics")
            assert st == 200
            an = json.loads(raw)
            assert an["balance_collected_inr"] >= 1899.0
            assert an["total_collected_inr"] == round(an["advance_collected_inr"] + an["balance_collected_inr"], 2)
            assert an["est_material_cost_inr"] > 0
            assert an["actual_bom_cogs_inr"] == an["est_material_cost_inr"]

        runner.check("7_Lifecycle_Invariants", "analytics_true_bom_and_collections", _t_analytics_v2)

        # 7.9 Radar endpoint
        def _t_radar():
            st, _, raw = _inproc_http(db_path, "GET", "/api/radar")
            assert st == 200
            rad = json.loads(raw)
            assert isinstance(rad["alerts"], list) and len(rad["alerts"]) > 0
            assert rad["capacity"]["max_slots"] == 30
            assert isinstance(rad["low_stock_items"], list)
            assert isinstance(rad["festive_rush"], bool)
            assert "last_backup_at" in rad

        runner.check("7_Lifecycle_Invariants", "radar_endpoint", _t_radar)

        # 7.10 CAD Preview includes toolpath, remnant_match, shipping
        def _t_cad_preview_v2():
            st, _, raw = _inproc_http(db_path, "POST", "/api/cad/preview", {
                "template_id": "custom_nameplate",
                "flat_no": "B-402",
                "family_name": "BAITUL RAHMAN",
                "city": "Kuala Lumpur",
                "pincode": "50450",
            })
            assert st == 200
            res = json.loads(raw)
            assert len(res["toolpath"]["steps"]) > 0
            assert res["remnant_match"]["matched"] is True
            assert res["shipping"]["carrier"] == "Lalamove KL"

        runner.check("7_Lifecycle_Invariants", "cad_preview_v2_enrichment", _t_cad_preview_v2)

        # 7.11 G-Code HTTP endpoint
        def _t_gcode_endpoint():
            st, headers, raw = _inproc_http(db_path, "POST", "/api/cad/export/gcode", {
                "template_id": "custom_nameplate",
                "order_id": "SLM-GC1",
            })
            assert st == 200
            assert ".nc" in headers.get("Content-Disposition", "")
            txt = raw.decode("utf-8")
            assert "G21" in txt and "M3 S16000" in txt and "M30" in txt

        runner.check("7_Lifecycle_Invariants", "cad_export_gcode_http", _t_gcode_endpoint)

        # 7.12 Batch Nesting HTTP endpoint
        def _t_batch_nest_http():
            st, _, raw = _inproc_http(db_path, "POST", "/api/cad/nest-batch", {
                "sheet_size": "1325",
                "kerf_mm": 10.0,
            })
            assert st == 200
            res = json.loads(raw)
            assert res["sheet_count"] >= 1 and res["piece_count"] >= 1
            assert len(res["placements"]) == res["piece_count"]

        runner.check("7_Lifecycle_Invariants", "cad_nest_batch_http", _t_batch_nest_http)

        # 7.13 Consume Remnant endpoint
        def _t_consume_remnant():
            rems = db.list_remnants(db_path)
            assert len(rems) >= 1
            rid = rems[0]["id"]
            st1, _, raw1 = _inproc_http(db_path, "POST", f"/api/remnants/{rid}/consume", {})
            assert st1 == 200 and json.loads(raw1)["consumed"] is True
            st2, _, _ = _inproc_http(db_path, "POST", f"/api/remnants/{rid}/consume", {})
            assert st2 == 404

        runner.check("7_Lifecycle_Invariants", "remnant_consume_http", _t_consume_remnant)

        # 7.14 Hot SQLite Backup Download
        def _t_sqlite_backup():
            st, headers, raw = _inproc_http(db_path, "GET", "/api/backup/download")
            assert st == 200
            assert raw.startswith(b"SQLite format 3\x00"), "Invalid SQLite backup header"
            assert ".db" in headers.get("Content-Disposition", "")
            # Open downloaded backup bytes in SQLite and verify orders table
            btmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
            btmp.write(raw)
            btmp.close()
            try:
                bconn = sqlite3.connect(btmp.name)
                cnt = bconn.execute("SELECT COUNT(*) FROM orders").fetchone()[0]
                bconn.close()
                assert cnt >= 5
            finally:
                os.unlink(btmp.name)
            assert db.get_settings(db_path).get("last_backup_at") != ""

        runner.check("7_Lifecycle_Invariants", "hot_sqlite_backup", _t_sqlite_backup)

        # 7.15 JSON Snapshot + Mutate + Restore Round-Trip
        def _t_json_backup_roundtrip():
            st_exp, headers_exp, raw_exp = _inproc_http(db_path, "GET", "/api/backup/json")
            assert st_exp == 200
            assert ".json" in headers_exp.get("Content-Disposition", "")
            snap = json.loads(raw_exp.decode("utf-8"))
            orig_orders = len(snap["orders"])
            orig_prods = len(snap["products"])
            assert orig_orders >= 5 and orig_prods == 19

            # Mutate DB destructively (delete test order + change brand_name)
            db.delete_order(test_oid, db_path)
            db.update_settings({"brand_name": "MUTATED TEMP"}, db_path)
            assert db.get_order(test_oid, db_path) is None

            # Restore snapshot via HTTP POST /api/backup/restore
            st_res, _, raw_res = _inproc_http(db_path, "POST", "/api/backup/restore", snap)
            assert st_res == 200
            res_body = json.loads(raw_res)
            assert res_body["ok"] is True
            assert res_body["restored"]["orders"] == orig_orders
            assert db.get_order(test_oid, db_path) is not None
            assert db.get_settings(db_path)["brand_name"] == "Salma Designs"

        runner.check("7_Lifecycle_Invariants", "json_backup_restore_roundtrip", _t_json_backup_roundtrip)

        # 7.16 Meta Commerce CSV + Orders CSV RFC-4180 parse
        def _t_meta_and_orders_csv():
            st_m, hdr_m, raw_m = _inproc_http(db_path, "GET", "/api/catalog/meta.csv")
            assert st_m == 200
            assert "salma-meta-catalog.csv" in hdr_m.get("Content-Disposition", "")
            txt_m = raw_m.decode("utf-8")
            assert "\r\n" in txt_m
            m_rows = list(csv.reader(io.StringIO(txt_m)))
            assert m_rows[0] == [
                "id", "title", "description", "availability", "condition",
                "price", "link", "image_link", "brand",
            ]
            assert len(m_rows) == 20  # header + 19 active products
            for r in m_rows[1:]:
                assert r[3] == "in stock" and r[4] == "new" and r[5].endswith(" INR")
                assert r[6].startswith("http://") and r[7].startswith("http://")

            st_o, _, raw_o = _inproc_http(db_path, "GET", "/api/orders/export.csv")
            assert st_o == 200
            txt_o = raw_o.decode("utf-8")
            assert "\r\n" in txt_o
            o_rows = list(csv.reader(io.StringIO(txt_o)))
            assert o_rows[0][0] == "Order ID"
            assert len(o_rows) >= 6

        runner.check("7_Lifecycle_Invariants", "meta_and_orders_csv_rfc4180", _t_meta_and_orders_csv)

        # 7.17 Static /slip route resolves safely inside public_dir
        def _t_slip_route():
            # Verify /slip maps to public/slip.html (200 if present, 404 if not yet created — never 500 or 403)
            st_s, _, _ = _inproc_http(db_path, "GET", "/slip")
            slip_exists = os.path.isfile(os.path.join(server.PUBLIC_DIR, "slip.html"))
            assert st_s == (200 if slip_exists else 404), f"Unexpected /slip status {st_s}"

        runner.check("7_Lifecycle_Invariants", "static_slip_route_mapping", _t_slip_route)

    finally:
        if os.path.exists(db_path):
            os.unlink(db_path)

    elapsed = time.perf_counter() - t0
    total = runner.passed + runner.failed
    print("=" * 72)
    print("SALMA STUDIO OS v2.0 — AUTOMATED FUZZ & STRESS TEST REPORT")
    print("=" * 72)
    for sec, cnt in runner.section_counts.items():
        print(f"  {sec:28s}: {cnt:4d} cases")
    print("-" * 72)
    print(f"  TOTAL CASES RUN : {total}")
    print(f"  PASSED          : {runner.passed}")
    print(f"  FAILED          : {runner.failed}")
    print(f"  ELAPSED TIME    : {elapsed:.2f}s ({total / max(elapsed, 1e-6):.1f} cases/sec)")
    print("=" * 72)
    if runner.failures:
        print("FAILURES:")
        for msg in runner.failures[:20]:
            print(f"  - {msg}")
        return 1
    return 0


if __name__ == "__main__":
    sys.exit(run_all_stress_tests())
