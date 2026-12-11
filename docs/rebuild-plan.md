# Rebuild after Bob's visual review

Status: rebuilt after the first prototype review; final play-through and visual checks are recorded in the repository. The initial 25-second prototype is not the release.

Bob confirmed a target of **2–3 minutes per game**. The former 25-second booth limit is superseded.

## Problems to fix at their source

The shared sprite atlas exposes adjacent artwork when viewports or aspect ratios differ. SVG bounding boxes include hidden atlas regions, so transforms and hit testing can become misleading. The canopies have different visual sizes from their logical shadows. The sun's animation/pivot allows it to appear inside the street, and low-contrast black dialogue sits on a busy facade. The bus is a miniature relative to the people. A framed mini-game and title card weaken the immersive illustrated world.

## Scene contract

Use one coherent side-on paper theatre, with a 1920 × 1080 interaction plane inside a taller 1920 × 1320 painting. Bottom-anchored cropping fills Mac windows without distorting objects.

- Sky: the open upper part of the painting. Sun and its arc stay here, including every animation and result state.
- Buildings: middle background, below the sky. Clear architectural horizon and continuous pavement.
- Pavement: lower play area. Human and shelter placement share one ground plane.
- Road: foreground. A bus appears at a plausible adult-to-vehicle scale and only when its arrival serves the story.
- Adult height is the reference unit. Shelter clearance exceeds adult height, while roof widths are consistent with their visible shadow footprints.
- No outer frame, letterbox bands, decorative game borders or boxed marketing introduction. Title and controls belong to the scene, with only essential controls.
- Sun dialogue has a quiet light speech cloud and dark ink text. The sun and rays cannot be hidden under HUD panels.

## Asset contract

Regenerate the problematic objects as independent transparent images. Keep the original paper/gouache personality. A complete object must remain visible with transparent margin; never recover the object by manually guessing a tight cut in a shared atlas. Asset metadata records alpha bounds, baseline and intended physical width. Image width and shadow coverage derive from the same dimensions.

Audit: title view, pointer hover, dragging, sun change, pause and results at Mac window sizes. Bob explicitly removed phone and tablet support from scope. No stray fragments, clipped roofs, sliding pivots or tiny vehicles.

## Lighting contract

Use a consistent illustrative parallel-ray projection. Sun angle determines horizontal shadow offset from canopy height; width is derived from the roof. Amber light rays remain visibly distinct from cool shaded pavement. Do not describe this simplified projection as a real solar or thermal model.

Show the next sun position before it changes. Light, sun and shadow transition together; feedback must not declare a person shaded when the drawing leaves them outside the footprint.

## Longer game structure

Shade Shift develops through several street situations, introducing one requirement at a time: first place shade, then accommodate a seated neighbour, then handle a changed sun position, then a changed queue. The final challenge combines the conditions. Do not extend play with arbitrary waiting or a longer instructions screen. No timer in puzzle mode; target duration is a playtest hypothesis.

The Sun Has an Attitude runs about 135 seconds in three waves. Establish the control and light cue, introduce changing rhythms, then combine them in a final stretch. Warn before changes and include brief recovery beats. Performance feedback concerns coverage, not injury or health. Instant replay remains available.

## Build order

1. Resolve the background, scale and individual object assets; inspect one composed gameplay scene.
2. Connect the shadow projection and verify the visible geometry against coverage calculations.
3. Rebuild progression and arcade waves.
4. Inspect all states and test complete play, trackpad/mouse control, physical roof contact, keyboard, language, reset and offline use.
5. Only then commit the finished version and prepare the Vercel delivery.

## Latest feel pass

- Solid roofs push one another and cannot cross or leave the street.
- A picked-up roof lifts slightly and settles when released. The interaction uses the visible roof, not a bounding box polluted by hidden atlas regions.
- Sunshine terminates at a blocking canopy. Contact sparks, ground ripples, neighbour movement and the sun's alternate expression acknowledge the result.
- Consecutive arcade catches get brief handwritten feedback. Coverage remains the only score; there are no arbitrary multipliers or penalties.
- Action controls use painted strokes, and the ending is a paper wash across the scene rather than another framed card.
- The painted speech bubble sits above the sun at every tested Mac window size.
- Five neighbours have four distinct walking poses, calibrated to a common foot baseline. Their local steps have different speeds; Granny stays seated. The queue cannot cross itself, and visible positions are the positions used for scoring.
