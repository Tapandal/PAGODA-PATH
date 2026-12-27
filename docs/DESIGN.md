# Game design

## The idea

You walk a broken road through the sky carrying a lantern. The road is all there; it is only waiting for the right light, the right hour or the right way of looking. Each level is one small piece of architecture that has to be understood before it can be crossed.

**Goal of a level:** light every lantern, which opens the gate, and walk through it. One relic is hidden off the direct route. Falling costs a second, never progress.

## The one verb: what light you carry

Every world has two colours of light. Floors painted in one colour are solid only while you carry it. Everything else in the game is built on that rule, which is why it needs one button and no inventory.

**Rings and resonance** come from the original game. Bells send out rings of coloured light. Echo stones wake when a ring passes them in the colour you carry, and fade after a few seconds. Change colour within 0.42 seconds of a ring reaching you and they hold twice as long.

## Systems

| Brief | In the game |
|---|---|
| Colour-dependent reality | Two-colour floors, echo stones, coloured panes that swallow a matching beam |
| Perspective puzzles | The moon gate. A bridge is scattered through space so that from one exact viewpoint it looks whole. Find that view and it becomes whole |
| Transforming architecture | Rotating staircases, folding bridges, lifting towers, spinning looms, a temple stair that rises from the ground, a cube with a path on each face |
| Water | Rain fills a pond and lifts its lotus leaves. A stepwell floods to three levels and carries a raft |
| Light | Beams, mirrors and receivers that power bridges |
| Shadow | A sundial tower. Some stones hold only inside its real, rendered shadow |
| Wind | The grove breathes in gusts that push you off narrow leaves. Cross in the lull |
| Temperature | Frost freezes water into a road and closes the leaves. Warmth does the reverse |
| Gravity | A wheel turns gravity a quarter at a time, so a wall becomes a floor |
| Timing | Bells, shuttles that keep their own timetable, gusts |
| Exploration | Fourteen relics, each with a line of story |

## Worlds and levels

| World | Rule | Level | What it asks |
|---|---|---|---|
| **The Pagoda Isles** (Japanese pagodas; cedar, lacquer, slate; maples and pines) | Bells and rain | First Light | Learn to walk, change light, light lanterns, lower a bridge |
| | | The Rain Bell | Ring for rain to float the lotus path. Ride a turning staircase |
| | | The Moon Gate | Time the echo stones. Find the view that makes a bridge whole. Raise a tower |
| | | The Twin Stairs | One wheel turns two staircases. Whatever opens one road closes the other |
| | | The Night Ferry | Ferries that cross by themselves on one shared beat. Change boats to reach the relic |
| | | The Sleeping Pagoda | Finale. Free three bells, and ride a drowned pagoda up out of the lake to four heights |
| **The Glass Loom** (futuristic; ceramic, glass, light strips; pruned teal trees) | Light carries power | Light Relay | Route beams with mirrors. Carry the other colour to let a beam through a pane |
| | | The Shuttle Loom | Ride shuttles that never wait, and spin the loom to meet them |
| **The Sunken Court** (ancient Indian; sandstone, brass, domes, shikhara towers; banyan and frangipani) | Water and shadow | The Stepwell | Choose a water level: low opens the deep steps, high carries the raft |
| | | The Sundial Court | Turn the hour so that the tower's shadow lands where a bridge is needed |
| **The Breathing Grove** (organic; living stalks, shelf fungus, seed-pod temples; willow and cherry) | Wind and season | A Breath of Leaves | Cross between gusts. Free a spring so that a dry root can grow |
| | | Two Seasons | What one season builds, the other takes away. Plan which half you need |
| **The Folded City** (impossible; chequered stone, nested frames, floating stairs; white ghost trees) | Gravity and doors | The Gravity Wheel | Four paths on four faces of one cube, and a door that opens somewhere else |
| | | All Paths | Every rule at once, ending at a nine-storey pagoda |

## Fairness

Levels are laid out by hand. Scenery is generated around them and cannot add, move or remove a floor. A solver explores every reachable state of every level and the test fails if any of these is untrue:

1. The level can be finished.
2. **No state exists from which it cannot be finished.** You can never lock yourself out.
3. The relic can be reached and the level still finished.

A bot then walks each solution through the real movement code, twice: directly, and with the relic. Run it with `npm test`.

## The traveller

A walker in a straw hat, indigo jacket and wave-hemmed robe, with a lantern on a staff. The feet stay planted on the ground through each step, on stairs too; the body leans into turns, breathes when idle, and reaches out to use a mechanism. The scarf takes the colour of the light you carry and moves in the same wind as the grass, so the most important fact in the game is always visible on the character.

## Mood

Every level begins at dusk and turns to dawn as lanterns are lit. Sun, sky, clouds, haze and the music's layers all move together. Camera drama is kept to arrivals, endings and the moment a building moves, and can be switched off.

## Waves and the tune

Every stage has a bell. On the beat of the music it sends out a wave, first in one colour and then in the other. By default a wave leaves every 8 beats (every 12 in the two faster songs), which is 5 to 6 seconds. **Settings, Faster waves** brings them closer together. When a stage has two bells, only the nearest one carries the tune.

Each wave that reaches you is one bar of your tune. Match its colour to play it. Change colour just as it arrives for a perfect match with harmony. A missed wave leaves a gap and never costs anything. After 16 waves the song is full, and later matches fill the gaps. At the end of a stage you can play the tune or save it as an MP3.

**Hints:** H, or the question mark, runs the level solver from exactly where you stand and shows the next step with a trail of gold sparks.
