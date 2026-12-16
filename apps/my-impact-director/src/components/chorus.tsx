"use client";
import Image from "next/image";
import { useEffect, useRef } from "react";
import s from "@/app/director.module.css";

// Each family of contours winds below the portrait and enters the same fold.
// A link in the adjacent list picks out its own strand in the weave.
function thread(family: number, i: number) {
  const t = i / 21;
  const a = family * Math.PI * 0.4 + t * 0.98;
  const u = Math.round(Math.sin(a) * 100),
    v = Math.round(Math.cos(a) * 100);
  // Reflect the control points at the joins to keep the strands tangent.
  const rise = 748 - v;
  const bend = 960 + Math.round(u * 0.45);
  return `M-40 ${632 + 2 * u}
    C${202 + v} ${661 + u * 2} ${220 - v} ${bend} 522 ${rise}
    C${673 + v / 2} ${rise + (rise - bend) / 2} ${762 - u} ${710 + v} 864 ${665 + u / 3}
    S970 644 1000 615`;
}

const curves = Array.from({ length: 5 }, (_, j) =>
  Array.from({ length: 22 }, (_, i) => thread(j, i)),
);

export function Chorus() {
  const portrait = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const frame = portrait.current!;
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          frame.dataset.entered = "true";
          observer.disconnect();
        }
      },
      { threshold: 0.12 },
    );
    observer.observe(frame);
    return () => observer.disconnect();
  }, []);
  return (
    <div ref={portrait} className={s.chorus} aria-hidden="true">
      <Image
        src="/games/artworks/human-intention/chorus.webp"
        alt=""
        width={1254}
        height={1254}
        sizes="(max-width:760px) 100vw, 52vw"
      />
      <svg viewBox="0 0 1000 1000" fill="none">
        <defs>
          <linearGradient id="amber-thread">
            <stop stopColor="#ff3903" />
            <stop offset=".36" stopColor="#ff6b19" />
            <stop offset=".52" stopColor="#ffddb5" />
            <stop offset=".61" stopColor="#ff5722" />
            <stop offset=".8" stopColor="#ff4615" />
            <stop offset="1" stopColor="#ff4e00" stopOpacity="0" />
          </linearGradient>
        </defs>
        {curves.map((bundle, j) => (
          <g key={j} stroke="url(#amber-thread)">
            {bundle.map((d, i) => (
              <path key={i} d={d} strokeWidth={i % 7 === 0 ? 1.8 : 0.96} />
            ))}
            <path
              d={bundle[7]}
              className={s.light}
              pathLength="100"
              strokeWidth="3"
              stroke="#ffddae"
            />
          </g>
        ))}
      </svg>
    </div>
  );
}
