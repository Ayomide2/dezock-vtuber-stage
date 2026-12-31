---
description: Mandatory pre-work architecture routing rule for dezock-vtuber-stage
globs: ["**/*"]
alwaysApply: true
---

# Architecture & Standard Agent Routing Rule

> **MANDATORY FOR ALL AGENTS:**
> Any agent entering `dezock-vtuber-stage` MUST route through `AGENTS.md`, `STAGE_ARCHITECTURE.md`, and `STAGE_STRUCTURE_GRAPH.json` before modifying or proposing code changes.

## Pre-Work Checklist
1. Read `AGENTS.md` for repo boundaries, cross-repo contracts with `Ayomide2/1m1stories-web`, and stage invariants.
2. Consult `STAGE_ARCHITECTURE.md` for z-index layering, static porcelain mask rules, and smooth sub-beat choreography cadence.
3. Check `STAGE_STRUCTURE_GRAPH.json` before moving files, renaming sprites, or changing API payloads.
4. Keep `COLLAB_MILESTONES_CHECKLIST.md` updated for every completed milestone.

## Mandatory Pre-Merge Gate
```bash
npm run test:structure
npm run typecheck
npm run build
node --check bot/twitch-bot.mjs
```
