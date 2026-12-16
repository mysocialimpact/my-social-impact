// Only original, registered portraits belong in this list. Load the larger
// per-sitter calibration and the renderer only on pages that use them.
export const profiles = {
  marcus: {
    name: "Marcus Warry",
    photo: "/games/artworks/marcus-in-particles/marcus-warry.jpg",
    poster: "/games/artworks/marcus-in-particles/poster.webp",
    load: () => import("./marcus").then((module) => module.marcus),
  },
};
export type PortraitKey = keyof typeof profiles;
