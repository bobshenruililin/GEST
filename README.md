# Shade Shift · Hong Kong & Valencia

Three illustrated games for the GreenTech Youth Learning Lab. A visitor can take the cape in Valencia, catch the sun in Hong Kong, or move the shade to someone who needs it.

**[Play on the Mac](https://gest-shade-shift.vercel.app/)** · **[Download all three for offline use](https://gest-shade-shift.vercel.app/play-offline.html)** · **[Show the sticky-note question on the iPad](https://gest-shade-shift.vercel.app/notes)**

![A dancer and heat spirit in the painted plaza](docs/screenshots/valencia.png)

- [¡Olé, Calor!](https://gest-shade-shift.vercel.app/valencia) Move the red cape to the blue tile and click on the flash. Thirty passes, three rhythms and a few sidesteps. Good timing calls up a fountain and helps the orange trees grow. The gold belt opens a story from Valencia.
- [Build a shady street](https://gest-shade-shift.vercel.app/shade) Slide three roofs through six untimed puzzles. Neighbours move at different speeds, Granny stays seated, and the crossing needs a gap. Test the finished design across a moving afternoon.
- [The Sun Has an Attitude](https://gest-shade-shift.vercel.app/sun) Catch 63 little suns in 135 seconds. Keep the highlighted pair in shade between catches, too. Try to beat the last visitor’s streak.

![The painted Hong Kong street](docs/screenshots/mac-home.png)

## At the booth

Download **Shade-Shift.html** once. Open that file in a current desktop browser to play without Wi-Fi. It contains the game code, illustrations and fonts. The website also saves an offline copy in the browser. Wait for **Ready offline** on the game menu before disconnecting. Valencia requires WebGL 2. The Hong Kong games use SVG.

Use a Mac with a mouse, trackpad or keyboard. The controls include English and 繁體中文, optional sound, pause, restart and full screen. Scores stay on the device. See the [booth guide](docs/booth-run.md).

## Run from source

Use Node 22.12 or newer.

```sh
npm ci
npm run dev
```

For a production copy, run these commands and keep the preview terminal open.

```sh
npm run build
npm run preview -- --port 3001
```

Run the checks from another terminal. Playwright uses a local Chromium, or install one with `npx playwright install chromium`.

```sh
npm test
npm run test:e2e
npm run test:offline
```

## Project map

- `src/plaza/` holds the game clock, Three.js figures, cloth, pigment shader, mosaic tiles and fountain effects.
- `src/rules.ts`, `src/StreetPlay.tsx` and `src/World.tsx` handle the street, projected shade, solid roofs, crossings and collisions.
- `src/crowd.ts` and `src/useCrowd.ts` drive shade seeking, personal space and distance-based walk cycles.
- `assets/art/` contains the full-resolution PNG sources. The build packs WebP versions into `public/art/` at the original pixel dimensions.
- `scripts/build-offline.mjs` generates the service worker and the self-contained HTML file in `dist/`. After changing Chinese copy, run `python scripts/refresh-fonts.py` to renew both local font subsets.
- [Design rationale](docs/design-rationale.md) · [Artwork](docs/asset-provenance.md) · [Verification](docs/verification.md)
