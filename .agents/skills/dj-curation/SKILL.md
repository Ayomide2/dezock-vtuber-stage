---
name: dj-curation
description: >-
  Guides playlist curation, Epidemic Sound and Twitch DJ Music Catalog compliance,
  BPM/harmonic phrasing, EQ/headroom mixing craft, 4-stage set arcs, and Team Blue
  host banter for the Dezock 3D VTuber Stage. Use this skill when selecting tracks,
  editing `public/tracks/playlist.json`, planning live set transitions, or writing
  DJ/NYE banter scripts.
---

# DJ Curation Skill (`dj-curation`)

## Overview
Defines compliance rules, open-format mixing craft, and energy-arc curation for `dezo.ck` (Team Blue Girl & Kyle/Jen) on the Dezock 3D VTuber Stage.

## Core Compliance Rules
1. **Twitch DJ Program / Epidemic Sound Clearance**: Only program tracks cleared via **Epidemic Sound** (VOD/clip-safe) or the official **Twitch DJ Music Catalog** (live stream only; mute/separate VOD track).
2. **Anti-Single-Artist Rule**: No single artist may exceed 30 minutes of airtime in any 2-hour window.
3. **Anti-Full-Album Rule**: Never play full contiguous albums from one artist without open-format mixing, spacing, or guest curation.
4. **Headroom Safety**: Keep master output below `-1 dBFS` peak (never redline; reference benchmark: `-3.81 dBFS` peak, zero clipped samples across a 54-minute set).

## Workflow
1. Check `public/tracks/playlist.json` against the **4-stage no-shuffle arc**, `25–40` track cap, artist spacing, Camelot `±2` path, and `clearance` tags.
2. Pair genre bridges (R&B / Hip-Hop / Afrobeats ↔ Amapiano / Afro-House / Club) with **32-beat (8-bar) phrase swaps** and clean bass-cut EQ pockets for host banter or `5× POWER VOTE` shoutouts.
3. For full mixing fundamentals, playlist ratios, and the 4-stage blueprint, read [references/mixing_and_playlist_craft.md](./references/mixing_and_playlist_craft.md).

## Validation Checklist
- Every track in `playlist.json` has `clearance` (`epidemic` or `twitch_dj_catalog`), `bpm`, `phase`, and unique/spaced `artist` entries.
- Total playlist stays within `25–40` tracks (starter sets clearly labeled) with zero back-to-back ultra-long tracks (>6 min).
- No artist exceeds `30 min` cumulative per `2 h`, and no album runs contiguously.
- Valid JSON: run `node -e "JSON.parse(require('fs').readFileSync('public/tracks/playlist.json','utf8'))"` before committing.
