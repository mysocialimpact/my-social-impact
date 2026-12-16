"use client";

import dynamic from "next/dynamic";
import Image from "next/image";
import { useId, useRef, useState } from "react";
import s from "./gallery.module.css";

const scanCredit = {
  label: "3D scan by Lee Perry-Smith · Triplegangers · CC BY 3.0",
  url: "https://github.com/mrdoob/three.js/tree/dev/examples/models/gltf/LeePerrySmith",
};

type Artwork = {
  id: string;
  title: string;
  description: string;
  process?: string;
  aiModel: string | null;
  credit: { label: string; url?: string };
} & (
  | { Portrait: React.ComponentType; artworkUrl?: never }
  | { artworkUrl: string; Portrait?: never }
);

const artworks: Artwork[] = [
  {
    id: "human-intention",
    title: "Human Intention. AI Amplification.",
    description:
      "Every strand begins between two fingertips. Move across the folds or focus the pause button and use the arrow keys to shape the light.",
    process:
      "We explored three compositions with OpenAI Image Generation and made the hand in monochrome. A custom WebGL 2 shader draws 240 strands around a curved spine. Your movement changes their twist and perspective while the fingertips hold steady.",
    aiModel: "GPT-6 (Codex) · OpenAI Image Generation (version unreported)",
    credit: { label: "My Impact Director · The Ideas Shed" },
    artworkUrl: "/games/artworks/human-intention",
  },
  {
    id: "first-light",
    title: "First Light",
    description:
      "A sculpted head emerges from a field of white and orange particles. Turn it to see the silhouette gather and disperse.",
    aiModel: null,
    credit: scanCredit,
    Portrait: dynamic(() =>
      import("./archive/first-light/portrait").then((m) => m.Portrait),
    ),
  },
  {
    id: "marcus-in-particles",
    title: "Marcus in Particles",
    description:
      "Marcus Warry’s photographic portrait meets a current of orange particles that responds to the viewer.",
    aiModel: null,
    credit: { label: "Source image · Photograph of Marcus Warry" },
    Portrait: dynamic(() =>
      import("./archive/marcus-in-particles/portrait").then((m) => m.Portrait),
    ),
  },
  {
    id: "intelligence-in-motion",
    title: "Intelligence in Motion",
    description:
      "A solid human face and a living orange network share one 3D form. Pulses travel across the brow between the two halves.",
    aiModel: null,
    credit: scanCredit,
    Portrait: dynamic(() =>
      import("./archive/intelligence-in-motion/portrait").then(
        (m) => m.Portrait,
      ),
    ),
  },
  {
    id: "marcus-in-motion",
    title: "Marcus in Motion",
    description:
      "Turn the head to see strands of grey hair become threads of orange light. The movement worked, but Marcus didn’t recognise himself in the face or its fixed smile.",
    process:
      "We used OpenAI Codex to help write the code. Python, NumPy and SciPy helped us reshape an existing 3D head to fit Marcus Warry’s photographs. We mapped the photos onto the surface with Node.js and Canvas. React and TypeScript handle rotation, while WebGL 2 shaders draw the hair, particles and pulses of light.",
    aiModel: null,
    credit: {
      label:
        "Adapted from Infinite, 3D Head Scan by Lee Perry-Smith · Triplegangers · CC BY 3.0",
      url: scanCredit.url,
    },
    Portrait: dynamic(() =>
      import("./archive/marcus-in-motion/portrait").then((m) => m.Portrait),
    ),
  },
  {
    id: "the-magic-mirror",
    title: "The Magic Mirror",
    description:
      "Become liquid metal, stardust or a figure from the other side in a mirror shaped by you. You can also explore with the camera off.",
    aiModel: null,
    credit: { label: "Made by The Ideas Shed" },
    artworkUrl: "https://mirror.theideasshed.com/",
  },
  {
    id: "the-impossible-playground",
    title: "The Impossible Playground",
    description:
      "A living sculpture of light. Move to attract it, drag to bend it and hold to pass into another of three impossible worlds.",
    aiModel: null,
    credit: { label: "Made by The Ideas Shed" },
    artworkUrl: "https://the-impossible-playground.vercel.app/",
  },
];

function ArtworkCover({
  artwork,
  onOpen,
}: {
  artwork: Artwork;
  onOpen: () => void;
}) {
  const cover = (
    <>
      <span className={s.preview}>
        <Image
          src={`/games/artworks/${artwork.id}/poster.webp`}
          alt=""
          fill
          sizes="(max-width: 700px) 92vw, (max-width: 1019px) 45vw, 29vw"
        />
      </span>
      <span className={s.open}>
        {artwork.artworkUrl ? "Open original artwork" : "Experience artwork"}
      </span>
    </>
  );

  if (artwork.artworkUrl) {
    return (
      <a
        className={s.cover}
        data-artwork={artwork.id}
        href={artwork.artworkUrl}
        target="_blank"
        rel="noopener"
        aria-label={`Open ${artwork.title} (opens in a new tab)`}
      >
        {cover}
      </a>
    );
  }

  return (
    <button
      type="button"
      className={s.cover}
      data-artwork={artwork.id}
      onClick={onOpen}
      aria-label={`Experience ${artwork.title}`}
    >
      {cover}
    </button>
  );
}

export function ArtworkGallery() {
  const dialog = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [selected, select] = useState<(typeof artworks)[number]>();
  const [large, setLarge] = useState(false);
  const Portrait = selected?.Portrait;

  function open(artwork: (typeof artworks)[number]) {
    select(artwork);
    dialog.current?.showModal();
  }

  return (
    <section
      id="digital-artworks"
      className={s.gallery}
      aria-labelledby="artworks-heading"
    >
      <div className={s.wrap}>
        <header className={s.heading}>
          <h2 id="artworks-heading">Digital Artworks</h2>
          <p>
            Shape a sculpture of light and explore portraits, a mirror that
            transforms your reflection and three worlds shaped by touch.
          </p>
        </header>
        <div className={s.grid}>
          {artworks.map((artwork) => (
            <article key={artwork.id} className={s.card}>
              <ArtworkCover artwork={artwork} onOpen={() => open(artwork)} />
              <div className={s.caption}>
                <h3>{artwork.title}</h3>
                <p>{artwork.description}</p>
                {artwork.process && (
                  <details className={s.process}>
                    <summary>How we built it</summary>
                    <p>{artwork.process}</p>
                  </details>
                )}
                <div className={s.credits}>
                  <p>AI model · {artwork.aiModel ?? "Unverified"}</p>
                  <p>
                    {"url" in artwork.credit ? (
                      <a href={artwork.credit.url}>{artwork.credit.label}</a>
                    ) : (
                      artwork.credit.label
                    )}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
      <dialog
        ref={dialog}
        className={s.viewer}
        aria-labelledby={titleId}
        data-large={large}
        onClose={() => {
          select(undefined);
          setLarge(false);
        }}
      >
        <header className={s.viewerBar}>
          <h3 id={titleId}>{selected?.title}</h3>
          <div className={s.actions}>
            <button type="button" onClick={() => setLarge(!large)}>
              {large ? "Smaller view" : "Larger view"}
            </button>
            <button
              type="button"
              onClick={() => dialog.current?.close()}
              autoFocus
            >
              Close
            </button>
          </div>
        </header>
        {selected && Portrait && (
          <div
            className={s.stage}
            style={{
              backgroundImage: `url(/games/artworks/${selected.id}/poster.webp)`,
            }}
          >
            <Portrait />
          </div>
        )}
      </dialog>
    </section>
  );
}
