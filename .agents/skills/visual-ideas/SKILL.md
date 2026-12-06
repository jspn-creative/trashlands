---
name: visual-ideas
description: Propose visual improvements for Trashlands and prove each one in the running game before a full build. Use when the user loads this skill without other text, or asks for ideas to improve the look of the game, its art, textures, sprites, effects, or overall visuals.
---

# Visual Ideas

Propose visual improvements for Trashlands. Prove each chosen idea in the real game before the user approves a full build.

This skill is in beta. It records what worked in earlier sessions. It gives guidance and sets expectations, and it does not fix one path. If you suspect a better way to do a step, test it and tell the user what you found. At the end of each session, update this file, the references, the scripts, and the review page with what you learned. Models, tools, and the game engine change, so a dated finding is true for its date only.

If the user loads this skill with no other text, start at step 1 and continue until step 4 asks for a choice.

## The game today

These facts were true in December 2026. Make sure that they still hold before you rely on them.

- The engine is Pixi.js v8 with a top-down camera. Most art is procedural `Graphics`. Trash is baked to textures and drawn as sprites.
- Junkyard Park has generated ground art. `src/game/decals.ts` scatters small sprites from a sheet. `src/game/groundTexture.ts` repeats a grain texture. `buildJunkyard` in `src/game/maps.ts` draws feathered ground patches. Approved art ships in `public/ground/<map id>/`.
- In dev, art that the user did not approve yet loads from `.visuals/assets/`, which git ignores. `src/game/groundArt.ts` holds that rule.
- The dev capture URL `/?map=<id>&seed=<n>&t=<seconds>` plays a seeded match with a bot as the player and then holds still, so one URL always draws the same frame. The page sets `html[data-capture="ready"]` when the frame is ready.
- `&decals=<name>` and `&grass=<name>` load another candidate, and the value `none` draws the map without that art. `&bench=<frames>` plays that many more frames and shows the time for one frame in `#bench`.

## What the user decides

These rules come from the user. They are the firm part of this skill.

- A proof is a screenshot of the real game. A generated picture is a concept. Label each one, and never present a concept as a proof.
- The user judges every concept, every proof, and every implementation. Your own look at a result does not pass a gate that the user set. Stop at each review point and let the user see the result. A page is not required. The address of the running game is enough when the user wants to look for themselves.
- If the user says "if this turns out well, do X", treat that as a reminder to ask about X at the review. It is not permission to start X.
- On every question, the user can answer in their own words without one of your options. No answer removes work unless the user asked for that.
- If the plan that the user approved changes, ask first. Examples are another kind of asset, or a part of the idea that you want to drop.
- After the user approves a concept, every asset prompt aims at that concept. If the user asks for variations and no concept is approved, show different versions. If the user calls an approval tentative, show different versions too. If you cannot tell which one the user wants, ask.
- Keep an alternative asset in the repository only when the user says so. A high rating is not that request.
- Tell the user the expected cost of each paid step. A task or a subagent that you estimate under $1 can spend up to 10 times its estimate without a question. Do not set a total budget. The user states one at the start if there is one.
- Write for a reader who does not know the engine. Say in plain words what a change does and what it costs.
- Do not build beyond a proof until the user approves the full implementation.
- Build each proof on a local branch, and do not push it.
- Keep captures, concepts, and unapproved assets in `.visuals/`. Move an asset into `public/` only after the user approves the implementation.

## Workflow

The steps below worked for the ground art of Junkyard Park. Change them when the request needs something else.

1. Read `src/game`, starting with `maps.ts`, `trash.ts`, `blob.ts`, `hazards.ts`, and `game.ts`. Look at `.planning/concepts` for earlier art direction.
2. Capture the maps in scope at desktop and mobile size through the dev capture URL. Use a dev server that already runs, or start one with `npm run dev`. Save the captures in `.visuals/before/` and note each URL. The capture notes below save time.
3. Draft ideas. An open request gets 4 or 5 ideas. A narrow request gets fewer. For each idea, name what the engine draws it with. Drop an idea that the engine cannot draw.
4. Present the ideas as cards with the render tool and `awaitAnswer`. Each card gives the idea and the problem that it fixes, whether it needs generated assets and their expected cost, a concept offer, and a proof offer that names the map. Let the user choose how many models and how many variations to try. Put the exact prompt in a collapsed section.
5. Generate the concepts that the user picked, and let the user choose a direction. You judge whether the game can draw a concept. Tell the user in plain words what the proof leaves out of the chosen concept.
6. After each round of images, update [references/image-prompting.md](references/image-prompting.md).
7. Build the proof on its branch. Aim each asset at the approved concept, and look at each asset yourself before the game loads it. Give the proof a URL switch for each candidate asset and for no asset, so you and the user can compare them in the real game. Keep the seeded match the same as before, so the before and after frames line up. Capture with the same URLs and sizes as in step 2, save in `.visuals/after/`, and commit on the branch.
8. Show the user the before and the after, and every generated image that the proof uses. Say which layer of the game each visible thing comes from when that helps. Then ask what comes next.
9. After the user approves the look, build the implementation. Move the approved art into `public/`, load it in the released game, and keep the dev path for art that is not approved. Then let the user see the implementation before any other work depends on it.

## Frame cost

Measure the frame cost only when a change gives a reason to expect a serious cost. Examples are a filter over the whole screen, thousands of new sprites, or a layer that redraws each frame. To measure, add `&bench=600` to the capture URL of the busiest map, and take 3 readings before and 3 after at the same panel size. Report the lowest average of each as milliseconds for one frame, next to the 16.7 ms that a frame has at 60 frames per second. The numbers compare before and after on one machine. They are not a phone frame rate.

## Capture notes

- Make sure that the dev server answers before each round of captures. A server from an earlier hour can be gone, and the capture tool then returns no path and no clear error.
- The port can differ from the default when another project uses it.
- The browser panel saves a capture in `.openchamber/screenshots/` with a time in its name. Make sure that each capture returned a path, then move the file to its final name.
- Open another address of the same server, for example `/favicon.svg`, between two captures to force a fresh load. The panel refuses `about:blank`.
- An edit by another agent reloads the page. Capture again if a frame looks wrong.
- An edit endpoint needs the screenshot at a public address, so the upload sends a picture of the game off the machine.
- Choose a capture frame that shows every kind of ground on the map. One seed and time can show only a part of a map, and a tuning pass then misses the rest.
- In December 2026, a fal tool reply was JSON followed by a line of text, so `JSON.parse` on the whole reply failed. Cut the reply at its last closing brace first. If you lose the job handles, find the jobs in the request history. Do not submit them again.
- In December 2026, the fal upload reply named no step to confirm the upload. A GET request on the public address of the file confirms it.

## Review pages

[assets/review-page.html](assets/review-page.html) is one page for a concept choice, a proof review, and a rating round. [references/review-pages.md](references/review-pages.md) names its parts and tells you how to fill it. The page is made to be changed. If the user asks for a better review, change the template, raise its version, and note the change in the reference.

## Scripts

Run each script with `uv run -q --no-project --with pillow python -I <script>`. `make_tile.py` also needs `--with numpy`. The system Python has no Pillow.

- `scripts/slice_decals.py` cuts a generated sprite sheet into frames, removes a flat background color, and names the frames.
- `scripts/make_tile.py` prints how well a texture repeats, blends the seam away, and writes a tile for a multiply blend.
- `scripts/grid.py` joins pictures into one contact sheet, so you can look at several at once.

The scripts fit the assets of December 2026. Change them or add new ones when an asset needs something else.
