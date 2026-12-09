# Trashlands

A top-down browser game. You roll a blob through a map, eat trash, and grow.

## Run the game

Run `npm install` one time. Then run `npm run dev` and open the address that the command prints, for example `http://localhost:5173/`.

## Dev URL parameters

These parameters work only on the dev server. Add them to the address of the game.

| Parameter | What it does |
|---|---|
| `play=<id>` | Starts a normal match on that map at once, with you as the player, also when the map is still locked. The map ids are `junkyard`, `boardwalk`, `deepend`, `junkorbit`, and `scrapcity`. Add `zen=1` for a match with no clock and no rivals. |
| `map=<id>` | Together with `t`, opens that map with a bot as the player and holds one frame, for a screenshot. With no `t`, it does the same as `play`. |
| `seed=<number>` | Sets the seed of the held frame. One seed always gives the same match. Use it together with `map` and `t`. |
| `t=<seconds>` | Lets a bot play that many seconds of the match and then holds still, so one address always shows the same frame. Use it together with `map`. |
| `bench=<frames>` | Plays that many more frames and shows the time for one frame at the bottom left. Use it together with `map`. |
| `grass=<name>` | Loads another grain texture for the ground. Junkyard Park has `fine-grain` (the default), `speckle`, `meadow`, and `soft-blades`. On Scrap City it sets the grain of the sidewalks, which are `concrete` (the default) and `grit`. The value `none` draws the map without a grain texture. |
| `asphalt=<name>` | Loads another grain texture for the streets of Scrap City, which are `grit` (the default) and `concrete`. The value `none` draws the streets without a grain texture. Other maps ignore it. |
| `decals=<name>` | Loads another sheet of small ground sprites. Junkyard Park has `decals` (the default, tufts as brush strokes), `tufts-flat`, and `tufts-outlined`. The value `none` draws the map without them. |
| `backdrop=<name>` | Loads another far background on a map that has one. Junk Orbit shows a solid rocky planet in front of space by default. `flat` shows space with no planet, and `bands` shows an earlier planet made of colored bands. The value `none` draws space in code, with no picture and no planet. |
| `font=<name>`, `title=<name>` | Load another font for the menus or for the title. The menu fonts are `saira` (the default, Saira Condensed), `barlow`, `oswald`, and `avenir`. The title fonts are `anton` (the default), `archivo`, `barlow`, `saira`, and `oswald`. Only the two defaults ship. The other fonts are dev dependencies for a comparison. `src/ui/fonts.ts` holds both lists. |
| `menubg=none` | Draws the menus without the layered junk heap background, on the gradient that `src/ui/menu.css` draws. |
| `tune=heaps` | Shows sliders for the five numbers that place the junk heaps of the menu background, at the top of `src/ui/menuBackdrop.css`. Copy values gives the lines to paste there. |
| `edgeScale=<n>`, `edgeX=<n>` | Fit the grass that grows over the left edge of the Boardwalk planks. `edgeScale` sets the size of the grass shapes against their drawings, 0.35 by default. `edgeX` moves them right onto the boards by that many world units, or left with a negative number, -21 by default. Other maps ignore them. |

Examples:

- `http://localhost:5173/?map=junkyard&seed=7&t=45` shows a fixed frame of Junkyard Park.
- `http://localhost:5173/?map=junkyard&seed=7&t=45&grass=meadow` shows the same frame with the `meadow` texture.
- `http://localhost:5173/?map=scrapcity&seed=7&t=45&asphalt=concrete` shows a fixed frame of Scrap City with the `concrete` texture on the streets too.
- `http://localhost:5173/?play=scrapcity&zen=1` lets you roll through Scrap City for as long as you like.
- `http://localhost:5173/?grass=soft-blades` starts the game as usual, and Junkyard Park uses the `soft-blades` texture.

`.planning/ground-variations.md` tells where each grain texture and each tuft sheet came from.

## Scratch page for the menu plates

`http://localhost:5173/dev/plates.html` shows the stone plates of the menus outside the game. It shows the apoc look, which the game uses, and the cityline look side by side. You can change the label, the width, the menu font, and the title font, and you can roll new wear. The page works only on the dev server.

## Options of each map

Each map ships with one look and, for some maps, other art that you can switch to. Add the switch to a play address or to a held frame.

| Map | Play it | Switches |
|---|---|---|
| Junkyard Park | `/?play=junkyard&zen=1` | Tufts: `decals=tufts-flat`, `decals=tufts-outlined`. Grass grain: `grass=speckle`, `grass=meadow`, `grass=soft-blades`. |
| Boardwalk Dump | `/?play=boardwalk&zen=1` | Grass over the plank edge: `edgeScale=<n>`, `edgeX=<n>`. |
| The Deep End | `/?play=deepend&zen=1` | None. |
| Junk Orbit | `/?play=junkorbit&zen=1` | Background: `backdrop=flat`, `backdrop=bands`, `backdrop=none`. |
| Scrap City | `/?play=scrapcity&zen=1` | Sidewalk grain: `grass=grit`. Street grain: `asphalt=concrete`. |

On every map, `decals=none`, `grass=none`, `asphalt=none`, and `backdrop=none` turn that art off.
