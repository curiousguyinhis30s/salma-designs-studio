"""
Salma Studio — Automated Backend, CAD/DXF/Nesting, and Live HTTP API Test Suite.
Run with: python3 test_backend.py
"""
from __future__ import annotations

import csv
import http.client
import io
import json
import math
import os
import tempfile
import threading
import unittest
import xml.etree.ElementTree as ET
import zipfile

import cad_engine
import db
import server

BANNED_CLICHES = [
    "atelier", "telemetry", "elevate", "curated", "unleash", "seamless",
    "archive", "discover", "acoustic rebound", "bespoke", "crafted for",
    "next-generation", "revolutionize", "delve", "tapestry", "unlock your",
    "redefine", "game-changer", "synergy", "holistic", "concierge",
    "immerse yourself", "experience the future",
]


class TestDatabaseCRUD(unittest.TestCase):
    def setUp(self) -> None:
        self.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp.close()
        self.db_path = self.tmp.name
        db.init_db(self.db_path)

    def tearDown(self) -> None:
        if os.path.exists(self.db_path):
            os.unlink(self.db_path)

    def test_idempotent_seed_and_zero_slop(self) -> None:
        # Calling init_db twice must not duplicate rows
        db.init_db(self.db_path)
        boot = db.get_bootstrap(self.db_path)
        self.assertEqual(boot["settings"]["brand_name"], "Salma Designs")
        self.assertEqual(boot["settings"]["hero_headline"], "Allah & Muhammad Wall Frames")
        self.assertEqual(boot["settings"]["hero_subline"], "Starts at ₹499 · Teak wood, dark felt & warm LED.")
        self.assertEqual(
            boot["settings"]["announcement"],
            "Most Frames Under ₹1,199 · Free Chennai Delivery · 50% UPI",
        )
        # Public settings never expose plaintext studio_pin; internal DB keeps '1234'
        self.assertEqual(boot["settings"]["studio_pin"], "")
        self.assertTrue(boot["settings"]["studio_pin_is_default"])
        self.assertEqual(db.get_settings(self.db_path)["studio_pin"], "1234")
        # Freshly seeded orders use dynamic future due dates & MYR DuitNow prompt
        radar = db.get_radar(self.db_path)
        self.assertEqual([a for a in radar["alerts"] if "Overdue" in a.get("title", "")], [])
        myr_alerts = [a for a in radar["alerts"] if a.get("order_id") == "SLM-1004" and a.get("type") == "awaiting_proof"]
        self.assertTrue(myr_alerts and "DuitNow" in myr_alerts[0]["detail"])
        self.assertEqual(boot["settings"]["upi_id"], "salmadesigns@okhdfcbank")
        self.assertEqual(boot["settings"]["upi_name"], "Salma Designs Chennai")
        self.assertIn("DuitNow", boot["settings"]["duitnow_note"])
        self.assertEqual(boot["settings"]["gemini_api_key"], "")
        self.assertFalse(boot["settings"]["gemini_configured"])
        self.assertEqual(len(boot["products"]), 19)
        self.assertEqual([p["sort_order"] for p in boot["products"]], list(range(1, 20)))
        self.assertEqual(boot["products"][0]["slug"], "allah-muhammad-compact-999")
        self.assertEqual(boot["products"][0]["price_inr"], 999)
        self.assertEqual(len(boot["orders"]), 4)
        self.assertEqual(len(boot["inventory"]), 6)
        self.assertEqual(len(boot["remnants"]), 3)
        self.assertEqual(len(boot["social_posts"]), 10)

        # Verify seeded arch/round/Makkah-Madinah products use the upgraded templates
        by_slug = {p["slug"]: p["template_id"] for p in boot["products"]}
        self.assertEqual(by_slug.get("allah-muhammad-arch-white"), "allah_muhammad_arch")
        self.assertEqual(by_slug.get("allah-muhammad-round-minimal"), "allah_muhammad_round")
        self.assertEqual(by_slug.get("makkah-madinah-white-black"), "makkah_madinah_pair")
        self.assertEqual(by_slug.get("makkah-madinah-teak-gold"), "makkah_madinah_pair")

        # Verify zero banned AI clichés across all seeded settings, products, and social posts
        blob = json.dumps(boot, ensure_ascii=False).lower()
        for phrase in BANNED_CLICHES:
            self.assertNotIn(phrase, blob, f"Banned cliché found in seeded DB: {phrase}")

    def test_crud_all_tables(self) -> None:
        # Settings update
        s = db.update_settings({"currency": "MYR"}, self.db_path)
        self.assertEqual(s["currency"], "MYR")

        # Products CRUD
        p = db.create_product(
            {"name": "Ayatul Kursi Plaque", "template_id": "bismillah_foyer", "price_inr": 2199},
            self.db_path,
        )
        self.assertEqual(p["name"], "Ayatul Kursi Plaque")
        p2 = db.update_product(p["id"], {"price_inr": 2299}, self.db_path)
        self.assertIsNotNone(p2)
        self.assertEqual(p2["price_inr"], 2299)
        self.assertTrue(db.delete_product(p["id"], self.db_path))

        # Orders CRUD
        o = db.create_order(
            {"customer_name": "Bilal Ahmed", "city": "Velachery", "product_name": "Allah & Muhammad Pair", "total_amount": 2499},
            self.db_path,
        )
        self.assertTrue(o["id"].startswith("SLM-"))
        o2 = db.update_order(o["id"], {"stage": "Cutting", "advance_paid": 1250}, self.db_path)
        self.assertIsNotNone(o2)
        self.assertEqual(o2["stage"], "Cutting")
        self.assertEqual(o2["advance_paid"], 1250)
        self.assertTrue(db.delete_order(o["id"], self.db_path))

        # Inventory CRUD
        inv = db.create_inventory({"name": "1/8 O-Flute Bit", "qty": 5}, self.db_path)
        inv2 = db.update_inventory(inv["id"], {"qty": 3}, self.db_path)
        self.assertIsNotNone(inv2)
        self.assertEqual(inv2["qty"], 3)
        self.assertTrue(db.delete_inventory(inv["id"], self.db_path))

        # Remnants CRUD
        rem = db.create_remnant({"material": "18mm HDHMR", "w_mm": 600, "h_mm": 320}, self.db_path)
        self.assertTrue(db.delete_remnant(rem["id"], self.db_path))

        # Social Posts CRUD
        sp = db.create_social_post(
            {"title": "Friday Dispatch", "platform": "Instagram", "post_type": "Reel", "hook": "Packed and out.", "caption": "Shipping 6 sets today."},
            self.db_path,
        )
        sp2 = db.update_social_post(sp["id"], {"status": "Posted"}, self.db_path)
        self.assertIsNotNone(sp2)
        self.assertEqual(sp2["status"], "Posted")
        self.assertTrue(db.delete_social_post(sp["id"], self.db_path))

    def test_approve_order_proof_analytics_csv_and_key_masking(self) -> None:
        # 1) Approve SLM-1004 (currently Proof Sent, total 119 MYR, advance 0)
        approved = db.approve_order_proof(
            "SLM-1004",
            {"advance_sent": True, "upi_ref": "UPI4455667788"},
            self.db_path,
        )
        self.assertIsNotNone(approved)
        self.assertTrue(approved["proof_approved"])
        self.assertEqual(approved["stage"], "Advance Paid")
        self.assertEqual(approved["advance_paid"], round(119 * 0.5))
        self.assertEqual(approved["upi_ref"], "UPI4455667788")
        self.assertTrue(len(approved["approved_at"]) >= 10)

        # 2) Approving an already-Cutting order with existing higher advance must not regress stage or advance
        approved2 = db.approve_order_proof(
            "SLM-1002",
            {"advance_sent": True, "upi_ref": "UPI9999"},
            self.db_path,
        )
        self.assertIsNotNone(approved2)
        self.assertEqual(approved2["stage"], "Cutting")
        self.assertEqual(approved2["advance_paid"], 600)
        self.assertTrue(approved2["proof_approved"])

        # Non-existent order returns None
        self.assertIsNone(db.approve_order_proof("SLM-NOPE", {"advance_sent": True}, self.db_path))

        # 3) Financial & operational analytics
        analytics = db.get_analytics(self.db_path)
        self.assertEqual(analytics["total_orders"], 4)
        self.assertEqual(analytics["active_orders"], 4)
        self.assertEqual(analytics["dispatched_orders"], 0)
        # Pipeline: 1499 + 1199 + 1996 + (119*10=1190) = 5884 INR
        self.assertAlmostEqual(analytics["total_pipeline_inr"], 5884.0, places=1)
        # Advance collected: 750 + 600 + 1000 + (60*10=600) = 2950 INR
        self.assertAlmostEqual(analytics["advance_collected_inr"], 2950.0, places=1)
        self.assertAlmostEqual(analytics["balance_due_inr"], 2934.0, places=1)
        # Real CAD BOM COGS replaces flat 32% estimate
        self.assertGreater(analytics["est_material_cost_inr"], 1500.0)
        self.assertLess(analytics["est_material_cost_inr"], 5884.0)
        self.assertEqual(analytics["actual_bom_cogs_inr"], analytics["est_material_cost_inr"])
        self.assertAlmostEqual(
            analytics["est_net_profit_inr"],
            round(5884.0 - analytics["est_material_cost_inr"], 2),
            places=1,
        )
        self.assertIn("balance_collected_inr", analytics)
        self.assertIn("total_collected_inr", analytics)
        self.assertGreater(analytics["avg_order_value_inr"], 1400)
        self.assertEqual(analytics["proof_approved_count"], 4)
        self.assertEqual(analytics["goal_target"], 10)
        self.assertEqual(analytics["goal_current"], 4)
        self.assertEqual(analytics["stage_counts"]["Advance Paid"], 2)
        self.assertEqual(analytics["stage_counts"]["Cutting"], 1)
        self.assertEqual(analytics["stage_counts"]["LED & Glue"], 1)
        self.assertGreaterEqual(len(analytics["top_products"]), 4)
        self.assertIn("name", analytics["top_products"][0])
        self.assertIn("revenue_inr", analytics["top_products"][0])

        # 4) RFC-4180 CSV export
        csv_text = db.export_orders_csv(self.db_path)
        self.assertIn("\r\n", csv_text)
        rows = list(csv.reader(io.StringIO(csv_text)))
        self.assertEqual(
            rows[0],
            [
                "Order ID", "Date", "Customer", "Phone", "City", "Product",
                "Size", "Finish", "Lighting", "Currency", "Total",
                "Advance Paid", "Balance Due", "Stage", "Proof Approved", "Notes",
            ],
        )
        self.assertEqual(len(rows), 5)  # header + 4 orders
        slm_1004 = [r for r in rows[1:] if r[0] == "SLM-1004"][0]
        self.assertEqual(slm_1004[13], "Advance Paid")
        self.assertEqual(slm_1004[14], "Yes")

        # 5) Gemini key masking & persistence safety
        db.update_settings({"gemini_api_key": "AIzaSySecretKeyTest123"}, self.db_path)
        pub = db.get_public_settings(self.db_path)
        self.assertTrue(pub["gemini_configured"])
        self.assertEqual(pub["gemini_api_key"], "")
        # Updating another setting with blank gemini_api_key must not wipe stored key
        db.update_settings({"brand_name": "Salma Designs", "gemini_api_key": ""}, self.db_path)
        self.assertEqual(db.get_settings(self.db_path)["gemini_api_key"], "AIzaSySecretKeyTest123")
        # Explicit clear works
        db.update_settings({"clear_gemini_api_key": True}, self.db_path)
        self.assertFalse(db.get_public_settings(self.db_path)["gemini_configured"])


class TestCADEngine(unittest.TestCase):
    def test_all_seven_templates_dxf_dfm_nesting_pack(self) -> None:
        templates = [
            "allah_muhammad_pair",
            "bismillah_foyer",
            "masyaallah_entrance",
            "nikah_gift_stand",
            "allah_muhammad_arch",
            "allah_muhammad_round",
            "makkah_madinah_pair",
        ]
        pair_or_two_piece = {
            "allah_muhammad_pair",
            "nikah_gift_stand",
            "allah_muhammad_arch",
            "allah_muhammad_round",
            "makkah_madinah_pair",
        }
        for tid in templates:
            with self.subTest(template_id=tid):
                design = cad_engine.build_design({
                    "template_id": tid,
                    "qty": 3,
                    "order_id": f"TEST-{tid[:4].upper()}",
                    "dogbone": True,
                })
                geom = design["geometry"]
                dxf_str = cad_engine.export_dxf(geom)
                val = cad_engine.validate_dxf(dxf_str)

                self.assertTrue(val["valid"], f"{tid} DXF invalid: {val['errors']}")
                self.assertEqual(val["insunits"], 4)
                self.assertGreater(val["entity_count"], 15)
                # Ensure ZERO live text entities in DXF (pure closed vector polylines!)
                self.assertNotIn("\nTEXT\n", dxf_str)
                self.assertNotIn("\nMTEXT\n", dxf_str)
                # All 7 layers defined in DXF LAYER table
                for lname in cad_engine.LAYERS.keys():
                    self.assertIn(lname, val["layers_defined"])

                # SVG preview & mockup well-formed XML
                self.assertIn("<svg ", design["svg_preview"])
                self.assertIn("03_INNER_CUT", design["svg_preview"])
                self.assertIn("04_OUTER_PROFILE", design["svg_preview"])
                ET.fromstring(design["svg_preview"])
                mockup = cad_engine.export_mockup_svg(geom, design["params"])
                ET.fromstring(mockup)

                # DFM & BOM & Nesting checks
                self.assertIn(design["dfm"]["status"], ("pass", "warn", "fail"))
                self.assertGreaterEqual(len(design["dfm"]["checks"]), 5)
                self.assertGreater(design["bom"]["unit_cost_inr"], 0)
                self.assertGreater(design["bom"]["suggested_sell_inr"], design["bom"]["unit_cost_inr"])
                self.assertGreater(design["bom"]["unit_cost_myr"], 0)
                self.assertGreaterEqual(design["nesting"]["sheet_count"], 1)
                expected_pieces = 6 if tid in pair_or_two_piece else 3
                self.assertEqual(design["nesting"]["piece_count"], expected_pieces)

                # ZIP Cut Pack
                zip_bytes, fname = cad_engine.build_cut_pack_zip({
                    "template_id": tid,
                    "order_id": "SLM-9999",
                })
                self.assertTrue(fname.endswith(".zip"))
                with zipfile.ZipFile(io.BytesIO(zip_bytes), "r") as zf:
                    names = set(zf.namelist())
                    self.assertEqual(
                        names,
                        {
                            "SLM-9999_01_Backer_HDHMR.dxf",
                            "SLM-9999_02_GoldAcrylic_FaceDown.dxf",
                            "SLM-9999_03_GlueJig_3mmMDF.dxf",
                            "SLM-9999_Preview.svg",
                            "SLM-9999_ShopFloor_Specs.txt",
                        },
                    )
                    for dxf_name in (
                        "SLM-9999_01_Backer_HDHMR.dxf",
                        "SLM-9999_02_GoldAcrylic_FaceDown.dxf",
                        "SLM-9999_03_GlueJig_3mmMDF.dxf",
                    ):
                        v = cad_engine.validate_dxf(zf.read(dxf_name).decode("utf-8"))
                        self.assertTrue(v["valid"], f"{dxf_name} failed validation: {v['errors']}")

    def test_new_arch_round_and_makkah_madinah_geometry(self) -> None:
        # 1) Arched pair: true arched profiles, LED, felt, flutes clipped inside arch curve
        d_arch = cad_engine.build_design({"template_id": "allah_muhammad_arch", "finish": "Ivory & Oak"})
        self.assertEqual(d_arch["params"]["w_mm"], 305.0)
        self.assertEqual(d_arch["params"]["h_mm"], 406.0)
        self.assertEqual(d_arch["dfm"]["status"], "pass")
        arch_outers = [
            e for e in d_arch["geometry"]["entities"]
            if e["layer"] == "04_OUTER_PROFILE" and e.get("meta", {}).get("kind") == "outer_profile"
        ]
        self.assertEqual(len(arch_outers), 2)
        for o in arch_outers:
            self.assertGreater(len(o["points"]), 35)
            self.assertEqual(o["meta"].get("shape"), "arch")
        # Every vertical flute must lie strictly inside its panel's arch curve
        flutes = [e for e in d_arch["geometry"]["entities"] if e["layer"] == "06_FLUTE_GROOVES"]
        self.assertGreater(len(flutes), 30)
        for fl in flutes:
            x = fl["x1"]
            panel = d_arch["geometry"]["panels"][0] if x < 305.0 else d_arch["geometry"]["panels"][1]
            y_lim = cad_engine.arch_y_at_x(x, panel["ox"], 0.0, 305.0, 406.0, inset=0.0)
            self.assertIsNotNone(y_lim)
            self.assertLessEqual(max(fl["y1"], fl["y2"]), y_lim + 0.05)
        arch_svg = cad_engine.export_mockup_svg(d_arch["geometry"], d_arch["params"])
        self.assertIn("الله", arch_svg)
        self.assertIn("محمد", arch_svg)
        self.assertIn("#C9A87C", arch_svg)
        self.assertIn("#F4EFE6", arch_svg)

        # 2) Round pair: true 64-segment circular profiles, LED rings, felt circles, radial flutes
        d_rnd = cad_engine.build_design({"template_id": "allah_muhammad_round", "finish": "Smoked Walnut"})
        self.assertEqual(d_rnd["params"]["w_mm"], 355.0)
        self.assertEqual(d_rnd["params"]["h_mm"], 355.0)
        self.assertEqual(d_rnd["dfm"]["status"], "pass")
        rnd_outers = [
            e for e in d_rnd["geometry"]["entities"]
            if e["layer"] == "04_OUTER_PROFILE" and e.get("meta", {}).get("kind") == "outer_profile"
        ]
        self.assertEqual(len(rnd_outers), 2)
        for o in rnd_outers:
            self.assertEqual(len(o["points"]), 64)
            self.assertEqual(o["meta"].get("shape"), "round")
        rnd_flutes = [e for e in d_rnd["geometry"]["entities"] if e["layer"] == "06_FLUTE_GROOVES"]
        self.assertGreater(len(rnd_flutes), 80)
        # Check radial flute endpoints stay inside circular rim [r_felt, r_out]
        for fl in rnd_flutes:
            p = d_rnd["geometry"]["panels"][0] if fl["x1"] < 355.0 else d_rnd["geometry"]["panels"][1]
            r1 = math.hypot(fl["x1"] - p["cx"], fl["y1"] - p["cy"])
            r2 = math.hypot(fl["x2"] - p["cx"], fl["y2"] - p["cy"])
            self.assertGreaterEqual(min(r1, r2), p["r_felt"])
            self.assertLessEqual(max(r1, r2), p["r_out"])
        rnd_svg = cad_engine.export_mockup_svg(d_rnd["geometry"], d_rnd["params"])
        self.assertIn("<circle", rnd_svg)
        self.assertIn("الله", rnd_svg)
        self.assertIn("محمد", rnd_svg)

        # 3) Makkah & Madinah pair: genuine architectural closed-vector polylines
        d_mm = cad_engine.build_design({"template_id": "makkah_madinah_pair", "finish": "White & Black"})
        self.assertEqual(d_mm["params"]["w_mm"], 305.0)
        self.assertEqual(d_mm["params"]["h_mm"], 406.0)
        self.assertEqual(d_mm["dfm"]["status"], "pass")
        inner_kinds = {
            e.get("meta", {}).get("kind")
            for e in d_mm["geometry"]["entities"]
            if e["layer"] == "03_INNER_CUT"
        }
        for req_kind in (
            "makkah_arch", "makkah_shadherwan", "makkah_body", "makkah_hizam", "makkah_crown",
            "madinah_arch", "madinah_colonnade", "madinah_dome", "madinah_minaret_l", "madinah_minaret_r",
        ):
            self.assertIn(req_kind, inner_kinds, f"Missing architectural relief group: {req_kind}")
        mm_svg = cad_engine.export_mockup_svg(d_mm["geometry"], d_mm["params"])
        self.assertIn('fill-rule="evenodd"', mm_svg)
        self.assertIn("#F5F2EC", mm_svg)
        self.assertIn("#181716", mm_svg)
        ET.fromstring(mm_svg)

    def test_colorway_aware_mockups(self) -> None:
        base_design = cad_engine.build_design({"template_id": "allah_muhammad_pair"})
        geom = base_design["geometry"]
        cases = [
            ("White & Black", ["#1A1918", "#F5F2EC", "#181716"]),
            ("Black & White", ["#151414", "#1D1C1C", "#F7F5F0"]),
            ("Ivory & Oak", ["#C9A87C", "#9E7C52", "#F4EFE6", "url(#champagneGrad)"]),
            ("Smoked Walnut", ["#523522", "#22201F", "url(#goldGrad)"]),
            ("Burmese Teak", ["#7A4B2A", "#22201F", "url(#goldGrad)"]),
            ("Matte Obsidian", ["#262320", "url(#goldGrad)"]),
        ]
        for finish_name, expected_tokens in cases:
            with self.subTest(finish=finish_name):
                svg = cad_engine.export_mockup_svg(geom, {"template_id": "allah_muhammad_pair", "finish": finish_name})
                ET.fromstring(svg)
                for tok in expected_tokens:
                    self.assertIn(tok, svg, f"{finish_name} mockup missing expected token {tok}")

    def test_dogbone_relief_on_nikah_stand(self) -> None:
        with_db = cad_engine.build_design({"template_id": "nikah_gift_stand", "dogbone": True})
        without_db = cad_engine.build_design({"template_id": "nikah_gift_stand", "dogbone": False})
        db_circles_on = [
            e for e in with_db["geometry"]["entities"]
            if e["type"] == "circle" and e.get("meta", {}).get("kind") == "dogbone"
        ]
        db_circles_off = [
            e for e in without_db["geometry"]["entities"]
            if e["type"] == "circle" and e.get("meta", {}).get("kind") == "dogbone"
        ]
        self.assertEqual(len(db_circles_on), 4)
        self.assertEqual(len(db_circles_off), 0)

    def test_mirror_flip_acrylic_export(self) -> None:
        d_mir = cad_engine.build_design({"template_id": "allah_muhammad_pair", "mirror_acrylic": True})
        d_norm = cad_engine.build_design({"template_id": "allah_muhammad_pair", "mirror_acrylic": False})

        # Extract Allah kufic polylines on 03_INNER_CUT (panel 0 center x = 305/2 = 152.5)
        mir_ents = [
            e for e in d_mir["geometry"]["entities"]
            if e["layer"] == "03_INNER_CUT" and e.get("meta", {}).get("kind") == "kufic_allah"
        ]
        norm_ents = [
            e for e in d_norm["geometry"]["entities"]
            if e["layer"] == "03_INNER_CUT" and e.get("meta", {}).get("kind") == "kufic_allah"
        ]
        self.assertGreaterEqual(len(mir_ents), 2)
        self.assertEqual(len(mir_ents), len(norm_ents))

        # Check exact (x, y) reflection around panel center x=152.5: x_mir == 305.0 - x_norm
        mir_xy = sorted((round(p[0], 2), round(p[1], 2)) for e in mir_ents for p in e["points"])
        norm_xy = sorted((round(p[0], 2), round(p[1], 2)) for e in norm_ents for p in e["points"])
        expected_mir_xy = sorted((round(305.0 - p[0], 2), round(p[1], 2)) for e in norm_ents for p in e["points"])
        self.assertEqual(mir_xy, expected_mir_xy)
        # Asymmetric Allah (Alif on right, Ha on left) must have strictly different (x, y) geometry when mirrored
        self.assertNotEqual(mir_xy, norm_xy)

        # Verify standalone Alif bar (4 vertices) flips from right half (> 152.5) to left half (< 152.5)
        norm_alif = [e for e in norm_ents if len(e["points"]) == 4 and not e["meta"]["is_hole"]][0]
        mir_alif = [e for e in mir_ents if len(e["points"]) == 4 and not e["meta"]["is_hole"]][0]
        norm_alif_cx = sum(p[0] for p in norm_alif["points"]) / 4.0
        mir_alif_cx = sum(p[0] for p in mir_alif["points"]) / 4.0
        self.assertGreater(norm_alif_cx, 152.5)
        self.assertLess(mir_alif_cx, 152.5)
        self.assertAlmostEqual(norm_alif_cx + mir_alif_cx, 305.0, places=2)

        # Meanwhile 01_POCKET_ALIGN must stay identical (always right-reading on front face!)
        pkt_mir = [e["points"] for e in d_mir["geometry"]["entities"] if e["layer"] == "01_POCKET_ALIGN"]
        pkt_norm = [e["points"] for e in d_norm["geometry"]["entities"] if e["layer"] == "01_POCKET_ALIGN"]
        self.assertEqual(pkt_mir, pkt_norm)

    def test_custom_svg_importer(self) -> None:
        sample_svg = """
        <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
          <rect x="10" y="10" width="25" height="25"/>
          <circle cx="70" cy="25" r="12"/>
          <polygon points="10,60 40,60 25,90"/>
          <polyline points="55,60 85,60 85,90 55,90"/>
          <line x1="45" y1="15" x2="45" y2="85" stroke-width="4"/>
          <path d="M 15 45 L 35 45 H 45 V 55 L 15 55 Z"/>
        </svg>
        """
        design = cad_engine.build_design({
            "template_id": "bismillah_foyer",
            "custom_svg": sample_svg,
            "include_align_pocket": True,
        })
        svg_info = design["geometry"]["metrics"]["custom_svg_info"]
        self.assertIsNotNone(svg_info)
        self.assertEqual(svg_info["shape_count"], 6)

        inner_custom = [
            e for e in design["geometry"]["entities"]
            if e["layer"] == "03_INNER_CUT" and e.get("meta", {}).get("kind") == "custom_svg"
        ]
        pocket_custom = [
            e for e in design["geometry"]["entities"]
            if e["layer"] == "01_POCKET_ALIGN" and e.get("meta", {}).get("kind") == "custom_svg_pocket"
        ]
        self.assertEqual(len(inner_custom), 6)
        self.assertEqual(len(pocket_custom), 6)

        dxf_val = cad_engine.validate_dxf(cad_engine.export_dxf(design["geometry"]))
        self.assertTrue(dxf_val["valid"], f"Custom SVG DXF invalid: {dxf_val['errors']}")

    def test_dfm_warnings_and_failures(self) -> None:
        # Thin border + oversized for 6090 + no alignment aid + huge bit
        design = cad_engine.build_design({
            "template_id": "allah_muhammad_pair",
            "w_mm": 700,
            "h_mm": 700,
            "frame_border_mm": 9.0,
            "sheet_size": "6090",
            "include_align_pocket": False,
            "include_glue_jig": False,
            "mirror_acrylic": False,
        })
        codes = {c["code"]: c["level"] for c in design["dfm"]["checks"]}
        self.assertEqual(codes.get("WALL_THIN"), "warn")
        self.assertEqual(codes.get("BED_6090_EXCEEDED"), "fail")
        self.assertEqual(codes.get("FLOATING_PIECES"), "warn")
        self.assertEqual(codes.get("ACRYLIC_NOT_MIRRORED"), "warn")
        self.assertEqual(design["dfm"]["status"], "fail")

    def test_chennai_wholesale_volume_bom_pricing(self) -> None:
        compact = cad_engine.build_design({
            "template_id": "allah_muhammad_pair",
            "w_mm": 203,
            "h_mm": 203,
            "include_led": True,
        })
        bom = compact["bom"]
        self.assertGreaterEqual(bom["unit_cost_inr"], 420.0)
        self.assertLessEqual(bom["unit_cost_inr"], 480.0)
        self.assertEqual(bom["suggested_sell_inr"], 999.0)
        self.assertGreaterEqual(bom["margin_pct"], 52.0)
        self.assertLessEqual(bom["margin_pct"], 62.0)


class TestHTTPHandlersInProcess(unittest.TestCase):
    """Verify server.py HTTP routing, headers, CSV export, proof approval, key masking, and AI hook without TCP sockets."""

    def setUp(self) -> None:
        self.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        self.tmp.close()
        self.db_path = self.tmp.name
        db.init_db(self.db_path)

    def tearDown(self) -> None:
        if os.path.exists(self.db_path):
            os.unlink(self.db_path)

    def _call(self, method: str, path: str, body: dict | None = None):
        raw_body = json.dumps(body).encode("utf-8") if body is not None else b""

        class _StubServer:
            db_path = self.db_path
            public_dir = server.PUBLIC_DIR

        handler = object.__new__(server.SalmaRequestHandler)
        handler.server = _StubServer()
        handler.path = path
        handler.command = method
        handler.request_version = "HTTP/1.1"
        handler.headers = {"Content-Length": str(len(raw_body)), "Content-Type": "application/json"}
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

    def test_new_server_endpoints_and_security(self) -> None:
        # 1) /api/health lists all 8 templates (including custom_nameplate)
        st, _, raw = self._call("GET", "/api/health")
        self.assertEqual(st, 200)
        health = json.loads(raw)
        self.assertEqual(len(health["templates"]), 8)
        for tid in ("allah_muhammad_arch", "allah_muhammad_round", "makkah_madinah_pair", "custom_nameplate"):
            self.assertIn(tid, health["templates"])

        # 2) /api/analytics
        st, _, raw = self._call("GET", "/api/analytics")
        self.assertEqual(st, 200)
        an = json.loads(raw)
        self.assertEqual(an["total_orders"], 4)
        self.assertEqual(an["goal_target"], 10)
        self.assertGreater(an["est_net_profit_inr"], 0)

        # 3) /api/orders/SLM-1004/approve
        st, _, raw = self._call(
            "POST", "/api/orders/SLM-1004/approve", {"advance_sent": True, "upi_ref": "UPI-INPROC-88"}
        )
        self.assertEqual(st, 200)
        ap = json.loads(raw)
        self.assertTrue(ap["proof_approved"])
        self.assertEqual(ap["stage"], "Advance Paid")
        self.assertEqual(ap["upi_ref"], "UPI-INPROC-88")

        # 4) /api/orders/export.csv
        st, headers, raw = self._call("GET", "/api/orders/export.csv")
        self.assertEqual(st, 200)
        self.assertIn("text/csv", headers.get("Content-Type", ""))
        self.assertIn("salma-orders.csv", headers.get("Content-Disposition", ""))
        rows = list(csv.reader(io.StringIO(raw.decode("utf-8"))))
        self.assertEqual(rows[0][0], "Order ID")
        self.assertEqual(len(rows), 5)

        # 5) /api/ai/generate-image without key -> HTTP 200 needs_key=True
        st, _, raw = self._call("POST", "/api/ai/generate-image", {"prompt": "Teak pair in Chennai hall"})
        self.assertEqual(st, 200)
        ai = json.loads(raw)
        self.assertFalse(ai["ok"])
        self.assertTrue(ai["needs_key"])

        # 6) Masking gemini_api_key on PUT/GET /api/settings & /api/bootstrap
        st, _, raw = self._call("PUT", "/api/settings", {"gemini_api_key": "SECRET-TOKEN-999"})
        self.assertEqual(st, 200)
        self.assertNotIn("SECRET-TOKEN-999", raw.decode("utf-8"))
        self.assertTrue(json.loads(raw)["gemini_configured"])

        st, _, raw = self._call("GET", "/api/settings")
        self.assertEqual(st, 200)
        self.assertNotIn("SECRET-TOKEN-999", raw.decode("utf-8"))
        self.assertTrue(json.loads(raw)["gemini_configured"])

        st, _, raw = self._call("GET", "/api/bootstrap")
        self.assertEqual(st, 200)
        self.assertNotIn("SECRET-TOKEN-999", raw.decode("utf-8"))
        self.assertTrue(json.loads(raw)["settings"]["gemini_configured"])

        # 7) /api/cad/preview for all 3 new templates + White & Black colorway
        for tid in ("allah_muhammad_arch", "allah_muhammad_round", "makkah_madinah_pair"):
            st, _, raw = self._call("POST", "/api/cad/preview", {"template_id": tid, "finish": "White & Black"})
            self.assertEqual(st, 200)
            res = json.loads(raw)
            self.assertIn("#F5F2EC", res["svg_mockup"])
            self.assertIn("#181716", res["svg_mockup"])
            ET.fromstring(res["svg_preview"])
            ET.fromstring(res["svg_mockup"])


class TestLiveHTTPAPI(unittest.TestCase):
    @classmethod
    def setUpClass(cls) -> None:
        os.environ["SALMA_QUIET"] = "1"
        cls.tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        cls.tmp.close()
        cls.db_path = cls.tmp.name
        cls.httpd = server.create_server(host="127.0.0.1", port=0, db_path=cls.db_path)
        cls.port = cls.httpd.server_address[1]
        cls.base = f"http://127.0.0.1:{cls.port}"
        cls.thread = threading.Thread(target=cls.httpd.serve_forever, daemon=True)
        cls.thread.start()

    @classmethod
    def tearDownClass(cls) -> None:
        cls.httpd.shutdown()
        cls.httpd.server_close()
        if os.path.exists(cls.db_path):
            os.unlink(cls.db_path)

    def _req(self, method: str, path: str, body: dict | None = None):
        data = json.dumps(body).encode("utf-8") if body is not None else None
        headers = {"Content-Type": "application/json"} if data is not None else {}
        conn = http.client.HTTPConnection("127.0.0.1", self.port, timeout=10)
        try:
            conn.request(method, path, body=data, headers=headers)
            resp = conn.getresponse()
            raw = resp.read()
            return resp.status, dict(resp.getheaders()), raw
        finally:
            conn.close()

    def test_health_and_bootstrap(self) -> None:
        status, _, raw = self._req("GET", "/api/health")
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(raw)["ok"])

        status, _, raw = self._req("GET", "/api/bootstrap")
        self.assertEqual(status, 200)
        boot = json.loads(raw)
        self.assertEqual(len(boot["products"]), 19)
        self.assertEqual(len(boot["orders"]), 4)
        self.assertEqual(len(boot["social_posts"]), 10)
        self.assertIn("gemini_configured", boot["settings"])
        self.assertEqual(boot["settings"]["gemini_api_key"], "")

    def test_analytics_csv_approve_and_ai_hook(self) -> None:
        # GET /api/analytics
        status, _, raw = self._req("GET", "/api/analytics")
        self.assertEqual(status, 200)
        an = json.loads(raw)
        self.assertEqual(an["total_orders"], 4)
        self.assertEqual(an["goal_target"], 10)
        self.assertIn("est_net_profit_inr", an)

        # POST /api/orders/SLM-1004/approve
        status, _, raw = self._req(
            "POST",
            "/api/orders/SLM-1004/approve",
            {"advance_sent": True, "upi_ref": "UPI-HTTP-123"},
        )
        self.assertEqual(status, 200)
        ap = json.loads(raw)
        self.assertTrue(ap["proof_approved"])
        self.assertEqual(ap["stage"], "Advance Paid")
        self.assertEqual(ap["upi_ref"], "UPI-HTTP-123")

        # GET /api/orders/export.csv
        status, headers, raw = self._req("GET", "/api/orders/export.csv")
        self.assertEqual(status, 200)
        self.assertIn("text/csv", headers.get("Content-Type", ""))
        self.assertIn("salma-orders.csv", headers.get("Content-Disposition", ""))
        csv_rows = list(csv.reader(io.StringIO(raw.decode("utf-8"))))
        self.assertEqual(csv_rows[0][0], "Order ID")
        self.assertEqual(len(csv_rows), 5)

        # POST /api/ai/generate-image without key -> 200 needs_key=True
        status, _, raw = self._req("POST", "/api/ai/generate-image", {"prompt": "Modern living room"})
        self.assertEqual(status, 200)
        ai_res = json.loads(raw)
        self.assertFalse(ai_res["ok"])
        self.assertTrue(ai_res["needs_key"])

        # Saving gemini_api_key must NEVER leak raw key on GET /api/settings or /api/bootstrap
        status, _, raw = self._req("PUT", "/api/settings", {"gemini_api_key": "SUPER-SECRET-KEY"})
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(raw)["gemini_configured"])
        self.assertNotIn("SUPER-SECRET-KEY", raw.decode("utf-8"))
        status, _, raw = self._req("GET", "/api/bootstrap")
        self.assertEqual(status, 200)
        self.assertNotIn("SUPER-SECRET-KEY", raw.decode("utf-8"))
        self.assertTrue(json.loads(raw)["settings"]["gemini_configured"])
        # Clean up secret key
        self._req("PUT", "/api/settings", {"clear_gemini_api_key": True})

    def test_products_and_orders_endpoints(self) -> None:
        # POST + PUT + DELETE product
        status, _, raw = self._req(
            "POST", "/api/products", {"name": "Eid Crescent Stand", "template_id": "nikah_gift_stand", "price_inr": 799}
        )
        self.assertEqual(status, 201)
        prod = json.loads(raw)
        pid = prod["id"]

        status, _, raw = self._req("PUT", f"/api/products/{pid}", {"price_inr": 849})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["price_inr"], 849)

        status, _, raw = self._req("DELETE", f"/api/products/{pid}")
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(raw)["deleted"])

        # POST + PUT + DELETE order
        status, _, raw = self._req(
            "POST",
            "/api/orders",
            {"customer_name": "Salman Khan", "city": "T. Nagar", "product_name": "Bismillah Foyer Frame", "total_amount": 1799},
        )
        self.assertEqual(status, 201)
        order = json.loads(raw)
        oid = order["id"]

        status, _, raw = self._req("PUT", f"/api/orders/{oid}", {"stage": "Dispatched", "advance_paid": 1799})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["stage"], "Dispatched")

        status, _, raw = self._req("DELETE", f"/api/orders/{oid}")
        self.assertEqual(status, 200)
        self.assertTrue(json.loads(raw)["deleted"])

        # Settings PUT + GET
        status, _, raw = self._req("PUT", "/api/settings", {"currency": "MYR"})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["currency"], "MYR")
        status, _, raw = self._req("GET", "/api/settings")
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["currency"], "MYR")

        # Inventory POST + PUT + DELETE
        status, _, raw = self._req("POST", "/api/inventory", {"name": "2mm O-Flute", "qty": 4})
        self.assertEqual(status, 201)
        iid = json.loads(raw)["id"]
        status, _, raw = self._req("PUT", f"/api/inventory/{iid}", {"qty": 6})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["qty"], 6)
        status, _, raw = self._req("DELETE", f"/api/inventory/{iid}")
        self.assertEqual(status, 200)

        # Remnants POST + GET + DELETE
        status, _, raw = self._req("POST", "/api/remnants", {"material": "18mm HDHMR", "w_mm": 400, "h_mm": 250})
        self.assertEqual(status, 201)
        rid = json.loads(raw)["id"]
        status, _, raw = self._req("DELETE", f"/api/remnants/{rid}")
        self.assertEqual(status, 200)

        # Social POST + PUT + DELETE
        status, _, raw = self._req(
            "POST",
            "/api/social",
            {"title": "Weekend Cut", "platform": "Instagram", "post_type": "Reel", "hook": "Fresh off the router.", "caption": "New stock ready."},
        )
        self.assertEqual(status, 201)
        sid = json.loads(raw)["id"]
        status, _, raw = self._req("PUT", f"/api/social/{sid}", {"status": "Scheduled"})
        self.assertEqual(status, 200)
        self.assertEqual(json.loads(raw)["status"], "Scheduled")
        status, _, raw = self._req("DELETE", f"/api/social/{sid}")
        self.assertEqual(status, 200)

    def test_cad_endpoints_and_static_image(self) -> None:
        # Preview — including new Makkah & Madinah template in White & Black colorway
        status, _, raw = self._req(
            "POST",
            "/api/cad/preview",
            {"template_id": "makkah_madinah_pair", "finish": "White & Black", "qty": 2},
        )
        self.assertEqual(status, 200)
        res = json.loads(raw)
        self.assertIn("geometry", res)
        self.assertIn("dfm", res)
        self.assertIn("nesting", res)
        self.assertIn("bom", res)
        self.assertIn("svg_preview", res)
        self.assertIn("#F5F2EC", res["svg_mockup"])
        self.assertIn("#181716", res["svg_mockup"])

        # DXF export
        status, headers, raw = self._req(
            "POST",
            "/api/cad/export/dxf",
            {"template_id": "masyaallah_entrance", "order_id": "SLM-1002"},
        )
        self.assertEqual(status, 200)
        self.assertIn("attachment", headers.get("Content-Disposition", ""))
        v = cad_engine.validate_dxf(raw.decode("utf-8"))
        self.assertTrue(v["valid"], f"HTTP DXF invalid: {v['errors']}")

        # SVG export
        status, _, raw = self._req(
            "POST",
            "/api/cad/export/svg",
            {"template_id": "nikah_gift_stand", "order_id": "SLM-1003"},
        )
        self.assertEqual(status, 200)
        self.assertIn("<svg ", raw.decode("utf-8"))

        # ZIP pack export
        status, headers, raw = self._req(
            "POST",
            "/api/cad/export/pack",
            {"template_id": "allah_muhammad_pair", "order_id": "SLM-1001"},
        )
        self.assertEqual(status, 200)
        self.assertIn("SLM-1001_CutPack.zip", headers.get("Content-Disposition", ""))
        with zipfile.ZipFile(io.BytesIO(raw), "r") as zf:
            self.assertEqual(len(zf.namelist()), 5)

        # Static staged image serving + image cache header
        status, headers, raw = self._req("GET", "/images/allah-muhammad-pair.jpg")
        self.assertEqual(status, 200)
        self.assertIn("image/jpeg", headers.get("Content-Type", ""))
        self.assertIn("max-age=86400", headers.get("Cache-Control", ""))
        self.assertGreater(len(raw), 10000)

        # Phase 2 proposal route from handoff/
        status, headers, raw = self._req("GET", "/proposal")
        self.assertEqual(status, 200)
        self.assertIn("text/html", headers.get("Content-Type", ""))
        self.assertIn("B2B &amp; D2C Master Proposal", raw.decode("utf-8"))

        # Raw path-traversal guard before urlparse
        for bad_path in ("/../server.py", "/%2e%2e/server.py", "/images/%2e%2e/%2e%2e/db.py"):
            st, _, _ = self._req("GET", bad_path)
            self.assertEqual(st, 403, f"Expected 403 for {bad_path}, got {st}")

        # HEAD support for link-preview crawlers & uptime probes
        st_head, hdr_head, raw_head = self._req("HEAD", "/")
        self.assertEqual(st_head, 200)
        self.assertIn("text/html", hdr_head.get("Content-Type", ""))
        self.assertEqual(raw_head, b"")

    def test_batch3_security_public_store_bootstrap_and_zikr_svg(self) -> None:
        # 1) Public /api/store/bootstrap exposes ONLY settings + active products (ZERO customer orders/PII)
        status, _, raw = self._req("GET", "/api/store/bootstrap")
        self.assertEqual(status, 200)
        store_boot = json.loads(raw)
        self.assertIn("settings", store_boot)
        self.assertIn("products", store_boot)
        self.assertNotIn("orders", store_boot)
        self.assertEqual(len(store_boot["products"]), 19)

        # 2) studio_pin MUST NEVER leak in plaintext from /api/settings, /api/store/bootstrap, or /api/bootstrap
        for ep in ("/api/settings", "/api/store/bootstrap", "/api/bootstrap"):
            st, _, body = self._req("GET", ep)
            self.assertEqual(st, 200)
            payload = json.loads(body)
            s = payload["settings"] if "settings" in payload else payload
            self.assertEqual(s.get("studio_pin"), "")
            self.assertTrue(s.get("studio_pin_is_default"))

        # 3) Dead GET /api/auth/verify no longer crashes with NameError 500
        st, _, _ = self._req("GET", "/api/auth/verify")
        self.assertEqual(st, 404)

        # 4) Seeded orders use dynamic future due dates (zero false overdue alarms)
        st, _, raw = self._req("GET", "/api/radar")
        self.assertEqual(st, 200)
        radar = json.loads(raw)
        overdue_alerts = [a for a in radar["alerts"] if "Overdue" in a.get("title", "")]
        self.assertEqual(len(overdue_alerts), 0, f"Unexpected overdue alerts on fresh seed: {overdue_alerts}")

        # 5) Mockup SVG renders exact Zikr Arabic phrase for Alhamdulillah / SubhanAllah / Allahu Akbar
        for pname, expected_ar in (
            ("Alhamdulillah · White & Black", "الحمد لله"),
            ("SubhanAllah · White & Black", "سبحان الله"),
            ("Allahu Akbar · Black & Gold", "الله أكبر"),
        ):
            st, _, raw = self._req(
                "POST",
                "/api/cad/preview",
                {"template_id": "bismillah_foyer", "product_name": pname},
            )
            self.assertEqual(st, 200)
            self.assertIn(expected_ar, json.loads(raw)["svg_mockup"])

    def test_studio_session_auth_when_require_auth_enabled(self) -> None:
        tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
        tmp.close()
        auth_srv = server.create_server("127.0.0.1", 0, db_path=tmp.name, require_auth=True)
        port = auth_srv.server_address[1]
        th = threading.Thread(target=auth_srv.serve_forever, daemon=True)
        th.start()
        try:
            def req(method: str, path: str, body: dict | None = None, cookie: str = ""):
                conn = http.client.HTTPConnection("127.0.0.1", port, timeout=10)
                hdrs = {}
                data = None
                if body is not None:
                    data = json.dumps(body).encode("utf-8")
                    hdrs["Content-Type"] = "application/json"
                if cookie:
                    hdrs["Cookie"] = cookie
                conn.request(method, path, body=data, headers=hdrs)
                resp = conn.getresponse()
                raw = resp.read()
                rh = dict(resp.getheaders())
                conn.close()
                return resp.status, rh, raw

            # Public storefront endpoints work WITHOUT Studio PIN
            self.assertEqual(req("GET", "/api/health")[0], 200)
            self.assertEqual(req("GET", "/api/store/bootstrap")[0], 200)
            self.assertEqual(req("GET", "/api/orders/SLM-1001")[0], 200)
            st_status, _, raw_status = req("GET", "/api/auth/status")
            self.assertEqual(st_status, 200)
            self.assertFalse(json.loads(raw_status)["authenticated"])
            self.assertTrue(json.loads(raw_status)["auth_required"])

            # Studio admin & backup endpoints MUST fail closed (401) without PIN cookie
            for ep in ("/api/bootstrap", "/api/orders", "/api/orders/export.csv", "/api/backup/download", "/api/analytics"):
                self.assertEqual(req("GET", ep)[0], 401, f"Expected 401 on {ep}")
            self.assertEqual(req("PUT", "/api/settings", {"upi_id": "hacker@upi"})[0], 401)

            # Wrong PIN -> 401, no cookie
            st_bad, hdr_bad, _ = req("POST", "/api/auth/verify", {"pin": "9999"})
            self.assertEqual(st_bad, 401)
            self.assertNotIn("Set-Cookie", hdr_bad)

            # Correct PIN -> 200 + HttpOnly session cookie
            st_ok, hdr_ok, _ = req("POST", "/api/auth/verify", {"pin": "1234"})
            self.assertEqual(st_ok, 200)
            set_cookie = hdr_ok.get("Set-Cookie", "")
            self.assertIn("salma_studio_sess=", set_cookie)
            self.assertIn("HttpOnly", set_cookie)
            cookie_val = set_cookie.split(";", 1)[0]

            # Authenticated Studio calls succeed & session_secret never leaks
            st_boot, _, raw_boot = req("GET", "/api/bootstrap", cookie=cookie_val)
            self.assertEqual(st_boot, 200)
            self.assertNotIn("session_secret", raw_boot.decode("utf-8"))
            self.assertEqual(req("GET", "/api/orders", cookie=cookie_val)[0], 200)
            self.assertEqual(req("GET", "/api/auth/status", cookie=cookie_val)[0], 200)
            self.assertTrue(json.loads(req("GET", "/api/auth/status", cookie=cookie_val)[2])["authenticated"])
        finally:
            auth_srv.shutdown()
            auth_srv.server_close()
            if os.path.exists(tmp.name):
                os.unlink(tmp.name)


if __name__ == "__main__":
    # Also ensure default workspace salma_studio.db is cleanly initialized
    db.init_db()
    unittest.main(verbosity=2)
