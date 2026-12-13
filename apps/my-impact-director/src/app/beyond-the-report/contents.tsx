"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { makeScan } from "./scan";
import s from "./feature.module.css";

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
const links = [
  ["opening", "Vision"],
  ["purpose", "Purpose"],
  ["brief", "Intelligence"],
  ["context", "Your role"],
  ["dashboard", "Dashboard"],
  ["methods", "Expertise"],
  ["report", "Start today"],
];
export function Contents() {
  const [open, setOpen] = useState(false);
  const trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (open)
      document.querySelector<HTMLAnchorElement>("#vision-nav a")?.focus();
  }, [open]);
  return (
    <header
      className={s.mast}
      onKeyDown={(e) => {
        if (e.key === "Escape") {
          setOpen(false);
          trigger.current?.focus();
        }
      }}
    >
      <div className={s.wrap}>
        <a href="/" aria-label="My Impact Director home">
          <Image
            src="/brand/my-impact-director-dark.svg"
            alt="My Impact Director"
            width={168}
            height={55}
            priority
          />
        </a>
        <nav id="vision-nav" aria-label="Explore the vision" data-open={open}>
          {links.map(([id, title]) => (
            <a key={id} href={"#" + id} onClick={() => setOpen(false)}>
              {title}
            </a>
          ))}
        </nav>
        <a className={s.talk} href="/about#contact">
          Talk to Marcus <Arrow angle={-45} />
        </a>
        <button
          className={s.menu}
          ref={trigger}
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          aria-controls="vision-nav"
          aria-label={open ? "Close menu" : "Open menu"}
        >
          <span />
          <span />
        </button>
      </div>
    </header>
  );
}

export function Portrait() {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, pause] = useState(false);

  const stop = useRef(false);
  const goal = useRef({ yaw: -1.19, pitch: -0.09, down: false, x: 0, y: 0 });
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
    function request() {
      if (active && visible && scan && !id && !document.hidden)
        id = requestAnimationFrame(tick);
    }
    function tick(now: number) {
      id = 0;
      if (!visible || !scan) return;
      const dt = Math.min(0.05, (now - prev) / 1000);
      const target = goal.current;
      if (dt < 0.029 && !target.down && !stop.current) {
        request();
        return;
      }
      prev = now;
      if (!stop.current) time += dt;
      const k = motion.matches ? 1 : 1 - Math.exp(-dt * 11);
      yaw += (target.yaw - yaw) * k;
      pitch += (target.pitch - pitch) * k;
      energy += ((target.down && !motion.matches ? 0.55 : 0) - energy) * k;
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
      request();
    });
    io.observe(el);
    function lost(e: Event) {
      e.preventDefault();
      setReady(false);
      drawn = false;
      scan = undefined;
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
    function load() {
      fetch("/beyond/scan.bin")
        .then((r) => r.arrayBuffer())
        .then((data) => {
          if (!active) return;
          scan = makeScan(el, data);
          if (!scan) return;
          scan.resize();
          request();
        })
        .catch(() => {
          if (active) setReady(false);
        });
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
  function rotate(step: number) {
    goal.current.yaw = Math.max(-1.7, Math.min(1.7, goal.current.yaw + step));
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
        aria-label="Digital portrait. Drag or use left and right arrow keys to rotate. Home resets."
        tabIndex={ready ? 0 : -1}
        onPointerDown={(e) => {
          if (!e.isPrimary) return;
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
          if (!g.down || !e.isPrimary) return;
          g.yaw = Math.max(
            -1.7,
            Math.min(
              1.7,
              g.yaw + ((e.clientX - g.x) * 3) / e.currentTarget.clientWidth,
            ),
          );
          g.pitch = Math.max(
            -0.42,
            Math.min(0.3, g.pitch + (e.clientY - g.y) * 0.003),
          );
          g.x = e.clientX;
          g.y = e.clientY;
          redraw.current();
        }}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key === "Home")
            Object.assign(goal.current, { yaw: -1.19, pitch: -0.09 });
          else if (e.key === "ArrowLeft" || e.key === "ArrowRight")
            rotate(e.key === "ArrowLeft" ? -0.16 : 0.16);
          else return;
          e.preventDefault();
          redraw.current();
        }}
      />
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
              Object.assign(goal.current, { yaw: -1.19, pitch: -0.09 });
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
