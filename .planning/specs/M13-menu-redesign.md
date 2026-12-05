# M13 — Menu redesign

**Status:** Approved
**Date:** 2026-07-15
**Concept:** [.planning/concepts/cityline.png](../concepts/cityline.png)

## Goal

Replace the plain DOM-overlay home screen with a polished, multi-part menu matching the cityline concept: full-bleed illustrated background, stone-textured logo treatment, map-select carousel card, chunky primary PLAY button, and secondary buttons (Zen, Locker, Stats, Daily) — with transitions and animations throughout.

## Decisions (locked)

| Decision | Choice |
|---|---|
| Background art | **Provided** — this milestone does not produce the background illustration. It ships as a static image asset (responsive crop/cover behavior is in scope). |
| Tech | Stay DOM/CSS for menus (current approach in `index.html` + `src/main.ts`), layered over the Pixi canvas. No Pixi-rendered UI. |
| Layout reference | cityline.png is the canonical layout: logo + tagline top, blob mascot center, map card, PLAY row (PLAY + ZEN), secondary row (LOCKER / STATS / DAILY). |
| Sub-screens | Locker, Stats, Daily, Results get the same visual language (panel style, button styles, typography) — but keep their existing structure/content. |

## Scope

- **Typography & logo:** stone/chunky logo treatment (image asset or styled text), tagline "YOU ARE DIRT. ROLL. COLLECT. GROW." styling, consistent heading/body type across all overlays.
- **Button system:** primary (green, textured, large), secondary (dark panel with icon), pressed/hover/disabled states. Replaces the current flat `.primary`/`.secondary` styles everywhere they appear.
- **Map select card:** single card with league-gate ring (the "1" progress ring in concept), map name + description, chevron/swipe to cycle maps. Replaces the current `#maps` list. Locked maps show their gating league.
- **Layout:** responsive — concept layout on desktop/landscape; a sensible stacked variant on narrow portrait phones. Blob mascot centered (can reuse in-game blob rendering or a static asset).
- **Transitions & animations:** menu ↔ game fade/scale transitions, sub-screen slide/fade in-out, button press feedback, idle motion (e.g. blob bob, subtle background parallax or cloud drift). All respect the existing screen-shake/flash accessibility toggles where flashy.
- **Settings & misc:** sound/shake toggles, iOS install hint, and pause overlay restyled to match.

## Out of scope

- Producing the background illustration (provided).
- New menu features (no new screens, no new settings).
- In-game HUD redesign — HUD stays as-is; only pre/post-match surfaces change.
- Per-map background variants for the menu (single background for now).

## Exit criteria

Home screen is a visual match for cityline.png at desktop and mobile sizes; every overlay (home, results, locker, stats, daily, pause) shares the new button/panel language; menu → match → results → menu flows with no unstyled flash; Lighthouse/PWA load budget still met (< 5 MB initial per PRD §4.1 — check the background asset size).

## Open questions (resolved 2026-07-15)

1. Logo: **SVG with additional CSS styling.** A simple SVG logo will be provided; the stone/texture treatment is applied in CSS on top.
2. Map card art: **ship with** the per-map silhouettes — graphics like these can be requested as needed.
3. Background portrait crop: **assume the provided asset crops friendly in CSS.** If it doesn't, add art-directed crop handling to scope later.
