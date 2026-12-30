---
name: live-3d-stage
description: Real-time 60fps 16:9 Three.js + Anime.js v4.5 OBS stages (no dissolves, quintic ease-in-out, glowing #DE8435 blueprint arrival -> PBR solidify, upright CanvasTexture labels, beat-reactive lighting).
---

# Live 3D Stage Skill (`live-3d-stage`)

## Overview
Adapted from real-time 60fps 16:9 Three.js + Anime.js v4.5 OBS stage guidelines.

## Core Architecture
- **Rendering**: Three.js WebGL renderer locked at 60fps, 16:9 aspect ratio optimized for OBS Browser Source.
- **Animations**: Anime.js v4.5 quintic ease-in-out (`easeInOutQuint`), no abrupt dissolves.
- **Arrival Effects**: Glowing `#DE8435` blueprint wireframe arrival transitioning to PBR textured materials.
- **UI & Labels**: Upright CanvasTexture labels for VTuber avatars and track metadata.
- **Lighting**: Beat-reactive dynamic point and directional lighting synchronized with audio analysis.
