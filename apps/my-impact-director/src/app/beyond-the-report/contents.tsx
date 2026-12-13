"use client";
import { useRef } from "react";
import s from "./feature.module.css";

const chapters = [
  ["people", "The ambition"],
  ["report", "Why start with a report?"],
  ["methods", "The three methods"],
  ["brief", "Compare working briefs"],
  ["dashboard", "Explore the dashboard"],
  ["context", "Context and trust"],
  ["invitation", "Help shape the service"],
];
export function Contents() {
  const menu = useRef<HTMLElement>(null);
  return (
    <>
      <button type="button" popoverTarget="chapters" className={s.contents}>
        <svg
          width="21"
          height="18"
          viewBox="0 0 21 18"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M0 3h21M0 9h21M0 15h14" />
        </svg>
        Contents
      </button>
      <nav
        popover="auto"
        id="chapters"
        className={s.menu}
        ref={menu}
        aria-label="Article contents"
      >
        <button
          type="button"
          popoverTarget="chapters"
          popoverTargetAction="hide"
          aria-label="Close contents"
        >
          ×
        </button>
        <strong>Contents</strong>
        {chapters.map(([id, title], i) => (
          <a
            href={"#" + id}
            key={id}
            onClick={() => menu.current?.hidePopover()}
          >
            <span>0{i + 1}</span>
            {title}
          </a>
        ))}
      </nav>
    </>
  );
}
