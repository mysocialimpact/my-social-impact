"use client";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import { makeScan } from "./scan";
import { profiles, type PortraitKey } from "./portrait/profiles";
import type { makePortrait } from "./portrait/renderer";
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

const original = { yaw: -1.19, pitch: -0.09 };
const frontal = { yaw: 0, pitch: 0 };

export function Portrait({ identity }: { identity?: PortraitKey }) {
  const profile = identity && profiles[identity];
  const start = profile ? frontal : original;
  const canvas = useRef<HTMLCanvasElement>(null);
  const [ready, setReady] = useState(false);
  const [paused, pause] = useState(false);

  const stop = useRef(false);
  const played = useRef(false);
  const goal = useRef({ ...start, down: false, x: 0, y: 0 });
  const hover = useRef({ x: 0, y: 0, strength: 0 });
  const redraw = useRef(() => {});
  useEffect(() => {
    const el = canvas.current!;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    const changed = () => {
      hover.current.strength = 0;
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
    let scan: ReturnType<typeof makeScan | typeof makePortrait>;
    let pressure = 0,
      px = 0,
      py = 0;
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
      // Respond to sustained missed frames, never a single stutter. On
      // software renderers keep a still frame with manual orbit and Play.
      if ("reduceLoad" in scan && drawn && !stop.current && !target.down) {
        slow = Math.max(0, slow + (gap > (compact ? 125 : 55) ? 1 : -2));
        if (slow >= 10) {
          slow = 0;
          if (!compact) {
            compact = true;
            scan.reduceLoad();
          } else if (!played.current) {
            stop.current = true;
            pause(true);
          }
        }
      }
      prev = now;
      if (!stop.current) time += dt;
      const k =
        motion.matches || (profile && stop.current)
          ? 1
          : 1 - Math.exp(-dt * 11);
      yaw += (target.yaw - yaw) * k;
      pitch += (target.pitch - pitch) * k;
      energy += ((target.down && !stop.current ? 0.55 : 0) - energy) * k;
      if (profile) {
        const cursor = hover.current;
        const follow = pressure < 0.01 ? 1 : k;
        px += (cursor.x - px) * follow;
        py += (cursor.y - py) * follow;
        pressure += ((stop.current ? 0 : cursor.strength) - pressure) * k;
        scan.draw(
          time,
          yaw + 0.012 * Math.sin(0.52 * time) + 0.00004 * pressure * px,
          pitch + 0.00002 * pressure * py,
          energy,
          px,
          py,
          pressure,
        );
      } else {
        scan.draw(time, yaw + 0.04 * Math.sin(0.52 * time), pitch, energy);
      }
      if (!drawn) {
        setReady(true);
        drawn = true;
      }
      if (
        !stop.current ||
        Math.abs(yaw - target.yaw) +
          Math.abs(pitch - target.pitch) +
          Math.abs(energy) +
          pressure >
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
        if (profile) {
          const photo = new window.Image();
          photo.src = profile.photo;
          const [{ makePortrait }, calibration] = await Promise.all([
            import("./portrait/renderer"),
            profile.load(),
            photo.decode(),
          ]);
          if (!active || generation !== current) return;
          compact = false;
          slow = 0;
          scan = makePortrait(el, photo, calibration);
        } else {
          const response = await fetch("/beyond/scan.bin");
          if (!response.ok) return;
          const data = await response.arrayBuffer();
          if (!active || generation !== current) return;
          scan = makeScan(el, data);
        }
        scan?.resize();
        request();
      } catch {
        if (active && generation === current) setReady(false);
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
  }, [profile]);
  // Limit the camera orbit to angles covered by the source photograph.
  function turn(step: number) {
    const limit = profile ? 0.23 : 1.7;
    goal.current.yaw = Math.max(
      -limit,
      Math.min(limit, goal.current.yaw + step * (profile ? 0.3 : 1)),
    );
  }
  function rotate(step: number) {
    turn(step);
    redraw.current();
  }
  function release() {
    hover.current.strength = 0;
    goal.current.down = false;
    redraw.current();
  }
  return (
    <div className={s.portrait} data-ready={ready} data-identity={identity}>
      {profile && !ready && (
        <div
          className={s.poster}
          style={{ backgroundImage: `url(${profile.poster})` }}
          aria-hidden="true"
        />
      )}
      <canvas
        ref={canvas}
        aria-label={
          (profile
            ? `Portrait of ${profile.name} dissolving into orange particles.`
            : "Digital portrait.") +
          (ready
            ? " Drag or use left and right arrow keys to rotate. Home resets."
            : "")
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
          if (profile && !stop.current) {
            const rect = e.currentTarget.getBoundingClientRect();
            const scale = 1120 / rect.height;
            hover.current = {
              x: (e.clientX - rect.left - rect.width / 2) * scale,
              y: (e.clientY - rect.top - rect.height / 2) * scale,
              strength: 1,
            };
            redraw.current();
          }
          if (!g.down) return;
          turn(((e.clientX - g.x) * 3) / e.currentTarget.clientWidth);
          const dy = e.clientY - g.y;
          g.pitch = profile
            ? Math.max(-0.09, Math.min(0.09, g.pitch + dy * 0.0008))
            : Math.max(-0.42, Math.min(0.3, g.pitch + dy * 0.003));
          g.x = e.clientX;
          g.y = e.clientY;
          redraw.current();
        }}
        onPointerLeave={() => {
          hover.current.strength = 0;
        }}
        onLostPointerCapture={release}
        onKeyDown={(e) => {
          if (e.key === "Home") Object.assign(goal.current, start);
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
              hover.current.strength = 0;
              if (paused) played.current = true;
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
