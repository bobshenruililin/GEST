# Artwork and fonts

The visual direction comes from Bob's supplied gouache/cut-paper Hong Kong street, neighbours, striped awnings and cheeky sun. All production illustrations were prepared with native image generation. No third-party game artwork is used.

## Valencia

The plaza painting in `assets/art/plaza.png` was made for this game with native image generation. The dancer, gold belt and heat spirit are original meshes built in code. Articulated joints, a deforming cloth, paint shaders, projected shadows and the fountain give the scene depth. The ceramic designs are drawn with canvas. Orange trees use a shared render of a procedurally sculpted crown. Audio is synthesized locally.

## Whole object assets

The build uses Sharp to pack the full-resolution PNGs in `assets/art/` as WebP files. The first shared atlas made roofs and vehicles difficult to crop and scale. Those objects were regenerated separately. The runtime draws their complete source image; measured alpha bounds calibrate visible width, without guessing a cut inside a sprite sheet.

| File | Purpose |
|---|---|
| `street-mac.png` | Painting with extra sky for bottom-anchored cropping at Mac window ratios. |
| `awning-mint.png`, `awning-lilac.png`, `awning-coral.png` | Independent striped roofs. Visible widths and collision/shadow widths share the same geometry. |
| `sun.png`, `sun-flustered.png` | Complete, matching sun expressions. Translation stays within the sky; no rotation about a hidden atlas pivot. |
| `minibus.png` | Independent whole vehicle, sized against the adult characters. |
| `paint-stroke.png` | Real painted swash behind action words, replacing a rectangular UI button. |
| `neighbours.png` | Six padded character regions from the original generated atlas. Only those six regions are selected at runtime. |
| `walk-0.png` through `walk-4.png` | Four individually drawn walking poses per mobile neighbour, with transparent gutters. The yellow and green characters were regenerated to remove pale halos. Steps advance with distance travelled, with each pose anchored at its planted foot. |
| `speech-bubble.png` | Painted ivory comic bubble, placed above the sun as one composition that stays in the sky. |

`src/asset-bounds.json` records source dimensions and alpha bounds. `assets/archive/` preserves earlier unused backgrounds, expressions and fonts. New source images were copied into the repository; the original generation files in the workspace were left intact.

`src/walk-bounds.json` records each walk sheet's four equal cells, body height and foot baselines. Opaque figure bounds were checked against the gutters before integration. Granny's seated pose deliberately has no walk cycle: the shade must come to her.

English uses **Kalam**, with its SIL license in `public/fonts/kalam-license.txt`. Traditional Chinese uses a local **Noto Sans TC** subset, with its SIL license in `public/fonts/noto-license.txt`. Both Chinese font weights include all Chinese characters used in the current source. `scripts/refresh-fonts.py` fetches and verifies new subsets from Google Fonts after copy changes; `docs/chinese-font-characters.txt` records the included characters. Fonts are served locally and remain available offline.
