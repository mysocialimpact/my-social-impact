"use client";

import Image from "next/image";
import { Arrow } from "./icons";
import { useId, useRef, useState, type PointerEvent } from "react";

type Perspective = { id: string; name: string };

export function ReportObject({
  perspectives,
}: {
  perspectives: readonly Perspective[];
}) {
  const [open, setOpen] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);
  const groupId = useId();

  function tilt(event: PointerEvent<HTMLDivElement>) {
    if (
      event.pointerType !== "mouse" ||
      matchMedia("(prefers-reduced-motion: reduce)").matches
    )
      return;
    const el = event.currentTarget;
    const rect = el.getBoundingClientRect();
    el.style.setProperty(
      "--tilt-x",
      ((event.clientX - rect.left) / rect.width) * 7 - 3.5 + "deg",
    );
    el.style.setProperty(
      "--tilt-y",
      ((event.clientY - rect.top) / rect.height) * -5 + 2.5 + "deg",
    );
  }
  function resetTilt() {
    stage.current?.style.removeProperty("--tilt-x");
    stage.current?.style.removeProperty("--tilt-y");
  }
  function revealMethod(id: string) {
    const details = document.querySelector<HTMLDetailsElement>(
      "#framework-" + id + " details",
    );
    if (details) details.open = true;
  }

  return (
    <div
      className="report-object"
      data-open={open}
      onKeyDown={(event) => {
        if (event.key === "Escape" && open) {
          setOpen(false);
          toggle.current?.focus();
        }
      }}
    >
      <div
        className="report-stage"
        ref={stage}
        onPointerMove={tilt}
        onPointerLeave={resetTilt}
      >
        <div className="report-orbit">
          <div
            className="report-leaves"
            id={groupId}
            inert={!open}
            aria-hidden={!open}
          >
            {perspectives.map(({ id, name }) => (
              <a
                key={id}
                href={"#framework-" + id}
                className={"report-leaf leaf-" + id}
                onClick={() => revealMethod(id)}
                aria-label={"Explore " + name}
              >
                <span className="leaf-imprint">My Impact Director</span>
                <span className="leaf-title">{name}</span>
                <span className="leaf-symbol" aria-hidden="true" />
                <span className="leaf-link" aria-hidden="true">
                  <Arrow diagonal />
                </span>
              </a>
            ))}
          </div>
          <button
            type="button"
            className="report-jacket"
            aria-label="Open the report and explore the three perspectives"
            aria-controls={groupId}
            aria-expanded={open}
            inert={open}
            onClick={() => {
              setOpen(true);
              requestAnimationFrame(() =>
                stage.current
                  ?.querySelector<HTMLElement>(".report-leaf")
                  ?.focus({ preventScroll: true }),
              );
            }}
          >
            <Image
              src="/brand/tidal-cover.webp"
              fill
              priority
              sizes="(max-width: 750px) 56vw, 33vw"
              alt=""
            />
            <span className="jacket-imprint">MY IMPACT DIRECTOR.</span>
            <span className="jacket-title">
              One report.
              <br />
              <i>Three perspectives.</i>
            </span>
            <span className="jacket-foot">Human-led. AI-powered.</span>
          </button>
        </div>
      </div>
      <button
        className="report-switch"
        type="button"
        ref={toggle}
        aria-expanded={open}
        aria-controls={groupId}
        onClick={() => setOpen((value) => !value)}
      >
        <span aria-hidden="true">{open ? "−" : "+"}</span>{" "}
        {open ? "Close the report" : "Open the report"}
      </button>
    </div>
  );
}
