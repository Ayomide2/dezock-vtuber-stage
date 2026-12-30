# Nano Banana — Spider-Verse 28-Asset Animation-Grade DJ Pack

Follow these **5 batches in exact order** inside Nano Banana. Every prompt locks in the *Into the Spider-Verse* visual system and uses **Edit-in-Place chaining** so facial lip-sync stays pixel-locked and every 2-frame action loop oscillates like real 12fps hand-inked animation.

**Asset Breakdown (28 Total Generations):**
- **Batch 0 (1):** `ref_sheet.png` — Master turnaround + expression sheet
- **Batch 1 (6):** `idle_groove_1/2`, `idle_blink`, `talk_mid`, `talk_open`, `talk_smile_open` — Base + pixel-locked face/groove
- **Batch 2 (9):** `cue_headphones`, `mix_knobs_1/2`, `scratch_left_1/2`, `scratch_right_1/2`, `vinyl_hold`, `drop_build` — DJ performance loops
- **Batch 3 (10):** `hype_1/2`, `react_whoa`, `react_laugh`, `react_smirk`, `react_point_battle`, `react_point_qr`, `shatter_coil`, `shatter_boom`, `nye_celebrate` — Hype loops, stream reactions, shatter & NYE
- **Batch 4 (2):** `venues/concert_stage.jpg`, `venues/midnight_rooftop.jpg` — 16:9 Spider-Verse stage plates (ZERO human crowd)

---

## Locked Style Block (Baked Into Every Prompt)
> Style: Spider-Man: Into the Spider-Verse comic-book 3D art style — expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones and highlights, subtle off-register RGB chromatic aberration split along high-contrast rim edges, subtle matte comic print grain, high-contrast cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light.
> Negative constraints: no photorealism, no plastic 3D skin, no airbrushed smooth gradients, no muddy motion blur, no human crowd, no audience silhouettes, no extra fingers, no watermark, no stray text, no green floor shadows.

---

## BATCH 0 — Identity Lock (1 Asset)

### 0. `ref_sheet.png`
- **Attach:** `refs/ref_team_blue_girl_sheet.jpg`
- **Aspect Ratio:** `16:9` (or `3:2`)
- **STOP after generating to approve character identity before Batch 1.**
```text
Create a clean character turnaround reference sheet of the exact character from the attached reference image, translated into a Spider-Man: Into the Spider-Verse comic-book 3D art style. Show three views side by side on a clean flat neutral dark-slate studio background: front view, 3/4 view, and expression close-ups (neutral relaxed smile, wide open-mouth hype grin, speaking mid-open, shocked "whoa", playful smirk, closed-eye laugh). Preserve exact identity and outfit: young Black female DJ with warm brown skin, big curly brown afro-puffs with electric cobalt-blue streaks, gold hoop earrings, gold "TB" chain necklace, white/cobalt DJ headphones resting around neck, white crop top under an open royal-blue zip hoodie with "TEAM BLUE" chest lettering and white drawstrings. Expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, subtle off-register RGB chromatic aberration split on neon rim edges, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no muddy blur, no extra fingers, no watermark.
```

---

## BATCH 1 — Base + Pixel-Locked Face & Groove (6 Assets)

### 1. `idle_groove_1.png` (Master Base — Beat UP)
- **Attach:** Approved `ref_sheet.png` (optionally `refs/team_blue_girl_idle.png` for waist-up crop reference)
- **Aspect Ratio:** `1:1`
- **STOP to verify framing:** Generous empty green margin above her hair puffs, centered waist-up, flat `#00FF00`.
```text
Centered waist-up portrait of the exact female DJ character from the attached reference sheet, facing slightly 3/4 forward on the beat-UP pose (upright relaxed shoulders, head level with confident gentle smile, mouth closed, eyes open looking at camera, hands relaxed down near waist out of frame, generous empty margin above her hair puffs). Isolated on a completely flat, solid pure neon green chroma-key background (#00FF00) with zero background objects, zero floor, zero cast shadows, and crisp clean inked silhouette edges. Spider-Man: Into the Spider-Verse comic-book 3D art style: expressive hand-inked black contours with variable stroke weight, bold graphic cel shadow blocks, visible Ben-Day halftone dot screens in midtones, high-contrast cobalt blue (#2563EB) left rim light and warm amber (#DE8435) right rim light, subtle RGB chromatic aberration edge split, subtle comic print grain. No photorealism, no plastic 3D skin, no airbrushed gradients, no extra fingers, no text, no watermark.
```

### 2. `idle_groove_2.png` (2-Frame Groove Loop — Beat DOWN)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep exact character identity, outfit, centered waist-up framing, Spider-Verse ink linework, halftone dots, cobalt blue and warm amber rim lights, and flat solid #00FF00 green background. Shift her subtly into the beat-DOWN groove frame of a 2-frame animation loop: head slightly nodded downward and tilted ~5 degrees, shoulders dropped slightly with a relaxed head-bob bounce, afro-puffs bouncing subtly outward, white drawstrings swinging slightly, mouth still closed with a warm rhythmic smile. Same camera distance, crisp inked edges, no floor, no shadows on green, no stray text.
```

### 3. `idle_blink.png` (Pixel-Locked Auto Blink)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her eyes so both eyelids are gently closed in a natural relaxed blink with crisp hand-inked curved eyelashes. Keep her mouth closed, eyebrows, head position, hair puffs, earrings, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

### 4. `talk_mid.png` (Pixel-Locked Lip-Sync — Mid-Open / Consonants / e / i)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her mouth to a natural half-open speaking shape (as if saying "eh" or "hey"), showing a clean hand-inked upper tooth edge inside a warm speaking mouth. Keep her eyes, eyebrows, head position, hair puffs, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

### 5. `talk_open.png` (Pixel-Locked Lip-Sync — Wide-Open / a / o / u)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her mouth to an expressive wide-open talking/announcing shape (as if saying "yo!" or "ah!") and slightly raise her eyebrows for vocal energy. Keep her head position, hair puffs, earrings, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

### 6. `talk_smile_open.png` (Pixel-Locked Lip-Sync — Happy Shoutout / Hype Talk)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: change ONLY her expression into a bright happy open-mouth speaking grin (smiling wide while talking, warm crinkled lower eyelids, slightly lifted cheeks). Keep her head position, hair puffs, earrings, headphones, hoodie, lighting, halftone dots, and solid flat #00FF00 green background 100% pixel-locked and identical.
```

---

## BATCH 2 — DJ Booth Performance Loops (9 Assets)
> **CHECKPOINT:** Keep waist-up scale, head size, and flat `#00FF00` background locked to `idle_groove_1.png`. Frame 2 of each loop edits **directly from its Frame 1**!

### 7. `cue_headphones.png` (One-Ear Cueing)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon blue/amber rim lights, and flat solid #00FF00 green background. Change her pose so she holds her white-and-blue DJ headphones over her left ear with her left hand tilted attentively to cue the next track, right shoulder angled slightly toward the viewer, focused confident DJ grin, eyes glancing playfully sideways. Clean silhouette edges, no background objects, no shadows on green, no extra fingers, no text.
```

### 8. `mix_knobs_1.png` (EQ / Crossfader Mixing — Frame A)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon blue/amber rim lights, and flat solid #00FF00 green background. Change her pose into an active DJ mixing stance leaning slightly forward: left hand raised at lower chest height twisting an invisible EQ knob, right hand poised slightly lower near waist level as if sliding a crossfader (do NOT draw a DJ table or mixer), focused groove smile, eyes looking slightly down-forward. Clean inked silhouette, no extra fingers, no background props, no shadows on green.
```

### 9. `mix_knobs_2.png` (EQ / Crossfader Mixing — Frame B)
- **Edit-in-Place from:** `mix_knobs_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact character, outfit, waist-up framing, Spider-Verse ink linework, halftone dots, neon rim lights, and solid flat #00FF00 green background identical to Frame 1. Create the alternate 2-frame animation beat: shift her head gently to the opposite tilt with a subtle downward bounce, swap her hand emphasis slightly (right hand lifted slightly higher twisting an invisible knob, left hand pulled slightly back), hair puffs swaying slightly to the beat. Crisp inked silhouette, no extra fingers, no mixer/table drawn, no shadows on green.
```

### 10. `scratch_left_1.png` (Left Deck Scratch — Frame A)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon blue/amber rim lights, and flat solid #00FF00 green background. Change her pose so she leans dynamically toward the viewer's left: one hand pressing her headphone cup to her ear, the other arm reaching down-left toward an off-frame turntable platter (do NOT draw a turntable), fierce playful DJ smirk, focused eyes looking left. Clean inked edges, no background props, no shadows on green, no extra fingers.
```

### 11. `scratch_left_2.png` (Left Deck Scratch — Frame B + Speed Lines)
- **Edit-in-Place from:** `scratch_left_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact character, outfit, waist-up framing, Spider-Verse ink linework, halftone dots, neon rim lights, and solid flat #00FF00 green background identical to Frame 1. Create the fast wrist-flick scratch Frame 2: nudge her torso and head sharply forward-left by a few degrees, flick her extended left forearm slightly back-and-forth in a snappy comic motion with 2–3 tiny crisp white/cobalt hand-inked motion smear lines near the cuff, slightly widened excited grin, hair puffs trailing with momentum. Clean silhouette edges, no turntable drawn, no extra fingers, no shadows on green.
```

### 12. `scratch_right_1.png` (Right Deck Scratch — Frame A)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon blue/amber rim lights, and flat solid #00FF00 green background. Change her pose so she leans dynamically toward the viewer's right: one hand pressing her headphone cup to her ear, the other arm reaching down-right toward an off-frame turntable platter (do NOT draw a turntable), confident DJ smirk, eyes glancing right. Clean inked edges, no background props, no shadows on green, no extra fingers.
```

### 13. `scratch_right_2.png` (Right Deck Scratch — Frame B + Speed Lines)
- **Edit-in-Place from:** `scratch_right_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact character, outfit, waist-up framing, Spider-Verse ink linework, halftone dots, neon rim lights, and solid flat #00FF00 green background identical to Frame 1. Create the fast wrist-flick scratch Frame 2: nudge her torso and head sharply forward-right by a few degrees, flick her extended right forearm slightly in a snappy comic motion with 2–3 tiny crisp white/amber hand-inked motion smear lines near the cuff, heightened grin, hair puffs trailing with momentum. Clean silhouette edges, no turntable drawn, no extra fingers, no shadows on green.
```

### 14. `vinyl_hold.png` (Holding Fresh Vinyl Record for Swap)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, neon blue/amber rim lights, and flat solid #00FF00 green background. Change her pose so she proudly holds up a stylized glossy black 12-inch vinyl record with a blank royal-blue and amber center label (NO text or logos on the record) angled beside her chest with both hands lightly gripping the outer edges, excited knowing smile looking directly at camera. Clean inked silhouette, no extra fingers, no shadows on green, no stray text.
```

### 15. `drop_build.png` (Build-Up Tension — One Hand High Anticipation)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, heightened cobalt blue (#2563EB) and warm amber (#DE8435) neon rim lights, and flat solid #00FF00 green background. Change her pose to an electric pre-drop anticipation pose: one arm raised high with open hype hand just inside the upper frame (do NOT clip fingers), the other hand resting on her headphones around her neck, shoulders coiled slightly upward, thrilled anticipating grin, crisp subtle RGB chromatic aberration edge split. Clean silhouette edges, no extra fingers, no shadows on green.
```

---

## BATCH 3 — Hype Loops, Chat Reactions & Shatter / NYE (10 Assets)

### 16. `hype_1.png` (Hype Celebration Loop — Hands High Frame A)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, bold cobalt blue and warm amber rim lights, and flat solid #00FF00 green background. Change her pose to peak hype celebration: both hands raised dynamically near shoulder/head height throwing open energetic hype gestures, huge joyful open-mouth grin, sparkling expressive eyes, shoulders lifted up, hair puffs popping slightly outward. Keep crisp inked silhouette edges, generous top margin, no extra fingers, no background props, no shadows on green.
```

### 17. `hype_2.png` (Hype Celebration Loop — Bounce Frame B)
- **Edit-in-Place from:** `hype_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact character, outfit, waist-up framing, Spider-Verse ink linework, halftone dots, neon rim lights, and solid flat #00FF00 green background identical to Frame 1. Create the alternate 2-frame hype bounce: head tipped slightly backward with an even bigger ecstatic laughing grin, shoulders dipped down slightly, hands shifted slightly wider/lower with snappy comic energy lines (tiny subtle white/amber spark ticks near cuffs only, NOT touching the green edge margin), hair puffs bouncing dynamically outward. Clean silhouette edges, no extra fingers, no shadows on green.
```

### 18. `react_whoa.png` (Shocked / Big Vote Upset Reaction)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, cobalt blue/amber rim lights, and flat solid #00FF00 green background. Change her pose and expression to a playful shocked "WHOA!" reaction: wide sparkling eyes, raised arched eyebrows, open rounded "O" mouth, both hands pulled up playfully near her cheeks/headphones, slight lean-back posture with crisp subtle RGB edge split. Clean silhouette edges, no extra fingers, no comic word bubbles, no text, no shadows on green.
```

### 19. `react_laugh.png` (Big Laugh / Chat Joke Reaction)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, cobalt blue/amber rim lights, and flat solid #00FF00 green background. Change her pose to an authentic joyful laugh: eyes happily squeezed shut in curved ink arcs, head tilted slightly back and sideways, wide beaming laughing mouth, one hand touching near her collarbone/chain and shoulders gently raised in laughter. Clean silhouette edges, no extra fingers, no text, no shadows on green.
```

### 20. `react_smirk.png` (Confident Track-Callout Smirk)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, cobalt blue/amber rim lights, and flat solid #00FF00 green background. Change her pose to a cool effortless DJ smirk: slight sideways head tilt, one eyebrow cocked playfully, confident crooked half-smile (mouth closed), one hand casually hooked near the collar of her royal-blue "TEAM BLUE" hoodie, direct charismatic eye contact. Clean silhouette edges, no extra fingers, no text, no shadows on green.
```

### 21. `react_point_battle.png` (Pointing Up-Left Toward Song Battle HUD)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, cobalt blue/amber rim lights, and flat solid #00FF00 green background. Change her pose so she enthusiastically points UP and toward the VIEWER'S LEFT (top-left screen corner where the Song Battle poll sits) with her right index finger, wide inviting open-mouth grin, eyebrows lifted encouraging chat to vote. Keep her pointing hand well inside the frame margin with anatomically accurate fingers. Clean silhouette edges, no UI/arrows drawn, no text, no shadows on green.
```

### 22. `react_point_qr.png` (Pointing Down-Right Toward 5× Vote QR Card)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, cobalt blue/amber rim lights, and flat solid #00FF00 green background. Change her pose so she leans subtly and points playfully DOWN and toward the VIEWER'S RIGHT (bottom-right screen corner where the 5x Vote Power QR card sits) with one index finger, charming knowing wink-smile looking toward the viewer. Keep her hand well inside the frame margin with accurate fingers. Clean silhouette edges, no UI/QR/arrows drawn, no text, no shadows on green.
```

### 23. `shatter_coil.png` (Scene-Shatter Anticipation Coil)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, bold graphic shadow blocks, Ben-Day halftone dots, intensified electric cyan (#38BDF8) and magenta (#EC4899) comic rim accents alongside cobalt blue and amber, and flat solid #00FF00 green background. Change her pose into a tight coiled anticipation crouch leaning slightly forward: shoulders hunched tightly, hands curled near chest ready to explode outward, intense hyped eyes, determined excited grin. Clean silhouette edges, no extra fingers, no shattered glass overlay, no shadows on green.
```

### 24. `shatter_boom.png` (Scene-Shatter Impact Payoff + Strong RGB Split)
- **Edit-in-Place from:** `shatter_coil.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact character, outfit, waist-up framing, Spider-Verse ink linework, Ben-Day halftone dots, and solid flat #00FF00 green background. Transform her coiled pose into the explosive impact-payoff snap: bursting upward and forward with arms flung dynamically wide near shoulder height, wild ecstatic shout grin, afro-puffs dramatically blown outward with energy, strong high-contrast cobalt blue, amber, cyan, and magenta rim lighting with pronounced off-register RGB chromatic aberration split along her inked outer contours. Keep silhouette crisp inside the margin, no extra fingers, no background glass/debris, no shadows on green.
```

### 25. `nye_celebrate.png` (Midnight NYE 2027 Celebration)
- **Edit-in-Place from:** `idle_groove_1.png` | **Ref:** `ref_sheet.png`
```text
Edit this image: keep the exact same character identity, outfit, waist-up scale, Spider-Verse ink linework, Ben-Day halftone shading, luminous celebratory warm gold/amber (#DE8435) and electric cobalt blue (#2563EB) rim highlights, subtle RGB chromatic aberration split, and flat solid #00FF00 green background. Change her pose to an unforgettable New Year's Eve midnight celebration: both arms raised high forming triumphant peace/celebration signs (accurate 5-finger hands well inside top margin), huge emotional joyful smile, head tilted up slightly with radiant warm rim glow on her cheeks, earrings, and headphones. Clean silhouette edges, no confetti clutter, no text, no shadows on green.
```

---

## BATCH 4 — 16:9 Spider-Verse Venue Plates (2 Assets — ZERO Human Crowd)

### 26. `venues/concert_stage.jpg`
- **Attach:** `refs/venue_concert_stage.jpg`
- **Aspect Ratio:** `16:9`
```text
Wide 16:9 cinematic stage backdrop matching the composition and open center layout of the attached reference, recreated in a Spider-Man: Into the Spider-Verse comic-book 3D art style. Inside an empty, dramatic stylized concert arena: heavy hand-inked steel overhead lighting truss, glowing neon cobalt-blue (#2563EB), electric cyan (#38BDF8), and warm amber (#DE8435) spotlights cutting through graphic Ben-Day halftone light beams, stacked cel-shaded speaker towers on the far left and far right edges. Leave the upper-center and center stage completely open and unobstructed for a live VTuber DJ and glowing NYE 2027 countdown overlay. ZERO people, ZERO human crowd, ZERO audience silhouettes, ZERO text or logos. Bold hand-inked contours with variable stroke weight, graphic shadow blocks, Ben-Day halftone dot screens in lighting gradients, subtle off-register RGB chromatic aberration split on neon lights, subtle matte comic print paper grain. No photorealism, no airbrushed smooth gradients, no muddy blur.
```

### 27. `venues/midnight_rooftop.jpg`
- **Attach:** `refs/venue_midnight_rooftop.jpg`
- **Aspect Ratio:** `16:9`
```text
Wide 16:9 cinematic New Year's Eve rooftop stage backdrop matching the composition and open center layout of the attached reference, recreated in a Spider-Man: Into the Spider-Verse comic-book 3D art style. High-altitude rooftop DJ stage overlooking a stylized New York / Toronto midnight skyline with hand-inked skyscrapers, glowing amber (#DE8435) and cyan (#38BDF8) window clusters, overhead truss with warm festoon string lights and spotlights, stacked cel-shaded speaker cabinets on the far left and far right edges, deep midnight blue sky with comic halftone stars. Leave the upper-center sky and center stage completely open and unobstructed for a live VTuber DJ and glowing NYE 2027 countdown overlay. ZERO people, ZERO human crowd, ZERO audience silhouettes, ZERO text or logos. Bold hand-inked contours with variable stroke weight, graphic shadow blocks, Ben-Day halftone dot screens, subtle off-register RGB chromatic aberration split on neon rims, subtle matte comic print paper grain. No photorealism, no airbrushed smooth gradients, no muddy blur.
```

---

## Delivery Checklist Before Returning the ZIP
- [ ] All 25 character sprites are **1:1**, centered waist-up with generous empty top margin, on flat solid `#00FF00` green (zero floor shadows, zero drawn turntables/UI/text).
- [ ] Batch 1 face states (`idle_blink`, `talk_mid`, `talk_open`, `talk_smile_open`) are **pixel-locked** to `idle_groove_1.png`.
- [ ] All 2-frame loops (`idle_groove_1/2`, `mix_knobs_1/2`, `scratch_left_1/2`, `scratch_right_1/2`, `hype_1/2`) and `shatter_coil → shatter_boom` show smooth matched motion with zero identity drift.
- [ ] Both `venues/*.jpg` plates are **16:9** with **zero human crowd** and an open upper-center countdown area.
- [ ] Filenames match `pack.json` verbatim.
