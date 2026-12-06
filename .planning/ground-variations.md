# Ground grain variations: Junkyard Park and Scrap City

Junkyard Park draws a grain texture over its grass. A grain texture is a repeating tile that the game multiplies into the ground color. The user rated nine generated tiles and kept the four below. The game ships all four in `public/ground/junkyard/`, and `src/game/maps.ts` lists them as options of the map. The game uses `fine-grain`. Only that one loads at startup and is precached for offline play. The other options load only when you choose one.

The grain does not show on the brown dirt patches. The dirt patches and everything drawn after them sit above the grain, so the user notes about grain over brown patches no longer apply.

To view an option, start the dev server and open `/?map=junkyard&seed=7&t=45&grass=<option name>`. Use `grass=none` to view the map without grain. Captures of each option at desktop and mobile size are in `.visuals/after-v3/`, which git ignores.

## fine-grain

File: `public/ground/junkyard/fine-grain.webp`, from `seedream-spec.png`. Source: Seedream 5.5, with the "surface specification" prompt technique. Repeat: 620 world units. Strength: 1. Rating: 5, the default.

User note: "Let's apply this one but keep all of the other ones that I marked with a four as options that we can swap in at some point or (eventually, not now) build a custom little menu to swap between."

View: `/?map=junkyard&seed=7&t=45&grass=fine-grain`, or leave out `grass`.

## speckle

File: `public/ground/junkyard/speckle.webp`, from `nanobanana-spec.png`. Source: Nano Banana 2.1, with the "surface specification" prompt technique. Repeat: 620 world units. Strength: 1. Rating: 4.

User note: none.

View: `/?map=junkyard&seed=7&t=45&grass=speckle`

## meadow

File: `public/ground/junkyard/meadow.webp`, from `seedream-tags.png`. Source: Seedream 5.5, with the "keyword tags" prompt technique. Repeat: 620 world units. Strength: 1. Rating: 4.

User note: "This is a pretty interesting result as well but again over brown patches it doesn't look very good".

View: `/?map=junkyard&seed=7&t=45&grass=meadow`

## soft-blades

File: `public/ground/junkyard/soft-blades.webp`, from `gptimage-tags.png`. Source: GPT Image 2.6, with the "keyword tags" prompt technique. Repeat: 460 world units, smaller than the others, as the user asked. Strength: 1. Rating: 4.

User note: "This could be scaled down a little bit and it would look pretty good if only it weren't visible over brown patches."

View: `/?map=junkyard&seed=7&t=45&grass=soft-blades`

## Scrap City

Scrap City has two grains, and both ship in `public/ground/scrapcity/`. The sidewalks and the streets each have their own grain, and either grain can go on either surface. The game uses `concrete` on both. Only the default loads at startup. The user could not choose between the two, so the game ships both.

The grain of the streets is a part grain. `scrapCityStreets` in `src/game/maps.ts` draws the streets, and a mask keeps each grain to its own surface. The curbs count as sidewalk.

To view the options, open `/?map=scrapcity&seed=7&t=45`, and add `grass=<option name>` for the sidewalks or `asphalt=<option name>` for the streets. The value `none` draws that surface without grain. Captures are in `.visuals/after-stage3/`, which git ignores.

### concrete

File: `public/ground/scrapcity/concrete.webp`, from `.visuals/assets/textures/scrapcity/source/concrete.png`. Source: Seedream 5.5, with a prompt that describes weathered city concrete with fine aggregate speckle. Repeat: 600 world units. Strength: 0.6. The default on the sidewalks. The user approved it in the stage 2 proof.

View: `/?map=scrapcity&seed=7&t=45`

### grit

File: `public/ground/scrapcity/grit.webp`, from `.visuals/assets/textures/scrapcity/source/grit.png`. Source: Seedream 5.5, with a prompt that describes worn asphalt and concrete grit. Repeat: 600 world units. Strength: 0.6. Coarser and darker than `concrete`. The default on the streets. The user approved that on 2026-12-06.

User note: "I can't tell if I like `&grass=grit` better or not so ship them both I guess. Is it possible to apply the grass grid parameter just to the asphalt instead, maybe?"

View on the streets only: `/?map=scrapcity&seed=7&t=45`. View on the sidewalks too: add `&grass=grit`.

## Later idea

A small menu to swap between these options is a later idea. It is not built. The options in `maps.ts` and `loadGroundTexture` in `src/game/groundTexture.ts` are ready for it: the menu can list the options and load the chosen one before the next match.

## Junkyard Park tuft sheets

Junkyard Park scatters grass tufts and pebbles from a sprite sheet. The user asked to keep three tuft sheets and left the choice of the default to the agent, on 2026-12-06. All three ship in `public/ground/junkyard/` and hold the same pebbles. Only `decals` loads at startup and is precached for offline play.

To view a sheet, open `/?map=junkyard&seed=7&t=45&decals=<sheet name>` on the dev server, or `/?play=junkyard&zen=1&decals=<sheet name>` to play with it.

- `decals`, the default: tufts as soft brush strokes with no outline, 4 to 8 tapered strokes in two or three greens. Source: Seedream 5.5 edit, with a crop of the "fine lawn" concept as the reference. Rating: 5. The user about the target look: "Yes, this is what I was talking about."
- `tufts-flat`: flat two-tone tufts with no outline, in a lighter green that blends into the lawn. Source: GPT Image 2.6 edit, same prompt. Rating: 5.
- `tufts-outlined`: the first tufts, each a filled shape with a darker outline. Source: GPT Image 2.6. Rating: 2. User note: "Keep it as an option, but it's my least favorite for sure".

The prompts are in `.visuals/assets/sheets/junkyard/`, which git ignores.
