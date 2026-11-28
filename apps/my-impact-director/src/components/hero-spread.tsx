"use client";
import { useEffect, useRef, type ReactNode } from "react";

function fitHeadline(spread: HTMLDivElement, hero: HTMLElement) {
  const title = spread.querySelector("h1");
  const column = Array.from(spread.children).find((child) =>
    child.contains(title),
  );
  if (!column || !title) return;
  title.style.removeProperty("font-size");
  const css = getComputedStyle(spread);
  const stacked = css.gridTemplateColumns.split(" ").length === 1;
  const other = Array.from(spread.children).find((child) => child !== column);
  const toolsHeight = hero.querySelector(".hero-tools")?.clientHeight || 0;
  const available =
    parseFloat(getComputedStyle(hero).minBlockSize) -
    toolsHeight -
    parseFloat(css.paddingTop) -
    parseFloat(css.paddingBottom) -
    (stacked && other
      ? other.getBoundingClientRect().height + parseFloat(css.rowGap)
      : 0) -
    (column.getBoundingClientRect().height -
      title.getBoundingClientRect().height);
  let high = parseFloat(getComputedStyle(title).fontSize);
  let low = Math.min(
    high,
    parseFloat(getComputedStyle(document.documentElement).fontSize) * 2.75,
  );
  if (title.offsetHeight <= available || high <= low) return;
  while (high - low > 1) {
    const mid = (low + high) / 2;
    title.style.fontSize = mid + "px";
    if (title.offsetHeight <= available) low = mid;
    else high = mid;
  }
  title.style.fontSize = low + "px";
}

/** Fit long headlines to the shared stage. Intrinsic height still wins at the readable floor. */
export function HeroSpread({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const spread = ref.current;
    const hero = spread?.parentElement;
    if (!hero || !spread) return;
    let frame = 0;
    let active = true;
    const schedule = () => {
      if (!active) return;
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => fitHeadline(spread, hero));
    };
    const resize = new ResizeObserver(schedule);
    resize.observe(hero);
    for (const child of spread.children) resize.observe(child);
    const content = new MutationObserver(schedule);
    content.observe(spread, {
      childList: true,
      characterData: true,
      subtree: true,
    });
    window.addEventListener("resize", schedule);
    document.fonts.ready.then(schedule);
    schedule();
    return () => {
      active = false;
      cancelAnimationFrame(frame);
      resize.disconnect();
      content.disconnect();
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return (
    <div ref={ref} className="hero-spread">
      {children}
    </div>
  );
}
