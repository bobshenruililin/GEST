# Verification · 12 December 2026 (Hong Kong)

## Completed

- Production TypeScript/Vite build, with a generated manifest that caches the exact release's 23 app, art and font assets before activating offline support.
- 13 unit checks: projected coverage, waiting-spot margin, roof boundaries and pushing, all six puzzle solutions, the final moving afternoon, next-target cues, recovery breaks, attainable scoring, individual walking speeds, personal space and a fixed seat. The opening puzzle cannot finish by itself, and arcade scoring uses the visible positions.
- Five browser scenarios: complete puzzle with a failed test and successful retry; all 135 arcade seconds, pauses and replay; keyboard, modal focus and Chinese text; full-window Mac layouts, roof pickup/drop and visible contact; walking poses, paused positions and Granny's stationary seat. The last test uses a stopped browser clock so short walk cycles can be inspected deterministically.
- Extra layout check after anchoring the sun to the visible sky: 1280 × 800, 1512 × 982, 1920 × 1080 and 1920 × 900. The last includes the reduced height of an ordinary browser window.
- Production offline reload: both games start, Chinese switches correctly, and all artwork remains available with the network disabled. Both Chinese font weights were checked against all 287 Chinese characters/punctuation used in source.
- Visual inspection of the home scene, moving roofs, walking feet and proportions, light/shadow contact, the sun's expressions, arcade recovery, ending, minibus scale and Chinese text. Whole roofs and vehicles use measured alpha bounds, not guessed atlas cuts. The painted comic bubble stays above the sun at all four tested sizes; walking sheets have clear gutters and calibrated foot baselines.

Screenshots are in `docs/screenshots/`. Tests use Playwright and Chromium in the development workspace, with Mac window dimensions. A physical Mac/Safari session was not available; no native Safari or audience-playtest result is claimed.

## Published build

The game is available at https://gest-shade-shift.vercel.app. Production deployment `dpl_5shRCL3UT5UpNKepqphyrZqDx2GY` was built from commit `0baeebc220e16588e60a73d18227a8d42fe44f7f` on Node 24. The public URL returned HTTP 200 without authentication. The same production offline check passed against that live URL, including reload, both games and Chinese text with network access disabled. Preview deployments retain sign-in protection.

For the live browser check, Chromium needed a test-only certificate override for this workspace's HTTPS inspection proxy (issuer `openai.com`); ordinary `curl` verified the public HTTPS request separately. No certificate settings were changed in the game or deployment. The app release fingerprint is `shade-shift-4675205245b4`; subsequent documentation commits leave those app assets unchanged.

## Reproduce

```sh
npm test
npm run build
npm run test:e2e
```

Start `npm run preview -- --port 3001` in another terminal, then run `npm run test:offline`. On a Mac, run `npx playwright install chromium` first if no test browser is installed. `PLAYWRIGHT_CHROMIUM_EXECUTABLE` can select an existing browser executable.

The remaining design check belongs at the booth: time several first-time puzzle players, observe whether they understand the first movement and shadow shift without narration, and watch whether friends offer useful advice or ask for another round.
