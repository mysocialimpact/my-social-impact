"use client";

import { createPortal } from "react-dom";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";

type Chapter = { id: string; label: string };

function openChapter(id: string, smooth: boolean) {
  const target = document.getElementById(id);
  if (!target) return;
  for (let node: HTMLElement | null = target; node; node = node.parentElement) {
    if (node instanceof HTMLDetailsElement) node.open = true;
  }
  if (!target.hasAttribute("tabindex")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({
    behavior:
      smooth && !matchMedia("(prefers-reduced-motion: reduce)").matches
        ? "smooth"
        : "instant",
    block: "start",
  });
}

export function SectionNavigation() {
  const path = usePathname();
  const [chapters, setChapters] = useState<Chapter[] | null>(null);
  const [active, setActive] = useState("");
  const [desktopSlot, setDesktopSlot] = useState<HTMLElement | null>(null);
  const bar = useRef<HTMLElement>(null);

  useEffect(() => {
    let frame = 0;
    let scanFrame = 0;
    let targets: HTMLElement[] = [];
    let initialHash = path === "/shared" ? "" : location.hash.slice(1);
    const headerSlot = document.getElementById("desktop-chapter-menu");
    setDesktopSlot(headerSlot);
    const locate = () => {
      const sticky =
        bar.current?.offsetHeight &&
        getComputedStyle(bar.current).position === "sticky";
      const edge =
        (sticky
          ? bar.current!.getBoundingClientRect().bottom
          : (document
              .querySelector(".global-workspace")
              ?.getBoundingClientRect().bottom ??
            document.querySelector(".site-header")?.getBoundingClientRect()
              .bottom ??
            0)) + 18;
      const current = targets
        .filter((el) => el.getBoundingClientRect().top <= edge)
        .at(-1);
      setActive(current?.id ?? "");
    };
    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(locate);
    };
    const collect = () => {
      const opening = document.querySelector<HTMLElement>("#main .page-hero");
      if (opening && !opening.id) opening.id = "page-opening";
      const entries = Array.from(
        document.querySelectorAll<HTMLElement>("[data-chapter][id]"),
      ).filter((el) => el.getClientRects().length && !el.closest("[hidden]"));
      // A single destination (or just an introduction and global feedback) needs no index.
      targets = entries.some(
        (el) => !el.matches(".page-hero, #public-feedback"),
      )
        ? entries
        : [];
      const next = targets.map((el) => ({
        id: el.id,
        label: el.dataset.chapter!,
      }));
      setChapters((old) =>
        old?.length === next.length &&
        old.every(
          (item, i) => item.id === next[i].id && item.label === next[i].label,
        )
          ? old
          : next,
      );
      schedule();
    };
    const rescan = () => {
      cancelAnimationFrame(scanFrame);
      scanFrame = requestAnimationFrame(collect);
    };
    const resize = new ResizeObserver(() => {
      const height = bar.current?.offsetHeight ?? 0;
      document.documentElement.style.setProperty(
        "--section-nav-height",
        height + "px",
      );
      if (
        initialHash &&
        (height || headerSlot?.getClientRects().length) &&
        document.getElementById(initialHash)
      ) {
        document
          .getElementById(initialHash)
          ?.scrollIntoView({ behavior: "instant" });
        initialHash = "";
      }
      schedule();
    });
    if (bar.current) resize.observe(bar.current);
    const main = document.getElementById("main");
    if (main) resize.observe(main);
    const observer = new MutationObserver(rescan);
    if (main)
      observer.observe(main, {
        childList: true,
        subtree: true,
        attributes: true,
        attributeFilter: ["open", "hidden", "data-chapter"],
      });
    const feedback = new MutationObserver(rescan);
    feedback.observe(document.body, { childList: true });
    collect();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", rescan);
    window.addEventListener("hashchange", schedule);
    return () => {
      observer.disconnect();
      feedback.disconnect();
      resize.disconnect();
      cancelAnimationFrame(frame);
      cancelAnimationFrame(scanFrame);
      document.documentElement.style.removeProperty("--section-nav-height");
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", rescan);
      window.removeEventListener("hashchange", schedule);
    };
  }, [path]);

  const jump = (id: string) => {
    if (path !== "/shared" && location.hash !== "#" + id)
      history.pushState(null, "", "#" + id);
    setActive(id);
    openChapter(id, true);
  };
  const picker = (
    <select
      aria-label="Jump to a section"
      value={active}
      onChange={(e) => jump(e.target.value)}
    >
      <option value="" disabled>
        Choose a section
      </option>
      {chapters?.map(({ id, label }) => (
        <option key={id} value={id}>
          {label}
        </option>
      ))}
    </select>
  );
  return (
    <>
      <nav
        className="chapter-index"
        ref={bar}
        data-discovering={chapters === null ? "" : undefined}
        hidden={!chapters || chapters.length < 2}
        aria-label="On this page"
      >
        <div className="chapter-index-inner">
          <span className="chapter-index-label" aria-hidden="true">
            On this page
          </span>
          <div className="chapter-links">
            {chapters?.map(({ id, label }) =>
              path === "/shared" ? (
                <button
                  type="button"
                  key={id}
                  aria-current={active === id ? "location" : undefined}
                  onClick={() => jump(id)}
                >
                  {label}
                </button>
              ) : (
                <a
                  href={"#" + id}
                  key={id}
                  aria-current={active === id ? "location" : undefined}
                  onClick={(e) => {
                    if (
                      e.metaKey ||
                      e.ctrlKey ||
                      e.shiftKey ||
                      e.altKey ||
                      e.button !== 0
                    )
                      return;
                    e.preventDefault();
                    jump(id);
                  }}
                >
                  {label}
                </a>
              ),
            )}
          </div>
          {picker}
        </div>
      </nav>
      {desktopSlot &&
        chapters &&
        chapters.length > 1 &&
        createPortal(
          <label className="desktop-chapter-picker">
            <span>On this page</span>
            {picker}
          </label>,
          desktopSlot,
        )}
    </>
  );
}
