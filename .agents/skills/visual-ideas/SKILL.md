---
name: visual-ideas
description: Propose visual improvements for a game or an app and prove each one in the running project before a full build. Use when the user loads this skill without other text, or asks for ideas to improve the look of the project, its art, textures, sprites, effects, or overall visuals.
---

# Visual Ideas

Propose visual improvements for the project. Prove each chosen idea in the real, running project before the user approves a full build.

This skill is in beta. It records what worked in earlier sessions. It gives guidance and sets expectations, and it does not fix one path. If you suspect a better way to do a step, test it and tell the user what you found. Models, tools, and engines change, so a dated finding is true for its date only.

If the user loads this skill with no other text, start at step 1 and continue until step 4 asks for a choice.

## Where a finding goes

Sort each finding before you write it down.

- A fact or a practice of one project goes in that project's agent instructions, for example its `AGENTS.md`. Examples are its engine, its file names, how to capture the same frame twice, its art style, and its palettes. Create the file if the project has none.
- A finding that holds in any project goes in this skill. Examples are how an image model behaves, how to run a review, and the workflow.
- A preference of the user goes in your memory, if you have one.

Do not name a project's files or its engine in this skill. At the end of each session, update the right place.

## What the user decides

These rules come from the user. They are the firm part of this skill.

- A proof is a screenshot of the real project. A generated picture is a concept. Label each one, and never present a concept as a proof.
- The user judges every concept, every proof, and every implementation. Your own look at a result does not pass a gate that the user set. Stop at each review point and let the user see the result. A page is not required. The address of the running project is enough when the user wants to look for themselves.
- If the user says "if this turns out well, do X", treat that as a reminder to ask about X at the review. It is not permission to start X.
- On every question, the user can answer in their own words without one of your options. No answer removes work unless the user asked for that.
- If the plan that the user approved changes, ask first. Examples are another kind of asset, or a part of the idea that you want to drop.
- After the user approves a concept, every asset prompt aims at that concept. If the user asks for variations and no concept is approved, show different versions. If the user calls an approval tentative, show different versions too. If you cannot tell which one the user wants, ask.
- Keep an alternative asset in the repository only when the user says so. A high rating is not that request.
- Tell the user the expected cost of each paid step. A task or a subagent that you estimate under $1 can spend up to 10 times its estimate without a question. Do not set a total budget. The user states one at the start if there is one.
- Write for a reader who does not know the engine. Say in plain words what a change does and what it costs.
- Do not build beyond a proof until the user approves the full implementation.
- Build each proof on a local branch, and do not push it.
- Keep captures, concepts, and unapproved assets in a folder that git ignores. Move an asset into the shipped files only after the user approves the implementation.

## Workflow

These steps worked for the ground art of a 2D game. Change them when the request or the project needs something else.

1. Read the project's agent instructions and the code that draws the visuals. Look for earlier art direction.
2. Capture the current look at desktop and phone size, and note how you made each capture. A before and an after must show the same moment, so the user sees only the change. If the project has a way to draw the same frame twice, use it. If it has none, build one first or propose it to the user, and record it in the project's agent instructions. A seeded address that plays to a fixed moment and then holds still worked well in a game.
3. Draft ideas. An open request gets 4 or 5 ideas. A narrow request gets fewer. For each idea, name what the engine draws it with. Drop an idea that the engine cannot draw.
4. Present the ideas as cards. Each card gives the idea and the problem that it fixes, whether it needs generated assets and their expected cost, a concept offer, and a proof offer that names where the user will see it. Let the user choose how many models and how many variations to try. Put the exact prompt in a collapsed section.
5. Generate the concepts that the user picked, and let the user choose a direction. You judge whether the project can draw a concept. Tell the user in plain words what the proof leaves out of the chosen concept.
6. After each round of images, update [references/image-prompting.md](references/image-prompting.md) with what the models did, and the project's agent instructions with what the user said about the look.
7. Build the proof on its branch. Aim each asset at the approved concept, and look at each asset yourself before the project loads it. Give the proof a switch for each candidate asset and for no asset, so you and the user can compare them in the real project. Keep everything else in the frame the same as in the before capture. Capture again in the same way, and commit on the branch.
8. Show the user the before and the after, and every generated image that the proof uses. Say which layer or part each visible thing comes from when that helps. Then ask what comes next.
9. After the user approves the look, build the implementation, so the art ships with the project. Then let the user see the implementation before any other work depends on it.

Measure performance only when a change gives a reason to expect a serious cost. Use the project's own way to measure, compare before and after on one machine, and report the numbers in plain words.

## Capture notes

These notes are about the tools, not about one project. They were true in December 2026.

- Make sure that the dev server answers before each round of captures. A server from an earlier hour can be gone, and the capture tool then returns no path and no clear error.
- Make sure that each capture returned a path, then move the file to its final name.
- Open another address of the same server between two captures to force a fresh load. The browser panel refuses `about:blank`.
- An edit by another agent reloads the page. Capture again if a frame looks wrong.
- Choose a frame that shows every kind of surface that the change touches. A tuning pass on a frame that shows only one surface misses the rest.
- An image edit endpoint needs the screenshot at a public address, so the upload sends a picture of the project off the machine.
- A fal tool reply was JSON followed by a line of text, so `JSON.parse` on the whole reply failed. Cut the reply at its last closing brace first. If you lose the job handles, find the jobs in the request history. Do not submit them again.
- The fal upload reply named no step to confirm the upload. A GET request on the public address of the file confirms it.

## Review pages

[assets/review-page.html](assets/review-page.html) is one page for a concept choice, a proof review, and a rating round. [references/review-pages.md](references/review-pages.md) names its parts and tells you how to fill it. The page is made to be changed. If the user asks for a better review, change the template, raise its version, and note the change in the reference.

## Scripts

The scripts were written for the sprite sheets and the ground textures of a 2D game. Change them or add new ones when an asset needs something else. Run each one with `uv run -q --no-project --with pillow python -I <script>`. `make_tile.py` also needs `--with numpy`.

- `scripts/slice_decals.py` cuts a generated sprite sheet into frames, removes a flat background color, and names the frames.
- `scripts/make_tile.py` prints how well a texture repeats, blends the seam away, and writes a tile for a multiply blend.
- `scripts/grid.py` joins pictures into one contact sheet, so you can look at several at once.
