# Putting the game on GitHub Pages

Nothing has to be built. Upload the files and GitHub serves them.

## Upload in the browser

1. Unzip the download. Open the `pagoda-path` folder so that you can see `index.html`, `src`, `css`, `vendor` and the rest.
2. Open your repository on GitHub. Choose **Add file**, then **Upload files**.
3. Select **everything inside** the `pagoda-path` folder and drag it onto the page. Drag the contents, not the folder itself: `index.html` has to land at the top level of the repository.
4. Wait for the file list to finish, then choose **Commit changes**. The new `index.html` and `README.md` replace the old ones. The original game is still included, in `classic/`.
5. If Pages is already on, the site updates by itself in a minute or two. If not: **Settings**, **Pages**, set **Source** to *Deploy from a branch*, choose `main` and `/ (root)`, and **Save**.
6. Open the site and refresh once with Ctrl+Shift+R, so the browser drops the old version.

`index_1.html` in the repository is an older copy that nothing uses. You can delete it.

## Upload with git

```
git clone <your repository address>
# copy the contents of the pagoda-path folder over the clone
git add -A
git commit -m "Pagoda Path: the full redesign"
git push
```

## If something looks wrong

| What you see | Cause and fix |
|---|---|
| The old game still appears | The browser cached it. Press Ctrl+Shift+R |
| Loading screen never moves | A folder is missing or nested one level too deep. `src/main.js` must open at `your-site/src/main.js` |
| "This browser has 3D graphics turned off" | Turn on hardware acceleration in the browser settings |
| Blank page when opening `index.html` from disk | Expected. Use `play-offline.html` instead |
| "Your graphics card needed a rest" | The driver restarted. The game comes back by itself on a lighter setting |
| It runs slowly | Settings, Graphics, Low. Also check that the browser is using hardware acceleration |

## Going back

GitHub keeps every version. Open the commit list, find the commit before the upload, and restore it. The old game also lives on at `your-site/classic/`.
