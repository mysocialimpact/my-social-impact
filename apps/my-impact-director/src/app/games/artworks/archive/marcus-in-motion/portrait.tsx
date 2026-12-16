"use client";
import { useEffect, useRef, useState } from "react";
import type { makeScan } from "./scan";
import s from "./portrait.module.css";

export function Arrow({ angle = 0 }: { angle?: number }) {
  return (
    <svg
      aria-hidden="true"
      width="22"
      height="22"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      style={{ transform: "rotate(" + angle + "deg)" }}
    >
      <path d="M2 12h19m-8-8 8 8-8 8" />
    </svg>
  );
}
const original = { yaw: 0.145, pitch: -0.025 };

export function Portrait() {
  const start = original;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const [paused, pause] = useState(false);

  const stop = useRef(false);
  const goal = useRef({ ...start, down: false, x: 0, y: 0 });
  const redraw = useRef(() => {});
  useEffect(() => {
    const el = canvas.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => {
      pause(motion.matches);
      stop.current = motion.matches;
      redraw.current();
    };
    changed();
    motion.addEventListener("change", changed);
    let drawn = false,
      active = true,
      visible = false,
      id = 0,
      prev = 0,
      time = 0,
      energy = 0;
    let yaw = goal.current.yaw,
      pitch = goal.current.pitch;
    let scan: ReturnType<typeof makeScan>;
    let slow = 0,
      compact = false;
    function request() {
      if (active && visible && scan && !id && !document.hidden)
        id = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      id = 0;
      if (!visible || !scan || document.hidden) return;
      const gap = now - prev;
      const dt = Math.min(0.05, gap / 1000);
      const target = goal.current;
      if (dt < 0.029 && !target.down && !stop.current) {
        request();
        return;
      }
      // Reduce detail after sustained missed frames.
      if (!compact && drawn && !stop.current && !target.down) {
        slow = Math.max(0, slow + (gap > 55 ? 1 : -2));
        if (slow >= 10) {
          slow = 0;
          compact = true;
          scan.reduceLoad();
        }
      }
      prev = now;
      if (!stop.current) time += dt;
      const k = motion.matches ? 1 : 1 - Math.exp(-dt * 11);
      yaw += (target.yaw - yaw) * k;
      pitch += (target.pitch - pitch) * k;
      energy += ((target.down && !stop.current ? 0.55 : 0) - energy) * k;

      scan.draw(time, yaw + 0.04 * Math.sin(0.52 * time), pitch, energy);
      if (!drawn) {
        setReady(true);
        drawn = true;
      }
      if (
        !stop.current ||
        Math.abs(yaw - target.yaw) +
          Math.abs(pitch - target.pitch) +
          Math.abs(energy) >
          0.001
      )
        request();
    }
    const io = new IntersectionObserver((e) => {
      visible = e[0].isIntersecting;
      if (!visible) slow = 0;
      request();
    });
    io.observe(el);
    function lost(e: Event) {
      e.preventDefault();
      setReady(false);
      drawn = false;
      scan = undefined;
      generation++;
    }
    function restored() {
      if (!active) return;
      load();
    }
    el.addEventListener("webglcontextlost", lost);
    el.addEventListener("webglcontextrestored", restored);
    const ro = new ResizeObserver(() => {
      scan?.resize();
      request();
    });
    ro.observe(el);
    redraw.current = request;
    document.addEventListener("visibilitychange", request);
    let generation = 0;
    async function load() {
      const current = ++generation;
      try {
        const { loadScan, makeScan } = await import("./scan");
        const data = await loadScan();
        if (!active || generation !== current) return;
        scan = makeScan(el, data);
        setFailed(!scan);
        compact = false;
        slow = 0;
        scan?.resize();
        request();
      } catch {
        if (active && generation === current) {
          setReady(false);
          setFailed(true);
        }
      }
    }
    load();
    return () => {
      el.removeEventListener("webglcontextlost", lost);
      el.removeEventListener("webglcontextrestored", restored);
      active = false;
      motion.removeEventListener("change", changed);
      document.removeEventListener("visibilitychange", request);
      cancelAnimationFrame(id);
      ro.disconnect();
      io.disconnect();
      scan?.dispose();
    };
  }, []);
  function turn(step: number) {
    const limit = 1.7;
    goal.current.yaw = Math.max(
      -limit,
      Math.min(limit, goal.current.yaw + step),
    );
  }
  function rotate(step: number) {
    turn(step);
    redraw.current();
  }
  function release() {
    goal.current.down = false;
    redraw.current();
  }
  return (
    <div className={s.portrait} data-ready={ready}>
      <canvas
        ref={canvas}
        aria-label={
          "3D portrait with a human half and an orange neural network." +
          (ready ? " Drag or use arrow keys to rotate. Home resets." : "")
        }
        tabIndex={ready ? 0 : -1}
        onPointerDown={(e) => {
          if (!ready || !e.isPrimary) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          Object.assign(goal.current, {
            down: true,
            x: e.clientX,
            y: e.clientY,
          });
          redraw.current();
        }}
        onPointerMove={(e) => {
          const g = goal.current;
          if (!ready || !e.isPrimary) return;
          if (!g.down) return;
          turn(((e.clientX - g.x) * 3) / e.currentTarget.clientWidth);
          const dy = e.clientY - g.y;
          g.pitch = Math.max(-0.42, Math.min(0.3, g.pitch + dy * 0.003));
          g.x = e.clientX;
          g.y = e.clientY;
          redraw.current();
        }}
        onDoubleClick={() => {
          Object.assign(goal.current, start);
          redraw.current();
        }}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key === "Home") Object.assign(goal.current, start);
          else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
            rotate(e.key === "ArrowLeft" ? -0.16 : 0.16);
          else if (e.key === "ArrowUp" || e.key === "ArrowDown")
            goal.current.pitch = Math.max(
              -0.42,
              Math.min(
                0.3,
                goal.current.pitch + (e.key === "ArrowUp" ? -0.1 : 0.1),
              ),
            );
          else return;
          e.preventDefault();
          redraw.current();
        }}
      />
      {failed && (
        <p role="status" className={s.fallback}>
          To rotate the portrait, open this page in a browser with WebGL 2
          enabled.
        </p>
      )}
      {ready && (
        <div className={s.motion}>
          <button
            aria-label="Rotate portrait left"
            onClick={() => rotate(-0.4)}
          >
            <Arrow angle={180} />
          </button>
          <button
            onClick={() => {
              Object.assign(goal.current, start);
              redraw.current();
            }}
            aria-label="Drag to rotate. Reset portrait"
            title="Reset portrait"
          >
            Drag to rotate
          </button>
          <button
            aria-label="Rotate portrait right"
            onClick={() => rotate(0.4)}
          >
            <Arrow />
          </button>
          <button
            aria-label={paused ? "Play motion" : "Pause motion"}
            onClick={() => {
              pause(!paused);
              stop.current = !paused;
              redraw.current();
            }}
          >
            <svg
              width="16"
              height="16"
              viewBox="0 0 16 16"
              fill="currentColor"
              aria-hidden="true"
            >
              {paused ? (
                <path d="M4 2v12l9-6z" />
              ) : (
                <path d="M4 2h2.6v12H4zm5.4 0H12v12H9.4z" />
              )}
            </svg>
          </button>
        </div>
      )}
    </div>
  );
}
