# CLAUDE.md — Agent Routing Pointer for dezock-vtuber-stage

> **MANDATORY PRE-WORK ROUTING:**
> All AI coding assistants (including Claude) working in `dezock-vtuber-stage` must route through **[`AGENTS.md`](./AGENTS.md)** before proposing or applying code changes.

---

## 1. Primary Knowledge & Architecture Files

1. **[`AGENTS.md`](./AGENTS.md)** — Mandatory "Read Before Editing" guide, boundaries, cross-repo contracts, and quality gates.
2. **[`STAGE_ARCHITECTURE.md`](./STAGE_ARCHITECTURE.md)** — Human + LLM architectural blueprint, layer stacking, and motion invariants.
3. **[`STAGE_STRUCTURE_GRAPH.json`](./STAGE_STRUCTURE_GRAPH.json)** — Machine-readable dependency graph (routes, components, engines, sprite packs, contracts).
4. **[`COLLAB_MILESTONES_CHECKLIST.md`](./COLLAB_MILESTONES_CHECKLIST.md)** — Milestone tracker (`M1`–`M25`) and go-live runbook.

---

## 2. Core Verification Commands

```bash
npm run test:structure   # Asset, mask-rule, z-index, cadence & routing invariants
npm run typecheck        # tsc --noEmit
npm run build            # tsc --noEmit && vite build
node --check bot/twitch-bot.mjs
```
