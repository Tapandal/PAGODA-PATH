# Graphics settings and performance

## Settings

| | Low | Medium | High |
|---|---|---|---|
| Meant for | Integrated graphics, phones | Ordinary desktops and laptops | Dedicated graphics cards |
| Resolution limit | 1.0 megapixel | 2.4 megapixels | 4.6 megapixels |
| Edge smoothing | FXAA | 2x multisampling | 4x multisampling |
| Shadow map | 1024, every second frame | 2048 | 4096 |
| Reflections | Sky colour only | 18 steps | 34 steps |
| Light shafts | Off | On | On |
| Cloud detail | 9 steps | 16 steps | 26 steps |
| Corner shading | Off | Off | On |
| Plants | 32% | 65% | 100% |
| Particles | 500 | 1,400 | 3,000 |
| Surface shading | Simple, sky light from a gradient | Physically based | Physically based |

**Auto** is the default. It makes a first choice from the name of the graphics card, then watches the frame time while you play. If frames run longer than 21 ms it lowers the resolution in steps, and only then drops to the setting below. It raises the resolution again when there is room, and does not repeat a step that failed.

On Auto, a first run starts no higher than Medium, even on a strong card. High switches on from the next level once Medium has run smoothly for about twenty seconds.

**If the graphics driver restarts,** the game rebuilds itself one setting lower and carries on from the same spot, with the same lanterns, mechanisms and light. It remembers the lighter setting next time. Below Low there is one more setting, Lowest, which Auto uses when Low is still too much. Choosing any setting yourself clears the memory.

Bloom, light shafts, reflections, lens effects, depth of field and cinematic camera moves each have their own switch in Settings.

## What was tested

| Check | Result |
|---|---|
| Solver: every level can be finished, no dead ends, relic reachable | 14 of 14 |
| Bot through the movement code, direct and with relic | 28 of 28 |
| Bot through the finished game in Chrome, collecting the relic, to the end screen | 14 of 14, no errors |
| Keyboard, mouse, touch stick, tap to walk, pause, settings, worlds menu | Passed in Chrome |
| Phone portrait layout, 390 x 780 | Passed |
| Changing Low, Medium, High and back during a level | Position, lanterns and mechanisms kept. No growth in textures or geometry |
| `play-offline.html` opened from disk | Passed |
| Forced driver restart: during loading, on the title, mid-level, and repeatedly | Recovers one setting lower with progress kept. After five in a row it stops and explains |

## Start-up on Windows

Browsers on Windows translate every shader for Direct3D, and that compiler is far slower than others on long loops. The first release had one shader that took 27 seconds there, long enough for the browser to restart the graphics driver. All shaders were run through Microsoft's own compiler (`d3dcompiler_47`), before and after the fix:

| | Before | After |
|---|---|---|
| Slowest shader | 27.3 s | 0.3 s |
| All shaders, Medium | 37.1 s | 4.2 s |

Shaders are now also compiled in the background, before anything is drawn with them.

## Integrated graphics

Low and Lowest use a simpler lighting model. In a small layered test on an Intel UHD laptop, that model took 9 ms where the full one took 21 ms. In software rendering, a Low frame now costs less than half of what it did.

Three more steps protect weak graphics cards. The first draws happen in small groups, and the game waits for the card after each one. The game never sends more than two unfinished frames. Low starts at a reduced resolution and rises only if there is time to spare.

The whole game has not yet been confirmed on that Intel UHD laptop.

## Measurements

Chrome, 1280 x 720, on a cloud machine **without a graphics card**. The counts below are properties of the scene, so they hold anywhere. Times that depend on a graphics card are not listed as frame rates, because this machine cannot produce honest ones.

| Level | Setting | Draw calls | Triangles | Game code per frame |
|---|---|---|---|---|
| First Light | Low | 157 | 478k | 0.2 ms |
| First Light | Medium | 279 | 673k | 0.2 ms |
| First Light | High | 293 | 726k | 0.2 ms |
| The Rain Bell | Medium | 288 | 765k | 0.3 ms |
| The Moon Gate | Medium | 287 | 682k | 0.2 ms |
| Light Relay | Medium | 237 | 213k | 0.4 ms |
| The Shuttle Loom | Medium | 214 | 196k | 0.5 ms |
| The Stepwell | Medium | 264 | 629k | 0.4 ms |
| The Sundial Court | Medium | 263 | 561k | 0.3 ms |
| A Breath of Leaves | Medium | 292 | 351k | 0.5 ms |
| Two Seasons | Medium | 288 | 359k | 0.6 ms |
| The Gravity Wheel | Medium | 224 | 185k | 0.4 ms |
| All Paths | Medium | 272 | 439k | 0.2 ms |

Triangles and draw calls include the shadow pass on frames that draw one.

Drawn entirely in software, one First Light frame cost 1.8 s on Low, 3.6 s on Medium and 4.4 s on High. These are useful only as a comparison: Low is about half the work of Medium.

First load took 5 to 10 seconds on this machine, including generating every texture. Download size is about 1.1 MB before compression.

## What is not yet known

**The frame rate on a real graphics card has not been measured.** The design target is 60 frames per second at 1080p on Medium with an ordinary desktop card, and on Low with integrated graphics. To check it on your computer, turn on **Settings, Show frame rate**. The line shows the frame rate, the setting in use, the resolution and the draw calls.

Only Chrome was tested. Firefox and Safari should run it, since both support WebGL 2, but have not been tried.
