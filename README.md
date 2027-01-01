# Real Paths

Short 3D walks to real pagodas, played in the browser on a computer or a phone.

![The chase through the cedars](preview.png)

- **Daimon-zaka**, Nachi, Japan: 267 stone steps up to a red pagoda, then down to the waterfall.
- **Songyue Pagoda**, Mount Song, China: an autumn valley, and the oldest brick pagoda still standing in China.

## Play

Open `index.html`. The whole game is in that one file.

To get a link that works on a phone: in this repository open **Settings**, then **Pages**. Under **Branch** choose `main` and `/ (root)`, then press **Save**. After a minute or two the link appears on that page.

**Chase the crow** (Daimon-zaka): the crow takes your hat, and you run after it. It always flies the safest line, so follow it. Phone: swipe to move, tap to jump, hold to glide. Computer: arrow keys, Space, hold Space.

**Walking** (both paths): on a computer, W A S D or arrow keys to walk, Shift to hurry, drag to look, E to look closer, P for a photo. On a phone, left thumb to walk, right thumb to look around.

If it runs slowly, pick a lower quality under Settings in the game.

## Change it

The code is in `source/`. Run `npm install` and `npm run build` there, then copy `source/dist/index.html` over `index.html`.

Made with [three.js](https://threejs.org) (MIT licence). The fonts load from Google Fonts. The valley, the bridge and the carvings on the Songyue path are made up for the game.
