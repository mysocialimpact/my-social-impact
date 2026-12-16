# Portrait archive

Each entry owns its renderer, pose and input controller, and a separate asset directory under `public/games/artworks/`. Create a new entry for a new artwork or revision. Register it in `../gallery.tsx` with its title, description, model attribution and source credit.

| Entry                  | Source                                                                                                                                                                                        |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| First Light            | `ee3dfe5ce84ca49e092bed0e8c1eac2ca6d4e95a`, the first interactive head in the Git history.                                                                                                    |
| Marcus in Particles    | `2bc48a0`, the released version of Marcus's photographic portrait.                                                                                                                            |
| Intelligence in Motion | The completed prototype on `/beyond-the-report/original` in the comparison workspace based on `b689d53`. The renderer, shaders, scan, textures and poster were archived from that revision.   |
| Marcus in Motion       | The standalone `Marcus-in-Motion.html` review. The fitted mesh, photo textures, eye geometry, hair, shaders and controls are preserved here with gallery-local asset paths and viewer styles. |

The archive isolates the portrait from the original page layout and selects only the relevant branch of each portrait controller. Its renderers and assets are independent of the original pages. The scan-based works include the original CC BY 3.0 license in their respective public asset directories. The Git records reviewed for these versions do not establish specific AI models.

## Marcus in Motion

The fourth study tested how far photographs could take a different person's head scan towards a recognisable likeness. Marcus valued the rotation and hair detail. The facial proportions and fixed smile still felt unfamiliar and unsettling to him.

OpenAI Codex assisted development. Python with NumPy and SciPy fitted the base mesh using landmarks and radial basis interpolation. Node.js and @napi-rs/canvas projected the photographs into skin and eye textures. TypeScript, React, WebGL 2 and GLSL run the interactive portrait. The exact AI model is unverified. Only the finished render assets belong here. The original photographs stay outside the archive.

## Human Intention. AI Amplification.

A hand draws out one fine orange thread. As the thread opens into a woven surface, the viewer can bend the folds. The contact point stays fixed. See [the making of the work](./human-intention/README.md) for source materials, model credits, rendering and controls.
