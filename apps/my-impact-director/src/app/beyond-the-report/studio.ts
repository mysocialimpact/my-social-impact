import { useEffect, useRef } from "react";

// Keep the canvases local to each exhibit. A scene settles after each interaction,
// and never needs a scroll listener, a background render loop or an animation library.
export type Draw = (
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  time: number,
  step: number,
  still: boolean,
) => void;
export function useStage(draw: Draw) {
  const ref = useRef<HTMLCanvasElement>(null);
  const paint = useRef(draw);
  const render = useRef(() => {});
  useEffect(() => {
    paint.current = draw;
    render.current();
  }, [draw]);
  useEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const motion = matchMedia("(prefers-reduced-motion: reduce)");
    let visible = false,
      id = 0,
      time = 0,
      previous = 0,
      end = 0;
    const loop = (now: number) => {
      id = 0;
      if (!visible || document.hidden) return;
      if (!motion.matches && now - previous < 27) {
        id = requestAnimationFrame(loop);
        return;
      }
      let dt = Math.min((now - previous) / 1000, 0.055);
      previous = now;
      if (!motion.matches) time += dt;
      ctx.clearRect(0, 0, canvas.clientWidth, canvas.clientHeight);
      paint.current(
        ctx,
        canvas.clientWidth,
        canvas.clientHeight,
        time,
        dt,
        motion.matches,
      );
      if (!motion.matches && now < end) id = requestAnimationFrame(loop);
    };
    function wake() {
      if (!visible) return;
      end = performance.now() + 2800;
      if (!id) id = requestAnimationFrame(loop);
    }
    const fit = () => {
      const ratio = Math.min(devicePixelRatio, 2, 2400 / canvas.clientWidth);
      canvas.width = Math.round(canvas.clientWidth * ratio);
      canvas.height = Math.round(canvas.clientHeight * ratio);
      ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
      if (!visible && canvas.width && canvas.height)
        paint.current(
          ctx,
          canvas.clientWidth,
          canvas.clientHeight,
          time,
          0,
          true,
        );
      wake();
    };
    const io = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting;
        if (visible) wake();
      },
      { rootMargin: "80px" },
    );
    io.observe(canvas);
    const ro = new ResizeObserver(fit);
    ro.observe(canvas);
    render.current = wake;
    motion.addEventListener("change", wake);
    document.addEventListener("visibilitychange", wake);
    return () => {
      cancelAnimationFrame(id);
      io.disconnect();
      ro.disconnect();
      motion.removeEventListener("change", wake);
      document.removeEventListener("visibilitychange", wake);
    };
  }, []);
  return { ref, render };
}
