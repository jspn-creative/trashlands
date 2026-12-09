# Trashlands

Trashlands is a top-down browser game. The player rolls a blob through a map, eats trash, and grows. It uses Pixi.js v8, Vite, and TypeScript. `npm run dev` starts the dev server, and `npm run typecheck` is the static check.

## Show a visual change as a before and an after

When the user wonders whether something will look better, show them. The dev server can draw the same frame twice, so a before picture and an after picture differ only in the change.

1. Open `/?map=<id>&seed=<n>&t=<seconds>` on the dev server, for example `/?map=junkyard&seed=7&t=45`. The page skips the menus, plays that many seconds of a seeded match with a bot as the player, and then holds still.
2. Wait for `html[data-capture="ready"]`, then take the screenshot. Take one at desktop size and one at phone size.
3. Make the change, open the same address, and take the same screenshots.
4. Show both to the user, or give them the address so they can look in their own browser. An address with `t` holds still, so it does not let the user play. In every link that the user is to play, use `play`, not `map`: `/?play=<id>`, or `/?play=<id>&zen=1` for a match with no clock. It works on a map that the user did not unlock yet. The user asked for this on 2026-12-06. `README.md` has a table of each map's play address and its switches. Keep it up to date when a map gains a switch.

`README.md` lists every dev URL parameter. These facts keep the two frames comparable:

- One seed always plays the same match. A visual change must not draw numbers from the match's `Rng`, or the match changes and the frames no longer line up. Give a visual layer its own `Rng`, as `src/game/decals.ts` does.
- Choose a seed and a time that show every kind of ground on the map. On Boardwalk Dump, `seed=7&t=45` shows only grass, and `seed=9&t=30` shows grass, planks, and sand.
- To compare candidate art in the real game, give the change a URL switch. `decals=<name>`, `grass=<name>`, and `backdrop=<name>` exist, and the value `none` turns that art off.
- `bench=<frames>` shows the time for one frame. Use it when a change gives a reason to expect a serious cost, for example a filter over the whole screen or thousands of new sprites. Take 3 readings before and 3 after, and compare the lowest averages.
- Keep screenshots, concept pictures, and art that the user did not approve yet in `.visuals/`, which git ignores.

## Where the visuals live

- `src/game/maps.ts` holds the maps. Each map has a `buildGround` function that draws its ground with Pixi `Graphics`, and optional `groundDecals` and `groundTexture` entries.
- `src/game/decals.ts` scatters small sprites from a sheet over the ground. `src/game/groundTexture.ts` repeats a grain texture over the ground. `src/game/groundArt.ts` loads the files for both.
- Approved ground art ships in `public/ground/<map id>/`. In dev, art that is not approved yet loads from `.visuals/assets/decals/<map id>/` and `.visuals/assets/textures/<map id>/`.
- `src/game/backdrop.ts` places far background layers that move less than the play area. A map gives them with `buildBackdrop`. Approved backdrop art ships in `public/backdrops/<map id>/`. In dev, art that is not approved yet loads from `.visuals/assets/backdrops/<map id>/`.
- `vite.config.ts` lists in `includeAssets` the art that a first load needs, so the game works offline. Add a map's default art there when it ships.
- Pixi's `Graphics.roundShape` ignores the transform of the Graphics, with no error, so a shape that you move with `translateTransform` lands at the world origin. Give `roundShape` its points in world coordinates. Found in December 2026 with Pixi v8.
- `src/game/trash.ts` and `src/game/blob.ts` draw the trash and the blobs. Trash is baked to textures and drawn as sprites.
- `.planning/ground-variations.md` lists the grain textures of Junkyard Park. `.planning/concepts/` holds earlier art direction.

## The menus

The menus are HTML over the game canvas. The player uses a phone or a tablet most of the time, so judge a menu change at phone size first. The user said this on 2026-12-07.

- `src/ui/plates.css` draws the stone plates and the stone title. `src/ui/menu.css` places them on every screen, sets the fonts, and makes each card, chip, and control a soot plate. `src/ui/plates.ts` adds the two light effects. `index.html` holds only the page frame and the overlay layout.
- `src/ui/menuBackdrop.ts` and `src/ui/menuBackdrop.css` draw the layered background behind the menus: a sky, two heaps in the middle distance, and two heaps up front, pinned to the left and right screen edges. The art ships as WebP in `public/menu/`. Its source is `art/menu/apoc-bg.psd`, which is never served. The CSS places each layer in pixels of the 2240 x 1776 PSD, so after a change to a layer's size or place in the PSD, export the layer trimmed, convert it to WebP, and update its numbers in the CSS. Five named numbers at the top of that CSS set how the heaps shrink and sink on a short screen; `?tune=heaps` on the dev server shows a slider for each. The backdrop shows on the menus and hides during a match. The home screen shows it whole, and the other menus dim it so their small text stays readable.
- A browser without CSS `random()`, which includes Safari, gets its plate shapes from `initPlates()`. Call `initPlates(container)` after code adds plates to the page, or every new plate in Safari has the same shape.
- A grid of many cards uses `data-relief="shadows"`, which skips the SVG filter. `data-edge="lit"` lights the whole edge of a plate, for a chosen or finished item.
- The home screen follows `.planning/concepts/apoc.png`: title, tagline, blob, the map plate, Play and Zen, then Locker, Stats, and Daily. Help, Settings, and Mute are icon plates in the top corners. On a screen under 640 px tall, Locker, Stats, and Daily wait behind a More button next to Zen, so the buttons take one row. Under 360 px the blob leaves. The title never shrinks below 56px for height; the menu scrolls instead. The map plate shows the chosen map, and its ring fills toward the next map unlock. Tapping it opens the map picker.
- Maps unlock with map points. Every timed match earns points by placement, and zen earns none. `src/game/progress.ts` holds the scale, and each map in `maps.ts` sets `unlockAt` and `botTier`, the sharpness of its rival bots. The league ladder is gone since December 2026, and an old save keeps every map that it unlocked.
- `/dev/plates.html` on the dev server is the scratch page for the plates. It shows the apoc look and the cityline look side by side. The game uses the apoc look. The user asked on 2026-12-07 to keep the page with both looks, so keep it working when `plates.css` changes.
- The user chose the fonts on 2026-12-07: Saira Condensed for the menus and for the text inside the game, and Anton for the title. `menu.css` imports them, and only those ship. `boot()` in `src/main.ts` waits for Saira Condensed, because Pixi draws its text into a texture one time.
- `?font=<name>` and `?title=<name>` load another menu font or title font on the dev server. `src/ui/fonts.ts` holds the lists. The other fonts are dev dependencies, and `main.ts` and `dev/plates.html` import `fonts.ts` only when `import.meta.env.DEV` is true, so a build holds none of them. Keep it that way when you add a font.
- Safari on an iPhone or an iPad has no `border-shape`. It gets the fallback at the end of `plates.css`: corners cut with `corner-shape`, no chips, and the same lighting. Look at a menu change in WebKit and in Chromium. Found in December 2026 with WebKit 27.2.
- A browser tests a click against the shape of `border-shape`. A button that moves when you press it loses a click near the edge that it moved away from. `plates.css` keeps the edge light layer in the old place during a press to catch that click.
- The SVG lighting filter measures slopes in device pixels. One `surfaceScale` looks twice as strong on a 1x screen as on a 2x screen, and WebKit needs about 2.3 times the value that Chromium needs. `plates.css` holds one copy of the filter for each case. A screenshot of a zoomed page shows weaker lighting than the real page, so judge the lighting at zoom 1.
- Safari draws the noise of an SVG background picture at 1x. Draw a fine texture at twice its size and show it at half.
- Put a hover style inside `@media (hover: hover)`. On a touch screen a hover style sticks after a tap.
- Do not animate the `box-shadow` of a plate. It repaints the plate and its filter on every frame. Animate `translate`, `scale`, or `opacity`.

What the user said about the look of the menus, in December 2026:

- The game uses the apoc look. The user chose it over the cityline look.
- The amount of pitting on the regular green button is right. A large button showed more pits because it has more face, so the hero button uses a larger tile of specks, `--fleck-size`.

## Art style

Use this style block, word for word, in a prompt for a generated object, sprite sheet, or scene concept. It states what `trash.ts` and `blob.ts` draw on every map.

```text
Style: 2D top-down browser game. Straight overhead orthographic view, no perspective, no tilt, no horizon. Flat color fills. Every object has an outline in a darker shade of its own fill color, never black. Flat lighting from above, with one soft pale highlight toward the upper left of each object. Muted ground colors, brighter objects. Low detail that reads well at small size. No depth of field, no lens blur, no volumetric light, no reflections, no photoreal materials.
```

The palettes come from `maps.ts`:

- `junkyard`: grass `#b5c078` and `#a9b56c`, dirt `#c2b284`, tufts `#8ba14f`, wall `#6b4c26`.
- `boardwalk`: grass `#aeba7d`, planks `#b08752`, sand `#e3d29b`, ocean `#4f93c4`, foam `#f4fbff`.
- `deepend`: water `#6592a0`, light bands `#8fc0c9`, deep pockets `#46707e`, kelp `#3f7a52`, coral `#d97a6a`.
- `junkorbit`: space `#0b0e1c`, nebula `#3a2a5c` and `#1f3a52`, debris `#4a5568`, stars `#dce8ff`, wall `#5fe0e8`.
- `scrapcity`: sidewalk `#8a8a86` and `#9c9c94`, asphalt `#4a4a48`, lane lines `#e8d24a`, alley grime `#2f2a24`.

The game draws its own shadow under an object, `#1c150d` at 16 to 20 percent opacity, so a generated sprite has no shadow.

What the user said about the look of this game, in December 2026:

- Ground detail stays quieter than trash and blobs. A ground sprite that is near the size of trash, or drawn as boldly, reads as something to eat. The pebbles of Junkyard Park went to 20 percent of their first size and the tufts to 60 percent for that reason.
- Small ground sprites keep a distance from each other. The `gap` setting in `decals.ts` does that.
- A grain texture on grass is faint. The user chose the faintest of nine.
- A grass texture does not show on dirt. The map draws dirt above the texture.
- A texture that already shows tufts is not used together with tuft sprites.
- The grime layer that used to dim every map is gone on the user's request. The flowers that grow where trash was eaten stay.
- Small separate sprites on the ground are the easiest thing to mistake for trash. Use few of them. Carry the look with soft patches, a grain, and shapes drawn in code.
- Grass that looks like brush strokes fits better than grass drawn as a shape with an outline and a fill. A sprite can also be made less solid or tinted toward the ground with `alpha` and `tint` in `decals.ts`.
- A map does not copy the look of another map. Reuse the technique, for example feathered patches and spaced tufts, and give each map its own character.
- A background that is far away, for example space or a planet below, must read as far away. Parallax, where the background moves less than the play area, is the user's idea for that.
- Streets and intersections look better when they are realistic, with crosswalks and stop lines. Concrete looks right with slab seams, a curb, and cracks at the corners.
- Where one ground runs over another, for example grass over the edge of planks, cut the upper surface away with an uneven edge, so the real ground and its grain show through. Shapes that are placed on top, for example triangles for grass blades, look stuck on.
- A soft patch must not read as a blob. Sand that drifts over planks stays subtle, and a dark or light spot on a floor fades to nothing at its edge.
- A grass sprite whose blades run from light green to dark green looks unnatural. Each blade keeps one tone.
- A thing that lies on the floor, for example a rock, has a solid color. A see-through fill looks wrong where it crosses a dark spot.
- Worn sandy spots in grass are liked. They are large and fade out slowly.
- The edge of the Boardwalk planks is straight, as on a real boardwalk. The grass over it uses the user's own SVG shapes in `src/game/grassEdge.ts`: a strip stacked down the whole edge, and tufts at random places. Each shape is a cutout in the boards, and a dark green band behind the grass and the boards fills any gap between them.
- A planet in a backdrop is a solid body, as in the concept that the user chose: no star shows through it, its surface looks like ground, and its color differs from space. Space lies behind it. Dust bands and small dots on a planet read as space and stars. The user liked the pale line and glow at the planet's edge, and the amount of parallax.
- A reused picture or color keeps its first meaning for the user. Do not wrap the art of one thing around another thing.

## Skills

`.agents/skills/visual-ideas` is a workflow for visual improvements. It is written for any project. Put a fact about this game in this file, and put a finding that holds in any project in the skill.
