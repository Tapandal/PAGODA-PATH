# Pagoda Path

A 3D low-poly rhythm game that runs in the browser. Climb floating islands shaped like real ones, match your colour to each ring of light, and play that island's song.

## Play

Open `index.html` in a browser, or host it with GitHub Pages. There is nothing to install or build. An internet connection is needed to load three.js and the font.

**Controls**

| Action | Keyboard | Touch |
|---|---|---|
| Switch colour | Space | Big button |
| Stop or go | Tap → | Tap ▶ |
| Step back | Hold ← | Hold ◀ |
| Sound on or off | M | Sound button |

You walk by yourself. Switch colour just as a ring reaches you for a perfect, which adds harmony. If you miss a ring, your song has a gap.

## Islands

| Island | Ring colours | Music |
|---|---|---|
| Shikoku | Red, white | Koto, glass bells, taiko |
| Bali | Red, gold | Gamelan-style bronze, bamboo, gongs |
| Sri Lanka | Orange, green | Plucked strings, temple bells, hand drums |
| Iceland | Red, blue | Bowed strings, ice bells, slow drum |

At the end of a climb you can replay your song or download it as an MP3.

## How it works

- Everything is in `index.html`: graphics, game rules, and music.
- All sound is generated in the browser with the Web Audio API. There are no audio files.
- Each island is one entry in the `ISLES` object, with its coastline, path, colours, tempo, and melody.
- Best scores and stars are saved in the player's own browser.

## Credits

- Coastlines: [Natural Earth](https://www.naturalearthdata.com/), public domain, simplified
- 3D: [three.js](https://threejs.org/) r128
- MP3 export: [lamejs](https://github.com/zhuker/lamejs)
- Font: Zen Maru Gothic, from Google Fonts
