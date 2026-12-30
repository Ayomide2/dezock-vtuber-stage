# Nano Banana — Spider-Verse × MINA Choreography DJ Pack (26 Generations → 43 Animation Frames + 2 Venues)

Follow these **5 batches in exact order** inside Nano Banana. Combining **pixel-locked Edit-in-Place face states** with **4 uniform AI sprite sheets** (adapted from real live DJ choreography in the MINA *Playgrnd Series* study) delivers **43 consistent hand-inked *Spider-Verse* animation frames** in just **26 generations** — saving quota while looking like genuine `12 fps` comic-book animation.

> **Orientation convention:** *"anatomical left/right"* = DJ's own body · *"viewer's left/right"* = on-screen direction from camera.
> **Strict Venue Rule:** Borrow ONLY MINA's upper-body DJ choreography and waist-up framing. Never generate human crowds in venue plates.

**Breakdown (26 Total Generations):**
- **Batch 0 (1 gen):** `ref_sheet.png` — Master turnaround + expressions
- **Batch 1 (5 gens → 5 frames):** `idle_groove_1`, `idle_blink`, `talk_mid`, `talk_open`, `talk_smile_open` — Base + pixel-locked face/lip-sync
- **Batch 2 (4 sprite sheet gens → 24 frames):** `sheet_cycle_a_pocket` (`4×1`), `sheet_cycle_b_sway` (`3×2`), `sheet_cycle_c_cue` (`3×2`), `sheet_cycle_d_launch` (`4×2`)
- **Batch 3 (14 gens → 14 frames):** `vinyl_hold`, `mix_eq_focus`, `hype_1`, `react_hands_face`, `react_vocal_feel`, `react_side_gesture`, `react_whoa`, `react_laugh`, `react_smirk`, `react_point_battle`, `react_point_qr`, `shatter_coil`, `shatter_boom`, `nye_celebrate`
- **Batch 4 (2 gens):** `venues/concert_stage.jpg`, `venues/midnight_rooftop.jpg` (16:9, ZERO human crowd)

---

## Locked Style Block (Baked Into Every Prompt)
> Style: Spider-Man: Into the Spider-Verse comic-book 3D art style — expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones and highlights, subtle off-register RGB chromatic aberration split along high-contrast rim edges, subtle matte comic print grain, high-contrast cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light.
> Negative constraints: no photorealism, no plastic 3D skin, no airbrushed smooth gradients, no muddy motion blur, no human crowd, no audience silhouettes, no extra fingers, no watermark, no stray text, no green floor shadows, no grid lines/borders/numbers.

---

## BATCH 0 — Identity Lock (1 Generation)

### 0. `ref_sheet.png`
- **Attach:** `refs/ref_team_blue_girl_sheet.jpg`
- **Aspect Ratio:** `16:9` (or `3:2`)
- **STOP after generating to approve character identity before Batch 1.**
```text
Create a clean character turnaround reference sheet of the exact character from the attached reference image, translated into a Spider-Man: Into the Spider-Verse comic-book 3D art style. Show three views side by side on a clean flat neutral dark-slate studio background: front view, 3/4 view, and expression close-ups (neutral relaxed smile, wide open-mouth hype grin, speaking mid-open, shocked "whoa", playful smirk, closed-eye laugh). Preserve exact identity and outfit: young Black female DJ with warm brown skin, big curly brown afro-puffs with electric cobalt-blue streaks, gold hoop earrings, gold "TB" chain necklace, white/cobalt DJ headphones resting around neck, white crop top under an open royal-blue zip hoodie with "TEAM BLUE" chest lettering and white drawstrings. Expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, subtle off-register RGB chromatic aberration split on neon rim edges, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no muddy blur, no extra fingers, no watermark.
```

---

## BATCH 1 — Master Base + Pixel-Locked Lip-Sync & Blink (5 Generations → 5 Frames)

### 1. `idle_groove_1.png` (Master Base)
- **Attach:** Approved `ref_sheet.png` (optionally `refs/team_blue_girl_idle.png` for waist-up crop reference)
- **Aspect Ratio:** `1:1`
- **STOP to verify framing:** Generous empty green margin above her hair puffs, centered waist-up, flat `#00FF00`.
```text
Centered waist-up portrait of the exact female DJ character from the attached reference sheet, facing slightly 3/4 forward with upright relaxed shoulders, head level with confident gentle smile, mouth closed, eyes open looking at camera, hands relaxed down near waist out of frame, generous empty margin above her hair puffs. Isolated on a completely flat, solid pure neon green chroma-key background (#00FF00) with zero background objects, zero floor, zero cast shadows, and crisp clean inked silhouette edges. Spider-Man: Into the Spider-Verse comic-book 3D art style: expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, high-contrast cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra fingers, no text, no watermark.
```

### 2. `idle_blink.png` (Pixel-Locked Auto Blink)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her eyes so both eyelids are gently closed in a natural relaxed blink with crisp hand-inked curved eyelashes. Keep her mouth closed, eyebrows, head position, hair puffs, earrings, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

### 3. `talk_mid.png` (Pixel-Locked Lip-Sync — Mid-Open / Consonants / e / i)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her mouth to a natural half-open speaking shape (as if saying "eh" or "hey"), showing a clean hand-inked upper tooth edge inside a warm speaking mouth. Keep her eyes, eyebrows, head position, hair puffs, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

### 4. `talk_open.png` (Pixel-Locked Lip-Sync — Wide-Open / a / o / u)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her mouth to an expressive wide-open talking/announcing shape (as if saying "yo!" or "ah!") and slightly raise her eyebrows for vocal energy. Keep her head position, hair puffs, earrings, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

### 5. `talk_smile_open.png` (Pixel-Locked Lip-Sync — Happy Shoutout)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her expression into a bright happy open-mouth speaking grin (smiling wide while talking, warm crinkled lower eyelids, slightly lifted cheeks). Keep her head position, hair puffs, earrings, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

---

## BATCH 2 — 4 Uniform AI Sprite Sheets (4 Generations → 24 MINA-Grounded DJ Dance Frames!)

> **SPRITE SHEET LOCK RULES (CRITICAL):**
> - **ZERO** visible grid lines, **ZERO** cell borders, **ZERO** frame numbers, **ZERO** labels, **ZERO** dividing bars.
> - Every cell has **identical** waist-up framing, head size, baseline alignment, generous top green margin, and a 100% flat solid `#00FF00` pure green chroma-key background with zero floor/cast shadows and zero drawn turntables/mixers.
> - Attach `idle_groove_1.png` + approved `ref_sheet.png` to every sheet generation so ink weight, Ben-Day halftone density, and character identity match Batch 1 verbatim.

### 6. `sheets/sheet_cycle_a_pocket.png` (`4×1` Horizontal Strip — Pocket Head-Bob & Mixer Hover)
- **Attach:** `idle_groove_1.png` + `ref_sheet.png`
- **Aspect Ratio:** `16:9` (or ultra-wide `4:1` if supported — 4 evenly spaced columns, 1 row)
- **Playback:** `pingPong: true` (`1→2→3→4→3→2` = 6-step seamless sway)
```text
Create a uniform 4x1 horizontal 2D animation sprite sheet (4 evenly spaced poses side by side in a single row, NO grid lines, NO borders, NO numbers, NO text) of the exact female DJ character from the attached references on a completely flat, solid pure neon green chroma-key background (#00FF00). Keep identical waist-up scale, head size, baseline, outfit (warm brown skin, curly brown afro-puffs with cobalt-blue streaks, gold hoop earrings, gold "TB" chain, white/cobalt headphones around neck, white crop top, open royal-blue "TEAM BLUE" zip hoodie), and zero drawn turntables/mixers in all 4 poses. Sequence left-to-right (MINA-style pocket DJ groove):
Pose 1: Neutral eyes-down hover, hands wide near lower frame edge, head slightly up.
Pose 2: Mid-dip chin tucked slightly, elbows flaring subtly, hands drifting inward toward center.
Pose 3: Low pocket dip (downbeat peak), shoulders rounded forward, wrists rolling slightly left.
Pose 4: Rebound lift, eyes glancing warmly up toward camera with relaxed half-smile, right hand poised steadily lower.
Style: Spider-Man: Into the Spider-Verse comic-book 3D art style — expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra fingers, no green floor shadows, no borders, no labels.
```

### 7. `sheets/sheet_cycle_b_sway.png` (`3×2` Grid — Shoulder-Pop & Cross-Body Sway)
- **Attach:** `idle_groove_1.png` + `ref_sheet.png`
- **Aspect Ratio:** `3:2` (3 evenly spaced columns × 2 rows)
- **Playback:** `pingPong: true` (or sequential)
```text
Create a uniform 3x2 2D animation sprite sheet (3 columns x 2 rows = 6 evenly spaced poses, NO grid lines, NO borders, NO numbers, NO text) of the exact female DJ character from the attached references on a completely flat, solid pure neon green chroma-key background (#00FF00). Keep identical waist-up scale, head size, baseline, generous top margin, outfit (warm brown skin, curly brown afro-puffs with cobalt-blue streaks, gold hoop earrings, gold "TB" chain, white/cobalt headphones around neck, white crop top, open royal-blue "TEAM BLUE" zip hoodie), and zero drawn turntables/mixers in all 6 poses. Reading left-to-right, top row then bottom row:
Row 1, Pose 1: Upright groove leaning slightly toward viewer's right, relaxed shoulders, warm smile.
Row 1, Pose 2: Head tilts slightly toward viewer's left, anatomical left shoulder drops slightly.
Row 1, Pose 3: Head crown tilts strongly toward viewer's left (anatomical right), anatomical right arm (viewer's left side) sweeps gracefully behind her head/ear in a diagonal hero silhouette.
Row 2, Pose 4: That raised arm releases outward-down, torso centers with bright upbeat rebound smile.
Row 2, Pose 5: Symmetric double-elbow chest flare (snappy shoulder-pop hit across hoodie zipper/crop top).
Row 2, Pose 6: Asymmetric cross-body pocket — head dipped down toward anatomical right (viewer's left), anatomical right elbow popped out, anatomical left forearm angled across chest.
Style: Spider-Man: Into the Spider-Verse comic-book 3D art style — expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra fingers, no green floor shadows, no borders, no labels.
```

### 8. `sheets/sheet_cycle_c_cue.png` (`3×2` Grid — Laptop Lean → Wide-Arm Sway → One-Ear Headphone Cue)
- **Attach:** `idle_groove_1.png` + `ref_sheet.png`
- **Aspect Ratio:** `3:2` (3 evenly spaced columns × 2 rows)
- **Playback:** Sequential (`pingPong: false`, pre-transition cue move)
```text
Create a uniform 3x2 2D animation sprite sheet (3 columns x 2 rows = 6 evenly spaced poses, NO grid lines, NO borders, NO numbers, NO text) of the exact female DJ character from the attached references on a completely flat, solid pure neon green chroma-key background (#00FF00). Keep identical waist-up scale, head size, baseline, generous top margin, outfit (warm brown skin, curly brown afro-puffs with cobalt-blue streaks, gold hoop earrings, gold "TB" chain, white/cobalt headphones, white crop top, open royal-blue "TEAM BLUE" zip hoodie), and zero drawn laptops/turntables/mixers in all 6 poses. Reading left-to-right, top row then bottom row:
Row 1, Pose 1: Deep forward lean toward viewer's left (as if checking track on laptop), shoulders angled low, focused bob.
Row 1, Pose 2: Slight bob upward, eyes flick warmly toward camera mid-lyric.
Row 1, Pose 3: Rising upright to center, both arms beginning to widen outward away from torso.
Row 2, Pose 4: Full symmetric wide-arm "A"-shape wing sway across booth width (peak crowd connection), confident smiling gaze toward viewer's right.
Row 2, Pose 5: Holding open sway, head tracks back toward viewer's left while anatomical left elbow (viewer's right side) lifts up toward her ear.
Row 2, Pose 6: Authentic one-ear headphone cue lock — anatomical left hand (viewer's right side) presses the white/cobalt headphone cup firmly against her left ear with elbow flared cleanly out, anatomical right hand steady toward viewer's left.
Style: Spider-Man: Into the Spider-Verse comic-book 3D art style — expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra fingers, no green floor shadows, no borders, no labels.
```

### 9. `sheets/sheet_cycle_d_launch.png` (`4×2` Grid — 8-Frame Phrase-Boundary Drop Launch)
- **Attach:** `idle_groove_1.png` + `ref_sheet.png`
- **Aspect Ratio:** `16:9` (or `2:1` — 4 evenly spaced columns × 2 rows)
- **Playback:** Sequential (`pingPong: false`, 8-beat / 2-bar transition arc)
```text
Create a uniform 4x2 2D animation sprite sheet (4 columns x 2 rows = 8 evenly spaced poses, NO grid lines, NO borders, NO numbers, NO text) of the exact female DJ character from the attached references on a completely flat, solid pure neon green chroma-key background (#00FF00). Keep identical waist-up scale, head size, baseline, generous empty top margin (so raised arms never clip), outfit (warm brown skin, curly brown afro-puffs with cobalt-blue streaks, gold hoop earrings, gold "TB" chain, white/cobalt headphones around neck, white crop top, open royal-blue "TEAM BLUE" zip hoodie), and zero drawn decks/mixers in all 8 poses. Reading left-to-right, top row then bottom row:
Row 1, Pose 1: Low eyes-down coiled hover near lower frame edge.
Row 1, Pose 2: Slight lift, eyes checking camera/chat with slight smile.
Row 1, Pose 3: Upright center reset breath frame, hands lowered neatly near waist edge.
Row 1, Pose 4: Anticipation dip — torso drops coiled low, both elbows draw wide, mouth opens into hyped vocal cue.
Row 2, Pose 5: Explosive launch — torso snaps tall upward, both open palms raised chest-high in big sing-along energy.
Row 2, Pose 6: Peak hit — anatomical right arm (viewer's left side) punches diagonally up-out (well inside cell margin), head tipped slightly back singing joyfully, anatomical left hand anchors lower.
Row 2, Pose 7: Peak sustain/follow-through — big beaming grin, afro-puffs and white hoodie drawstrings trailing slightly outward.
Row 2, Pose 8: Smooth deceleration sweep bringing arms back down toward mixer level.
Style: Spider-Man: Into the Spider-Verse comic-book 3D art style — expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra fingers, no green floor shadows, no borders, no labels.
```

---

## BATCH 3 — Signature DJ Props, Shatter, NYE & MINA Micro-Reactions (14 Generations → 14 Frames)
> Edit-in-Place from `idle_groove_1.png` (+ `ref_sheet.png` attached), **EXCEPT** `shatter_boom.png` edits directly from `shatter_coil.png`.

### 10. `vinyl_hold.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose so she proudly holds up a stylized glossy black 12-inch vinyl record with a blank royal-blue and amber center label (NO text or logos on the record) angled beside her chest with both hands lightly gripping the outer edges, excited knowing smile looking directly at camera. Clean inked silhouette, no extra fingers, no shadows on green, no stray text.
```

### 11. `mix_eq_focus.png` *(MINA `43:56` ref)*
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose into a deeply focused eyes-down two-hand EQ/mixer blend leaning slightly forward: left and right hands separated cleanly near lower chest/waist height as if finely tuning two invisible EQ knobs (do NOT draw a mixer or table), slight concentrated groove smile. Clean inked silhouette, no extra fingers, no shadows on green, no text.
```

### 12. `hype_1.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, bold cobalt blue and warm amber rim lights, and flat solid #00FF00 green background. Change her pose to peak hype celebration: both hands raised dynamically near shoulder/head height throwing open energetic hype gestures, huge joyful open-mouth grin, sparkling expressive eyes, shoulders lifted, hair puffs popping slightly outward. Generous top margin, crisp inked silhouette, no extra fingers, no shadows on green, no text.
```

### 13. `react_hands_face.png` *(MINA `19:09` gratitude beat)*
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose so both hands are pressed gently together right in front of her nose/chin in an emotional, grateful "oh my god thank you!" moment, sparkling wide happy eyes looking toward camera with warm touched expression. Clean inked silhouette, accurate 5-finger hands, no shadows on green, no text.
```

### 14. `react_vocal_feel.png` *(MINA `23:39` eyes-closed lyric feel)*
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose so her head is tilted gracefully slightly back with eyes softly squeezed shut in pure musical emotion, soulful happy open-mouth sing-along smile, one hand lifted softly near her heart/gold "TB" necklace, afro-puffs resting back with momentum. Clean inked silhouette, no extra fingers, no shadows on green, no text.
```

### 15. `react_side_gesture.png` *(MINA `37:10` — verified orientation)*
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose so she flashes a bright warm smile while looking toward viewer's right, her anatomical right hand (on viewer's left side) lifted playfully inward up-right toward her chin/viewer's right in an expressive conversational gesture matching her gaze. Clean inked silhouette, accurate 5-finger hand, no shadows on green, no text.
```

### 16. `react_whoa.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose and expression to a playful shocked "WHOA!" reaction: wide sparkling eyes, raised arched eyebrows, open rounded "O" mouth, both hands pulled up playfully near her cheeks/headphones, slight lean-back posture with crisp subtle RGB edge split. Clean silhouette, no extra fingers, no comic bubbles, no text, no shadows on green.
```

### 17. `react_laugh.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose to an authentic joyful laugh: eyes happily squeezed shut in curved ink arcs, head tilted slightly back and sideways, wide beaming laughing mouth, one hand touching near her collarbone/chain and shoulders gently raised in laughter. Clean silhouette, no extra fingers, no text, no shadows on green.
```

### 18. `react_smirk.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose to a cool effortless DJ smirk: slight sideways head tilt, one eyebrow cocked playfully, confident crooked half-smile (mouth closed), one hand casually hooked near the collar of her royal-blue "TEAM BLUE" hoodie, direct charismatic eye contact. Clean silhouette, no extra fingers, no text, no shadows on green.
```

### 19. `react_point_battle.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose so she enthusiastically points UP and toward the VIEWER'S LEFT (top-left screen corner where the Song Battle poll sits) with her anatomical right index finger, wide inviting open-mouth grin, eyebrows lifted encouraging chat to vote. Keep hand well inside margin with accurate fingers, no UI/arrows drawn, no text, no shadows on green.
```

### 20. `react_point_qr.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, cobalt/amber rim lights, and flat solid #00FF00 green background. Change her pose so she leans subtly and points playfully DOWN and toward the VIEWER'S RIGHT (bottom-right screen corner where the 5x Vote Power QR card sits) with one index finger, charming knowing wink-smile looking toward the viewer. Keep hand well inside margin with accurate fingers, no UI/QR/arrows drawn, no text, no shadows on green.
```

### 21. `shatter_coil.png` (Scene-Shatter Anticipation Coil)
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, bold graphic shadow blocks, Ben-Day halftone dots, intensified electric cyan (#38BDF8) and magenta (#EC4899) comic rim accents alongside cobalt blue and amber, and flat solid #00FF00 green background. Change her pose into a tight coiled anticipation crouch leaning slightly forward: shoulders hunched tightly, hands curled near chest ready to explode outward, intense hyped eyes, determined excited grin. Clean silhouette, no extra fingers, no glass overlay, no shadows on green.
```

### 22. `shatter_boom.png` *(Edit-in-Place from `shatter_coil.png`!)*
```text
Edit this image: keep exact character, outfit, waist-up framing, Spider-Verse ink linework, Ben-Day halftone dots, and solid flat #00FF00 green background. Transform her coiled pose into the explosive impact-payoff snap: bursting upward and forward with arms flung dynamically wide near shoulder height, wild ecstatic shout grin, afro-puffs dramatically blown outward with energy, strong high-contrast cobalt blue, amber, cyan, and magenta rim lighting with pronounced off-register RGB chromatic aberration split along her inked outer contours. Keep silhouette crisp inside margin, no extra fingers, no glass/debris, no shadows on green.
```

### 23. `nye_celebrate.png`
```text
Edit this image: keep exact character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone dots, luminous celebratory warm gold/amber (#DE8435) and electric cobalt blue (#2563EB) rim highlights, subtle RGB chromatic aberration split, and flat solid #00FF00 green background. Change her pose to an unforgettable New Year's Eve midnight celebration: both arms raised high forming triumphant peace/celebration signs (accurate 5-finger hands well inside top margin), huge emotional joyful smile, head tilted up slightly with radiant warm rim glow. Clean silhouette, no confetti clutter, no text, no shadows on green.
```

---

## BATCH 4 — 16:9 Spider-Verse Venue Plates (2 Generations — ZERO Human Crowd)

### 24. `venues/concert_stage.jpg`
- **Attach:** `refs/venue_concert_stage.jpg`
- **Aspect Ratio:** `16:9`
```text
Wide 16:9 cinematic stage backdrop matching the composition and open center layout of the attached reference, recreated in a Spider-Man: Into the Spider-Verse comic-book 3D art style. Inside an empty, dramatic stylized concert arena: heavy hand-inked steel overhead lighting truss, glowing neon cobalt-blue (#2563EB), electric cyan (#38BDF8), and warm amber (#DE8435) spotlights cutting through graphic Ben-Day halftone light beams, stacked cel-shaded speaker towers on the far left and far right edges. Leave the upper-center and center stage completely open and unobstructed for a live VTuber DJ and glowing NYE 2027 countdown overlay. ZERO people, ZERO human crowd, ZERO audience silhouettes, ZERO text or logos. Bold hand-inked contours with variable stroke weight, graphic shadow blocks, Ben-Day halftone dot screens in lighting gradients, subtle off-register RGB chromatic aberration split on neon lights, subtle matte comic print paper grain. No photorealism, no airbrushed smooth gradients, no muddy blur.
```

### 25. `venues/midnight_rooftop.jpg`
- **Attach:** `refs/venue_midnight_rooftop.jpg`
- **Aspect Ratio:** `16:9`
```text
Wide 16:9 cinematic New Year's Eve rooftop stage backdrop matching the composition and open center layout of the attached reference, recreated in a Spider-Man: Into the Spider-Verse comic-book 3D art style. High-altitude rooftop DJ stage overlooking a stylized New York / Toronto midnight skyline with hand-inked skyscrapers, glowing amber (#DE8435) and cyan (#38BDF8) window clusters, overhead truss with warm festoon string lights and spotlights, stacked cel-shaded speaker cabinets on the far left and far right edges, deep midnight blue sky with comic halftone stars. Leave the upper-center sky and center stage completely open and unobstructed for a live VTuber DJ and glowing NYE 2027 countdown overlay. ZERO people, ZERO human crowd, ZERO audience silhouettes, ZERO text or logos. Bold hand-inked contours with variable stroke weight, graphic shadow blocks, Ben-Day halftone dot screens, subtle off-register RGB chromatic aberration split on neon rims, subtle matte comic print paper grain. No photorealism, no airbrushed smooth gradients, no muddy blur.
```

---

## Delivery Checklist Before Returning the ZIP
- [ ] All single sprites are **1:1**, centered waist-up with generous empty top margin, on flat solid `#00FF00` green (zero floor shadows, zero drawn turntables/UI/text).
- [ ] Batch 1 face states (`idle_blink`, `talk_mid`, `talk_open`, `talk_smile_open`) are **pixel-locked** to `idle_groove_1.png`.
- [ ] All 4 Batch 2 sprite sheets (`4×1`, `3×2`, `3×2`, `4×2`) have **uniform cell spacing, ZERO grid lines/borders/numbers**, consistent head/hair scale, and flat `#00FF00` background.
- [ ] Batch 2 & 3 orientation checks match `references/dj_choreography_and_sprite_loops.md` (Cycle B `F3` crown tilted viewer's left / anatomical right; `F6` head dipped down anatomical right / viewer's left; Cycle C `F6` left hand presses left headphone cup; `react_side_gesture` right hand inward up-right toward chin / viewer's right).
- [ ] Both `venues/*.jpg` plates are **16:9** with **ZERO human crowd** and open upper-center countdown space.
- [ ] Filenames match `pack.json` verbatim.
