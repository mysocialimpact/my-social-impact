# Human Intention. AI Amplification.

The homepage and the full-window edition at `/games/artworks/human-intention` share one renderer. The Digital Artworks collection at `/games#digital-artworks` opens that edition in its own tab.

## Studies

Three compositions tested what a human gesture can set in motion. A pressing finger raised a topography. Its silhouette was clear, but the buildings suggested property and the pressure felt heavy. A flower of folded planes in an open palm had warmth and symmetry, but the hand mostly carried the flower. The tiny pinch held the greatest tension. It could direct something much larger than itself and read on a small screen.

The hand took two studies. The final one separates all five digits and lets the wrist leave through the lower edge. The first geometry tests placed the lower fingers too close to the frame. The final plate leaves room around the fingers and brings the first filament to the pads of the thumb and index finger.

## Sources and tools

- OpenAI Codex, based on GPT-6, assisted with composition, code and iteration. OpenAI Image Generation made the three-panel study, the two monochrome hand studies and the five-profile montage. The tool did not report the image model version. These are synthetic images. The portraits in Support and Create are the existing photographs of Marcus Warry and Dr Chris Arnold.
- The original PNGs and image generation record are in `assets/artworks/human-intention/` relative to the app. The browser uses WebP files from `public/games/artworks/human-intention/`. Sharp encoded the source plates. Chromium and Playwright rendered the static weave and combined gallery poster.
- `loom.ts` contains the Catmull–Rom control points, the WebGL 2 renderer and both GLSL ES 3 shaders. `artwork.tsx` controls playback, viewport visibility and input. `artwork.module.css` registers the hand, light and contact highlight. The full-window page handles its own framing. The production page’s typography and navigation stay outside the work.

## Construction

The first station sits at 54% across and 68% down the square. The hand occupies 57% of the width. Its pinch sits at 20% across and 24% down the original plate. A rotation of −12° about that point keeps it registered with the first station.

A variable-radius spine passes through 15 stations in three dimensions. At each of 576 samples the vertex shader uses the tangent to construct a local plane. Harmonics at three, seven and sixteen times the angle pleat the elliptical section. Two instanced line draws carry 240 longitudinal filaments and 288 transverse loops. Perspective, depth and additive light turn the intersections from orange to ivory.

Pointer movement or dragging changes the roll and viewing angle. With the pause control focused, the arrow keys steer and Space toggles playback. Rotation fades to zero at the fingers. The hand itself remains still. The renderer caps the backing canvas at 1800 pixels square and requests at most 30 frames per second. It stops when paused, off screen or in a hidden tab. Reduced motion, a missing graphics context and context loss leave the still visible.

The companion piece on the homepage uses the same idea at a collective scale. Five families of Bézier curves follow the five profiles. The light passes through the families in sequence on entry. Focusing or hovering over an audience brings its own family forward. The curves, source montage and five destinations remain visible without scripting.

## Review

Run `npm run build`, then `npm run start`. In a second terminal run `node scripts/qa-human-intention.mjs` with Playwright Chromium installed. Set `QA_BROWSER` for a system Chromium binary and `QA_BASE_URL` for a different local port. The checks cover the homepage at seven viewport sizes, keyboard navigation, WCAG checks for the changed sections, gallery launch, pausing, live changes to the motion preference, missing WebGL and disabled JavaScript.

The gallery poster represents the initial pose at zero phase and zero input. To reproduce the 1440-pixel print, render that pose into a 2880-pixel canvas in a square 1440-pixel frame at device scale 1. Capture the plate with the control hidden. For the weave alone, also hide the hand and contact highlight. Encode both as WebP at quality 92 with smart chroma subsampling.
