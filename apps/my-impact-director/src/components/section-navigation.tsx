"use client";

import { useEffect, useRef, useState } from "react";
import { Arrow } from "./icons";

const sections = [
  ["opening", "Vision"],
  ["purpose", "Purpose"],
  ["brief", "Intelligence"],
  ["context", "Your role"],
  ["dashboard", "Dashboard"],
  ["methods", "Expertise"],
  ["report", "Start today"],
];

// Use the rendered positions. Several of the interactive sections change height
// when a reader changes their brief, and a reset remounts parts of the article.
export function SectionNavigation({ dismiss }: { dismiss: () => void }) {
  const [active, setActive] = useState("opening");
  const [earlier, showEarlier] = useState(false);
  const [later, showLater] = useState(false);
  const strip = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const bar = strip.current;
    const main = document.getElementById("main");
    if (!bar || !main) return;
    let frame = 0;
    const update = () => {
      frame = 0;
      const edge = bar.getBoundingClientRect().bottom + 26;
      const section = sections.findLast(([id]) => {
        const target = document.getElementById(id);
        return target && target.getBoundingClientRect().top <= edge;
      });
      setActive(section?.[0] ?? "opening");
    };
    function schedule() {
      if (!frame) frame = requestAnimationFrame(update);
    }
    const checkEdges = () => {
      showEarlier(bar.scrollLeft > 1);
      showLater(bar.scrollLeft + bar.clientWidth < bar.scrollWidth - 1);
    };
    const observer = new ResizeObserver(() => {
      checkEdges();
      schedule();
    });
    bar.addEventListener("scroll", checkEdges, { passive: true });
    observer.observe(main);
    observer.observe(bar);
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("pageshow", schedule);
    schedule();
    return () => {
      observer.disconnect();
      bar.removeEventListener("scroll", checkEdges);
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("pageshow", schedule);
    };
  }, []);
  useEffect(() => {
    const bar = strip.current;
    const link = bar?.querySelector<HTMLElement>("[aria-current]");
    if (!bar || !link) return;
    const reveal = () => {
      const rect = link.getBoundingClientRect();
      const bounds = bar.getBoundingClientRect();
      if (rect.left < bounds.left + 48 || rect.right > bounds.right - 48)
        bar.scrollBy({
          left: rect.left - bounds.left + (rect.width - bounds.width) / 2,
        });
    };
    reveal();
    window.addEventListener("resize", reveal);
    return () => window.removeEventListener("resize", reveal);
  }, [active]);
  function page(direction: number) {
    const bar = strip.current;
    if (bar) bar.scrollBy({ left: direction * (bar.clientWidth - 142) });
  }
  return (
    <nav id="vision-nav" aria-label="Explore the vision" onClick={dismiss}>
      <div className="vision-nav-row">
        <button
          className="vision-pager"
          type="button"
          hidden={!earlier}
          aria-label="Show earlier sections"
          onClick={() => page(-1)}
        >
          <Arrow />
        </button>
        <div ref={strip} className="vision-sections">
          {sections.map(([id, label], i) => (
            <a
              key={id}
              href={"#" + id}
              aria-current={active === id ? "location" : undefined}
            >
              <span aria-hidden="true">0{i + 1}</span>
              {label}
            </a>
          ))}
          <a className="vision-contact" href="/about#contact">
            Talk to Marcus <Arrow diagonal />
          </a>
        </div>
        <button
          className="vision-pager"
          type="button"
          hidden={!later}
          aria-label="Show later sections"
          onClick={() => page(1)}
        >
          <Arrow />
        </button>
      </div>
    </nav>
  );
}
