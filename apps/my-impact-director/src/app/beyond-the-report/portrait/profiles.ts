// Only original, registered portraits belong in this list. Load the larger
// per-sitter calibration and the renderer only on pages that use them.
export const profiles = {
  marcus: {
    name: "Marcus Warry",
    photo: "/brand/marcus-warry.jpg",
    poster: "/beyond/marcus.webp",
    load: () => import("./marcus").then((module) => module.marcus),
  },
};
export type PortraitKey = keyof typeof profiles;
