# Verification · 12 December 2026 (Hong Kong)

## Checks for the three-game release

- The TypeScript and Vite build packs 16 illustrations. The service worker caches 24 files, including fonts, artwork and hashed code. The separate HTML download contains its own resources.
- 22 unit tests cover roof projection and pushing, solutions for all six puzzles, crossing clearance, neighbours’ movements, 302 sun impacts, scoring and the Valencia timing model. A simulated player completes all 30 cape passes at 20, 60 and 120 frames per second.
- Browser checks cover the puzzle through an afternoon failure and retry, the full 45-second arcade game, direct control, language switching, modal focus, pause, mid-game restart, walking frames, contact and a real first sweep in Valencia. The Valencia check opens and closes the belt story, scores with the mouse, pauses, restarts and returns to the menu. The timing tests play a complete game using one tap per pass.
- The Mac layouts were checked in Chromium at 1280 × 800, 1512 × 982, 1920 × 1080 and 1920 × 900. The iPad touch scenarios exercise the 1024 × 740 and 820 × 1100 layouts. They verify a nine-sun catch, full queue visibility on rotation and a single-tap sweep without hovering. Both Chinese font weights include the 381 Chinese characters and punctuation in the source.
- The offline check opens the single-file payload in a fresh browser context with the network disabled and workers blocked. It verifies zero HTTP requests. It separately loads the website, waits for the worker, cuts networking, reloads and navigates directly to each route. Both paths exercise all three games, including a successful sweep and a language change.

The test environment uses Chromium and Playwright WebKit on Linux with software WebGL. It blocks local file navigation, so the standalone test feeds the HTML bytes directly to a blank browser page. Physical Mac, Safari and in-person playtesting remain unverified.

## Repeat the checks

```sh
npm test
npm run build
npm run test:e2e
```

Start `npm run preview -- --port 3001` in a second terminal, then use `npm run test:offline`. Set `TEST_LOCAL_FILE=1` to navigate directly to the file on a Mac. Set `BASE_URL` to a deployed origin or `BOOTH_FILE` to a downloaded copy to check those versions.
