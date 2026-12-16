"use client";

import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { start } from "./loom";
import s from "./artwork.module.css";

const directory = "/games/artworks/human-intention";

export function HumanIntention({
  standalone = false,
}: {
  standalone?: boolean;
}) {
  const stage = useRef<HTMLDivElement>(null);
  const surface = useRef<HTMLCanvasElement>(null);
  const [alive, setAlive] = useState(false);
  const [paused, setPaused] = useState(false);
  const pause = useRef<((value: boolean) => void) | null>(null);

  useEffect(() => {
    const frame = stage.current!;
    const canvas = surface.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let stop: (() => void) | undefined;
    function enable() {
      const art = start(canvas);
      if (!art) return;
      const { draw } = art;
      let next = 0,
        last = 0,
        time = 0;
      let visible = false,
        frozen = false;
      let x = 0,
        y = 0,
        targetX = 0,
        targetY = 0;

      function animate(now: number) {
        next = requestAnimationFrame(animate);
        if (now - last < 1000 / 30 - 1) return;
        const dt = Math.min(0.08, (now - last) / 1000);
        last = now;
        const follow = 1 - Math.exp(-dt * 4.2);
        x += (targetX - x) * follow;
        y += (targetY - y) * follow;
        time += dt * 0.38;
        draw(time, x, y);
      }
      function schedule() {
        cancelAnimationFrame(next);
        last = performance.now();
        if (visible && !frozen && !document.hidden)
          next = requestAnimationFrame(animate);
      }
      function resize() {
        // Supersample fine lines even on a single-density display.
        const side = Math.min(1800, Math.round(frame.clientWidth * 2));
        if (!side) return;
        if (side !== canvas.width) canvas.width = canvas.height = side;
        draw(time, x, y);
        setAlive(true);
      }
      function point(e: PointerEvent) {
        if (frozen) return;
        const bounds = frame.getBoundingClientRect();
        targetX = ((e.clientX - bounds.left) / bounds.width - 0.5) * 1.3;
        targetY = ((e.clientY - bounds.top) / bounds.height - 0.5) * 1.3;
      }
      function release() {
        targetX = targetY = 0;
      }
      function steer(event: KeyboardEvent) {
        if (
          frozen ||
          !["ArrowUp", "ArrowDown", "ArrowRight", "ArrowLeft"].includes(
            event.key,
          )
        )
          return;
        event.preventDefault();
        const limit = (value: number) => Math.max(-0.65, Math.min(0.65, value));
        if (event.key === "ArrowUp") targetY = limit(targetY - 0.18);
        if (event.key === "ArrowDown") targetY = limit(targetY + 0.18);
        if (event.key === "ArrowLeft") targetX = limit(targetX - 0.18);
        if (event.key === "ArrowRight") targetX = limit(targetX + 0.18);
      }
      const observer = new IntersectionObserver(([entry]) => {
        visible = entry.isIntersecting;
        schedule();
      });
      const size = new ResizeObserver(resize);
      resize();
      size.observe(frame);
      observer.observe(frame);
      frame.addEventListener("pointerdown", point);
      frame.addEventListener("keydown", steer);
      frame.addEventListener("focusout", release);
      frame.addEventListener("pointermove", point);
      frame.addEventListener("pointerleave", release);
      document.addEventListener("visibilitychange", schedule);
      pause.current = (value) => {
        frozen = value;
        schedule();
      };
      return () => {
        pause.current = null;
        cancelAnimationFrame(next);
        size.disconnect();
        observer.disconnect();
        frame.removeEventListener("pointerdown", point);
        frame.removeEventListener("keydown", steer);
        frame.removeEventListener("focusout", release);
        frame.removeEventListener("pointermove", point);
        frame.removeEventListener("pointerleave", release);
        document.removeEventListener("visibilitychange", schedule);
        art.dispose();
      };
    }
    function disable() {
      stop?.();
      stop = undefined;
      setAlive(false);
      setPaused(false);
    }
    function refresh() {
      disable();
      if (!motion.matches) stop = enable();
    }
    function lost(e: Event) {
      e.preventDefault();
      disable();
    }
    refresh();
    motion.addEventListener("change", refresh);
    canvas.addEventListener("webglcontextlost", lost);
    canvas.addEventListener("webglcontextrestored", refresh);
    return () => {
      stop?.();
      motion.removeEventListener("change", refresh);
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", refresh);
    };
  }, []);

  return (
    <div
      ref={stage}
      className={s.stage}
      data-live={alive || undefined}
      data-gallery={standalone || undefined}
    >
      <Image
        className={s.hand}
        src={directory + "/gesture.webp"}
        alt="A hand draws a single orange thread into a twisting, translucent sculpture of light."
        width={1254}
        height={1254}
        unoptimized
        preload
      />
      <Image
        className={s.still}
        src={directory + "/weave.webp"}
        alt=""
        width={1440}
        height={1440}
        sizes={standalone ? "100vmin" : "(max-width:760px) 100vw, 53vw"}
        preload
      />
      <canvas ref={surface} aria-hidden="true" />
      {alive && (
        <button
          type="button"
          aria-description={
            paused ? undefined : "Use the arrow keys to shape the sculpture."
          }
          aria-label={paused ? "Play artwork" : "Pause artwork"}
          onClick={() => {
            pause.current?.(!paused);
            setPaused(!paused);
          }}
        >
          <svg
            aria-hidden="true"
            width="15"
            height="15"
            viewBox="0 0 16 16"
            fill="currentColor"
          >
            <path d={paused ? "M4 2v12L14 8Z" : "M4 2h3v12H4zM10 2h3v12h-3z"} />
          </svg>
        </button>
      )}
    </div>
  );
}
