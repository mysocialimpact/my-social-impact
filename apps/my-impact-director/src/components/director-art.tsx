"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import s from "@/app/director.module.css";

const Portrait = dynamic(
  () => import("@/app/beyond-the-report/contents").then((mod) => mod.Portrait),
  { ssr: false },
);
export function Mind() {
  const frame = useRef<HTMLDivElement>(null);
  const [show, load] = useState(false);
  useEffect(() => {
    const watch = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          load(true);
          watch.disconnect();
        }
      },
      { rootMargin: "450px" },
    );
    watch.observe(frame.current!);
    return () => watch.disconnect();
  }, []);
  return (
    <div className={s.mind} ref={frame}>
      {show ? <Portrait identity="marcus" /> : <div className={s.poster} />}
    </div>
  );
}

// The particles inherit their position and luminosity from the actual hands.
// The print remains visible without canvas, scripting or motion.
export function Connection() {
  const frame = useRef<HTMLDivElement>(null),
    image = useRef<HTMLImageElement>(null),
    canvas = useRef<HTMLCanvasElement>(null);
  const [paused, pause] = useState(false);
  const [reduced, reduce] = useState(false);
  useEffect(() => {
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const update = () => reduce(motion.matches);
    update();
    motion.addEventListener("change", update);
    return () => motion.removeEventListener("change", update);
  }, []);
  useEffect(() => {
    const artwork = frame.current!,
      photo = image.current!,
      surface = canvas.current!,
      ctx = surface.getContext("2d");
    if (!ctx) return;
    const still = paused || reduced;
    const side = 720;
    surface.width = surface.height = side;
    const points: {
      x: number;
      y: number;
      fall: number;
      phase: number;
      size: number;
      color: string;
    }[] = [];
    let next = 0,
      last = 0,
      visible = false,
      elapsed = 0,
      seed = 2450,
      px = -500,
      py = -500;
    function random() {
      seed = (seed * 16807) % 2147483647;
      return seed / 2147483647;
    }
    function sample() {
      const copy = document.createElement("canvas");
      copy.width = copy.height = side;
      const brush = copy.getContext("2d");
      if (!brush || !photo.naturalWidth) return;
      brush.drawImage(photo, 0, 0, side, side);
      const pixels = brush.getImageData(0, 0, side, side).data;
      points.length = 0;
      for (let y = 0; y < 420; y += 2)
        for (let x = 0; x < side; x += 2) {
          const offset = (y * side + x) * 4;
          const fall = Math.min(
            1,
            Math.max(0, (350 - y + (x - 435) * 0.36) / 260),
          );
          if (
            !fall ||
            pixels[offset + 3] < 110 ||
            random() > 0.18 + fall * 0.56
          )
            continue;
          const spread = fall ** 2 * random();
          const light = pixels[offset];
          const grey = Math.min(255, light * 1.75 + 20);
          const color =
            random() > 0.44 + fall * 0.35
              ? "rgb(" + grey + "," + grey + "," + grey + ")"
              : random() < 0.24
                ? "#ffd5ad"
                : light > 94
                  ? "#ff7c38"
                  : "#f6490d";
          points.push({
            x: x + spread * (random() - 0.47) * 390,
            y: y + spread * (random() - 0.48) * 165,
            phase: random() * 6.28,
            fall,
            size: 0.6 + random() * 1.9,
            color,
          });
        }
      draw(0);
    }
    function draw(t: number) {
      if (!ctx) return;
      next = 0;
      if (!visible || !points.length) return;
      if (t && t - last < 40 && !still) {
        next = requestAnimationFrame(draw);
        return;
      }
      elapsed += Math.min(65, Math.max(t - last, 0)) * 0.001;
      last = t;
      ctx.clearRect(0, 0, side, side);
      for (const p of points) {
        const dx = p.x - px,
          dy = p.y - py;
        const push = still
          ? 0
          : Math.max(0, 1 - (dx * dx + dy * dy) / 18000) ** 2 * 1.2;
        const wind = still
          ? 0
          : Math.sin(p.phase * 0.4 + elapsed * 1.28 + p.y * 0.02);
        const x = p.x + dx * push + wind * 15 * p.fall;
        const y =
          p.y +
          dy * push +
          (still ? 0 : Math.cos(p.phase + elapsed) * 6 * p.fall);
        ctx.globalAlpha = Math.min(1, p.fall * 3) * (0.84 + wind * 0.16);
        ctx.fillStyle = p.color;
        ctx.fillRect(x, y, p.size, p.size);
      }
      if (!still) next = requestAnimationFrame(draw);
    }
    const move = (e: PointerEvent) => {
      const r = surface.getBoundingClientRect();
      px = ((e.clientX - r.left) * side) / r.width;
      py = ((e.clientY - r.top) * side) / r.height;
    };
    const leave = () => {
      px = py = -500;
    };
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      cancelAnimationFrame(next);
      if (visible) draw(0);
    });
    watch.observe(artwork);
    if (photo.complete) sample();
    else photo.addEventListener("load", sample);
    artwork.addEventListener("pointermove", move);
    artwork.addEventListener("pointerleave", leave);
    return () => {
      cancelAnimationFrame(next);
      watch.disconnect();
      photo.removeEventListener("load", sample);
      artwork.removeEventListener("pointermove", move);
      artwork.removeEventListener("pointerleave", leave);
    };
  }, [paused, reduced]);
  return (
    <div ref={frame} className={s.art} data-paused={paused}>
      <div className={s.orbit} aria-hidden="true">
        <span />
        <span />
        <span />
      </div>
      <div className={s.sun} />
      <Image
        src="/brand/excellence/hands.png"
        ref={image}
        alt="Two hands clasped, one dissolving into a stream of orange particles."
        width={1254}
        height={1254}
        sizes="(max-width:760px) 100vw, 53vw"
        preload
      />
      <canvas ref={canvas} aria-hidden="true" />
      {!reduced && (
        <button
          type="button"
          onClick={() => pause(!paused)}
          aria-label={paused ? "Play particles" : "Pause particles"}
        >
          <svg
            viewBox="0 0 16 16"
            width="15"
            height="15"
            aria-hidden="true"
            fill="currentColor"
          >
            <path d={paused ? "M4 2v12L14 8Z" : "M4 2h3v12H4zM10 2h3v12h-3z"} />
          </svg>
        </button>
      )}
    </div>
  );
}
