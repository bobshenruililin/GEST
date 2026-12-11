# GEST · Shade Shift

Two illustrated games for Bob Shen Ruililin's GreenTech Youth Learning Lab booth, built around the question he brought home from GEST in Valencia: **who can actually reach shade?**

**[Play on your Mac](https://gest-shade-shift.vercel.app)**

![The painted Mac game scene](docs/screenshots/mac-home.png)

Designed for a **Mac, with a trackpad, mouse or keyboard**. The painted street fills the window; there is no phone layout or framed game card.

- **Shade Shift:** six untimed street puzzles. Slide three solid roofs and watch neighbours step into nearby shade at different speeds. Bring shade to Granny's seat and adapt as sunlight and the queue change. Finish by testing the design across a moving afternoon. Designed for a roughly 2–3 minute first play; experienced players can finish sooner.
- **The Sun Has an Attitude:** 135 seconds, three increasingly quick waves, two recovery breaks. Catch the signalled sunlight with an awning. Consecutive catches, the sun's reactions and a local best score encourage another go.

Hand-painted source art, handwritten English, Traditional Chinese, optional sound, instant reset and offline play after the production app has loaded. No account, analytics or backend.

## Run on your Mac

Use Node 22.12 or newer.

```sh
npm ci
npm run dev
```

For the booth, use the deployed site or the production build:

```sh
npm run build
npm run preview -- --port 3001
```

Keep that terminal running if serving locally. Open the page once while online and let the street load; then test a reload with Wi-Fi off. Full screen is available from the top-right control. `Escape` pauses. `Tab` selects a roof; arrow keys move it, and `Shift` + arrow moves farther.

## Verify

```sh
npm test
npm run test:e2e
node scripts/check-offline.mjs
```

Browser tests use a locally installed Chromium when available. On a Mac, install the test browser with `npx playwright install chromium`, or set `PLAYWRIGHT_CHROMIUM_EXECUTABLE` to a browser executable. The offline check expects the production preview on port 3001; set `BASE_URL` to check another URL.

Unit tests exercise coverage, physical pushing, all six puzzle solutions, warnings, rest periods and scoring. Browser tests play both games to completion, check a failed afternoon test and retry, and exercise pause, keyboard input, language switching, direct manipulation and Mac window sizes. These are implementation checks; audience enjoyment still needs observation at the booth.

## Project map

- `src/rules.ts`: progression, solid-roof movement and arcade scoring.
- `src/crowd.ts`, `src/useCrowd.ts`: local shade seeking, personal space, individual speeds and distance-driven walk cycles. Rendered positions and scored positions are shared.
- `src/World.tsx`: calibrated scene, sunlight, shadows and character reactions.
- `src/App.tsx`: game state, direct manipulation, timing and replay.
- `src/art.tsx`: standing characters, four-pose walk cycles and small drawn control icons.
- `src/asset-bounds.json`: measured transparent bounds for each whole object asset.
- `src/audio.ts`: optional synthesized sounds.
- `public/art/`: production artwork; `assets/archive/` preserves earlier unused art.
- `scripts/refresh-fonts.py`: rebuild and verify the Chinese font subsets when copy changes.
- `docs/design-rationale.md`: references and the reasoning behind the mechanics.
- `docs/rebuild-plan.md`: the visual and interaction contracts from Bob's review.
- `docs/booth-run.md`: practical booth setup.

Vercel uses the Vite preset, `npm run build`, and `dist`. The existing Two Coastlines atlas remains a separate project.
