# M14 — Level design overhaul

**Status:** Approved
**Date:** 2026-07-15

## Goal

Make each of the five maps feel like a distinct place: map-specific trash items, richer ground/prop art, and improved layouts — replacing the current shared programmer-art trash set and procedural grounds.

## Decisions (locked)

| Decision | Choice |
|---|---|
| Trash catalogs | Per-map trash sets defined in data (extend `MapSpec` with a trash catalog), not hardcoded in `trash.ts`. Maps can share common items but each has signature items per size class. |
| Art approach | Decide at kickoff: upgrade the baked programmer-art generators vs. CC0 sprite assets (PRD's original Kenney-style plan) vs. commissioned/generated sprites. Whichever is chosen, trash renders through the existing baked-texture path for perf. |
| Perf budget | Unchanged: 60fps with ~500 active objects on a 3-year-old phone (PRD §4.2). Texture atlas count and initial payload (< 5 MB) are the constraints on art richness. |
| Determinism | Layout generation stays seeded/deterministic (daily runs depend on it). |

## Scope

- **Per-map trash items:** each map gets themed items across all 6 size classes — e.g. Boardwalk: sunscreen bottles → beach umbrellas → lifeguard towers; Deep End: bottle caps → anchors → shipwrecks; Junk Orbit: bolts → satellites → rocket stages; Scrap City: coffee cups → newspaper boxes → delivery vans. Junkyard Park keeps the "classic" generic set, upgraded visually.
- **Map layout pass:** revisit each map's zones, density distribution, landmark placement, and large-object spawns so navigation is readable and each map has memorable areas (not uniform scatter).
- **Ground & prop graphics:** improve per-map ground rendering (currently procedural in `maps.ts`) and add non-collectable dressing/landmarks where cheap.
- **Zones as real places:** named zones get matching geography and dressing — "Duck Pond" is an actual pond, "Parking Lot" sits on an asphalt section, "Lifeguard Post" has a physical lifeguard post the player can't roll over, etc. Introduces solid (non-collectable, non-rollover) landmark props with collision.
- **Consumability readability:** a clear visual tell for whether an item is consumable at the player's current size (e.g. tint/outline/dim on too-big items, or highlight on eligible ones). Must read on mobile at speed and respect colorblind-safe rules.
- **Cleanup-reveal fix:** a map with no remaining trash reads as fully revealed. Currently a perfectly empty map looks spotty because areas where no trash spawned stay "unrevealed" — rework the reveal so cleared means clean everywhere. Revealed ground must still read well under the new art on every map.
- **Power-up graphics polish (potential):** redesign/polish the power-up pickup sprites (Magnet, Turbo, Trash Shield, Shrink Ray) to match the new art fidelity.
- **Hazard rework (potential):** revisit hazard visuals/behavior per map alongside the layout pass — scope per-hazard at kickoff; anything deep enough to change balance gets its own sim-test pass.
- **Bot/zone sanity:** zone definitions and the zone/trash invariant (`moveItem()` unassignment) keep working with new layouts; re-run sim-test bot balance after density changes — Compost league must stay easy.

## Out of scope

- New maps or brand-new hazard types (reworking existing hazards is in scope, per above).
- Gameplay/scoring changes (item point values stay tied to size class).
- Menu art (M13).
- Animated trash items (static sprites only, existing orbit-on-blob behavior unchanged).

## Exit criteria

Screenshot of each map is identifiable at a glance without the HUD; each map's trash list has zero visual overlap in signature items; 60fps holds with ~500 objects on a mid-range phone; daily seed produces identical layouts across runs; sim-test bot balance passes on all leagues.

## Open questions

1. Art source decision (generators vs. CC0 pack vs. generated) — drives everything else; decide first.
2. Do per-map items warrant per-map pickup sounds, or defer audio variety?
3. How much layout change is safe for existing players' map familiarity — full redesign vs. dressing pass per map?
