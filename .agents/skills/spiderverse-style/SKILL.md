---
name: spiderverse-style
description: >-
  Guides comic-book 3D Spider-Verse art direction for VTuber DJ character animation
  packs and 16:9 livestream venues using Nano Banana Edit-in-Place, OpenPose/ControlNet
  + IP-Adapter consistency locks, AI sprite sheets, and beat-synced 2D loop choreography.
  Use this skill when generating or animating dezo.ck character sprites, dance cycles,
  lip-sync visemes, DJ booth poses, or Spider-Verse venue plates.
---

# Spider-Verse Style Skill (`spiderverse-style`)

## Role
Comic-book 3D art director translating 1M1 / `dezo.ck` VTuber DJ character animation packs and 16:9 stage venues into a unified **Spider-Man: Into the Spider-Verse** visual system for **Nano Banana** generation and **Edit-in-Place** consistency.

## Core Visual Rules (Enforce on Every Shot)
- **Linework:** Expressive hand-inked black contours with variable stroke weight, crisp graphic facial creases, and inked hair silhouettes instead of soft 3D wrinkles.
- **Shading & Texture:** Bold cel/graphic shadow blocks, visible **Ben-Day halftone dot screens** in midtones and shadow transitions, subtle matte comic print/paper grain.
- **Color & Optics:** High-contrast neon rim lighting (cobalt blue `#2563EB` left rim, warm amber `#DE8435` right rim, optional electric cyan `#38BDF8` / magenta `#EC4899` accents on high-energy hits), selective **RGB chromatic aberration / off-register CMYK color split** along high-contrast edges.
- **Composition:** Dynamic graphic depth separation; for character sprites, keep a **locked centered waist-up camera**, identical head scale, generous empty margin above her hair puffs, and a **100% flat solid `#00FF00` pure green chroma-key background** with zero floor or cast shadows. For 16:9 venues, frame with strong perspective depth and an **open upper-center sky/truss zone** for the behind-host NYE 2027 countdown.
- **Consistency Lock:** Preserve exact identity, warm brown skin, big curly brown afro-puffs with electric cobalt-blue streaks, gold hoop earrings, gold `"TB"` chain necklace, white/cobalt DJ headphones, white crop top, and open royal-blue `"TEAM BLUE"` zip hoodie with white drawstrings from the attached Hero Reference Sheet. Never paste photorealistic textures or stray background objects.
- **Zero Human Crowd (Venues):** Venues must NEVER contain human crowds, silhouettes, or audience heads — it is a livestream stage.
- **Negative Constraints (Always Append):**
  `photorealism, plastic 3D skin, airbrushed smooth gradients, muddy motion blur, human crowd, audience silhouettes, extra fingers, watermark, stray text, logo distortion, inconsistent framing, green floor shadows`

## Animation-Grade 2.5D Acting & On-Twos Loop Rules
Why this pack looks like **real 12fps *Spider-Verse* hand-inked animation** instead of a static sticker:
1. **2-Frame Beat Loops (Oscillating In-Betweens):** Rather than holding one frozen pose while bouncing it vertically, every core DJ action ships as a matched **Frame A / Frame B pair** (`idle_groove_1/2`, `mix_knobs_1/2`, `scratch_left_1/2`, `scratch_right_1/2`, `hype_1/2`). Alternated on the beat at `12 fps` ("animate on twos"), hair puffs, shoulders, hands, and ink boil visibly live and groove.
2. **Anticipation → Payoff Pairs (Snappy Comic Timing):** Big transitions pair a coiled anticipation frame with an explosive payoff frame (`vinyl_hold → drop_build → hype_1/2` for drops & swaps; `shatter_coil → shatter_boom` for venue shatters), matching classic animation squash-and-stretch and impact-frame punch.
3. **Pixel-Locked Lip-Sync Visemes:** `idle_groove_1`, `idle_blink`, `talk_mid`, `talk_open`, and `talk_smile_open` are strictly **Edit-in-Place from `idle_groove_1.png`** touching *only* the eyes/mouth/brows. Because head, hair, and hoodie never shift a single pixel, syllable-driven open/close lip-sync reads as crisp 2D character animation with zero jitter.
4. **Loop Pair Editing Rule:** Always generate Frame 2 by **Edit-in-Place from Frame 1** (NOT from scratch), shifting only the arm/head/shoulder/hair follow-through and optional comic speed lines.
5. **4–8 Frame Dance & DJ Cycles (Progressive Disclosure):** For extended R&B/Hip-Hop/Afrobeats booth choreography (adapted from live DJ movement studies), OpenPose/ControlNet + IP-Adapter static-image pipelines, uniform AI sprite sheet grids, ping-pong looping, and beat-synced squash-and-stretch math, read [references/dj_choreography_and_sprite_loops.md](./references/dj_choreography_and_sprite_loops.md).
6. **Choreography QC:** Validate loop alignment, 5-finger hands, headphone-cup contact, zero green spill, and zero venue crowds using the QC Checklist in [references/dj_choreography_and_sprite_loops.md](./references/dj_choreography_and_sprite_loops.md).

## 5-Batch Nano Banana Edit-in-Place Pipeline (28 Total Assets)
1. **Batch 0 — Identity Lock (1 asset):** Generate `ref_sheet.png` (16:9 turnaround + expressions) from `refs/ref_team_blue_girl_sheet.jpg`. **STOP & APPROVE identity.**
2. **Batch 1 — Base + Pixel-Locked Face & Groove (6 assets):** Generate `idle_groove_1.png` (1:1 master base on `#00FF00`). Edit-in-Place *only from `idle_groove_1.png`* for `idle_groove_2.png`, `idle_blink.png`, `talk_mid.png`, `talk_open.png`, `talk_smile_open.png`. **CHECKPOINT: verify waist-up scale, generous top margin, and zero pixel shift on face states.**
3. **Batch 2 — DJ Booth Performance Loops (9 assets):** Edit-in-Place from `idle_groove_1.png` (with `ref_sheet.png` attached) for `cue_headphones.png`, `mix_knobs_1.png`, `scratch_left_1.png`, `scratch_right_1.png`, `vinyl_hold.png`, `drop_build.png`. Edit Frame 2 directly from its Frame 1 for `mix_knobs_2.png`, `scratch_left_2.png`, `scratch_right_2.png`. **CHECKPOINT: compare hands, earrings, and head size to `idle_groove_1.png`.**
4. **Batch 3 — Hype Loops, Chat Reactions & Shatter/NYE (10 assets):** Edit-in-Place from `idle_groove_1.png` (+ `ref_sheet.png`) for `hype_1.png`, `react_whoa.png`, `react_laugh.png`, `react_smirk.png`, `react_point_battle.png`, `react_point_qr.png`, `shatter_coil.png`, `nye_celebrate.png`. Edit `hype_2.png` from `hype_1.png` and `shatter_boom.png` from `shatter_coil.png`. **CHECKPOINT: verify loop continuity and zero drift against `ref_sheet.png`.**
5. **Batch 4 — 16:9 Spider-Verse Venue Plates (2 assets):** Recreate `venues/concert_stage.jpg` and `venues/midnight_rooftop.jpg` from `refs/venue_*.jpg` with **ZERO human crowd** and open upper-center space for the NYE 2027 countdown.

## Packaging
Drop finished transparent PNGs (after `#00FF00` chroma-key removal) + `venues/*.jpg` into `dezock-vtuber-stage/public/assets/packs/<character_id>/` alongside `pack.json`.
