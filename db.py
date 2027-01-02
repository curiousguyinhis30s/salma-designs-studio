"""
Salma Studio — Zero-Dependency SQLite3 Database Layer.
Stores settings, products, orders, inventory, remnants, and social_posts
in salma_studio.db with idempotent Islamic-first starter seeding.
"""
from __future__ import annotations

import csv
import datetime
import hashlib
import io
import json
import os
import secrets
import sqlite3
import tempfile
from typing import Any, Dict, List, Optional, Tuple

import cad_engine

BASE_DIR = os.path.dirname(os.path.abspath(__file__))
DEFAULT_DB_PATH = os.path.join(BASE_DIR, "salma_studio.db")

ORDER_STAGES = [
    "Inquiry",
    "Proof Sent",
    "Advance Paid",
    "Cutting",
    "LED & Glue",
    "Dispatched",
]


def _now_iso() -> str:
    return datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")


def get_conn(db_path: Optional[str] = None) -> sqlite3.Connection:
    path = db_path or os.environ.get("SALMA_DB_PATH") or DEFAULT_DB_PATH
    conn = sqlite3.connect(path)
    conn.row_factory = sqlite3.Row
    conn.execute("PRAGMA foreign_keys = ON;")
    return conn


def _rows_to_dicts(rows: List[sqlite3.Row]) -> List[Dict[str, Any]]:
    return [dict(r) for r in rows]


def init_db(db_path: Optional[str] = None) -> str:
    """Create tables if needed and seed realistic Islamic-first starter data idempotently."""
    path = db_path or os.environ.get("SALMA_DB_PATH") or DEFAULT_DB_PATH
    conn = get_conn(path)
    try:
        with conn:
            conn.executescript(
                """
                CREATE TABLE IF NOT EXISTS settings (
                    key TEXT PRIMARY KEY,
                    value TEXT NOT NULL
                );

                CREATE TABLE IF NOT EXISTS products (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    slug TEXT DEFAULT '',
                    template_id TEXT NOT NULL,
                    category TEXT NOT NULL,
                    size_label TEXT NOT NULL,
                    w_mm REAL NOT NULL,
                    h_mm REAL NOT NULL,
                    price_inr REAL NOT NULL,
                    price_led_inr REAL NOT NULL,
                    price_myr REAL NOT NULL,
                    price_led_myr REAL NOT NULL,
                    image_url TEXT NOT NULL,
                    badge TEXT DEFAULT '',
                    description TEXT DEFAULT '',
                    active INTEGER DEFAULT 1,
                    sort_order INTEGER DEFAULT 0,
                    created_at TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS orders (
                    id TEXT PRIMARY KEY,
                    customer_name TEXT NOT NULL,
                    phone TEXT DEFAULT '',
                    city TEXT DEFAULT '',
                    product_id INTEGER,
                    product_name TEXT NOT NULL,
                    template_id TEXT NOT NULL DEFAULT 'allah_muhammad_pair',
                    w_mm REAL DEFAULT 305,
                    h_mm REAL DEFAULT 305,
                    qty INTEGER DEFAULT 1,
                    led_enabled INTEGER DEFAULT 1,
                    led_power TEXT DEFAULT 'plug_in',
                    currency TEXT DEFAULT 'INR',
                    total_amount REAL DEFAULT 0,
                    advance_paid REAL DEFAULT 0,
                    stage TEXT DEFAULT 'Inquiry',
                    notes TEXT DEFAULT '',
                    cad_params_json TEXT DEFAULT '{}',
                    due_date TEXT DEFAULT '',
                    created_at TEXT DEFAULT '',
                    updated_at TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS inventory (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    name TEXT NOT NULL,
                    sku TEXT DEFAULT '',
                    category TEXT DEFAULT 'Material',
                    unit TEXT DEFAULT 'sheet',
                    qty REAL DEFAULT 0,
                    reorder_level REAL DEFAULT 2,
                    unit_cost_inr REAL DEFAULT 0,
                    unit_cost_myr REAL DEFAULT 0,
                    supplier TEXT DEFAULT '',
                    updated_at TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS remnants (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    material TEXT NOT NULL,
                    w_mm REAL NOT NULL,
                    h_mm REAL NOT NULL,
                    thickness_mm REAL DEFAULT 18,
                    source_order TEXT DEFAULT '',
                    location TEXT DEFAULT 'Rack A',
                    notes TEXT DEFAULT '',
                    created_at TEXT DEFAULT ''
                );

                CREATE TABLE IF NOT EXISTS social_posts (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    title TEXT NOT NULL,
                    platform TEXT NOT NULL,
                    post_type TEXT NOT NULL,
                    hook TEXT NOT NULL,
                    caption TEXT NOT NULL,
                    hashtags TEXT DEFAULT '',
                    status TEXT DEFAULT 'Ready',
                    scheduled_date TEXT DEFAULT '',
                    product_ref TEXT DEFAULT '',
                    created_at TEXT DEFAULT ''
                );
                """
            )

            now = _now_iso()
            today_d = datetime.date.today()

            def _rel_date(days: int) -> str:
                return (today_d + datetime.timedelta(days=days)).isoformat()

            # 1) Seed settings (insert missing keys only)
            default_settings = {
                "brand_name": "Salma Designs",
                "tagline": "Allah & Muhammad Wall Frames",
                "hero_headline": "Allah & Muhammad Wall Frames",
                "hero_subline": "Starts at ₹499 · Teak wood, dark felt & warm LED.",
                "whatsapp": "919840000000",
                "instagram": "@salmadesigns.chennai",
                "facebook": "SalmaDesignsChennai",
                "currency": "INR",
                "announcement": "Most Frames Under ₹1,199 · Free Chennai Delivery · 50% UPI",
                "studio_pin": "1234",
                "upi_id": "salmadesigns@okhdfcbank",
                "upi_name": "Salma Designs Chennai",
                "duitnow_note": "Maybank / DuitNow QR available on WhatsApp",
                "gemini_api_key": "",
            }
            for k, v in default_settings.items():
                conn.execute(
                    "INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)", (k, v)
                )

            # 2) Seed all 19 verified high-volume Chennai designs (sort order 1..19) if empty
            if conn.execute("SELECT COUNT(*) FROM products").fetchone()[0] == 0:
                seed_products = [
                    (
                        "Allah & Muhammad · Compact Pair",
                        "allah-muhammad-compact-999",
                        "allah_muhammad_pair",
                        "Pairs",
                        '2× 8"×8"',
                        203,
                        203,
                        999,
                        1299,
                        99,
                        129,
                        "/images/allah-muhammad-compact-999.jpg",
                        "₹999 Bestseller",
                        "Compact 2-piece Allah & Muhammad set sized for bedrooms, study walls, and gifting.",
                        1,
                        1,
                        now,
                    ),
                    (
                        "Allah & Muhammad · Teak & Gold",
                        "allah-muhammad-pair",
                        "allah_muhammad_pair",
                        "Pairs",
                        '2× 10"×10"',
                        254,
                        254,
                        1099,
                        1499,
                        109,
                        149,
                        "/images/allah-muhammad-pair.jpg?v=3",
                        "Most Loved",
                        "Matching fluted teak frames, dark charcoal felt, and classic mirror gold Arabic calligraphy.",
                        1,
                        2,
                        now,
                    ),
                    (
                        "Allah & Muhammad · White & Black",
                        "allah-muhammad-white-black",
                        "allah_muhammad_pair",
                        "Pairs",
                        '2× 10"×10"',
                        254,
                        254,
                        1099,
                        1499,
                        109,
                        149,
                        "/images/allah-muhammad-white-black.jpg",
                        "White & Black",
                        "Clean white panels with raised matte-black Arabic lettering and slim black borders.",
                        1,
                        3,
                        now,
                    ),
                    (
                        "Allah & Muhammad · Black & White",
                        "allah-muhammad-black-white",
                        "allah_muhammad_pair",
                        "Pairs",
                        '2× 10"×10"',
                        254,
                        254,
                        1099,
                        1499,
                        109,
                        149,
                        "/images/allah-muhammad-black-white.jpg",
                        "Black & White",
                        "Matte black fluted frames with crisp raised white Arabic and optional warm wall glow.",
                        1,
                        4,
                        now,
                    ),
                    (
                        "Allah & Muhammad · Arched Cream",
                        "allah-muhammad-arch-white",
                        "allah_muhammad_arch",
                        "Pairs",
                        '2× 10"×14"',
                        254,
                        355,
                        1199,
                        1599,
                        119,
                        159,
                        "/images/allah-muhammad-arch-white.jpg",
                        "Arch Style",
                        "Tall arched light-oak frames with matte cream panels and soft gold calligraphy.",
                        1,
                        5,
                        now,
                    ),
                    (
                        "Allah & Muhammad · Round Frame",
                        "allah-muhammad-round-minimal",
                        "allah_muhammad_round",
                        "Pairs",
                        '2× 12" Round',
                        305,
                        305,
                        1299,
                        1699,
                        129,
                        169,
                        "/images/allah-muhammad-round-minimal.jpg",
                        "Round",
                        "Circular fluted walnut rings, warm-white face, fine gold inner ring, and black Arabic.",
                        1,
                        6,
                        now,
                    ),
                    (
                        "Makkah Kaaba · White & Black",
                        "makkah-kaaba-single-999",
                        "makkah_madinah_pair",
                        "Makkah & Madinah",
                        '10"×14"',
                        254,
                        355,
                        899,
                        1199,
                        89,
                        119,
                        "/images/makkah-kaaba-single-999.jpg",
                        "Under ₹999",
                        "Single Holy Kaaba relief frame in clean matte-black cutwork on a warm white panel.",
                        1,
                        7,
                        now,
                    ),
                    (
                        "Madinah Dome · White & Black",
                        "madinah-dome-single-999",
                        "makkah_madinah_pair",
                        "Makkah & Madinah",
                        '10"×14"',
                        254,
                        355,
                        899,
                        1199,
                        89,
                        119,
                        "/images/madinah-dome-single-999.jpg",
                        "Under ₹999",
                        "Single Masjid an-Nabawi Green Dome silhouette in crisp black relief on a white face.",
                        1,
                        8,
                        now,
                    ),
                    (
                        "Makkah & Madinah · White & Black Pair",
                        "makkah-madinah-white-black",
                        "makkah_madinah_pair",
                        "Makkah & Madinah",
                        '2× 10"×14"',
                        254,
                        355,
                        1299,
                        1699,
                        129,
                        169,
                        "/images/makkah-madinah-white-black.jpg",
                        "2-Piece Set",
                        "Matching pair of Holy Kaaba and Masjid an-Nabawi raised black silhouettes on white.",
                        1,
                        9,
                        now,
                    ),
                    (
                        "Makkah & Madinah · Teak & Gold Pair",
                        "makkah-madinah-teak-gold",
                        "makkah_madinah_pair",
                        "Makkah & Madinah",
                        '2× 10"×14"',
                        254,
                        355,
                        1399,
                        1799,
                        139,
                        179,
                        "/images/makkah-madinah-teak-gold.jpg",
                        "Bestseller",
                        "Fluted Burmese teak frames, dark charcoal felt, and mirror-gold Makkah & Madinah cutwork.",
                        1,
                        10,
                        now,
                    ),
                    (
                        "Bismillah Doorway Frame",
                        "bismillah-door-strip",
                        "bismillah_foyer",
                        "Plaques",
                        '12"×6"',
                        305,
                        152,
                        699,
                        999,
                        69,
                        99,
                        "/images/bismillah-door-strip.jpg",
                        "Above Door",
                        "Slim horizontal Bismillah strip made to hang cleanly above your main door or hall arch.",
                        1,
                        11,
                        now,
                    ),
                    (
                        "SubhanAllah · White & Black",
                        "subhanallah-compact-white",
                        "bismillah_foyer",
                        "Frames",
                        '12"×8"',
                        305,
                        203,
                        799,
                        1099,
                        79,
                        109,
                        "/images/subhanallah-compact-white.jpg",
                        "Under ₹999",
                        "Compact white-and-black SubhanAllah wall frame for bedrooms, foyers, and gift hampers.",
                        1,
                        12,
                        now,
                    ),
                    (
                        "Allahu Akbar · Black & Gold",
                        "allahu-akbar-black-gold",
                        "bismillah_foyer",
                        "Frames",
                        '12"×8"',
                        305,
                        203,
                        799,
                        1099,
                        79,
                        109,
                        "/images/allahu-akbar-black-gold.jpg",
                        "Under ₹999",
                        "Matte black backing with shiny mirror-gold Allahu Akbar lettering in a ready-to-hang frame.",
                        1,
                        13,
                        now,
                    ),
                    (
                        "Alhamdulillah · White & Black",
                        "alhamdulillah-minimal-white",
                        "bismillah_foyer",
                        "Frames",
                        '16"×8"',
                        406,
                        203,
                        899,
                        1199,
                        89,
                        119,
                        "/images/alhamdulillah-minimal-white.jpg",
                        "Under ₹999",
                        "Wide white-and-black Alhamdulillah wall frame with bold raised matte-black Arabic.",
                        1,
                        14,
                        now,
                    ),
                    (
                        "Bismillah Hall Frame",
                        "bismillah-foyer-frame",
                        "bismillah_foyer",
                        "Frames",
                        '16"×8"',
                        406,
                        203,
                        899,
                        1199,
                        89,
                        119,
                        "/images/bismillah-foyer-frame.jpg?v=3",
                        "Popular",
                        "Wide hall frame with vertical teak wings, dark charcoal felt, and 8-point gold star.",
                        1,
                        15,
                        now,
                    ),
                    (
                        "MasyaAllah Flat Nameplate",
                        "masyaallah-entrance-plaque",
                        "custom_nameplate",
                        "Plaques",
                        '14"×8"',
                        355,
                        203,
                        899,
                        1199,
                        89,
                        119,
                        "/images/entrance-nameplate-led.jpg?v=3",
                        "Main Door",
                        "Custom flat number and family nameplate with fluted teak wood and optional cordless LED.",
                        1,
                        16,
                        now,
                    ),
                    (
                        "Nikah & Eid Gift Stand",
                        "nikah-eid-gift-stand",
                        "nikah_gift_stand",
                        "Gifts",
                        '6"×6"',
                        152,
                        152,
                        499,
                        749,
                        49,
                        74,
                        "/images/nikah-gift-stand.jpg?v=3",
                        "₹499 Gift",
                        "Compact tabletop keepsake on a tight-fit wood stand. Box-packed and ready to gift.",
                        1,
                        17,
                        now,
                    ),
                    (
                        "SubhanAllah · Alhamdulillah · Allahu Akbar (3-Pc)",
                        "zikr-3pc-triptych-white",
                        "bismillah_foyer",
                        "Frames",
                        '3× 10"×14"',
                        254,
                        355,
                        1999,
                        2599,
                        199,
                        259,
                        "/images/subhanallah-triptych-white.jpg",
                        "3-Piece Set",
                        "Matching 3-panel Zikr wall set in crisp white and matte black for living rooms and sofas.",
                        1,
                        18,
                        now,
                    ),
                    (
                        "Mihrab Prayer Corner Wall",
                        "mihrab-wall-feature",
                        "bismillah_foyer",
                        "Walls",
                        '24"×36"',
                        610,
                        914,
                        4999,
                        6499,
                        499,
                        649,
                        "/images/mihrab-wall-concept.jpg",
                        "Full Wall",
                        "Tall prayer corner centerpiece with fluted slats and warm 3000K backlit wall glow.",
                        1,
                        19,
                        now,
                    ),
                ]
                conn.executemany(
                    """
                    INSERT INTO products (
                        name, slug, template_id, category, size_label, w_mm, h_mm,
                        price_inr, price_led_inr, price_myr, price_led_myr,
                        image_url, badge, description, active, sort_order, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    seed_products,
                )

            # Idempotent template upgrade for arch, round, and Makkah/Madinah seeded slugs
            template_migrations = [
                ("allah_muhammad_arch", "allah-muhammad-arch-white"),
                ("allah_muhammad_round", "allah-muhammad-round-minimal"),
                ("makkah_madinah_pair", "makkah-madinah-white-black"),
                ("makkah_madinah_pair", "makkah-madinah-teak-gold"),
            ]
            for new_tid, slug in template_migrations:
                conn.execute(
                    "UPDATE products SET template_id = ? WHERE slug = ? AND template_id = 'allah_muhammad_pair'",
                    (new_tid, slug),
                )

            # 3) Seed 4 realistic orders across stages if empty (aligned to ₹499-₹1,499 volume pricing)
            if conn.execute("SELECT COUNT(*) FROM orders").fetchone()[0] == 0:
                seed_orders = [
                    (
                        "SLM-1001",
                        "Ayesha Rahman",
                        "+91 98401 22410",
                        "Royapettah, Chennai",
                        2,
                        "Allah & Muhammad · Teak & Gold",
                        "allah_muhammad_pair",
                        254,
                        254,
                        1,
                        1,
                        "plug_in",
                        "INR",
                        1499,
                        750,
                        "LED & Glue",
                        "Warm LED glow, concealed plug wire down center. Deliver before Friday Maghrib.",
                        json.dumps({"template_id": "allah_muhammad_pair", "w_mm": 254, "h_mm": 254, "include_led": True, "led_power": "plug_in"}),
                        _rel_date(2),
                        now,
                        now,
                    ),
                    (
                        "SLM-1002",
                        "Mohammed Irfan",
                        "+91 98409 88721",
                        "Anna Nagar, Chennai",
                        16,
                        "MasyaAllah Flat Nameplate",
                        "custom_nameplate",
                        355,
                        203,
                        1,
                        1,
                        "cordless",
                        "INR",
                        1199,
                        600,
                        "Cutting",
                        "Cordless USB-C battery pack for apartment door (no wall socket outside). Flat 4B.",
                        json.dumps({"template_id": "custom_nameplate", "w_mm": 355, "h_mm": 203, "include_led": True, "led_power": "cordless", "flat_no": "FLAT 4B", "family_name": "IRFAN FAMILY"}),
                        _rel_date(3),
                        now,
                        now,
                    ),
                    (
                        "SLM-1003",
                        "Farhana Begum",
                        "+91 99402 51190",
                        "Adyar, Chennai",
                        17,
                        "Nikah & Eid Gift Stand",
                        "nikah_gift_stand",
                        152,
                        152,
                        4,
                        0,
                        "plug_in",
                        "INR",
                        1996,
                        1000,
                        "Advance Paid",
                        "4 pieces for daughter's Nikah gift hamper. Include snug-fit walnut-stained wood bases.",
                        json.dumps({"template_id": "nikah_gift_stand", "w_mm": 152, "h_mm": 152, "qty": 4, "include_led": False, "dogbone": True}),
                        _rel_date(5),
                        now,
                        now,
                    ),
                    (
                        "SLM-1004",
                        "Zainab Yusof",
                        "+60 12-389 4412",
                        "Kuala Lumpur, MY",
                        15,
                        "Bismillah Hall Frame",
                        "bismillah_foyer",
                        406,
                        203,
                        1,
                        1,
                        "plug_in",
                        "MYR",
                        119,
                        0,
                        "Proof Sent",
                        "Sent frame proof on WhatsApp for housewarming gift. Waiting 50% DuitNow transfer.",
                        json.dumps({"template_id": "bismillah_foyer", "w_mm": 406, "h_mm": 203, "include_led": True, "led_power": "plug_in"}),
                        _rel_date(7),
                        now,
                        now,
                    ),
                ]
                conn.executemany(
                    """
                    INSERT INTO orders (
                        id, customer_name, phone, city, product_id, product_name,
                        template_id, w_mm, h_mm, qty, led_enabled, led_power,
                        currency, total_amount, advance_paid, stage, notes,
                        cad_params_json, due_date, created_at, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    seed_orders,
                )

            # 4) Seed 6 studio consumables if empty
            if conn.execute("SELECT COUNT(*) FROM inventory").fetchone()[0] == 0:
                seed_inventory = [
                    ("18mm Green HDHMR (4×8 ft)", "HDHMR-18-48", "Board", "sheet", 6, 2, 2400, 145, "Action TESA Chennai", now),
                    ("9mm Charcoal PET Acoustic Felt", "FELT-09-CHR", "Felt", "sheet", 5, 2, 1650, 98, "South India Acoustics", now),
                    ("3mm Mirror Gold Cast Acrylic", "ACR-03-GLD", "Acrylic", "sheet", 4, 2, 3100, 185, "Parrys Acrylic Mart", now),
                    ("3000K Dotless COB LED (5m roll)", "LED-COB-3000K", "Lighting", "roll", 8, 3, 780, 48, "Richie St LED Hub", now),
                    ("12V Slim Plug-In Adapter", "PWR-12V-SLIM", "Lighting", "pcs", 14, 5, 145, 9, "Richie St LED Hub", now),
                    ("Cordless USB-C Battery Pack", "PWR-USBC-BAT", "Lighting", "pcs", 6, 4, 380, 24, "Mount Rd Electronics", now),
                ]
                conn.executemany(
                    """
                    INSERT INTO inventory (
                        name, sku, category, unit, qty, reorder_level,
                        unit_cost_inr, unit_cost_myr, supplier, updated_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    seed_inventory,
                )

            # 5) Seed 3 saved usable remnants if empty
            if conn.execute("SELECT COUNT(*) FROM remnants").fetchone()[0] == 0:
                seed_remnants = [
                    ("18mm Moisture-Proof Wood", 1200, 480, 18, "SLM-0994", "Rack A - Slot 1", "Clean strip: fits 6× Nikah Gift Stands", now),
                    ("9mm Dark Acoustic Felt", 850, 420, 9, "SLM-0997", "Rack B - Flat", "Enough for 3× Bismillah Hall Frame centers", now),
                    ("3mm Mirror Gold Acrylic", 610, 340, 3, "SLM-0998", "Acrylic Sleeve 2", "Protective film intact on mirror face", now),
                ]
                conn.executemany(
                    """
                    INSERT INTO remnants (
                        material, w_mm, h_mm, thickness_mm, source_order, location, notes, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    seed_remnants,
                )

            # 6) Seed 10 ready-to-post IG + FB launch posts/Reels (warm everyday Indian English, zero jargon/cliches)
            if conn.execute("SELECT COUNT(*) FROM social_posts").fetchone()[0] == 0:
                seed_social = [
                    (
                        "Protective Film Peel: Allah & Muhammad Gold Mirror",
                        "Instagram",
                        "Reel",
                        "Wait for that mirror gold reveal at 0:04.",
                        "Made fresh in our Royapettah workshop. Shiny mirror-gold Arabic letters set on soft dark felt inside warm teak wood frames. DM 'PAIR' for prices starting at ₹999.",
                        "#SalmaDesigns #IslamicWallArt #ChennaiHomes #AllahMuhammad #ChennaiDecor",
                        "Ready",
                        _rel_date(0),
                        "Allah & Muhammad Pair",
                        now,
                    ),
                    (
                        "Lights-Off Reveal: Warm Evening Wall Glow",
                        "Instagram",
                        "Reel",
                        "Warm teak wood by morning. Soft mosque-like glow after Maghrib.",
                        "No harsh glare or messy wires. A hidden warm yellow LED strip washes softly behind the frame across your living hall wall. Available in plug-in or cordless rechargeable.",
                        "#WarmLED #IslamicDecor #ChennaiInteriors #KualaLumpurHomes #HomeGlow",
                        "Ready",
                        _rel_date(2),
                        "Allah & Muhammad Pair",
                        now,
                    ),
                    (
                        "Nikah Gift at ₹499 That Stays on Their Shelf",
                        "Instagram",
                        "Carousel",
                        "Skip the bouquet that fades by Monday.",
                        "Our 6\"×6\" Nikah & Eid Gift Stand slots neatly into a solid wood base with gold Arabic calligraphy. Packed in a clean gift box and ready to ship in 48 hours from Chennai.",
                        "#NikahGift #MuslimWeddingIndia #EidGift #IslamicGifts #ChennaiGift",
                        "Ready",
                        _rel_date(4),
                        "Nikah & Eid Gift Stand",
                        now,
                    ),
                    (
                        "Apartment Door Upgrade: Cordless MasyaAllah Nameplate",
                        "Facebook",
                        "Post",
                        "No wall socket near your main door? We solved that.",
                        "Our 14\"×8\" MasyaAllah Family Nameplate comes with a hidden rechargeable battery light. Hang it on two screws, tap the side switch, and welcome guests with warm light.",
                        "#ChennaiApartments #EntranceNameplate #MasyaAllah #IndianHomes #DoorDecor",
                        "Ready",
                        _rel_date(6),
                        "MasyaAllah Entrance Plaque",
                        now,
                    ),
                    (
                        "Hand-Checked Every Letter Before Packing",
                        "Instagram",
                        "Reel",
                        "Every Arabic letter and dot is checked by hand before it leaves our bench.",
                        "We cut every frame right here in Chennai instead of dropshipping. Each Arabic letter sits neatly in a recessed guide so nothing ever looks crooked on your wall.",
                        "#BehindTheScenes #MadeInChennai #IslamicCalligraphy #ChennaiWorkshop #FamilyHome",
                        "Ready",
                        _rel_date(8),
                        "Allah & Muhammad Pair",
                        now,
                    ),
                    (
                        "Bismillah Doorway Frame: First Blessing Guests See",
                        "Facebook",
                        "Post",
                        "Start every step through your front door with Bismillah.",
                        "Clean horizontal Bismillah frame with warm teak wood borders, dark felt center, and bright gold lettering. Made to order in Chennai with 50% UPI advance and 48 hr delivery.",
                        "#Bismillah #HousewarmingGift #NewHomeChennai #IslamicArt #FoyerDecor",
                        "Ready",
                        _rel_date(10),
                        "Bismillah Foyer Frame",
                        now,
                    ),
                    (
                        "Housewarming Gift Guide Under ₹1,199",
                        "Instagram",
                        "Carousel",
                        "3 meaningful gifts that look right at home in any Chennai hall.",
                        "1) Allah & Muhammad Compact Pair (₹999, or ₹1,299 with warm LED). 2) Bismillah Hall Frame (₹899). 3) Nikah & Eid Gift Stand (₹499). Made in Chennai and safe foam-packed.",
                        "#HousewarmingIndia #MuslimHomes #ChennaiShopping #IslamicHomeDecor #KLInteriors",
                        "Ready",
                        _rel_date(12),
                        "Bismillah Hall Frame",
                        now,
                    ),
                    (
                        "Zero-Waste Workshop: Leftover Wood Into ₹499 Gifts",
                        "Instagram",
                        "Reel",
                        "Nothing goes to waste in our Chennai workshop.",
                        "Instead of throwing away good teak wood strips from large hall frames, we turn every clean leftover piece into ₹499 Nikah & Eid Gift Stands. Honest craft and fair prices.",
                        "#ZeroWasteWorkshop #MadeInChennai #SmallBusinessIndia #Woodcraft #NikahGifts",
                        "Ready",
                        _rel_date(14),
                        "Nikah & Eid Gift Stand",
                        now,
                    ),
                    (
                        "Prayer Corner Glow: Full Mihrab Wall Frame",
                        "Facebook",
                        "Post",
                        "Turn one quiet wall at home into a peaceful prayer corner.",
                        "Our tall 24\"×36\" Mihrab Wall Feature blends warm wood slats, soft dark felt, and gentle hidden warm lighting. Message us your wall size on WhatsApp for a free preview.",
                        "#PrayerCorner #MusallaAtHome #MihrabWall #IslamicDecor #ChennaiDesign",
                        "Ready",
                        _rel_date(16),
                        "Mihrab Wall Feature",
                        now,
                    ),
                    (
                        "Chennai to Kuala Lumpur: Safe Foam-Packed Delivery",
                        "Instagram",
                        "Reel",
                        "Corner foam, strong double box, and protective film still on.",
                        "We pack every gold mirror frame like we are sending it to our own family. Thick foam corners, brass screws inside, and free replacement if anything gets damaged in transit.",
                        "#Unboxing #SalmaDesigns #ChennaiToKL #IslamicWallArt #SafeDelivery",
                        "Ready",
                        _rel_date(18),
                        "Allah & Muhammad Pair",
                        now,
                    ),
                ]
                conn.executemany(
                    """
                    INSERT INTO social_posts (
                        title, platform, post_type, hook, caption, hashtags,
                        status, scheduled_date, product_ref, created_at
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                    """,
                    seed_social,
                )
    finally:
        conn.close()
    return path


def _hydrate_product(row: Dict[str, Any]) -> Dict[str, Any]:
    p = dict(row)
    p["title"] = p.get("name") or ""
    p["image"] = p.get("image_url") or "/images/allah-muhammad-pair.jpg"
    p["size"] = p.get("size_label") or ""
    return p


def _compute_spec_hash(order: Dict[str, Any]) -> str:
    """Deterministic 12-char SHA-256 hash over order CAD & customization specs."""
    payload = {
        "product_name": str(order.get("product_name") or "").strip(),
        "template_id": str(order.get("template_id") or "allah_muhammad_pair").strip(),
        "w_mm": round(float(order.get("w_mm") or 305.0), 2),
        "h_mm": round(float(order.get("h_mm") or 305.0), 2),
        "qty": int(order.get("qty") or 1),
        "led_enabled": bool(order.get("led_enabled", 1)),
        "led_power": str(order.get("led_power") or "plug_in").strip().lower(),
        "finish": str(order.get("finish") or "Burmese Teak").strip(),
        "inscription": str(order.get("inscription") or "").strip(),
    }
    raw = json.dumps(payload, sort_keys=True, ensure_ascii=False).encode("utf-8")
    return hashlib.sha256(raw).hexdigest()[:12]


def _hydrate_order(row: Dict[str, Any]) -> Dict[str, Any]:
    o = dict(row)
    cad: Dict[str, Any] = {}
    try:
        cad = json.loads(o.get("cad_params_json") or "{}")
        if not isinstance(cad, dict):
            cad = {}
    except Exception:
        cad = {}
    total_amt = float(o.get("total_amount") or 0)
    adv_amt = float(o.get("advance_paid") or 0)
    bal_paid = float(cad.get("balance_paid") or 0)
    curr = str(o.get("currency") or "INR").upper()
    total_inr = total_amt if curr == "INR" else round(total_amt * 10)
    total_myr = total_amt if curr == "MYR" else round(total_amt / 10)
    w_mm = float(o.get("w_mm") or 305)
    h_mm = float(o.get("h_mm") or 305)
    w_in = round(w_mm / 25.4)
    h_in = round(h_mm / 25.4)
    tid = str(o.get("template_id") or "")
    if tid == "allah_muhammad_round":
        default_size = f'2× {w_in}" Round'
    elif tid in ("allah_muhammad_pair", "allah_muhammad_arch", "makkah_madinah_pair"):
        default_size = f'2× {w_in}"×{h_in}"'
    else:
        default_size = f'{w_in}"×{h_in}"'

    o["customer"] = o.get("customer_name") or "Customer"
    o["area"] = o.get("city") or "Chennai"
    o["product_title"] = o.get("product_name") or "Allah & Muhammad Pair"
    o["product"] = o["product_title"]
    o["total_inr"] = total_inr
    o["total_myr"] = total_myr
    o["size"] = cad.get("size") or default_size
    o["finish"] = cad.get("finish") or "Burmese Teak"
    o["power_mode"] = cad.get("power_mode") or (
        "Classic Non-LED" if not o.get("led_enabled", 1)
        else ("Cordless Battery Pack" if o.get("led_power") == "cordless" else "Warm 3000K Plug-In LED")
    )
    o["inscription"] = str(cad.get("inscription") if "inscription" in cad else (o.get("notes") or ""))
    o["proof_approved"] = bool(
        cad.get("proof_approved")
        if "proof_approved" in cad
        else o.get("stage") in ("Advance Paid", "Cutting", "LED & Glue", "Dispatched")
    )
    o["proof_locked"] = bool(cad.get("proof_locked", False))
    o["proof_revision"] = int(cad.get("proof_revision") or 1)
    o["revision_reset"] = bool(cad.get("revision_reset", False))
    o["spec_hash"] = str(cad.get("spec_hash") or _compute_spec_hash(o))
    o["upi_ref"] = str(cad.get("upi_ref") or "")
    o["utr_ref"] = str(cad.get("utr_ref") or cad.get("upi_ref") or "")
    o["approved_at"] = str(cad.get("approved_at") or "")
    o["advance_claimed_at"] = str(cad.get("advance_claimed_at") or "")
    o["advance_verified"] = bool(cad.get("advance_verified", False))
    o["carrier"] = str(cad.get("carrier") or "")
    o["tracking_id"] = str(cad.get("tracking_id") or "")
    o["pincode"] = str(cad.get("pincode") or "")
    o["balance_paid"] = round(bal_paid, 2)
    o["balance_due"] = max(0.0, round(total_amt - adv_amt - bal_paid, 2))
    o["dispatch_override_reason"] = str(cad.get("dispatch_override_reason") or "")
    o["packing_qc"] = cad.get("packing_qc") if isinstance(cad.get("packing_qc"), dict) else {}
    o["stock_deducted"] = bool(cad.get("stock_deducted", False))
    o["actual_bom_cost_inr"] = (
        round(float(cad["actual_bom_cost_inr"]), 2)
        if cad.get("actual_bom_cost_inr") is not None
        else None
    )
    o["stock_deduction_summary"] = (
        cad.get("stock_deduction_summary")
        if isinstance(cad.get("stock_deduction_summary"), list)
        else []
    )
    if "flat_no" in cad:
        o["flat_no"] = str(cad.get("flat_no") or "")
    if "family_name" in cad:
        o["family_name"] = str(cad.get("family_name") or "")
    if "blessing" in cad:
        o["blessing"] = str(cad.get("blessing") or "")
    return o


def _hydrate_social(row: Dict[str, Any], idx: int) -> Dict[str, Any]:
    s = dict(row)
    s["day"] = idx + 1
    return s


# ---------------------------------------------------------------------------
# Settings CRUD
# ---------------------------------------------------------------------------

def get_settings(db_path: Optional[str] = None) -> Dict[str, Any]:
    conn = get_conn(db_path)
    try:
        rows = conn.execute("SELECT key, value FROM settings").fetchall()
        s: Dict[str, Any] = {r["key"]: r["value"] for r in rows}
        s.setdefault("whatsapp_number", s.get("whatsapp", "919840000000"))
        s.setdefault("instagram_handle", s.get("instagram", "@salmadesigns.chennai"))
        s.setdefault("facebook_page", s.get("facebook", "SalmaDesignsChennai"))
        s.setdefault("default_currency", s.get("currency", "INR"))
        s.setdefault("upi_id", "salmadesigns@okhdfcbank")
        s.setdefault("upi_name", "Salma Designs Chennai")
        s.setdefault("duitnow_note", "Maybank / DuitNow QR available on WhatsApp")
        s.setdefault("gemini_api_key", "")
        return s
    finally:
        conn.close()


def sanitize_settings(settings: Dict[str, Any]) -> Dict[str, Any]:
    """Return a public-safe settings copy that masks gemini_api_key and never exposes plaintext studio_pin or session_secret."""
    out = dict(settings)
    out.pop("session_secret", None)
    raw_key = str(out.get("gemini_api_key") or "").strip()
    env_key = str(os.environ.get("GEMINI_API_KEY") or "").strip()
    out["gemini_configured"] = bool(raw_key or env_key)
    out["gemini_api_key"] = ""
    raw_pin = str(out.get("studio_pin") or "1234").strip() or "1234"
    out["studio_pin_is_default"] = (raw_pin == "1234")
    out["pin_is_custom"] = (raw_pin != "1234")
    out["studio_pin_len"] = max(4, min(6, len(raw_pin)))
    out["studio_pin"] = ""
    return out


def get_or_create_session_secret(db_path: Optional[str] = None) -> str:
    """Return a persistent server-only HMAC secret for Studio session cookies."""
    conn = get_conn(db_path)
    try:
        row = conn.execute("SELECT value FROM settings WHERE key = 'session_secret'").fetchone()
        if row and str(row["value"] or "").strip():
            return str(row["value"]).strip()
        secret = secrets.token_hex(32)
        with conn:
            conn.execute(
                "INSERT INTO settings (key, value) VALUES ('session_secret', ?) "
                "ON CONFLICT(key) DO NOTHING",
                (secret,),
            )
            row2 = conn.execute("SELECT value FROM settings WHERE key = 'session_secret'").fetchone()
            return str(row2["value"]).strip() if row2 else secret
    finally:
        conn.close()


def get_public_settings(db_path: Optional[str] = None) -> Dict[str, Any]:
    return sanitize_settings(get_settings(db_path))


def update_settings(updates: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    alias_map = {
        "whatsapp_number": "whatsapp",
        "instagram_handle": "instagram",
        "facebook_page": "facebook",
        "default_currency": "currency",
        "announcement_strip": "announcement",
    }
    clear_gemini = bool(updates.get("clear_gemini_api_key"))
    conn = get_conn(db_path)
    try:
        with conn:
            if clear_gemini:
                conn.execute(
                    "INSERT INTO settings (key, value) VALUES ('gemini_api_key', '') "
                    "ON CONFLICT(key) DO UPDATE SET value = ''"
                )
            for k, v in updates.items():
                if not k or v is None or k in (
                    "gemini_configured",
                    "clear_gemini_api_key",
                    "studio_pin_is_default",
                    "pin_is_custom",
                    "studio_pin_len",
                    "session_secret",
                ):
                    continue
                if k == "gemini_api_key" and str(v).strip() == "" and not clear_gemini:
                    # Do not wipe an existing saved API key when a masked form submits blank
                    continue
                if k == "studio_pin" and str(v).strip() == "":
                    # Never wipe an existing PIN when a masked form submits blank
                    continue
                canon = alias_map.get(k, k)
                conn.execute(
                    "INSERT INTO settings (key, value) VALUES (?, ?) "
                    "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                    (str(canon), str(v)),
                )
                if canon != k:
                    conn.execute(
                        "INSERT INTO settings (key, value) VALUES (?, ?) "
                        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                        (str(k), str(v)),
                    )
        return get_settings(db_path)
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Products CRUD
# ---------------------------------------------------------------------------

def list_products(db_path: Optional[str] = None, active_only: bool = False) -> List[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        q = "SELECT * FROM products"
        if active_only:
            q += " WHERE active = 1"
        q += " ORDER BY sort_order ASC, id ASC"
        return [_hydrate_product(r) for r in _rows_to_dicts(conn.execute(q).fetchall())]
    finally:
        conn.close()


def get_product(pid: int, db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        row = conn.execute("SELECT * FROM products WHERE id = ?", (pid,)).fetchone()
        return _hydrate_product(dict(row)) if row else None
    finally:
        conn.close()


def create_product(data: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    conn = get_conn(db_path)
    now = _now_iso()
    try:
        name = str(data.get("name") or data.get("title") or "New Product").strip()
        slug = str(data.get("slug") or name.lower().replace(" ", "-"))
        size_label = str(data.get("size_label") or data.get("size") or '12"×12"')
        image_url = str(data.get("image_url") or data.get("image") or "/images/allah-muhammad-pair.jpg")
        price_inr = float(data.get("price_inr") or 1499)
        price_led_inr = float(data.get("price_led_inr") or (price_inr + 500))
        price_myr = float(data.get("price_myr") or round(price_inr / 10))
        price_led_myr = float(data.get("price_led_myr") or (price_myr + 50))
        with conn:
            cur = conn.execute(
                """
                INSERT INTO products (
                    name, slug, template_id, category, size_label, w_mm, h_mm,
                    price_inr, price_led_inr, price_myr, price_led_myr,
                    image_url, badge, description, active, sort_order, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    name,
                    slug,
                    str(data.get("template_id") or "allah_muhammad_pair"),
                    str(data.get("category") or "Frames"),
                    size_label,
                    float(data.get("w_mm") or 305),
                    float(data.get("h_mm") or 305),
                    price_inr,
                    price_led_inr,
                    price_myr,
                    price_led_myr,
                    image_url,
                    str(data.get("badge") or ""),
                    str(data.get("description") or ""),
                    int(bool(data.get("active", 1))),
                    int(data.get("sort_order", 10)),
                    now,
                ),
            )
            pid = cur.lastrowid
        return get_product(int(pid), db_path) or {}
    finally:
        conn.close()


def update_product(pid: int, data: Dict[str, Any], db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    mapped = dict(data)
    if "title" in mapped and "name" not in mapped:
        mapped["name"] = mapped["title"]
    if "image" in mapped and "image_url" not in mapped:
        mapped["image_url"] = mapped["image"]
    if "size" in mapped and "size_label" not in mapped:
        mapped["size_label"] = mapped["size"]
    if "active" in mapped:
        mapped["active"] = int(bool(mapped["active"]))
    allowed = {
        "name", "slug", "template_id", "category", "size_label", "w_mm", "h_mm",
        "price_inr", "price_led_inr", "price_myr", "price_led_myr",
        "image_url", "badge", "description", "active", "sort_order",
    }
    fields = {k: v for k, v in mapped.items() if k in allowed}
    if not fields:
        return get_product(pid, db_path)
    conn = get_conn(db_path)
    try:
        cols = ", ".join(f"{k} = ?" for k in fields)
        vals = list(fields.values()) + [pid]
        with conn:
            cur = conn.execute(f"UPDATE products SET {cols} WHERE id = ?", vals)
            if cur.rowcount == 0:
                return None
        return get_product(pid, db_path)
    finally:
        conn.close()


def delete_product(pid: int, db_path: Optional[str] = None) -> bool:
    conn = get_conn(db_path)
    try:
        with conn:
            cur = conn.execute("DELETE FROM products WHERE id = ?", (pid,))
            return cur.rowcount > 0
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Orders CRUD
# ---------------------------------------------------------------------------

def _next_order_id(conn: sqlite3.Connection) -> str:
    rows = conn.execute("SELECT id FROM orders WHERE id LIKE 'SLM-%'").fetchall()
    max_num = 1000
    for r in rows:
        try:
            num = int(str(r["id"]).split("-")[1])
            if num > max_num:
                max_num = num
        except (IndexError, ValueError):
            continue
    return f"SLM-{max_num + 1}"


def list_orders(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        return [
            _hydrate_order(r)
            for r in _rows_to_dicts(
                conn.execute("SELECT * FROM orders ORDER BY created_at DESC, id DESC").fetchall()
            )
        ]
    finally:
        conn.close()


def get_order(oid: str, db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        row = conn.execute("SELECT * FROM orders WHERE id = ?", (oid,)).fetchone()
        return _hydrate_order(dict(row)) if row else None
    finally:
        conn.close()


def create_order(data: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    conn = get_conn(db_path)
    now = _now_iso()
    try:
        oid = str(data.get("id") or "").strip() or _next_order_id(conn)
        stage = str(data.get("stage") or "Inquiry")
        if stage not in ORDER_STAGES:
            stage = "Inquiry"
        customer_name = str(data.get("customer_name") or data.get("customer") or "Walk-in Customer")
        city = str(data.get("city") or data.get("area") or "Chennai")
        product_name = str(data.get("product_name") or data.get("product_title") or data.get("product") or "Allah & Muhammad Pair")
        total_amount = float(
            data.get("total_amount")
            if data.get("total_amount") is not None
            else (data.get("total_inr") or data.get("price_inr") or 0)
        )
        adv_raw = data.get("advance_paid")
        if isinstance(adv_raw, bool):
            advance_paid = round(total_amount * 0.5) if adv_raw else 0.0
        else:
            advance_paid = float(adv_raw or 0)

        cad_json = data.get("cad_params_json")
        if isinstance(cad_json, dict):
            cad_dict = dict(cad_json)
        elif isinstance(cad_json, str) and cad_json.strip():
            try:
                cad_dict = json.loads(cad_json)
            except Exception:
                cad_dict = {}
        else:
            cad_dict = {
                "template_id": data.get("template_id") or "allah_muhammad_pair",
                "w_mm": float(data.get("w_mm") or 305),
                "h_mm": float(data.get("h_mm") or 305),
                "qty": int(data.get("qty") or 1),
                "include_led": bool(data.get("led_enabled", 1)),
                "led_power": str(data.get("led_power") or "plug_in"),
            }
        for extra_k in (
            "size", "finish", "power_mode", "inscription", "proof_approved",
            "carrier", "tracking_id", "pincode", "balance_paid", "utr_ref",
            "advance_verified", "dispatch_override_reason", "packing_qc",
            "flat_no", "family_name", "blessing",
        ):
            if extra_k in data and data[extra_k] is not None:
                cad_dict[extra_k] = data[extra_k]
        cad_dict.setdefault("proof_revision", 1)
        cad_dict.setdefault("proof_locked", False)
        cad_dict["spec_hash"] = _compute_spec_hash({
            "product_name": product_name,
            "template_id": str(data.get("template_id") or "allah_muhammad_pair"),
            "w_mm": float(data.get("w_mm") or 305),
            "h_mm": float(data.get("h_mm") or 305),
            "qty": int(data.get("qty") or 1),
            "led_enabled": bool(data.get("led_enabled", 1)),
            "led_power": str(data.get("led_power") or "plug_in"),
            "finish": str(cad_dict.get("finish") or "Burmese Teak"),
            "inscription": str(cad_dict.get("inscription") if "inscription" in cad_dict else (data.get("notes") or "")),
        })
        cad_json_str = json.dumps(cad_dict)

        with conn:
            conn.execute(
                """
                INSERT INTO orders (
                    id, customer_name, phone, city, product_id, product_name,
                    template_id, w_mm, h_mm, qty, led_enabled, led_power,
                    currency, total_amount, advance_paid, stage, notes,
                    cad_params_json, due_date, created_at, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    oid,
                    customer_name,
                    str(data.get("phone") or ""),
                    city,
                    data.get("product_id"),
                    product_name,
                    str(data.get("template_id") or "allah_muhammad_pair"),
                    float(data.get("w_mm") or 305),
                    float(data.get("h_mm") or 305),
                    int(data.get("qty") or 1),
                    int(bool(data.get("led_enabled", 1))),
                    str(data.get("led_power") or "plug_in"),
                    str(data.get("currency") or "INR"),
                    total_amount,
                    advance_paid,
                    stage,
                    str(data.get("notes") or data.get("inscription") or ""),
                    cad_json_str,
                    str(data.get("due_date") or ""),
                    now,
                    now,
                ),
            )
        return get_order(oid, db_path) or {}
    finally:
        conn.close()


def _deduct_inventory_for_order(
    conn: sqlite3.Connection,
    order_spec: Dict[str, Any],
    now: str,
) -> Tuple[List[Dict[str, Any]], float]:
    """
    Compute exact CAD BOM for an order and deduct matching inventory rows inside the
    active transaction. Returns (deduction_summary, actual_bom_cost_inr).
    """
    qty = max(1, int(order_spec.get("qty") or 1))
    include_led = bool(order_spec.get("led_enabled", 1))
    led_power = str(order_spec.get("led_power") or "plug_in").lower()
    design = cad_engine.build_design({
        "template_id": str(order_spec.get("template_id") or "allah_muhammad_pair"),
        "w_mm": float(order_spec.get("w_mm") or 305.0),
        "h_mm": float(order_spec.get("h_mm") or 305.0),
        "qty": qty,
        "include_led": include_led,
        "led_power": led_power,
        "finish": str(order_spec.get("finish") or "Burmese Teak"),
    })
    panels = design["geometry"]["panels"]
    mm2_per_sqft = 92903.04
    unit_wood_sqft = (sum(p["w_mm"] * p["h_mm"] for p in panels) / mm2_per_sqft) * 1.18
    unit_felt_sqft = (
        sum(p["felt_box"]["w"] * p["felt_box"]["h"] for p in panels if p.get("felt_box")) / mm2_per_sqft
    ) * 1.15
    unit_acrylic_sqft = max(0.22, unit_felt_sqft * 0.62)

    led_m = 0.0
    if include_led:
        for p in panels:
            if p.get("felt_box"):
                led_m += (2.0 * (p["w_mm"] + p["h_mm"]) - 80.0) / 1000.0

    # Required deductions mapped by canonical material matchers
    req_deductions: List[Tuple[Tuple[str, ...], float]] = [
        (("hdhmr",), round(max(0.01, (unit_wood_sqft * qty) / 32.0), 3)),
        (("pet acoustic felt", "acoustic felt", "felt"), round(max(0.01, (unit_felt_sqft * qty) / 15.0), 3)),
        (("cast acrylic", "mirror gold", "acrylic"), round(max(0.01, (unit_acrylic_sqft * qty) / 12.6), 3)),
    ]
    if include_led:
        req_deductions.append((("cob led", "led strip", "led"), round(max(0.01, (led_m * qty) / 5.0), 3)))
        if led_power == "cordless":
            req_deductions.append((("cordless", "battery"), float(qty)))
        else:
            req_deductions.append((("adapter", "plug-in"), float(qty)))

    inv_rows = [dict(r) for r in conn.execute("SELECT * FROM inventory ORDER BY id ASC").fetchall()]
    used_ids: set = set()
    summary: List[Dict[str, Any]] = []

    for keywords, delta in req_deductions:
        if delta <= 0:
            continue
        matched_row = None
        for r in inv_rows:
            if r["id"] in used_ids:
                continue
            rname = str(r.get("name") or "").lower()
            if any(kw in rname for kw in keywords):
                matched_row = r
                break
        if matched_row is not None:
            used_ids.add(matched_row["id"])
            old_qty = float(matched_row.get("qty") or 0)
            new_qty = max(0.0, round(old_qty - delta, 3))
            conn.execute(
                "UPDATE inventory SET qty = ?, updated_at = ? WHERE id = ?",
                (new_qty, now, matched_row["id"]),
            )
            summary.append({
                "id": matched_row["id"],
                "name": matched_row["name"],
                "deducted": delta,
                "remaining": new_qty,
                "unit": matched_row.get("unit") or "pcs",
            })

    actual_bom_cost_inr = float(design["bom"]["batch_cost_inr"])
    return summary, actual_bom_cost_inr


def update_order(oid: str, data: Dict[str, Any], db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    existing = get_order(oid, db_path)
    if not existing:
        return None
    mapped = dict(data)
    if "customer" in mapped and "customer_name" not in mapped:
        mapped["customer_name"] = mapped["customer"]
    if "area" in mapped and "city" not in mapped:
        mapped["city"] = mapped["area"]
    if "product_title" in mapped and "product_name" not in mapped:
        mapped["product_name"] = mapped["product_title"]
    if "total_inr" in mapped and "total_amount" not in mapped:
        mapped["total_amount"] = mapped["total_inr"]

    eff_total = float(mapped.get("total_amount") if mapped.get("total_amount") is not None else (existing.get("total_amount") or 0))
    if isinstance(mapped.get("advance_paid"), bool):
        mapped["advance_paid"] = round(eff_total * 0.5) if mapped["advance_paid"] else 0.0
    eff_adv = float(mapped.get("advance_paid") if mapped.get("advance_paid") is not None else (existing.get("advance_paid") or 0))

    try:
        cad_dict = json.loads(existing.get("cad_params_json") or "{}")
        if not isinstance(cad_dict, dict):
            cad_dict = {}
    except Exception:
        cad_dict = {}

    if isinstance(mapped.get("cad_params_json"), dict):
        cad_dict.update(mapped["cad_params_json"])
    elif isinstance(mapped.get("cad_params_json"), str) and mapped["cad_params_json"].strip():
        try:
            parsed_in = json.loads(mapped["cad_params_json"])
            if isinstance(parsed_in, dict):
                cad_dict.update(parsed_in)
        except Exception:
            pass

    cad_dirty = False
    # Handle balance_paid (supports both boolean full-payment toggle and numeric amount)
    if "balance_paid" in mapped and mapped["balance_paid"] is not None:
        bp_raw = mapped["balance_paid"]
        if isinstance(bp_raw, bool):
            cad_dict["balance_paid"] = max(0.0, round(eff_total - eff_adv, 2)) if bp_raw else 0.0
        else:
            cad_dict["balance_paid"] = max(0.0, round(float(bp_raw or 0), 2))
        cad_dirty = True

    extra_keys = (
        "size", "finish", "power_mode", "inscription", "proof_approved",
        "proof_locked", "proof_revision", "carrier", "tracking_id", "pincode",
        "utr_ref", "upi_ref", "advance_verified", "dispatch_override_reason",
        "packing_qc", "flat_no", "family_name", "blessing",
    )
    for k in extra_keys:
        if k in mapped and mapped[k] is not None:
            cad_dict[k] = mapped[k]
            cad_dirty = True

    eff_bal_paid = float(cad_dict.get("balance_paid") or 0.0)
    new_stage = str(mapped.get("stage") or existing.get("stage") or "Inquiry")
    prev_stage = str(existing.get("stage") or "Inquiry")

    # 1) Hard Dispatch Balance Gate
    if new_stage == "Dispatched" and prev_stage != "Dispatched":
        balance_due = max(0.0, round(eff_total - eff_adv - eff_bal_paid, 2))
        if balance_due > 0:
            allowed_override = (
                bool(data.get("balance_paid"))
                or bool(str(data.get("dispatch_override_reason") or "").strip())
                or bool(data.get("force_dispatch"))
            )
            if not allowed_override:
                return {
                    "error": "Balance unpaid before dispatch",
                    "requires_balance_gate": True,
                    "balance_due": balance_due,
                }

    # 2) Immutable Proof Lock + spec_hash + Auto-Rev Invalidation
    old_hash = str(cad_dict.get("spec_hash") or _compute_spec_hash(existing))
    candidate_spec = {
        "product_name": mapped.get("product_name", existing.get("product_name")),
        "template_id": mapped.get("template_id", existing.get("template_id")),
        "w_mm": mapped.get("w_mm", existing.get("w_mm")),
        "h_mm": mapped.get("h_mm", existing.get("h_mm")),
        "qty": mapped.get("qty", existing.get("qty")),
        "led_enabled": mapped.get("led_enabled", existing.get("led_enabled")),
        "led_power": mapped.get("led_power", existing.get("led_power")),
        "finish": cad_dict.get("finish", existing.get("finish")),
        "inscription": cad_dict.get("inscription", existing.get("inscription")),
    }
    new_hash = _compute_spec_hash(candidate_spec)
    was_approved_or_locked = bool(existing.get("proof_approved") or existing.get("proof_locked"))
    if was_approved_or_locked and new_hash != old_hash:
        cad_dict["proof_revision"] = int(cad_dict.get("proof_revision") or 1) + 1
        cad_dict["proof_approved"] = False
        cad_dict["proof_locked"] = False
        cad_dict["revision_reset"] = True
        cad_dict["spec_hash"] = new_hash
        cad_dirty = True
    elif new_hash != cad_dict.get("spec_hash"):
        cad_dict["spec_hash"] = new_hash
        cad_dirty = True

    allowed = {
        "customer_name", "phone", "city", "product_id", "product_name",
        "template_id", "w_mm", "h_mm", "qty", "led_enabled", "led_power",
        "currency", "total_amount", "advance_paid", "stage", "notes",
        "cad_params_json", "due_date",
    }
    fields: Dict[str, Any] = {}
    for k, v in mapped.items():
        if k not in allowed or k == "cad_params_json":
            continue
        if k == "led_enabled":
            v = int(bool(v))
        fields[k] = v

    now = _now_iso()
    stock_deducted_now = False
    deduction_summary: List[Dict[str, Any]] = []

    conn = get_conn(db_path)
    try:
        with conn:
            # 3) Auto-Inventory Deduction on Cutting (exact BOM, strictly once!)
            if new_stage == "Cutting" and not cad_dict.get("stock_deducted"):
                deduction_summary, actual_bom_cost_inr = _deduct_inventory_for_order(
                    conn, candidate_spec, now
                )
                cad_dict["stock_deducted"] = True
                cad_dict["stock_deducted_at"] = now
                cad_dict["actual_bom_cost_inr"] = actual_bom_cost_inr
                cad_dict["stock_deduction_summary"] = deduction_summary
                stock_deducted_now = True
                cad_dirty = True

            if cad_dirty or "cad_params_json" in mapped:
                fields["cad_params_json"] = json.dumps(cad_dict)

            if not fields:
                res = get_order(oid, db_path)
                if res:
                    res["stock_deducted_now"] = False
                return res

            fields["updated_at"] = now
            cols = ", ".join(f"{k} = ?" for k in fields)
            vals = list(fields.values()) + [oid]
            cur = conn.execute(f"UPDATE orders SET {cols} WHERE id = ?", vals)
            if cur.rowcount == 0:
                return None

        updated = get_order(oid, db_path)
        if updated is not None:
            updated["stock_deducted_now"] = stock_deducted_now
            if stock_deducted_now:
                updated["stock_deduction_summary"] = deduction_summary
        return updated
    finally:
        conn.close()


def delete_order(oid: str, db_path: Optional[str] = None) -> bool:
    conn = get_conn(db_path)
    try:
        with conn:
            cur = conn.execute("DELETE FROM orders WHERE id = ?", (oid,))
            return cur.rowcount > 0
    finally:
        conn.close()


def approve_order_proof(
    oid: str,
    payload: Optional[Dict[str, Any]] = None,
    db_path: Optional[str] = None,
) -> Optional[Dict[str, Any]]:
    """
    Client-facing proof approval & 50% UPI advance confirmation:
    - Marks proof_approved = True inside cad_params_json
    - Stores optional upi_ref and approved_at timestamp
    - Sets advance_paid = max(existing, round(total_amount * 0.5)) when advance_sent=True
    - Advances stage from Inquiry / Proof Sent -> Advance Paid
    """
    payload = payload or {}
    existing = get_order(oid, db_path)
    if not existing:
        return None

    try:
        cad_dict = json.loads(existing.get("cad_params_json") or "{}")
        if not isinstance(cad_dict, dict):
            cad_dict = {}
    except Exception:
        cad_dict = {}

    now = _now_iso()
    cad_dict["proof_approved"] = True
    cad_dict["proof_locked"] = True
    cad_dict["proof_revision"] = int(cad_dict.get("proof_revision") or 1)
    cad_dict["revision_reset"] = False
    cad_dict.setdefault("inscription", existing.get("inscription") or "")
    cad_dict["spec_hash"] = _compute_spec_hash(existing)
    cad_dict["approved_at"] = now
    upi_ref = str(payload.get("upi_ref") or payload.get("utr_ref") or "").strip()
    if upi_ref:
        cad_dict["upi_ref"] = upi_ref
        cad_dict["utr_ref"] = upi_ref
    if payload.get("advance_sent") or payload.get("advance_paid") or upi_ref:
        cad_dict["advance_claimed_at"] = now
    if payload.get("approval_note"):
        cad_dict["approval_note"] = str(payload["approval_note"]).strip()

    total_amount = float(existing.get("total_amount") or 0)
    current_adv = float(existing.get("advance_paid") or 0)
    if payload.get("advance_sent"):
        new_adv = max(current_adv, float(round(total_amount * 0.5)))
    elif payload.get("advance_paid") is not None:
        try:
            new_adv = max(current_adv, float(payload["advance_paid"]))
        except (TypeError, ValueError):
            new_adv = current_adv
    else:
        new_adv = current_adv

    curr_stage = str(existing.get("stage") or "Inquiry")
    new_stage = "Advance Paid" if curr_stage in ("Inquiry", "Proof Sent") else curr_stage

    conn = get_conn(db_path)
    try:
        with conn:
            conn.execute(
                """
                UPDATE orders
                SET cad_params_json = ?, advance_paid = ?, stage = ?, updated_at = ?
                WHERE id = ?
                """,
                (json.dumps(cad_dict), new_adv, new_stage, now, oid),
            )
        return get_order(oid, db_path)
    finally:
        conn.close()


def _order_true_bom_cost_inr(order: Dict[str, Any]) -> float:
    """Return recorded actual_bom_cost_inr or compute exact CAD BOM cost in INR."""
    recorded = order.get("actual_bom_cost_inr")
    if recorded is not None and float(recorded) > 0:
        return float(recorded)
    try:
        design = cad_engine.build_design({
            "template_id": str(order.get("template_id") or "allah_muhammad_pair"),
            "w_mm": float(order.get("w_mm") or 305.0),
            "h_mm": float(order.get("h_mm") or 305.0),
            "qty": max(1, int(order.get("qty") or 1)),
            "include_led": bool(order.get("led_enabled", 1)),
            "led_power": str(order.get("led_power") or "plug_in"),
            "finish": str(order.get("finish") or "Burmese Teak"),
        })
        return float(design["bom"]["batch_cost_inr"])
    except Exception:
        tot_inr = float(order.get("total_inr") or order.get("total_amount") or 0)
        return round(tot_inr * 0.35, 2)


def get_analytics(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Return studio-wide P&L with real CAD BOM COGS, collections, stage funnel, and top products (INR)."""
    orders = list_orders(db_path)
    stage_counts: Dict[str, int] = {st: 0 for st in ORDER_STAGES}
    prod_map: Dict[str, Dict[str, Any]] = {}

    total_pipeline_inr = 0.0
    advance_collected_inr = 0.0
    balance_collected_inr = 0.0
    balance_due_inr = 0.0
    true_bom_cost_inr = 0.0
    dispatched_orders = 0
    active_orders = 0
    proof_approved_count = 0
    goal_current = 0

    for o in orders:
        curr = str(o.get("currency") or "INR").upper()
        mult = 1.0 if curr == "INR" else 10.0
        tot_inr = float(o.get("total_inr") or (float(o.get("total_amount") or 0) * mult))
        adv_raw = float(o.get("advance_paid") or 0)
        adv_inr = adv_raw if curr == "INR" else round(adv_raw * 10.0, 2)
        bal_paid_raw = float(o.get("balance_paid") or 0)
        bal_paid_inr = bal_paid_raw if curr == "INR" else round(bal_paid_raw * 10.0, 2)
        bal_inr = max(0.0, tot_inr - adv_inr - bal_paid_inr)

        total_pipeline_inr += tot_inr
        advance_collected_inr += adv_inr
        balance_collected_inr += bal_paid_inr
        balance_due_inr += bal_inr
        true_bom_cost_inr += _order_true_bom_cost_inr(o)

        stage = str(o.get("stage") or "Inquiry")
        stage_counts[stage] = stage_counts.get(stage, 0) + 1
        if stage == "Dispatched":
            dispatched_orders += 1
        else:
            active_orders += 1

        if o.get("proof_approved"):
            proof_approved_count += 1
        if adv_raw > 0 or stage == "Dispatched":
            goal_current += 1

        pname = str(o.get("product_name") or "Custom Frame")
        qty = max(1, int(o.get("qty") or 1))
        if pname not in prod_map:
            prod_map[pname] = {"name": pname, "count": 0, "revenue_inr": 0.0}
        prod_map[pname]["count"] += qty
        prod_map[pname]["revenue_inr"] = round(prod_map[pname]["revenue_inr"] + tot_inr, 2)

    total_orders = len(orders)
    total_pipeline_inr = round(total_pipeline_inr, 2)
    advance_collected_inr = round(advance_collected_inr, 2)
    balance_collected_inr = round(balance_collected_inr, 2)
    total_collected_inr = round(advance_collected_inr + balance_collected_inr, 2)
    balance_due_inr = round(balance_due_inr, 2)
    est_material_cost_inr = round(true_bom_cost_inr, 2)
    est_net_profit_inr = round(total_pipeline_inr - est_material_cost_inr, 2)
    gross_margin_pct = round((est_net_profit_inr / total_pipeline_inr) * 100.0, 1) if total_pipeline_inr else 0.0
    avg_order_value_inr = round(total_pipeline_inr / total_orders, 2) if total_orders else 0.0

    top_products = sorted(
        prod_map.values(),
        key=lambda item: (item["revenue_inr"], item["count"]),
        reverse=True,
    )

    return {
        "total_orders": total_orders,
        "active_orders": active_orders,
        "dispatched_orders": dispatched_orders,
        "total_pipeline_inr": total_pipeline_inr,
        "advance_collected_inr": advance_collected_inr,
        "balance_collected_inr": balance_collected_inr,
        "total_collected_inr": total_collected_inr,
        "balance_due_inr": balance_due_inr,
        "est_material_cost_inr": est_material_cost_inr,
        "actual_bom_cogs_inr": est_material_cost_inr,
        "est_net_profit_inr": est_net_profit_inr,
        "gross_margin_pct": gross_margin_pct,
        "avg_order_value_inr": avg_order_value_inr,
        "proof_approved_count": proof_approved_count,
        "stage_counts": stage_counts,
        "top_products": top_products,
        "goal_target": 10,
        "goal_current": goal_current,
    }


def get_radar(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Action Needed Today Radar: priority shop-floor alerts, capacity gauge, low stock, backup status."""
    orders = list_orders(db_path)
    inventory = list_inventory(db_path)
    settings = get_settings(db_path)

    max_slots = 30
    used_slots = sum(
        max(1, int(o.get("qty") or 1))
        for o in orders
        if str(o.get("stage") or "") != "Dispatched"
    )
    pct = round(min(100.0, (used_slots / max_slots) * 100.0), 1)
    festive_rush = (
        str(settings.get("festive_rush") or "").strip().lower() in ("1", "true", "yes")
        or pct >= 70.0
    )
    last_backup_at = str(settings.get("last_backup_at") or "")

    low_stock_items = [
        item for item in inventory
        if float(item.get("qty") or 0) <= float(item.get("reorder_level") or 0)
    ]

    alerts: List[Dict[str, Any]] = []
    today = datetime.date.today()

    for o in orders:
        oid = str(o.get("id") or "")
        stage = str(o.get("stage") or "Inquiry")
        if stage == "Dispatched":
            continue

        if o.get("revision_reset"):
            alerts.append({
                "severity": "high",
                "type": "revision_reset",
                "title": f"{oid} proof updated (Rev {o.get('proof_revision', 2)})",
                "detail": f"{o.get('customer_name')} specs changed after approval. Resend proof link before cutting.",
                "order_id": oid,
                "action_label": "Resend Proof",
            })

        due_str = str(o.get("due_date") or "").strip()[:10]
        if due_str:
            try:
                due_d = datetime.date.fromisoformat(due_str)
                days_left = (due_d - today).days
                if days_left <= 2:
                    lbl = "Overdue" if days_left < 0 else ("Due today" if days_left == 0 else f"Due in {days_left}d")
                    alerts.append({
                        "severity": "high" if days_left <= 0 else "warn",
                        "type": "due_soon",
                        "title": f"{oid} · {lbl}",
                        "detail": f"{o.get('customer_name')} · {o.get('product_name')} ({stage}).",
                        "order_id": oid,
                        "action_label": "Open Order",
                    })
            except ValueError:
                pass

        if stage in ("Inquiry", "Proof Sent"):
            is_myr = str(o.get("currency") or "INR").upper() == "MYR"
            pay_label = "50% DuitNow link" if is_myr else "50% UPI link"
            alerts.append({
                "severity": "warn",
                "type": "awaiting_proof",
                "title": f"{oid} awaiting proof approval",
                "detail": f"{o.get('customer_name')} ({o.get('city')}): send proof & {pay_label}.",
                "order_id": oid,
                "action_label": "Send Proof",
            })
        elif stage == "Advance Paid":
            alerts.append({
                "severity": "info",
                "type": "ready_to_cut",
                "title": f"{oid} paid · ready to cut",
                "detail": f"{o.get('qty', 1)}× {o.get('product_name')} ({o.get('finish')}).",
                "order_id": oid,
                "action_label": "Open Cut File",
            })
        elif stage == "LED & Glue" and float(o.get("balance_due") or 0) > 0:
            curr_sym = "RM " if str(o.get("currency") or "INR").upper() == "MYR" else "₹"
            alerts.append({
                "severity": "warn",
                "type": "balance_pending",
                "title": f"{oid} balance due before delivery",
                "detail": f"Collect {curr_sym}{o['balance_due']:.0f} from {o.get('customer_name')} before handover.",
                "order_id": oid,
                "action_label": "Collect Balance",
            })

    for item in low_stock_items:
        qty_val = float(item.get("qty") or 0)
        alerts.append({
            "severity": "high" if qty_val <= 1.0 else "warn",
            "type": "low_stock",
            "title": f"Low stock: {item.get('name')}",
            "detail": f"{qty_val:g} {item.get('unit')} left (reorder at {item.get('reorder_level'):g}). Supplier: {item.get('supplier') or 'Local'}.",
            "action_label": "Restock",
        })

    if not last_backup_at:
        alerts.append({
            "severity": "info",
            "type": "backup_needed",
            "title": "Save your first studio backup",
            "detail": "Download a safe backup file to keep your orders and stock protected.",
            "action_label": "Backup Now",
        })

    sev_rank = {"high": 0, "warn": 1, "info": 2}
    alerts.sort(key=lambda a: sev_rank.get(a.get("severity", "info"), 2))

    return {
        "alerts": alerts,
        "capacity": {
            "used_slots": used_slots,
            "max_slots": max_slots,
            "pct": pct,
        },
        "low_stock_items": low_stock_items,
        "festive_rush": festive_rush,
        "last_backup_at": last_backup_at,
    }


def export_meta_catalog_csv(db_path: Optional[str] = None, base_url: str = "http://127.0.0.1:8787") -> str:
    """Export active catalog in standard Meta / WhatsApp Commerce CSV format (RFC-4180)."""
    products = list_products(db_path, active_only=True)
    settings = get_settings(db_path)
    brand = str(settings.get("brand_name") or "Salma Designs")
    root = str(base_url or "http://127.0.0.1:8787").rstrip("/")

    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\r\n")
    writer.writerow([
        "id",
        "title",
        "description",
        "availability",
        "condition",
        "price",
        "link",
        "image_link",
        "brand",
    ])
    for p in products:
        slug = str(p.get("slug") or f"product-{p['id']}")
        pid_str = f"SLM-{p['id']}-{slug}"[:64]
        title = str(p.get("name") or "Islamic Wall Frame")
        desc = str(p.get("description") or f"{title} ({p.get('size_label', '')}) · Made in Chennai.")
        price_inr = float(p.get("price_inr") or 1499.0)
        img = str(p.get("image_url") or "/images/allah-muhammad-pair.jpg")
        img_link = img if img.startswith("http") else f"{root}{img if img.startswith('/') else '/' + img}"
        link = f"{root}/?product={slug}"
        writer.writerow([
            pid_str,
            title,
            desc,
            "in stock",
            "new",
            f"{price_inr:.2f} INR",
            link,
            img_link,
            brand,
        ])
    return buf.getvalue()


def create_sqlite_backup_bytes(db_path: Optional[str] = None) -> Tuple[bytes, str]:
    """Create a consistent hot SQLite backup via sqlite3.Connection.backup() and update last_backup_at."""
    now = _now_iso()
    update_settings({"last_backup_at": now}, db_path)

    tmp = tempfile.NamedTemporaryFile(suffix=".db", delete=False)
    tmp_path = tmp.name
    tmp.close()
    src = get_conn(db_path)
    dst = sqlite3.connect(tmp_path)
    try:
        src.backup(dst)
        dst.commit()
    finally:
        dst.close()
        src.close()

    try:
        with open(tmp_path, "rb") as fh:
            data = fh.read()
    finally:
        if os.path.exists(tmp_path):
            os.unlink(tmp_path)

    stamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
    return data, f"salma-studio-backup-{stamp}.db"


def export_json_snapshot(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Export complete timestamped JSON snapshot of all database tables (secret-safe)."""
    now = _now_iso()
    update_settings({"last_backup_at": now}, db_path)
    conn = get_conn(db_path)
    try:
        raw_settings = {
            r["key"]: ("" if r["key"] in ("gemini_api_key", "session_secret") else r["value"])
            for r in conn.execute("SELECT key, value FROM settings").fetchall()
            if r["key"] != "session_secret"
        }
        return {
            "version": "2.0",
            "exported_at": now,
            "settings": raw_settings,
            "products": _rows_to_dicts(conn.execute("SELECT * FROM products ORDER BY id ASC").fetchall()),
            "orders": _rows_to_dicts(conn.execute("SELECT * FROM orders ORDER BY id ASC").fetchall()),
            "inventory": _rows_to_dicts(conn.execute("SELECT * FROM inventory ORDER BY id ASC").fetchall()),
            "remnants": _rows_to_dicts(conn.execute("SELECT * FROM remnants ORDER BY id ASC").fetchall()),
            "social_posts": _rows_to_dicts(conn.execute("SELECT * FROM social_posts ORDER BY id ASC").fetchall()),
        }
    finally:
        conn.close()


def restore_json_snapshot(snapshot: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    """Safely restore settings, products, orders, inventory, remnants, and social_posts from a JSON snapshot."""
    if not isinstance(snapshot, dict):
        raise ValueError("Snapshot must be a JSON object")
    valid_tables = ("settings", "products", "orders", "inventory", "remnants", "social_posts")
    if not any(k in snapshot for k in valid_tables):
        raise ValueError("Snapshot does not contain any recognizable studio tables")

    conn = get_conn(db_path)
    restored: Dict[str, int] = {}
    now = _now_iso()
    try:
        with conn:
            if isinstance(snapshot.get("settings"), dict):
                existing_key_row = conn.execute(
                    "SELECT value FROM settings WHERE key = 'gemini_api_key'"
                ).fetchone()
                existing_key = existing_key_row["value"] if existing_key_row else ""
                count = 0
                for k, v in snapshot["settings"].items():
                    if not k or v is None:
                        continue
                    if k == "gemini_api_key" and str(v).strip() == "" and existing_key:
                        continue
                    conn.execute(
                        "INSERT INTO settings (key, value) VALUES (?, ?) "
                        "ON CONFLICT(key) DO UPDATE SET value = excluded.value",
                        (str(k), str(v)),
                    )
                    count += 1
                restored["settings"] = count

            if isinstance(snapshot.get("products"), list):
                conn.execute("DELETE FROM products")
                cols = (
                    "id", "name", "slug", "template_id", "category", "size_label", "w_mm", "h_mm",
                    "price_inr", "price_led_inr", "price_myr", "price_led_myr",
                    "image_url", "badge", "description", "active", "sort_order", "created_at",
                )
                for row in snapshot["products"]:
                    if not isinstance(row, dict):
                        continue
                    vals = [
                        row.get("id"),
                        str(row.get("name") or "Product"),
                        str(row.get("slug") or ""),
                        str(row.get("template_id") or "allah_muhammad_pair"),
                        str(row.get("category") or "Frames"),
                        str(row.get("size_label") or '12"×12"'),
                        float(row.get("w_mm") or 305),
                        float(row.get("h_mm") or 305),
                        float(row.get("price_inr") or 1499),
                        float(row.get("price_led_inr") or 1999),
                        float(row.get("price_myr") or 149),
                        float(row.get("price_led_myr") or 199),
                        str(row.get("image_url") or "/images/allah-muhammad-pair.jpg"),
                        str(row.get("badge") or ""),
                        str(row.get("description") or ""),
                        int(bool(row.get("active", 1))),
                        int(row.get("sort_order") or 0),
                        str(row.get("created_at") or now),
                    ]
                    conn.execute(
                        f"INSERT INTO products ({', '.join(cols)}) VALUES ({', '.join('?' for _ in cols)})",
                        vals,
                    )
                restored["products"] = len(snapshot["products"])

            if isinstance(snapshot.get("orders"), list):
                conn.execute("DELETE FROM orders")
                cols = (
                    "id", "customer_name", "phone", "city", "product_id", "product_name",
                    "template_id", "w_mm", "h_mm", "qty", "led_enabled", "led_power",
                    "currency", "total_amount", "advance_paid", "stage", "notes",
                    "cad_params_json", "due_date", "created_at", "updated_at",
                )
                for row in snapshot["orders"]:
                    if not isinstance(row, dict) or not row.get("id"):
                        continue
                    cad_raw = row.get("cad_params_json")
                    cad_str = json.dumps(cad_raw) if isinstance(cad_raw, dict) else str(cad_raw or "{}")
                    vals = [
                        str(row["id"]),
                        str(row.get("customer_name") or "Customer"),
                        str(row.get("phone") or ""),
                        str(row.get("city") or "Chennai"),
                        row.get("product_id"),
                        str(row.get("product_name") or "Allah & Muhammad Pair"),
                        str(row.get("template_id") or "allah_muhammad_pair"),
                        float(row.get("w_mm") or 305),
                        float(row.get("h_mm") or 305),
                        int(row.get("qty") or 1),
                        int(bool(row.get("led_enabled", 1))),
                        str(row.get("led_power") or "plug_in"),
                        str(row.get("currency") or "INR"),
                        float(row.get("total_amount") or 0),
                        float(row.get("advance_paid") or 0),
                        str(row.get("stage") or "Inquiry"),
                        str(row.get("notes") or ""),
                        cad_str,
                        str(row.get("due_date") or ""),
                        str(row.get("created_at") or now),
                        str(row.get("updated_at") or now),
                    ]
                    conn.execute(
                        f"INSERT INTO orders ({', '.join(cols)}) VALUES ({', '.join('?' for _ in cols)})",
                        vals,
                    )
                restored["orders"] = len(snapshot["orders"])

            if isinstance(snapshot.get("inventory"), list):
                conn.execute("DELETE FROM inventory")
                cols = (
                    "id", "name", "sku", "category", "unit", "qty", "reorder_level",
                    "unit_cost_inr", "unit_cost_myr", "supplier", "updated_at",
                )
                for row in snapshot["inventory"]:
                    if not isinstance(row, dict):
                        continue
                    vals = [
                        row.get("id"),
                        str(row.get("name") or "Material"),
                        str(row.get("sku") or ""),
                        str(row.get("category") or "Material"),
                        str(row.get("unit") or "pcs"),
                        float(row.get("qty") or 0),
                        float(row.get("reorder_level") or 2),
                        float(row.get("unit_cost_inr") or 0),
                        float(row.get("unit_cost_myr") or 0),
                        str(row.get("supplier") or ""),
                        str(row.get("updated_at") or now),
                    ]
                    conn.execute(
                        f"INSERT INTO inventory ({', '.join(cols)}) VALUES ({', '.join('?' for _ in cols)})",
                        vals,
                    )
                restored["inventory"] = len(snapshot["inventory"])

            if isinstance(snapshot.get("remnants"), list):
                conn.execute("DELETE FROM remnants")
                cols = (
                    "id", "material", "w_mm", "h_mm", "thickness_mm",
                    "source_order", "location", "notes", "created_at",
                )
                for row in snapshot["remnants"]:
                    if not isinstance(row, dict):
                        continue
                    vals = [
                        row.get("id"),
                        str(row.get("material") or "18mm Green HDHMR"),
                        float(row.get("w_mm") or 500),
                        float(row.get("h_mm") or 300),
                        float(row.get("thickness_mm") or 18),
                        str(row.get("source_order") or ""),
                        str(row.get("location") or "Rack A"),
                        str(row.get("notes") or ""),
                        str(row.get("created_at") or now),
                    ]
                    conn.execute(
                        f"INSERT INTO remnants ({', '.join(cols)}) VALUES ({', '.join('?' for _ in cols)})",
                        vals,
                    )
                restored["remnants"] = len(snapshot["remnants"])

            if isinstance(snapshot.get("social_posts"), list):
                conn.execute("DELETE FROM social_posts")
                cols = (
                    "id", "title", "platform", "post_type", "hook", "caption",
                    "hashtags", "status", "scheduled_date", "product_ref", "created_at",
                )
                for row in snapshot["social_posts"]:
                    if not isinstance(row, dict):
                        continue
                    vals = [
                        row.get("id"),
                        str(row.get("title") or "Post"),
                        str(row.get("platform") or "Instagram"),
                        str(row.get("post_type") or "Reel"),
                        str(row.get("hook") or ""),
                        str(row.get("caption") or ""),
                        str(row.get("hashtags") or ""),
                        str(row.get("status") or "Ready"),
                        str(row.get("scheduled_date") or ""),
                        str(row.get("product_ref") or ""),
                        str(row.get("created_at") or now),
                    ]
                    conn.execute(
                        f"INSERT INTO social_posts ({', '.join(cols)}) VALUES ({', '.join('?' for _ in cols)})",
                        vals,
                    )
                restored["social_posts"] = len(snapshot["social_posts"])

        return {"ok": True, "restored": restored, "restored_at": now}
    finally:
        conn.close()


def export_orders_csv(db_path: Optional[str] = None) -> str:
    """Export all studio orders as a clean RFC-4180 CSV string."""
    orders = list_orders(db_path)
    buf = io.StringIO()
    writer = csv.writer(buf, lineterminator="\r\n")
    writer.writerow([
        "Order ID",
        "Date",
        "Customer",
        "Phone",
        "City",
        "Product",
        "Size",
        "Finish",
        "Lighting",
        "Currency",
        "Total",
        "Advance Paid",
        "Balance Due",
        "Stage",
        "Proof Approved",
        "Notes",
    ])
    for o in orders:
        total = float(o.get("total_amount") or 0)
        adv = float(o.get("advance_paid") or 0)
        bal = max(0.0, round(total - adv, 2))
        date_str = str(o.get("created_at") or "")[:10]
        writer.writerow([
            o.get("id") or "",
            date_str,
            o.get("customer_name") or "",
            o.get("phone") or "",
            o.get("city") or "",
            o.get("product_name") or "",
            o.get("size") or "",
            o.get("finish") or "",
            o.get("power_mode") or "",
            o.get("currency") or "INR",
            total,
            adv,
            bal,
            o.get("stage") or "",
            "Yes" if o.get("proof_approved") else "No",
            o.get("notes") or "",
        ])
    return buf.getvalue()


# ---------------------------------------------------------------------------
# Inventory CRUD
# ---------------------------------------------------------------------------

def list_inventory(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        return _rows_to_dicts(conn.execute("SELECT * FROM inventory ORDER BY id ASC").fetchall())
    finally:
        conn.close()


def create_inventory(data: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    conn = get_conn(db_path)
    now = _now_iso()
    try:
        with conn:
            cur = conn.execute(
                """
                INSERT INTO inventory (
                    name, sku, category, unit, qty, reorder_level,
                    unit_cost_inr, unit_cost_myr, supplier, updated_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(data.get("name") or "Material"),
                    str(data.get("sku") or ""),
                    str(data.get("category") or "Material"),
                    str(data.get("unit") or "pcs"),
                    float(data.get("qty") or 0),
                    float(data.get("reorder_level") or 2),
                    float(data.get("unit_cost_inr") or 0),
                    float(data.get("unit_cost_myr") or 0),
                    str(data.get("supplier") or ""),
                    now,
                ),
            )
            iid = cur.lastrowid
        row = conn.execute("SELECT * FROM inventory WHERE id = ?", (iid,)).fetchone()
        return dict(row) if row else {}
    finally:
        conn.close()


def update_inventory(iid: int, data: Dict[str, Any], db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    allowed = {
        "name", "sku", "category", "unit", "qty", "reorder_level",
        "unit_cost_inr", "unit_cost_myr", "supplier",
    }
    fields = {k: v for k, v in data.items() if k in allowed}
    if not fields:
        conn = get_conn(db_path)
        try:
            row = conn.execute("SELECT * FROM inventory WHERE id = ?", (iid,)).fetchone()
            return dict(row) if row else None
        finally:
            conn.close()
    fields["updated_at"] = _now_iso()
    conn = get_conn(db_path)
    try:
        cols = ", ".join(f"{k} = ?" for k in fields)
        vals = list(fields.values()) + [iid]
        with conn:
            cur = conn.execute(f"UPDATE inventory SET {cols} WHERE id = ?", vals)
            if cur.rowcount == 0:
                return None
        row = conn.execute("SELECT * FROM inventory WHERE id = ?", (iid,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def delete_inventory(iid: int, db_path: Optional[str] = None) -> bool:
    conn = get_conn(db_path)
    try:
        with conn:
            cur = conn.execute("DELETE FROM inventory WHERE id = ?", (iid,))
            return cur.rowcount > 0
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Remnants CRUD
# ---------------------------------------------------------------------------

def list_remnants(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        return _rows_to_dicts(conn.execute("SELECT * FROM remnants ORDER BY id DESC").fetchall())
    finally:
        conn.close()


def create_remnant(data: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    conn = get_conn(db_path)
    now = _now_iso()
    try:
        with conn:
            cur = conn.execute(
                """
                INSERT INTO remnants (
                    material, w_mm, h_mm, thickness_mm, source_order, location, notes, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(data.get("material") or "18mm Green HDHMR"),
                    float(data.get("w_mm") or 500),
                    float(data.get("h_mm") or 300),
                    float(data.get("thickness_mm") or 18),
                    str(data.get("source_order") or ""),
                    str(data.get("location") or "Rack A"),
                    str(data.get("notes") or ""),
                    now,
                ),
            )
            rid = cur.lastrowid
        row = conn.execute("SELECT * FROM remnants WHERE id = ?", (rid,)).fetchone()
        return dict(row) if row else {}
    finally:
        conn.close()


def delete_remnant(rid: int, db_path: Optional[str] = None) -> bool:
    conn = get_conn(db_path)
    try:
        with conn:
            cur = conn.execute("DELETE FROM remnants WHERE id = ?", (rid,))
            return cur.rowcount > 0
    finally:
        conn.close()


def consume_remnant(rid: int, db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    """Mark/remove a consumed offcut cleanly from the remnant rack."""
    conn = get_conn(db_path)
    try:
        row = conn.execute("SELECT * FROM remnants WHERE id = ?", (rid,)).fetchone()
        if not row:
            return None
        rem = dict(row)
        with conn:
            conn.execute("DELETE FROM remnants WHERE id = ?", (rid,))
        return {"consumed": True, "remnant": rem}
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Social Posts CRUD
# ---------------------------------------------------------------------------

def list_social_posts(db_path: Optional[str] = None) -> List[Dict[str, Any]]:
    conn = get_conn(db_path)
    try:
        rows = _rows_to_dicts(conn.execute("SELECT * FROM social_posts ORDER BY id ASC").fetchall())
        return [_hydrate_social(r, i) for i, r in enumerate(rows)]
    finally:
        conn.close()


def create_social_post(data: Dict[str, Any], db_path: Optional[str] = None) -> Dict[str, Any]:
    conn = get_conn(db_path)
    now = _now_iso()
    try:
        with conn:
            cur = conn.execute(
                """
                INSERT INTO social_posts (
                    title, platform, post_type, hook, caption, hashtags,
                    status, scheduled_date, product_ref, created_at
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                """,
                (
                    str(data.get("title") or "New Post"),
                    str(data.get("platform") or "Instagram"),
                    str(data.get("post_type") or "Reel"),
                    str(data.get("hook") or ""),
                    str(data.get("caption") or ""),
                    str(data.get("hashtags") or ""),
                    str(data.get("status") or "Ready"),
                    str(data.get("scheduled_date") or ""),
                    str(data.get("product_ref") or ""),
                    now,
                ),
            )
            sid = cur.lastrowid
        row = conn.execute("SELECT * FROM social_posts WHERE id = ?", (sid,)).fetchone()
        return dict(row) if row else {}
    finally:
        conn.close()


def update_social_post(sid: int, data: Dict[str, Any], db_path: Optional[str] = None) -> Optional[Dict[str, Any]]:
    allowed = {
        "title", "platform", "post_type", "hook", "caption",
        "hashtags", "status", "scheduled_date", "product_ref",
    }
    fields = {k: v for k, v in data.items() if k in allowed}
    if not fields:
        conn = get_conn(db_path)
        try:
            row = conn.execute("SELECT * FROM social_posts WHERE id = ?", (sid,)).fetchone()
            return dict(row) if row else None
        finally:
            conn.close()
    conn = get_conn(db_path)
    try:
        cols = ", ".join(f"{k} = ?" for k in fields)
        vals = list(fields.values()) + [sid]
        with conn:
            cur = conn.execute(f"UPDATE social_posts SET {cols} WHERE id = ?", vals)
            if cur.rowcount == 0:
                return None
        row = conn.execute("SELECT * FROM social_posts WHERE id = ?", (sid,)).fetchone()
        return dict(row) if row else None
    finally:
        conn.close()


def delete_social_post(sid: int, db_path: Optional[str] = None) -> bool:
    conn = get_conn(db_path)
    try:
        with conn:
            cur = conn.execute("DELETE FROM social_posts WHERE id = ?", (sid,))
            return cur.rowcount > 0
    finally:
        conn.close()


# ---------------------------------------------------------------------------
# Bootstrap Snapshot
# ---------------------------------------------------------------------------

def get_store_bootstrap(db_path: Optional[str] = None) -> Dict[str, Any]:
    """Public storefront bootstrap: settings + active products only (zero customer PII)."""
    return {
        "settings": get_public_settings(db_path),
        "products": list_products(db_path, active_only=True),
    }


def get_bootstrap(db_path: Optional[str] = None) -> Dict[str, Any]:
    return {
        "settings": get_public_settings(db_path),
        "products": list_products(db_path),
        "orders": list_orders(db_path),
        "inventory": list_inventory(db_path),
        "remnants": list_remnants(db_path),
        "social_posts": list_social_posts(db_path),
        "order_stages": ORDER_STAGES,
    }
