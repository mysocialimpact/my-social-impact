# Beyond the report portrait

The default route `/beyond-the-report` shows Marcus Warry. The unlisted `/beyond-the-report/original` route uses the same page with the Lee Perry-Smith scan and its original credit. This comparison route sets `noindex`.

The scan renderer, binary, poster and licence remain unchanged. To restore the scan on the main page, remove the `identity="marcus"` prop from `Feature` in `src/app/beyond-the-report/page.tsx` and redeploy.

## How it works

- The reference is the existing `public/brand/marcus-warry.jpg`. A vector silhouette separates the sitter from the painted wall. The material shader reads the original pixels at several scales and applies a monochrome light field without retouching facial features.
- The renderer prepares a single texture with luminance, dissolution, approximate depth and coverage in its four channels. The textured mesh and particle positions use the same coordinates and camera. The relief is an approximation from one view, so the camera orbit is deliberately limited.
- The mobile budget is 96,000 point candidates and the desktop budget is 206,000. The renderer rejects points outside the silhouette and reserves one quarter of the candidates for flowing trails. It caps the drawing buffer, stops offscreen and halves sample count after sustained slow frames. Severe slowdown can pause automatic motion. Explicit Play overrides that pause.
- Reduced motion starts with a still frame and allows direct rotation. The static WebP holds the composition while loading, during context loss and when WebGL 2 or the source photograph cannot load.

## Adding a sitter

Create a calibration module alongside `portrait/marcus.ts` and register its lazy loader, name, source and poster in `portrait/profiles.ts`. Use original source pixels for the head and shirt paths. The crop is the left, top and side length of a square in source pixels. Register the eyes near y = 460 in the common 1120-unit square, with the far eye positioned explicitly. Adjust the relief, lighting and transition boundary to the individual. Capture a neutral frame of the raw canvas before the CSS mask for the new poster.

For a future transition, preload the second calibrated texture and retain the particle IDs. Disperse particles along the local transition boundary, change their sampled surface while dispersed, then settle them onto the next face. Keep the photographic regions tied to one identity at a time. The initial version loads Marcus alone.

## Browser checks

Run `npm ci`, `npm run build` and `npm start` in this app. In a separate terminal, run `node scripts/qa-portrait.mjs`. Set `QA_BROWSER` to an installed Chromium executable if necessary. The checks cover reduced motion, keyboard rotation, Home, manual playback, context recovery where supported and the WebGL fallback. Compare both URLs at the same viewport and check the far eye, jaw, hairline and controls during a drag.
