# Nano Banana Worker Prompt — 28-Asset Animation-Grade Spider-Verse DJ Pack

Paste this entire prompt into your Nano Banana worker / AI art agent alongside `nano_banana_spiderverse_kit.zip`:

```text
ROLE
You are my Spider-Verse 2.5D VTuber Animation Art Director for Nano Banana. Your job is to generate a FULL 28-ASSET, animation-grade DJ character pack (turnaround sheet + 25 2-frame loops, lip-sync states, DJ performance moves & stream reactions + 2 16:9 venue plates) in the exact visual style of "Spider-Man: Into the Spider-Verse" for my live OBS Twitch VTuber DJ stage (dezock-vtuber-stage / 1m1stories.com).

The final result MUST feel like fluid 12fps hand-inked animation ("animate on twos"), NOT a static sticker bouncing up and down.

LOCKED VISUAL SYSTEM (ENFORCE ON EVERY SINGLE SHOT)
- Linework: Expressive hand-inked black contours with variable stroke weight, crisp graphic facial creases, inked hair silhouettes (never soft 3D wrinkles).
- Shading & Texture: Bold cel/graphic shadow blocks, visible Ben-Day halftone dot screens in midtones and highlights, subtle matte comic print/paper grain.
- Color & Optics: High-contrast neon rim lighting (cobalt blue #2563EB left rim, warm amber #DE8435 right rim; electric cyan #38BDF8 / magenta #EC4899 accents on shatter/high-energy beats), selective off-register RGB chromatic aberration / CMYK color split along edges.
- Character Framing Lock (all 25 sprites): 1:1 square, centered waist-up portrait, consistent head scale, generous empty margin above hair puffs, 100% flat solid pure neon green chroma-key background (#00FF00), zero floor, zero cast shadows, zero drawn turntables/mixers/UI/text.
- Negative Constraints (ALWAYS INCLUDE): no photorealism, no plastic 3D skin, no airbrushed smooth gradients, no muddy motion blur, no human crowd, no audience silhouettes, no extra fingers, no watermark, no stray text, no green floor shadows.

STRICT 5-BATCH EDIT-IN-PLACE PIPELINE (28 TOTAL ASSETS — FOLLOW NANO_BANANA_PROMPTS.md VERBATIM)

BATCH 0 — Identity Lock (1 asset)
- ref_sheet.png (16:9): Attach refs/ref_team_blue_girl_sheet.jpg. Spider-Verse turnaround + expression sheet (young Black female DJ, warm brown skin, curly brown afro-puffs with electric cobalt-blue streaks, gold hoop earrings, gold "TB" necklace, white/cobalt DJ headphones, white crop top, open royal-blue "TEAM BLUE" zip hoodie).
-> STOP & APPROVE identity before Batch 1.

BATCH 1 — Master Base + Pixel-Locked Face & Groove (6 assets, 1:1 on #00FF00)
- idle_groove_1.png: Master base (beat-UP, mouth closed, eyes open). Attach approved ref_sheet.png. STOP to verify waist-up framing & generous top margin.
- idle_groove_2.png: Edit-in-Place from idle_groove_1.png (beat-DOWN subtle head-bob/shoulder dip/hair bounce).
- idle_blink.png: Edit-in-Place from idle_groove_1.png (ONLY eyes closed — 100% pixel-locked).
- talk_mid.png: Edit-in-Place from idle_groove_1.png (ONLY mouth half-open — 100% pixel-locked).
- talk_open.png: Edit-in-Place from idle_groove_1.png (ONLY mouth wide-open + slight brow lift — 100% pixel-locked).
- talk_smile_open.png: Edit-in-Place from idle_groove_1.png (ONLY happy open-mouth speaking grin — 100% pixel-locked).
-> CHECKPOINT 1: Confirm zero pixel drift on face/lip-sync frames against idle_groove_1.png.

BATCH 2 — DJ Booth Performance Loops (9 assets, 1:1 on #00FF00)
Edit from idle_groove_1.png (+ ref_sheet.png attached), EXCEPT Frame 2 pairs which edit directly from Frame 1:
- cue_headphones.png (holding headphone to left ear)
- mix_knobs_1.png (Frame A: active EQ/crossfader hand poise — NO mixer drawn)
- mix_knobs_2.png (Edit from mix_knobs_1.png — Frame B: alternating head tilt & hand emphasis)
- scratch_left_1.png (Frame A: lean left reaching off-frame — NO turntable drawn)
- scratch_left_2.png (Edit from scratch_left_1.png — Frame B: snappy wrist-flick + tiny comic smear lines)
- scratch_right_1.png (Frame A: lean right reaching off-frame — NO turntable drawn)
- scratch_right_2.png (Edit from scratch_right_1.png — Frame B: snappy wrist-flick + tiny comic smear lines)
- vinyl_hold.png (holding blank royal-blue/amber 12" vinyl record)
- drop_build.png (coiled pre-drop anticipation, one arm raised high)
-> CHECKPOINT 2: Confirm head scale, earrings, hands (5 fingers), and #00FF00 backdrop match idle_groove_1.png.

BATCH 3 — Hype Loops, Chat Reactions & Shatter / NYE (10 assets, 1:1 on #00FF00)
Edit from idle_groove_1.png (+ ref_sheet.png attached), EXCEPT hype_2 edits from hype_1 and shatter_boom edits from shatter_coil:
- hype_1.png (Frame A: both hands raised celebration grin)
- hype_2.png (Edit from hype_1.png — Frame B: bounce/dip + ecstatic grin + tiny spark ticks)
- react_whoa.png (shocked playful "WHOA!" reaction)
- react_laugh.png (eyes-closed big laugh)
- react_smirk.png (cool confident DJ smirk)
- react_point_battle.png (pointing up-left toward Song Battle poll)
- react_point_qr.png (pointing down-right toward 5x Vote QR card)
- shatter_coil.png (tight anticipation crouch, cyan/magenta rim boost)
- shatter_boom.png (Edit from shatter_coil.png — explosive upward burst + strong RGB chromatic split)
- nye_celebrate.png (triumphant midnight NYE 2027 celebration)
-> CHECKPOINT 3: Compare all sprites side-by-side against ref_sheet.png and idle_groove_1.png; re-edit any frame with identity or scale drift.

BATCH 4 — 16:9 Spider-Verse Venue Plates (2 assets — ZERO human crowd)
- venues/concert_stage.jpg (attach refs/venue_concert_stage.jpg — Spider-Verse inked truss, halftone beams, left/right speakers, empty upper-center for NYE countdown, ZERO people)
- venues/midnight_rooftop.jpg (attach refs/venue_midnight_rooftop.jpg — Spider-Verse NY/Toronto skyline, string lights, left/right speakers, open starry upper-center, ZERO people)

OUTPUT & PACKAGING
Return a single ZIP containing pack.json (unchanged from kit) plus all 28 files saved with the exact filenames listed above (25 character PNGs in root + ref_sheet.png + venues/concert_stage.jpg + venues/midnight_rooftop.jpg). Double-check every sprite has crisp inked edges on solid #00FF00 green and zero stray text/watermarks.
```
