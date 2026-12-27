# Architecture

## Separation that protects the puzzles

```
levels/   authored layouts           (data)
   |
core/     rules: what is solid, what moves, who can walk where    (no graphics, no page)
   |              \
   |               solver + bot      (tests run the same rules the player gets)
   |
world/    turns a level into scenery, floors, water, character
render/   turns the world into a picture
ui/ audio/ main.js
```

Rendering reads the rules and never writes to them.

## One frame

1. **Shadow map** for the sun.
2. **Opaque scene** in high dynamic range, with depth, and multisampling on Medium and High.
3. **Atmosphere** at reduced size: near fog with light shafts, distant haze, then the cloud layer.
4. **Ambient shading** in corners (High only).
5. **Combine** 2, 3 and 4, keeping sharp edges by comparing depth.
6. **Transparent layer**: water, glass, beams, rain, particles. Water reads the picture so far for refraction and reflection.
7. **Bloom, streaks and sun rays.**
8. **Final grade**: depth of field, flare, film tone curve, each world's colour grade, grain, cinematic bars, edge smoothing on Low.

## Procedural systems

| System | Method |
|---|---|
| Islands | Pads are collected from the level's floors. A density field supports each pad, carves open air under moving floors, digs basins for water and hangs rock underneath. Surface nets turn it into a mesh |
| Distant ranges | Domain-warped ridged noise, dissolving into the cloud layer |
| Trees | Recursive branches with a recipe for each species; leaves are cards from a drawn leaf atlas |
| Ground cover | Scattered by slope, height and noise, kept off floors and out of water |
| Buildings | Assembled from profiles: curved eaves, bracket tiers, ribs, stacked courses. The numbers of storeys, scale and trim are parameters |
| Floors | Every tile is dressed by its role (ground, colour, echo, ice, shade, raft and so on) and by the edges it shares with neighbours |
| Materials | Height, colour and roughness computed on the GPU into texture arrays, projected along the object so nothing stretches |
| Clouds and noise | One 64 x 64 x 64 noise volume shared by fog, clouds, water, wear and moss |
| Character | Skeleton with solved legs, simulated scarf, driven by actual walking speed and slope |
| Music | Synthesised live. Layers join as lanterns are lit |

## Folders

```
index.html            the game
play-offline.html     the whole game in one file, for opening from disk
css/style.css         menus and in-game display
vendor/               three.js r170 and its licence
classic/              the original game, unchanged
src/
  main.js             start-up, input, game states, main loop
  core/               logic.js rules, sim.js live simulation, solver.js proof, noise.js
  levels/             builder.js the layout language, world1-5.js the fourteen levels, story.js every story line
  world/              stage.js assembles a level; terrain, flora, arch, floors, props, hero, fx, themes
  render/             pipeline.js frame order; materials, textures, camera, quality, glsl shared code
  audio/              audio.js synthesiser, songs.js the original four songs
  ui/                 ui.js
tests/                levels.test.mjs and bot.mjs
tools/bundle.mjs      rebuilds play-offline.html
docs/
```

## Adding a level

Levels are drawn in text. `#` is ground, `=` a hanging floor, `a` and `b` the two colours, `e` an echo stone:

```js
new Level({ id: 'example', name: 'Example', goalType: 'pagoda' })
  .dev('fold').begin(0, 0, 2)
  .map(0, -1, 0, ['###', '###', '###'])
  .map(0, 0, -3, ['a', 'a', 'b'])
  .map(0, -1, -6, ['###', '###', '###']).lantern(-1, 0, -6).finish(1, 0, -6)
```

Add it to a file in `src/levels/`, then run `npm test`. It will tell you if a player could get stuck.
