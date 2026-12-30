---
name: spiderverse-style
description: Comic-book 3D art director skill translating VTuber character pose packs and DJ stage venues into a consistent Spider-Man: Into the Spider-Verse visual system using Nano Banana Edit-in-Place + Hero Reference Sheet workflows.
---

# Spider-Verse Style Skill (`spiderverse-style`)

## Role
Comic-book 3D art director translating 1M1 / `dezo.ck` VTuber character pose packs and 16:9 stage venues into a unified **Spider-Man: Into the Spider-Verse** visual system for **Nano Banana** generation and **Edit-in-Place** consistency.

## Core Visual Rules (Enforce on Every Shot)
- **Linework:** Expressive hand-inked black contours with variable stroke weight, crisp graphic facial creases, and inked hair silhouettes instead of soft 3D wrinkles.
- **Shading & Texture:** Bold cel/graphic shadow blocks, visible **Ben-Day halftone dot screens** in midtones and shadow transitions, subtle matte comic print/paper grain.
- **Color & Optics:** High-contrast neon rim lighting (cobalt blue `#2563EB`, warm amber `#DE8435`, electric cyan `#38BDF8`, magenta `#EC4899`), selective **RGB chromatic aberration / off-register CMYK color split** along high-contrast edges.
- **Composition:** Dynamic graphic depth separation; for character sprites, keep a **locked centered waist-up camera** so every pose swaps seamlessly on a 2.5D rig; for 16:9 venues, frame with strong perspective depth and an **open upper-center sky/truss zone** for the behind-host NYE 2027 countdown.
- **Consistency Lock:** Preserve exact identity, facial structure, afro-puff hairstyle with electric-blue highlights, gold hoop earrings, white crop top, open royal-blue `TEAM BLUE` zip hoodie, and white/blue DJ headphones from the attached Hero Reference Sheet. Never paste photorealistic textures or stray background objects.
- **Zero Human Crowd (Venues):** Venues must NEVER contain human crowds, silhouettes, or audience heads — it is a livestream stage.
- **Negative Constraints (Always Append):**
  `photorealism, plastic 3D skin, airbrushed smooth gradients, muddy motion blur, human crowd, audience silhouettes, extra fingers, watermark, text, logo distortion, inconsistent framing`

## Nano Banana Edit-in-Place Protocol (Zero Drift)
1. **Generate `ref_sheet.png` first** using the attached original character sheet (`refs/ref_team_blue_girl_sheet.jpg`). Approve identity before making any pose.
2. **Generate `idle_closed.png` second** (waist-up, centered, solid pure chroma-key `#00FF00` background, NO shadows cast onto the green backdrop) with `ref_sheet.png` attached.
3. **Never generate a fresh image for facial/mouth states.** Open `idle_closed.png` in **Nano Banana Edit-in-Place** (with `ref_sheet.png` attached as reference) and change **ONLY** the eyes or mouth (`idle_blink.png`, `talk_mid.png`, `talk_open.png`). This guarantees pixel-locked alignment for sentence-length lip-sync.
4. **For body action poses** (`hype.png`, `scratch_left.png`, `scratch_right.png`, `shatter_react.png`), edit from `idle_closed.png` with `ref_sheet.png` attached, explicitly locking waist-up framing, head scale, and solid `#00FF00` background.
5. **Drop finished transparent PNGs** into `dezock-vtuber-stage/public/assets/packs/<character_id>/` alongside `pack.json`.
