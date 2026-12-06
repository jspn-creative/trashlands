# Trashlands

A top-down browser game. You roll a blob through a map, eat trash, and grow.

## Run the game

Run `npm install` one time. Then run `npm run dev` and open the address that the command prints, for example `http://localhost:5173/`.

## Dev URL parameters

These parameters work only on the dev server. Add them to the address of the game.

| Parameter | What it does |
|---|---|
| `map=<id>` | Opens that map directly, without the menus, with a bot as the player. The map ids are `junkyard`, `boardwalk`, `deepend`, `junkorbit`, and `scrapcity`. |
| `seed=<number>` | Sets the seed of the match. One seed always gives the same match. Use it together with `map`. |
| `t=<seconds>` | Plays that many seconds of the match and then holds still, so one address always shows the same frame. Use it together with `map`. |
| `bench=<frames>` | Plays that many more frames and shows the time for one frame at the bottom left. Use it together with `map`. |
| `grass=<name>` | Loads another grain texture for the ground. Junkyard Park has `fine-grain` (the default), `speckle`, `meadow`, and `soft-blades`. The value `none` draws the map without a grain texture. |
| `decals=<name>` | Loads another sheet of small ground sprites. The value `none` draws the map without them. |

Examples:

- `http://localhost:5173/?map=junkyard&seed=7&t=45` shows a fixed frame of Junkyard Park.
- `http://localhost:5173/?map=junkyard&seed=7&t=45&grass=meadow` shows the same frame with the `meadow` texture.
- `http://localhost:5173/?grass=soft-blades` starts the game as usual, and Junkyard Park uses the `soft-blades` texture.

`.planning/ground-variations.md` tells where each grain texture came from.
