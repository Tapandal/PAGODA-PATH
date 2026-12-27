# Audit of the original game

Read from the repository source, then run and measured, before anything was changed.

## What it was

A low-poly rhythm game in a single 82 KB `index.html`. The character climbs an island automatically. Rings of light expand from the path in two colours, and you press Space so that your colour matches each ring as it arrives. Matches play notes, so a clean climb performs that island's song.

| Area | Finding |
|---|---|
| Content | Four islands: Shikoku, Bali, Sri Lanka, Iceland |
| Engine | three.js r128 from a CDN, orthographic camera |
| Look | Phong materials, flat shading, low-poly geometry, no post-processing |
| Load | 144 draw calls, 18,378 triangles, 177 geometries |
| Sound | Fully synthesised with Web Audio, four composed songs, MP3 export using a CDN library |
| Saving | Best scores in the browser |
| Input | Space, arrows, M, and touch buttons |

## Strengths worth keeping

- **Two colours of light.** One simple verb that is easy to learn and easy to build on.
- **Rings of light and timing.** A distinctive idea that neither Monument Valley nor Fez uses.
- **Dusk turning to dawn as you progress.** A strong emotional arc.
- **The music.** Original themes, and already procedural.
- **Real places as inspiration, no asset files, nothing to install.**

## Limits

- The path is walked for you, so there is no exploration and no puzzle.
- Architecture is scenery. It never changes.
- Flat ground, repeated trees and no real materials, water, sky or atmosphere.
- No graphics settings.
- It stops working if the CDN is unreachable.
- A second older copy, `index_1.html`, sits in the repository unused.

## What happened to each part

| Original | Now |
|---|---|
| Colour switch to match a ring | Colour decides which architecture is solid. Matching a ring still matters: it charges sleeping stones |
| Perfect timing | Switching just as a ring arrives doubles how long the stones hold ("resonance") |
| Automatic climb | Free walking in any direction, with a camera you control |
| Dusk to dawn | Each lantern you light moves the hour forward |
| Four songs | Used as the themes of the new worlds, layered in as you light lanterns |
| Low-poly islands | Sculpted floating islands with five architectural styles |
| The complete old game | Kept unchanged in `classic/`, linked from the title screen |
