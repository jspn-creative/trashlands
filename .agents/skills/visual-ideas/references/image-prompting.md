# Image prompting

Use this guidance for every image that you generate for Trashlands. It serves two goals. A concept must look like something that the game can draw. An asset must load into the game and work there.

This guidance is in beta. It records what the models did on the dates in the Learnings section, and models change. Treat each finding as an expectation, not as a rule. If you suspect that a model does better now, test it, and update this file with the result. Update the Learnings section after each round.

## Shared rules

- Name the camera: straight top-down orthographic view, no perspective, no tilt, no horizon.
- Ask for flat lighting from above, with no cast shadows that change direction across the frame. The engine draws shadows as offset or blurred sprites, not as scene lighting.
- Name a limited palette and a clear outline style. The engine reproduces flat fills, gradients, and textures well, but not painterly detail at every scale.
- Ask for a readable silhouette at small size, because the camera zooms out as a blob grows.
- Exclude depth of field, lens blur, volumetric light, reflections, and photoreal materials. These need custom shaders or do not exist in the engine today.
- End a prompt for an object, a sprite sheet, or a scene concept with the style block below, word for word, and then the palette of the map. Images from separate calls then look like one game. Leave the style block out of a prompt for a surface texture, because the block describes objects and outlines. In December 2026, three models drew rows of small objects when a texture prompt had the block.

```text
Style: 2D top-down browser game. Straight overhead orthographic view, no perspective, no tilt, no horizon. Flat color fills. Every object has an outline in a darker shade of its own fill color, never black. Flat lighting from above, with one soft pale highlight toward the upper left of each object. Muted ground colors, brighter objects. Low detail that reads well at small size. No depth of field, no lens blur, no volumetric light, no reflections, no photoreal materials.
```

The block states what `trash.ts` and `blob.ts` draw on every map. The palettes come from `maps.ts`:

- `junkyard`: grass `#b5c078` and `#a9b56c`, dirt `#c2b284`, tufts `#8ba14f`, wall `#6b4c26`.
- `boardwalk`: grass `#aeba7d`, planks `#b08752`, sand `#e3d29b`, ocean `#4f93c4`, foam `#f4fbff`.
- `deepend`: water `#6592a0`, light bands `#8fc0c9`, deep pockets `#46707e`, kelp `#3f7a52`, coral `#d97a6a`.
- `junkorbit`: space `#0b0e1c`, nebula `#3a2a5c` and `#1f3a52`, debris `#4a5568`, stars `#dce8ff`, wall `#5fe0e8`.
- `scrapcity`: sidewalk `#8a8a86` and `#9c9c94`, asphalt `#4a4a48`, lane lines `#e8d24a`, grime `#2f2a24`.

## Scene concepts

- Ask for an in-game screenshot of a 2D browser game, not concept art, an illustration, or a poster.
- Pass a current screenshot from `.visuals/before/` as a reference, and ask the model to keep the layout, the HUD position, and the blob shapes.

## Textures

- Decide first where the detail comes from. If sprites carry the detail, for example grass tufts, ask for a texture that is only a quiet grain. If no sprites lie on the ground, the texture can carry more. The user did not want a texture with tufts under tuft sprites.
- Describe the surface, not objects on it. The wording that worked names one continuous surface, the kind of mark, each color as a hex value, and how the edges meet, and it lists what to leave out. The texture example below shows it.
- Ask for a seamless tile, and then look at the result 2 by 2. A seam shows as a line where the tile repeats. In December 2026, no endpoint returned a texture that repeats without a seam. `scripts/make_tile.py` prints a seam score for a texture and blends the seam away. Test again when a model changes, and record an endpoint that tiles without help.
- A texture for a multiply blend is near white with darker marks. `scripts/make_tile.py` also removes the texture's own color for that use.
- Keep a grass texture off ground that is not grass, for example dirt patches. The game draws such ground above the texture.

## Sprite sheets

- One sheet of small separate drawings is cheaper than one call for each sprite. The wording that worked gives the count of each kind, the fill color of each kind, "each one is a separate object, placed in a loose grid with wide empty gaps", and "no two objects touch or overlap".
- `scripts/slice_decals.py` cuts a sheet into frames. An object must be one connected shape, or the script cuts it into several frames.
- Something that stands up, for example a grass tuft, reads correctly in the top-down game when the picture shows it from the side. The game anchors it at its bottom center.

## Variation rounds

- If the user approved a concept, every prompt in the round has that concept as its target. Pass the concept as a reference image where the endpoint accepts one. The prompts differ in wording, order, or structure, and in the model. The spread then shows which wording each model follows best.
- If no concept is approved, or the user calls the approval tentative, the user wants to see different versions. Then the prompts can describe different looks.
- If you cannot tell which case holds, ask the user.
- Give each wording a short name and keep the exact prompt, so a rating can go back to its prompt. `.visuals/ratings/` holds the ratings of earlier rounds.

## What this user likes

These notes come from the user's ratings and comments. They are a starting point, not a limit on what you show.

- 2026-12-05: for a grass texture the user chose the faintest grain of nine and rated a texture with visible blade marks 2 of 5.
- 2026-12-05: the user chose a concept from `bytedance/seedream/v5.5/edit` over the same prompt on two other models, and rated Seedream textures highest on average.
- 2026-12-05: ground detail stays quieter than trash and blobs. Small sprites keep a distance from each other.

## Sprites

- Ask for one object, centered, with no shadow baked in. The game draws its own shadow, `#1c150d` at 16 to 20 percent opacity.
- Prefer an endpoint that outputs a transparent background, because removal of a colored background leaves a colored fringe. If no such endpoint is available, ask for a flat background color far from the colors of the object, remove it, and look at the edges.

## Example prompts

Each example is the part that you write for one image. `<style block>` stands for the full block above.

```text
A flat repeating surface pattern for a 2D game engine, used as a tiling ground texture under other sprites. The whole square is one continuous lawn surface seen from straight above: thousands of tiny flat grass blade marks in two close greens, #a9b56c marks on a #b5c078 base, with a few slightly darker #9eab63 marks. Uniform density everywhere. The left edge continues into the right edge, and the top edge continues into the bottom edge. Low contrast, flat colors, no outlines, no separate objects, no tufts, no stones, no flowers, no dirt, no shadows, no lighting, no gradient, no vignette, no border, no text.
```

```text
Single crushed soda can, game sprite, centered on a transparent background. Fill #5fa8dc, outline #2f6d9c, no cast shadow. Readable at 48 pixels. <style block>
```

```text
Edit the attached in-game screenshot. Keep the camera, the layout, the HUD, the trash items, and the round blob characters exactly. Keep the ground colors and the large shapes of the ground, and add on top: small grass blade clumps and tiny pebbles in uneven clusters, with empty lawn between them. Change nothing else. It must look like the same game, rendered by a 2D WebGL engine. <style block> Palette: grass #b5c078 and #a9b56c, dirt #c2b284, tufts #8ba14f, wall #6b4c26.
```

## Learnings

Record each finding as one line: the fal endpoint, the image size, the problem that the image showed, the prompt change that fixed it, and the date. A learning holds only for the model that produced it. Start the line with `Does not tile:` for an endpoint that returns a texture with a seam, and with `Tiles:` for one that does not.

- All three edit endpoints below, 2026-12-05: a prompt for a ground "texture" came back as separate small objects (tufts, pebbles, clover) on a flat ground, not as a continuous surface. Those prompts had the style block, which describes objects. The texture findings from the same date, further down, show the wording that gave a surface.
- `google/nano-banana-2.1/edit`, 2K, 2612 x 1632 from a 2880 x 1800 screenshot, 2026-12-05: "Replace the blurred flat ground" removed the soft color patches of the ground in 2 of 4 images. Untested fix: write "keep the ground color patches and add detail on top".
- `google/nano-banana-2.1/edit`, 2K, 2026-12-05: 1 of 4 images came back at 2752 x 1536 and reframed the scene, with `aspect_ratio` left at `auto`. The endpoint has no 16:10 value. Untested fix: capture the reference at 16:9 and pass `aspect_ratio: "16:9"`.
- `google/nano-banana-2.1/edit`, 2K, 2026-12-05: 3 of 4 images repainted HUD digits (907 became S07, 138 became 158). Do not read numbers from a concept.
- `bytedance/seedream/v5.5/edit`, `auto_2K`, 2560 x 1600, 2026-12-05: kept the layout, the HUD, and the ground color patches, and drew pebbles with the darker outline of the style block. Closest match to the game of the three endpoints on the same prompt.
- `openai/gpt-image-2.6/flare/edit`, `auto`, 2880 x 1792, `quality: high`, 2026-12-05: kept the layout exactly, but spaced the tufts and pebbles evenly and flattened the ground to one color, so the result reads as a repeating wallpaper. Untested fix: ask for "uneven clusters with empty areas between them".
- Sprite sheet prompt, all three edit endpoints, 2026-12-05: "8 different small grass tufts and 6 different small pebbles. Each one is a separate object, placed in a loose grid with wide empty gaps, and no two objects touch or overlap" gave sheets that a script can cut into separate sprites, in 6 of 6 images. Give the count of each object and the fill color of each object in the prompt.
- `openai/gpt-image-2.6/flare/edit`, 1024 x 1024, `background: "transparent"`, `quality: high`, 2026-12-05: real alpha, exact counts, solid fills with a darker outline. Best sheets of the three endpoints, and the ones that the Junkyard proof loads.
- `bytedance/seedream/v5.5/edit`, `square_hd`, `background: "transparent"`, 2026-12-05: real alpha at 2048 x 2048 and exact counts, but thin curved blades that turn soft when the sprite is drawn about 40 px wide. Untested fix: ask for "thick blades, at most 5 per tuft".
- `google/nano-banana-2.1/edit`, 1K, 1:1, 2026-12-05: has no transparent output, so the prompt asks for a flat magenta `#ff00ff` background and a script removes it. The model drew the tufts as outlines with no fill, and drew 15 or 16 objects, not 14. Use this endpoint for concepts, not for sprites.
- A tuft drawn from the side with its blades up reads correctly in the top-down game. Anchor the sprite at its bottom center and sort the tufts by `y`.
- Texture prompts, 3 text-to-image endpoints (`google/nano-banana-2.1` at 1K, `bytedance/seedream/v5.5/text-to-image` at `square_hd`, `openai/gpt-image-2.6/flare/text-to-image` at 1024 x 1024), 3 prompt techniques each, 2026-12-05: the technique changed the result more than the model did.
- Texture technique "prose plus the style block" (the texture example above), 2026-12-05: all 3 endpoints drew rows of separate small tufts, which read as wallpaper in the game. The style block describes objects and outlines, so do not add it to a texture prompt.
- Texture technique "surface specification", 2026-12-05: all 3 endpoints gave a quiet, even grain with no objects. The prompt names the surface as "one continuous lawn surface", gives the mark ("thousands of tiny flat grass blade marks"), gives each color as a hex value, says "the left edge continues into the right edge, and the top edge continues into the bottom edge", and lists what to leave out (outlines, separate objects, shadows, gradient, vignette, border, text). `openai/gpt-image-2.6/flare/text-to-image` gave visible blade marks, `google/nano-banana-2.1` gave dots, and `bytedance/seedream/v5.5/text-to-image` gave a grain too faint to see in the game.
- Texture technique "keyword tags" ("seamless tileable texture, stylized hand-painted grass, top-down view, ..."), 2026-12-05: the result depends on the model. `bytedance/seedream/v5.5/text-to-image` gave near photoreal grass that breaks the flat style, `google/nano-banana-2.1` gave large blotches that repeat visibly, and `openai/gpt-image-2.6/flare/text-to-image` gave soft blade clusters that work.
- Does not tile: `google/nano-banana-2.1`, `bytedance/seedream/v5.5/text-to-image`, and `openai/gpt-image-2.6/flare/text-to-image`, 2026-12-05. 9 of 9 textures had a seam (edge jump 1.2 to 2.7 times the jump between neighbor pixels), with every prompt technique. Run every texture through a seam fix. The fix blends half-shown copies of objects into a texture that has separate objects, which is one more reason to ask for a surface.
- A texture for a multiply blend must be near white with darker marks. A generated texture has its own green, so divide out its large color drifts and lift its lightest areas to white before use. Without that step the texture darkens the whole map and shows as a repeating blotch.
- User ratings of those 9 textures in the game, 1 to 5, 2026-12-05: surface specification averaged 3.7, keyword tags 3.0, prose plus the style block 1.7. By model: `bytedance/seedream/v5.5/text-to-image` 4.0, `openai/gpt-image-2.6/flare/text-to-image` 2.3, `google/nano-banana-2.1` 2.0. The user chose Seedream with the surface specification, the faintest grain of the nine, and rated the agent's pick (GPT Image with the surface specification, visible blade marks) at 2. For a ground texture this user prefers a grain that is barely there.
- User feedback, 2026-12-05: a texture that already holds tufts must not be used together with tuft sprites. Decide first whether the detail comes from sprites or from the texture, and write the texture prompt for that choice.
- User feedback, 2026-12-05: a grass texture must not show over dirt patches. Draw the dirt above the texture.
- User feedback on the texture round, 2026-12-05: the three techniques aimed at three different looks, and the user did not want that. Every prompt in a variation round has one target, which is the concept image that the user chose, matched as closely as possible. A "prompt technique" is a change of wording, phrasing, order, or structure for that same target. Pass the chosen concept as a reference where the endpoint accepts one. The spread across the results then shows which wording each model follows best, not which look the agent picked.

