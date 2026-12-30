# Nano Banana — Spider-Verse Character Pack & Venue Prompt Kit

Follow these steps **in exact order** inside Nano Banana. Every prompt enforces the locked *Into the Spider-Verse* style block and uses **Edit-in-Place** so facial alignment never drifts during lip-sync.

---

## Locked Style Suffix (Already Baked Into Every Prompt Below)
> Comic-book 3D illustration in the visual style of Spider-Man: Into the Spider-Verse: expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones and highlights, subtle off-register RGB chromatic aberration split along rim-lit edges, subtle comic print grain, high-contrast neon cobalt blue and warm amber rim lighting. Negative constraints: no photorealism, no plastic 3D skin, no airbrushed smooth gradients, no muddy blur, no watermark, no stray text.

---

## STEP 0 — Master Spider-Verse Character Reference Sheet (`ref_sheet.png`)
- **Attach Reference:** `refs/ref_team_blue_girl_sheet.jpg`
- **Aspect Ratio:** `16:9` (or `3:2`)
- **Prompt:**
```text
Create a clean character turnaround reference sheet of the exact character from the attached reference image, translated into a Spider-Man: Into the Spider-Verse comic-book 3D art style. Show three views side by side on a clean flat neutral dark-slate studio background: front view, 3/4 view, and expression close-ups (neutral, big hype grin, speaking). Preserve exact identity and outfit: young Black female DJ with warm brown skin, big curly brown afro-puffs with electric cobalt-blue streaks, gold hoop earrings, gold "TB" chain necklace, white/cobalt DJ headphones resting around neck, white crop top under an open royal-blue zip hoodie with "TEAM BLUE" chest lettering and white drawstrings. Expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, subtle off-register RGB chromatic aberration split on neon rim edges, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no muddy blur, no watermark.
```

---

## STEP 1 — Base Locked Sprite (`idle_closed.png`)
- **Attach Reference:** Your approved `ref_sheet.png` (and optionally `refs/team_blue_girl_idle.png` for waist-up framing)
- **Aspect Ratio:** `1:1` (square, high-res)
- **Prompt:**
```text
Centered waist-up portrait of the exact female DJ character from the attached reference sheet, facing slightly 3/4 forward with a confident relaxed smile, mouth closed, eyes open and looking toward camera, hands relaxed down near waist out of frame, standing upright centered in the frame with generous empty margin above her hair puffs. Isolated on a completely flat, solid pure neon green chroma-key background (#00FF00) with zero background objects, zero floor, zero cast shadows, and crisp clean silhouette edges. Style: Spider-Man: Into the Spider-Verse comic-book 3D art style, expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, high-contrast cobalt blue left rim light and warm amber right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra limbs, no text, no watermark.
```

---

## STEP 2 — Facial & Lip-Sync States (EDIT-IN-PLACE from `idle_closed.png`)
> **CRITICAL:** Do NOT generate new images from scratch. Open `idle_closed.png`, attach `ref_sheet.png` as secondary reference, and run **Edit-in-Place** so the head, hair, shoulders, and hoodie stay 100% pixel-locked!

### 2A. `idle_blink.png` (Auto Blink)
```text
Edit this image: change ONLY her eyes so both eyelids are gently closed in a natural relaxed blink with clean hand-inked curved lashes. Keep her mouth closed, head position, hair, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% identical without shifting a single pixel.
```

### 2B. `talk_mid.png` (Lip-Sync Mid-Open — consonants / e / i)
```text
Edit this image: change ONLY her mouth to a natural half-open speaking shape (as if saying "eh" or "hey"), showing a clean hand-inked upper tooth edge and warm smile. Keep her eyes, eyebrows, head position, hair, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% identical without shifting a single pixel.
```

### 2C. `talk_open.png` (Lip-Sync Wide-Open — a / o / u)
```text
Edit this image: change ONLY her mouth to an expressive wide-open talking/announcing shape (as if saying "yo!" or "ah!"), with crisp comic ink lines and slightly raised expressive eyebrows. Keep her head position, hair, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% identical without shifting a single pixel.
```

---

## STEP 3 — Prepared Reusable Action Poses (EDIT-IN-PLACE from `idle_closed.png` + `ref_sheet.png`)
> Open `idle_closed.png`, attach `ref_sheet.png`, keep exact waist-up framing, head scale, lighting, and solid `#00FF00` background.

### 3A. `hype.png` (`HYPE_DROP` — 5× Power Vote / Beat Drop)
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon rim lighting, and flat solid #00FF00 green background. Change her pose to an energetic hype celebration: both hands raised slightly near shoulder height (one hand holding her headphone cup or throwing a hype gesture), huge joyful open-mouth grin, sparkling expressive eyes, slight energetic tilt. Keep clean silhouette edges with zero background elements or text.
```

### 3B. `scratch_left.png` (`DECK_SCRATCH` — Left Turntable Swap)
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon rim lighting, and flat solid #00FF00 green background. Adjust her pose so she leans slightly toward the viewer's left, head bobbing with focused DJ grin, one hand pressing her headphone to her ear and the other angled down toward a deck off-frame. Keep clean silhouette edges with zero background objects or text.
```

### 3C. `scratch_right.png` (`DECK_SCRATCH` — Right Turntable Swap)
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon rim lighting, and flat solid #00FF00 green background. Adjust her pose so she leans slightly toward the viewer's right, confident DJ smirk, one hand adjusting her headphones and the other angled down toward a deck off-frame. Keep clean silhouette edges with zero background objects or text.
```

### 3D. `shatter_react.png` (`SHATTER_REACT` — Venue Shatter Explosion)
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, and flat solid #00FF00 green background. Change her pose into a dynamic coiled action stance leaning slightly forward with excited open grin, hair puffs dynamically fanned outward, heightened cobalt blue and warm amber rim glow with crisp RGB chromatic aberration edge split. Zero background objects or text.
```

---

## STEP 4 — 16:9 Spider-Verse Venue Background Plates (ZERO Human Crowd)
> Attach `refs/venue_concert_stage.jpg` or `refs/venue_midnight_rooftop.jpg` for exact composition & open upper-center countdown space.

### 4A. `concert_stage.jpg` (16:9)
```text
Wide 16:9 cinematic stage backdrop matching the composition and open center layout of the attached reference, recreated in a Spider-Man: Into the Spider-Verse comic-book 3D art style. Inside an empty, dramatic stylized concert arena: heavy inked steel overhead lighting truss, glowing neon cobalt-blue, cyan, and warm amber spotlights cutting through graphic halftone light beams, stacked cel-shaded speaker towers on the far left and far right edges. Leave the upper-center and center stage completely open and unobstructed for a live VTuber DJ and glowing countdown overlay. ZERO people, ZERO human crowd, ZERO audience silhouettes, ZERO text or logos. Bold hand-inked contours, graphic shadow blocks, Ben-Day halftone dot screens in lighting gradients, subtle off-register RGB chromatic aberration split on neon lights, comic print paper grain. No photorealism, no airbrushed gradients, no muddy blur.
```

### 4B. `midnight_rooftop.jpg` (16:9)
```text
Wide 16:9 cinematic New Year's Eve rooftop stage backdrop matching the composition and open center layout of the attached reference, recreated in a Spider-Man: Into the Spider-Verse comic-book 3D art style. High-altitude rooftop DJ stage overlooking a stylized New York / Toronto midnight skyline with inked skyscrapers, glowing amber and cyan windows, overhead truss with string lights and warm spotlights, stacked speaker cabinets on the far left and right edges, deep midnight blue sky with comic halftone stars. Leave the upper-center sky and center stage completely open and unobstructed for a live VTuber DJ and glowing countdown overlay. ZERO people, ZERO human crowd, ZERO audience silhouettes, ZERO text or logos. Bold hand-inked contours, graphic shadow blocks, Ben-Day halftone dot screens, subtle RGB chromatic aberration split on neon rims, subtle comic print grain. No photorealism, no airbrushed gradients, no muddy blur.
```

---

## Quick Green-Screen Removal Command (Once You Download the PNGs)
After generating the poses in Nano Banana, drop them into `public/assets/packs/team_blue_girl/` (or send them back here and I will chroma-key + wire them directly into `dezock-vtuber-stage`!).
