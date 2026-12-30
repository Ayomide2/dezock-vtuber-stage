# DJ Choreography & Frame-by-Frame 2D Sprite Loops

Reference guide for `spiderverse-style`, translating real live DJ movement studies (MINA *Playgrnd Series* `54:04` R&B × Hip-Hop × Afrobeats set) into reusable **4–8 frame 2D dance and DJ loops** built with static-image consistency tools—no bone rigging or warping AI video generators required.

> **Strict Venue Rule — Zero Human Crowd:** MINA's real boiler-room footage has a packed crowd behind her. Borrow **ONLY** her front-camera waist-up DJ blocking, gaze alternation, hand patterns, and groove cycles. Our 16:9 Spider-Verse livestream venues must remain strictly **ZERO people, ZERO human crowd, ZERO audience silhouettes**.

*(Orientation convention: "anatomical left/right" = DJ's own body; "viewer's left/right" = on-screen direction from camera.)*

---

## 1. Static-Image Consistency Pipeline (No AI Video)
1. **Identity Lock (IP-Adapter + Reference Sheet)**:
   - Lock `dezo.ck` identity (warm brown skin, curly brown afro-puffs with electric cobalt-blue streaks, gold hoop earrings, gold `"TB"` chain necklace, white/cobalt DJ headphones, white crop top, open royal-blue `"TEAM BLUE"` zip hoodie) using **IP-Adapter (`weight 0.75–0.85`) + `ref_sheet.png`** (in ComfyUI / Automatic1111) or **Nano Banana Edit-in-Place** anchored to `idle_groove_1.png`.
2. **Drive Poses with OpenPose / DWPose Skeletons**:
   - Sketch or extract upper-body stick-figure pose guides (via PoseMy.Art or pose extraction from reference frames) for each beat of a loop.
   - Feed into **ControlNet OpenPose (`weight 0.85–1.0`)** with a locked waist-up crop, **solid flat `#00FF00` pure green chroma-key background**, generous empty margin above her hair puffs, and zero cast floor shadows.
3. **AI Sprite Sheet Grid Workflow (Single-Pass Lock)**:
   - Alternatively, generate a uniform grid on one canvas using the character sheet as reference so ink stroke weight, Ben-Day halftone dot density, and head ratio stay locked across frames:
     - `4×1` horizontal strip for **4-frame loops**
     - `3×2` or `6×1` grid for **6-frame cycles**
     - `4×2` grid for **8-frame phrase-boundary launches**
   - Slice evenly into individual PNGs, remove `#00FF00` background cleanly, and assemble in Krita, Aseprite, CapCut (`0.1 s–0.2 s` per frame on beat), or directly inside `dezock-vtuber-stage`.

---

## 2. Loop Playback Math (On-Twos, Ping-Pong & Squash-and-Stretch)
- **Animate on Twos Cadence**: Hold drawings at **`12 fps`** (2 frames @ 24 fps) or quantize swaps to BPM subdivisions (`1 beat = 60 / BPM s`).
- **Ping-Pong Looping** (doubles smooth runtime with zero teleport snaps):
  - **4 unique frames** → `1 → 2 → 3 → 4 → 3 → 2` (6-step seamless sway)
  - **6 unique frames** → `1 → 2 → 3 → 4 → 5 → 6 → 5 → 4 → 3 → 2` (10-step pendulum)
- **Beat-Synced Volume-Preserving Squash-and-Stretch** (`scaleX × scaleY ≈ 1.0`, pivot at bottom-center waist edge):
  - **On-beat compression** (beats 1 & 3 / kick): `scaleY = 0.95`, `scaleX = 1.04`, `yOffset = +4px`
  - **Upbeat rebound** (beats 2 & 4 / snare): `scaleY = 1.03`, `scaleX = 0.98`, `yOffset = -3px`
  - **Off-beat pocket tilt**: `rotateZ = ±2°` to `±4°` alternating with shoulder dip
  - **Phrase-drop impact accent** (1–2 frames): `scaleY = 1.07`, `scaleX = 0.94`, `yOffset = -8px` + brief RGB/CMYK edge split.

---

## 3. 4 Reusable MINA-Grounded DJ & Dance Cycles

### Cycle A — 4-Frame Pocket Head-Bob & Mixer Hover
- **Grid / Loop**: `4×1` sheet · ping-pong (`1→2→3→4→3→2` = 6 steps), 1–2 beats/step
- **Ref**: Burst 1 (`07:51.2–07:52.0`), Burst 2 (`21:24.4–21:24.8`)
  - `F1`: Neutral eyes-down hover, hands wide over decks, head slightly up.
  - `F2`: Mid-dip chin tucked, elbows flare subtly, hands drift inward over center EQ knobs.
  - `F3`: Low pocket dip (downbeat peak), shoulders rounded forward, wrists roll slightly left.
  - `F4`: Rebound lift, eyes glance up toward camera with relaxed half-smile, right hand stays anchored on fader.

### Cycle B — 6-Frame Shoulder-Pop & Cross-Body Sway
- **Grid / Loop**: `3×2` sheet · sequential or ping-pong
- **Ref**: Burst 2 (`21:22.0–21:24.0`)
  - `F1`: Upright groove leaning slightly toward viewer's right, relaxed shoulders, warm smile.
  - `F2`: Head tilts right (`viewer's left`), left shoulder drops slightly.
  - `F3`: **Head crown tilts toward viewer's left (anatomical right)**, right arm (`viewer's left`) sweeps behind head/ear (diagonal hero silhouette).
  - `F4`: Right arm releases outward-down, torso centers with bright upbeat rebound.
  - `F5`: Symmetric **double-elbow chest flare** (shoulder-pop hit across zipper/crop top).
  - `F6`: Asymmetric cross-body pocket (**head dipped down toward anatomical right / viewer's left**, right elbow out, left forearm angled across chest) → loops to `F1` or ping-pongs to `F5`.

### Cycle C — 6-Frame Wide-Arm Sway → One-Ear Headphone Cue
- **Grid / Loop**: `6×1` or `3×2` sheet · sequential before phrase transition
- **Ref**: Burst 3 (`50:37.0–50:40.6`)
  - `F1`: Forward lean toward viewer's left (laptop/deck check), shoulders angled low.
  - `F2`: Slight bob upward, eyes flick toward camera mid-lyric.
  - `F3`: Rising upright, arms begin widening away from torso.
  - `F4`: Full symmetric **wide-arm "A"-shape wing sway** across booth edge (peak stream connection), gaze viewer's right.
  - `F5`: Hold wings, head tracks back toward viewer's left while anatomical left elbow (`viewer's right`) lifts toward ear.
  - `F6`: **Authentic one-ear headphone cue lock**: anatomical left hand (`viewer's right`) presses headphone cup firmly against left ear (elbow flared cleanly out), right hand steady near laptop/deck.

### Cycle D — 8-Frame Phrase-Boundary Drop Launch
- **Grid / Loop**: `4×2` sheet · 8-beat / 2-bar transition sequence
- **Ref**: Burst 1 (`07:51.6–07:53.6`) + Overview (`39:26`)
  - `F1`: Low eyes-down coiled hover over mixer (bar 1 beat 1).
  - `F2`: Slight lift, eyes check camera/chat, slight smile.
  - `F3`: Upright center reset, hands drop briefly to decks (breath frame).
  - `F4`: Anticipation dip—torso drops, both elbows draw wide, mouth opens into vocal cue.
  - `F5`: Explosive launch—torso snaps up (`scaleY = 1.07`), both palms open chest-high (`39:26` energy).
  - `F6`: Peak hit—right arm (`viewer's left`) punches diagonally up-out, head back singing, left hand anchors deck.
  - `F7`: Peak sustain/follow-through—afro-puffs & hoodie drawstrings trail downward-out, smile hold.
  - `F8`: Smooth deceleration sweep back toward mixer/fader level → chains into Cycle A or B.

---

## 4. Bonus Micro-Reaction One-Shots (from Overview)
- `hands_to_face` (`19:09`): Both hands pressed together at nose/face (gratitude / overwhelmed beat).
- `vocal_feel_eyes_closed` (`23:39`): Head tilted back, eyes closed, deep lyric feel.
- `side_gesture_smile` (`37:10`): Smiling right-hand gesture (`viewer's left` arm) angled inward up-right toward chin / **viewer's right**, matching gaze.
- `two_hand_eq_focus` (`43:56`): Focused eyes-down two-hand EQ/mixer blend.

---

## 5. Choreography & Sprite QC Checklist
- [ ] **Identity & Scale Lock**: Head size, afro-puff silhouette, `"TB"` necklace, earrings, and `"TEAM BLUE"` hoodie stay identical across every grid cell (zero drift vs. `ref_sheet.png`).
- [ ] **Spider-Verse Print Consistency**: Variable-weight black ink contours and Ben-Day halftone dot density match uniformly across all frames in a loop.
- [ ] **Anatomical & Contact Accuracy**: Clean 5-finger hands; Cycle C `F6` headphone cup makes crisp, believable contact with her left ear; Cycle B `F3`/`F6` tilt directions match the spec above.
- [ ] **Chroma-Key Cleanliness**: Flat solid `#00FF00` background with zero green floor shadows, zero drawn turntables/mixers/UI/text, and generous top margin above hair puffs.
- [ ] **Zero Human Crowd (Venues)**: Confirm venue backgrounds never inherit crowd silhouettes from the MINA boiler-room reference.
