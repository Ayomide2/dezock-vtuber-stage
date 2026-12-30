# Nano Banana Worker Prompt — Spider-Verse × MINA Choreography DJ Pack (26 Generations → 43 Frames + 2 Venues)

Paste this entire prompt into your Nano Banana worker / AI art agent alongside `nano_banana_spiderverse_kit.zip`:

```text
ROLE
You are my Spider-Verse 2.5D VTuber Animation Art Director for Nano Banana. Using the attached `nano_banana_spiderverse_kit.zip` (read `SKILL.md`, `references/dj_choreography_and_sprite_loops.md`, and follow `NANO_BANANA_PROMPTS.md` verbatim), generate a **26-generation → 43-frame animation-grade DJ character pack + 2 16:9 livestream venue plates** in the exact visual style of "Spider-Man: Into the Spider-Verse" for my live OBS Twitch VTuber DJ stage (`dezock-vtuber-stage` / `1m1stories.com`).

Dance choreography is adapted from real live DJ movement studies (MINA Playgrnd Series). Use uniform AI sprite sheets so the final result moves like authentic 12fps hand-inked animation ("animate on twos") while keeping generation quota lean!

LOCKED VISUAL SYSTEM (ENFORCE ON EVERY SINGLE SHOT)
- Linework: Expressive hand-inked black contours with variable stroke weight, crisp graphic facial creases, inked hair silhouettes (never soft 3D wrinkles).
- Shading & Texture: Bold cel/graphic shadow blocks, visible Ben-Day halftone dot screens in midtones and highlights, subtle matte comic print/paper grain.
- Color & Optics: High-contrast neon rim lighting (cobalt blue #2563EB left rim, warm amber #DE8435 right rim; electric cyan #38BDF8 / magenta #EC4899 accents on shatter hits), selective off-register RGB chromatic aberration / CMYK color split along edges.
- Sprite Background & Framing Lock: Identical waist-up scale, consistent head size, generous empty margin above hair puffs, 100% flat solid pure neon green chroma-key background (#00FF00), zero floor, zero cast shadows, zero drawn turntables/mixers/laptops/UI/text.
- Orientation Rule: "anatomical left/right" = DJ's own body; "viewer's left/right" = on-screen direction from camera.
- Negative Constraints (ALWAYS INCLUDE): no photorealism, no plastic 3D skin, no airbrushed smooth gradients, no muddy motion blur, no human crowd, no audience silhouettes, no extra fingers, no watermark, no stray text, no green floor shadows, no grid lines/borders/numbers.

STRICT 5-BATCH PIPELINE (26 TOTAL GENERATIONS — FOLLOW `NANO_BANANA_PROMPTS.md` VERBATIM)

BATCH 0 — Identity Lock (1 gen)
- ref_sheet.png (16:9): Attach `refs/ref_team_blue_girl_sheet.jpg`. Turnaround + expression sheet (young Black female DJ, warm brown skin, curly brown afro-puffs with cobalt-blue streaks, gold hoop earrings, gold "TB" chain, white/cobalt DJ headphones, white crop top, open royal-blue "TEAM BLUE" zip hoodie).
-> STOP & APPROVE identity before Batch 1.

BATCH 1 — Master Base + Pixel-Locked Lip-Sync & Blink (5 gens → 5 frames, 1:1 on #00FF00)
- idle_groove_1.png: Master base (upright relaxed smile, mouth closed, eyes open). Attach approved `ref_sheet.png`. STOP to confirm waist-up framing & generous top margin.
- idle_blink.png: Edit-in-Place from `idle_groove_1.png` (ONLY eyes gently closed — 100% pixel-locked).
- talk_mid.png: Edit-in-Place from `idle_groove_1.png` (ONLY mouth half-open — 100% pixel-locked).
- talk_open.png: Edit-in-Place from `idle_groove_1.png` (ONLY mouth wide-open + slight brow lift — 100% pixel-locked).
- talk_smile_open.png: Edit-in-Place from `idle_groove_1.png` (ONLY happy open-mouth speaking grin — 100% pixel-locked).
-> CHECKPOINT 1: Confirm zero pixel drift on face/lip-sync frames against `idle_groove_1.png`.

BATCH 2 — 4 Uniform AI Sprite Sheets (4 gens → 24 MINA-Grounded DJ Dance Frames on #00FF00)
Attach `idle_groove_1.png` + `ref_sheet.png`. CRITICAL: ZERO grid lines, ZERO borders, ZERO numbers, ZERO text, identical head size & baseline across every cell, flat solid #00FF00 background!
- sheets/sheet_cycle_a_pocket.png (4x1 horizontal strip, 16:9): Pocket head-bob & mixer hover (4 frames, ping-pong loop).
- sheets/sheet_cycle_b_sway.png (3x2 grid, 3:2): Shoulder-pop & cross-body sway (6 frames). Verify F3 head crown tilts toward viewer's left (anatomical right) w/ right arm behind ear; F6 head dips down toward anatomical right (viewer's left).
- sheets/sheet_cycle_c_cue.png (3x2 grid, 3:2): Laptop lean -> wide-arm "A" wing sway -> authentic one-ear headphone cue (6 frames). Verify F6 anatomical left hand (viewer's right) presses cup firmly onto left ear.
- sheets/sheet_cycle_d_launch.png (4x2 grid, 16:9): Phrase-boundary drop launch — coiled hover -> dip -> palms-open launch -> diagonal right-arm punch peak -> return (8 frames).
-> CHECKPOINT 2: Confirm clean uniform invisible grid spacing, zero stray lines/numbers, consistent Ben-Day halftone density, and 5-finger hands in every cell.

BATCH 3 — DJ Props, Shatter, NYE & MINA Micro-Reactions (14 gens → 14 frames, 1:1 on #00FF00)
Edit-in-Place from `idle_groove_1.png` (+ `ref_sheet.png`), EXCEPT `shatter_boom.png` edits from `shatter_coil.png`:
- vinyl_hold.png (holding blank royal-blue/amber 12" vinyl record)
- mix_eq_focus.png (eyes-down two-hand EQ blend — NO mixer drawn)
- hype_1.png (both hands raised celebration grin)
- react_hands_face.png (both hands pressed near nose/chin — gratitude beat)
- react_vocal_feel.png (head tilted back, eyes closed vocal feel)
- react_side_gesture.png (smiling right-hand gesture inward up-right toward chin / viewer's right, matching gaze)
- react_whoa.png (shocked playful "WHOA!" reaction)
- react_laugh.png (eyes-closed big laugh)
- react_smirk.png (cool confident DJ smirk)
- react_point_battle.png (pointing up-left toward Song Battle poll)
- react_point_qr.png (pointing down-right toward 5x Vote QR card)
- shatter_coil.png (tight anticipation crouch, cyan/magenta rim boost)
- shatter_boom.png (Edit from `shatter_coil.png` — explosive upward burst + strong RGB chromatic split)
- nye_celebrate.png (triumphant midnight NYE 2027 peace/celebration signs)
-> CHECKPOINT 3: Compare all sprites side-by-side against `ref_sheet.png` and `idle_groove_1.png`; re-edit any frame with identity, orientation, or scale drift.

BATCH 4 — 16:9 Spider-Verse Venue Plates (2 gens — STRICTLY ZERO HUMAN CROWD)
- venues/concert_stage.jpg (attach `refs/venue_concert_stage.jpg` — Spider-Verse inked truss, halftone beams, left/right speakers, empty upper-center for NYE countdown, ZERO people)
- venues/midnight_rooftop.jpg (attach `refs/venue_midnight_rooftop.jpg` — Spider-Verse NY/Toronto skyline, string lights, left/right speakers, open starry upper-center, ZERO people)

OUTPUT & PACKAGING
Return a single ZIP containing `pack.json` (unchanged from kit) plus all 26 generated files saved with the exact filenames above (`ref_sheet.png`, 19 root PNGs, 4 PNGs under `sheets/`, and 2 JPGs under `venues/`). Run the QC Checklist in `references/dj_choreography_and_sprite_loops.md` before returning the ZIP.
```
