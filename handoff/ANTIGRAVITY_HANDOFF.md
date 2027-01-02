# Antigravity Handoff Brief — Salma Designs (Chennai CNC & Hybrid Decor Business)

> **Instructions for Antigravity on M2 Mac:** Read this file first. It contains the full business context, founder setup, hardware specs, product & pricing decisions, strategic guardrails, and exact file map from our prior strategy, design, and prototyping sessions so you can seamlessly pick up where we left off.

---

## 1. Who We Are & The Core Opportunity

- **Founders (Sibling Team):**
  - **Salma (User's Sister — Chennai, India):** Works at a CNC cutting company in Chennai operating CNC routers on **wood, acrylic, and acoustic/soundproofing panels**. She knows cutting, materials, and production firsthand and wants to get into the business.
  - **User (Brother — Malaysia):** Driving strategy, software/website, branding, marketing, and future Malaysia expansion.
- **Brand Name:** **Salma Designs** *(Chennai-first, warm boutique home decor brand—works cleanly across Hindu, Islamic, Christian, Tamil, and modern secular homes without sounding tied to one religion).*
- **The Original Insight ("The Designer Bottleneck"):**
  - In CNC cutting shops, **the designer is the #1 bottleneck**. 70–80% of orders are repetitive sizing/layout/nesting/quoting—not artistic custom drafting.
  - Long-term opportunity: build a **"Product in Between"** (parametric web configurator → instant client preview + quote + machine-ready `.DXF`/`.SVG`/`.STL` cut files) sitting between customers/Salma and the CNC machines.

---

## 2. Current Active Strategy (IMPORTANT: Stay Lean First!)

> **Critical Founder Direction:** Do **NOT** overcomplicate or start with ₹50,000–₹75,000 ($600+) giant architectural walls. Right now we are **strictly focused on Chennai quick sales (₹599–₹2,199)** to prove real market fit fast with minimal capital (~₹3,000–₹3,500 test budget). Keep the big Phase 2 wall installations and Malaysia expansion parked in `docs/` and `proposal/` until Chennai market fit is validated.

### Phase 1 — Lean 3-Product Chennai Starter Lineup (Quick Impulse Sales)

| Product | Size | Est. Chennai Make Cost | Quick-Sale Price | Key Positioning |
|---|---|---|---|---|
| **1. Apartment Entrance Nameplate** | `14" × 8"` (355×200mm) | ₹300–₹450 (+₹150 LED) | **₹1,299** (Plain) / **₹1,799–₹2,199** (Warm LED) | #1 Chennai cash-cow. Universal across all faiths. High demand in newly handed-over flats (OMR, ECR, Velachery, Porur, Anna Nagar, Adyar, Tambaram). |
| **2. Compact Sacred / Quote Wall Frame** | `12" × 12"` or `12" × 16"` | ₹280–₹420 (+₹150 LED) | **₹999–₹1,499** (Plain) / **₹1,699–₹1,899** (Warm LED) | Multi-faith (`ஓம்`/Ganesha/Murugan Vel, Bismillah/Allah-Muhammad/MasyaAllah, Cross/Joshua 24:15/Psalm 23, Tamil *Thirukkural*). Hangs on 1 nail, delivers via Porter/Swiggy Genie. |
| **3. Mini Desk / Pooja / Return-Gift Stand** | `6" × 6"` or `6" × 8"` | ₹100–₹180 | **₹599–₹799** *(Bulk 25+: ₹349–₹499)* | Cut from **scrap offcuts** of bigger CNC jobs. Ideal for *Pudhu Manai Puguvizha* (housewarming), weddings, festivals, and corporate desk clocks. |

### 3 Simple Upgrades That Beat Cheap Amazon/Instagram Decor
1. **Charcoal PET Acoustic Felt Backing** (uses offcuts Salma's shop already handles—looks 3× more premium than flat MDF/plywood).
2. **One Curated Luxury Palette:** Warm fluted teak/walnut + matte charcoal acoustic felt + cast brushed/mirror-gold acrylic.
3. **Optional ₹150 Warm 2700K COB LED Strip** behind the frame (zero electrician needed—slim plug-in 12V adapter or USB; creates viral *"lights-off → LED reveal"* Instagram Reels).

### 14-Day Chennai Market-Fit Test Plan (~₹3,500 Total Budget)
1. Cut **4 physical samples** (1 backlit nameplate, 1 Hindu frame, 1 Christian or Islamic frame, 1 mini desk gift stand — ~₹1,500 materials).
2. Film **3 raw 15-second phone Reels** (CNC cutting + peeling acrylic protective film + dim-room LED switch-on reveal).
3. Test in **Chennai apartment MyGate/WhatsApp groups** (with ₹200/flat 5+ neighbor group-buy offer) + **₹200/day Chennai-only Instagram Reel boost for 10 days** → clicks go straight to **WhatsApp** with **50% UPI advance** before cutting (zero inventory risk).
4. **Validation Goal:** 5–10 paying Chennai strangers (not relatives) within 14 days.

---

## 3. Exact Hardware Fleet & Technical Guardrails

### Chennai Hub (Salma's Workplace / Job-Work Access)
- **Machines (see `assets/reference-machines/`):**
  - Compact **6090 CNC Routers** (`600 × 900 mm` T-slot bed, AccTek AKM6090 style)
  - Full-sheet **1325 / 1625 CNC Routers** (`1300 × 2500 mm` = 4×8 ft, GSM 1325 / 1625)
  - **Dual-Spindle 1325 CNC Router** (cuts 2 identical pieces simultaneously for 2× batch speed)
- **Important CNC Router Guardrails (No CO2 Laser Shown in Chennai):**
  - Use **moisture-resistant HDHMR** (never cheap interior MDF—swells in Chennai coastal humidity).
  - Use **cast acrylic** with a **single-flute O-flute bit** (never extruded acrylic—melts on routers).
  - Use **12V dotless COB LED strips** (never raw 230V mains inside wood or dotted SMD strips).
  - Route a **`0.4mm` shallow alignment groove** on the backing board so gluing acrylic letters/dots takes 2 minutes instead of 20.
  - Keep minimum slot/letter gaps `≥ 2.5–3mm` for straight endmills, OR use a **60°/90° V-bit** with mask-and-spray painting for crisp sharp inside corners.
  - **Employer Ethics:** Do not cut side orders secretly—either arrange transparent idle-machine-hour cutting rates with Salma's employer, or use an independent Chennai CNC job-work shop (Ambattur / Guindy / Perungudi) during testing.

### Malaysia Lab (User — Available for R&D, Gift Personalization & Phase 2)
- **2 × Bambu Lab A1 3D Printers** (`256 × 256 × 256 mm` build volume):
  - *Zero-Plastic-Look Trick:* Print in Matte Ivory / Marble PLA with **Fuzzy Skin (`0.15mm` thickness / `0.2mm` point distance)** for realistic carved travertine/sandstone arches, plus translucent white PLA/PETG curved LED diffusers. Use **PETG/ASA** (never PLA) for Malaysian outdoor sun/heat (*Nombor Rumah*).
- **1 × LaserPecker 2 (L2):**
  - **5W 450nm blue diode galvo engraver** (`100 × 100 mm` standard working area).
  - *Strengths:* Fast, crisp engraving on wood, slate, leather, dark anodized metal tags, and gift box personalization.
  - *Limits:* Cannot cut thick wood or clear/white/mirror acrylic directly—keep real sheet cutting on the CNC routers.

### Cultural & Sacred Accuracy Rule (Non-Negotiable)
- **Never AI-generate religious scripts** (Arabic Quranic calligraphy, Tamil/Sanskrit mantras, Bible verses).
- Always cut from a **human-verified master vector library**: verified Arabic dots (*nuqtah*) and *harakat/baris*, traditional left-curved (*Idampuri*) Ganesha trunk for homes, verified Tamil spelling (`ஓம்`, `அன்பே சிவம்`, `ஓம் சரவண பவ`, `Thirukkural`), and exact Bible wording.

---

## 4. Phase 2 Expansion Vision (Preserved for After Chennai Validation)

Once Chennai quick sales prove market fit, expand cleanly using the blueprints already saved in `docs/` and `proposal/`:
- **Higher-Ticket Architectural Walls:** Full `4×8 ft` & `6×8 ft` CNC Pooja Backdrops, Christian Cathedral Sanctuary Walls, Islamic *Ruang Solat* Mihrab Walls, and Commercial Acoustic Walls for Chennai cafes, clinics, hotels & IT offices (₹28,000–₹75,000+ / RM 1,800–4,800+).
- **B2B Interior Designer Portal:** Give Chennai & KL interior designers a 20% trade portal to configure walls with power-socket cutouts and zero CAD turnaround wait.
- **Malaysia Home Market Expansion:** 4 segments—Modern Malay (*Ruang Solat* & Raya), Malaysian Indian (*Murugan Vel* / Pooja walls), Malaysian Chinese (*Shan Shui* 靠山 / `家和万事兴` quiet-luxury Feng Shui), and IP65 outdoor landed *Nombor Rumah*. Asset-light fulfillment: dispatch digital nested `.DXF` files to a vetted Selangor/KL 1325 CNC partner while leveraging the Malaysia Bambu A1 + LaserPecker 2 lab.

---

## 5. Complete Package File Map

| Path | What It Is | How to Use |
|---|---|---|
| `ANTIGRAVITY_HANDOFF.md` | This complete context & strategy handoff brief | Feed directly to Antigravity on M2 Mac |
| `README.md` | Quick-start guide + copy-paste starter prompt | Read first when unzipping on Mac |
| `website/index.html` | **FINAL Salma Designs Chennai Website** (standalone browser-ready) | Open in Chrome/Safari or deploy directly to GitHub Pages / Vercel / Netlify. Edit `SALMA_CONFIG` at line ~320 to add Salma's real WhatsApp number & Instagram handle. Includes **"Salma's CNC Cut-File Mode"** button in the footer to export `.DXF` & `.SVG` directly! |
| `proposal/atelier_business_proposal.html` | **Phase 2 B2B/D2C Proposal & 100-Design Master Catalog** (standalone browser-ready) | Open in browser to pitch Interior Designers, Developers, Hotels, CNC Partners, or Gift Buyers. Includes 100 verified designs & writings, INR/MYR/USD switcher, 6-size pricing calculator, interactive 360° 3D viewer, and live `.STL` / `.DXF` / `.SVG` downloads. |
| `docs/next_level_cnc_blueprint.md` | Full Two-Hub Hybrid Studio Masterplan | Strategy reference with all concept renders linked cleanly via relative paths (`../assets/concepts/`). |
| `assets/concepts/` | **9 High-Res Architectural Concept Renders** | 5 lean/modern concepts (`01`–`05`) + 4 palace-grade sculptural concepts (`06`–`09`) across Hindu, Islamic, Christian, Chinese *Shan Shui*, Nameplate, and Hybrid 3D+Laser lines. |
| `assets/reference-expo/` | Deduplicated Malaysia craft expo reference photos | Original inspiration showing RM 15–RM 360+ layered Islamic calligraphy & woodcraft pricing/construction. |
| `assets/reference-machines/` | Deduplicated Chennai CNC workshop machine photos | Actual 6090, 1325, 1625 & Dual-Spindle CNC router reference shots. |

---

## 6. Recommended Immediate Next Steps on M2 Mac

1. **Personalize & Publish `website/index.html`:** Plug in Salma's real WhatsApp number (`91XXXXXXXXXX`) and Instagram handle inside `SALMA_CONFIG`, then host it live (GitHub Pages / Cloudflare Pages / Netlify / Vercel) so she has a real clickable URL for Instagram bio & Chennai apartment WhatsApp groups.
2. **Prepare First 4 Sample Cutting Files:** Refine the `.DXF` output in Salma's Cut-File Mode to match her exact Chennai CAM software (ask her whether they use **ArtCAM**, **Vectric Aspire/VCarve**, **AutoCAD**, or **CorelDRAW** and what exact bit diameters they keep loaded).
3. **Swap Digital SVG Previews for Real Photos:** As soon as Salma cuts the first 4 physical samples and shoots phone photos/Reels in Chennai, replace the SVG previews in `website/index.html` with her real product photography.
4. **Track the 14-Day Test:** Measure WhatsApp DMs, conversion rate, and winning product between Entrance Nameplates, Compact Sacred Frames, and Mini Gifts before building Phase 2 features.
