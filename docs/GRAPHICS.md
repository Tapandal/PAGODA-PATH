# Graphics technology matrix

| | Technology | Status | What was built | Low | Medium | High | Code |
|---|---|---|---|---|---|---|---|
| A | Physically based materials | Built | One material set with 16 surfaces (cut stone, roof tile, lacquer, timber, plaster, brass, marble, bark and more), generated on the GPU at start. Wear, moss, wetness and frost react to the world | 256 px textures | 512 px | 512 px | `render/textures.js`, `render/materials.js` |
| B | Procedural fractal terrain | Built | Floating islands sculpted as a 3D density field with overhangs and hanging undersides; warped ridged mountain ranges beyond | Coarser mesh | Full | Finest mesh | `world/terrain.js` |
| C | Procedural vegetation | Built | Eight kinds of branching tree, bamboo, grass, ferns, shrubs, flowers, vines. Instanced, swaying in the game's wind, lit through from behind; grass parts around your feet | 32% density | 65% | 100% | `world/flora.js` |
| D | Particles | Built | Petals, light motes, dust, pollen, snow, rain, waterfall mist, sparks | 500 | 1,400 | 3,000 | `world/fx.js` |
| E | Procedural architecture | Built | Pagodas, torii, teahouse, moon gate, arcs, spires, shikhara, chhatri, colonnades, pods, folded frames. Built around the authored floors and unable to change them | Full | Full | Full | `world/arch.js`, `world/floors.js` |
| F | Screen-space reflections | Built, with fallback | Ponds, wet stone and polished floors. A ray that leaves the screen fades to the sky colour | Sky only | 18 steps | 34 steps | `world/fx.js` |
| G | Water | Built | Refraction, colour by depth, caustics, shore foam, footstep and rain rings, freezing, changing levels, waterfalls | Without reflections of objects | Full | Full | `world/fx.js` |
| H | Ray-marched fog | Built | Height fog marched through 3D noise, lit through the shadow map | 9 steps, no shafts | 16 steps | 26 steps | `render/pipeline.js` |
| I | Volumetric clouds and light | Built | A real layer of cloud below the islands, self-shadowed towards the sun, with cloud shadows crossing the ground | 9 steps at 1/5 size | 16 at 1/3 | 26 at 1/2 | `render/pipeline.js` |
| J | God rays | Built | Two kinds: true shafts through roofs and branches from H, and screen-space rays when you face the sun | Off | On | On | `render/pipeline.js` |
| K | Anamorphic and cinematic camera | Built, restrained | Oval depth of field, horizontal streaks, flare and wide bars. Strong only at arrivals, endings and transformations | No depth of field | On | On | `render/pipeline.js`, `render/camera.js` |

## Choices worth knowing

- **WebGL 2, not WebGPU.** WebGL 2 runs on almost every browser in use, and nothing here needs more.
- **No Web Workers.** The build is split into steps that each hand control back to the page, so the loading bar keeps moving. Once a level is running, game code takes well under a millisecond a frame, so there is nothing worth moving to a worker.
- **three.js is included in the folder,** so the game no longer depends on a CDN.
- **Clouds are the backdrop of every view,** so they get their own pass at reduced size and are then rebuilt at full size along the edges of the scenery.
- **Volumetric effects are the most expensive part of a frame.** They are what the Low setting reduces most.
