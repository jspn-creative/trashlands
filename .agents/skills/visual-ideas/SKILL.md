---
name: visual-ideas
description: Propose visual improvements for Trashlands and prove each one in the running Pixi game before a full build. Use when the user loads this skill without other text, or asks for ideas to improve the look of the game, its art, textures, sprites, effects, or overall visuals.
---

# Visual Ideas

Propose visual improvements for Trashlands, then prove each chosen idea in the real engine before the user approves a full build. Trashlands uses Pixi.js v8 with a top-down camera. Every visual today is procedural `Graphics`, and the game loads no textures.

If the user loads this skill with no other text, start at step 1 and continue without questions until step 4 asks for a choice.

## Rules

- A proof is a screenshot of the actual game running in Pixi. Never present a generated image as proof of what the game will look like.
- You can generate images for ideation and for raw assets (textures, sprites, backgrounds). Label each ideation image as a concept, not a proof.
- Write every image prompt with [references/image-prompting.md](references/image-prompting.md). Update that file after each round, as step 6 describes.
- The step 4 cards give the endpoint and the estimated cost of every fal call. A pick approves that spend up to the estimate. Ask again only before a call that passes the estimate or the total budget. The total budget is $5 unless the user raises it.
- Before you load a generated proof asset into the game, make sure yourself that it follows [references/image-prompting.md](references/image-prompting.md). If an asset fails, regenerate it one time at most, within the estimate.
- Build each proof on a local branch, one branch per idea, and never push that branch. Unapproved render code then stays out of `main` and out of the remote, and an approved proof becomes the start of the full build. The capture URL and the bench readout live on `main`, because the before captures need them too. Limit each proof to 1 or 2 maps.
- Do not implement anything beyond the proofs until the user approves the full implementation.
- Keep screenshots, concepts, and assets for proofs in `.visuals/`, which git ignores. Move an asset into `public/` only when the user approves the full implementation.

## Workflow

1. Read `src/game`, starting with `maps.ts`, `trash.ts`, `blob.ts`, `hazards.ts`, and `game.ts`. Look at `.planning/concepts` for earlier art direction.
2. Start the dev server with `npm run dev`. Capture the main maps with the browser panel at desktop and mobile sizes. Open each map through the dev capture URL `/?map=<id>&seed=<n>&t=<seconds>`, for example `/?map=junkyard&seed=7&t=45`, where `<id>` is a map `id` from `maps.ts`. The URL skips the menus and plays `t` seconds of a seeded match, with a bot steering the player. The game then holds still, so one URL always draws the same frame. Wait for `html[data-capture="ready"]` before each capture. Move the captures into `.visuals/before/` and note each URL.
3. Draft 4 or 5 ideas. For each idea, list the Pixi v8 features that it uses, for example `TilingSprite`, `Sprite` atlases, filters from `pixi-filters`, blend modes, `Mesh`, or `ParticleContainer`. Discard any idea that needs a feature Pixi v8 does not have, or a frame cost that a phone cannot carry.
4. Present the ideas as cards with the render tool and `awaitAnswer`. Each card gives:
   - the idea and the visual problem that it fixes,
   - the Pixi features from step 3,
   - whether it needs generated assets, with the fal endpoint and the estimated cost,
   - an optional concept image offer, with the exact image prompt that you will use, the endpoint, and the estimated cost,
   - a concrete proof offer, for example "I can show you the ground textures on Junkyard Park and Boardwalk Dump."

   Let the user pick concepts, proofs, or both. A pick approves the fal spend on that card.
5. For each concept that the user picks, generate the image with the prompt from the card. Ask the user whether the image looks implementable in Pixi, and note the parts that do not.
6. Update [references/image-prompting.md](references/image-prompting.md) after each concept or asset. Record the fal endpoint, the image size, what the model produced that Pixi cannot draw or use, the prompt change that fixed it, and any user feedback on implementability. Use the updated guidance for every later prompt.
7. For each proof that the user picks, create its branch from `main`. Generate or draw the assets. Make sure that each generated image passes the asset rule above, then load the assets into the game. Capture the result with the same URLs and sizes as step 2, and save it in `.visuals/after/`. Commit the proof on its branch.
8. Show the before and after screenshots side by side, together with every generated image that the proof uses. Then measure the frame cost. Add `&bench=600` to the capture URL of the busiest map. The page plays 600 more frames back to back, then shows the average and worst time for one frame in `#bench`. Take 3 readings on `main` and 3 on the proof branch, at the same panel size. Report the lowest average of each. Present the numbers as before versus after on this machine, not as a phone frame rate. Ask whether to approve the full implementation.
