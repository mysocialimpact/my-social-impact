"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

export function PublicMobileNavigation() {
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const toggle = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!open) return;
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target)) setOpen(false);
    }
    function closeOnEscape(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        toggle.current?.focus();
      }
    }
    const desktop = window.matchMedia("(min-width: 721px)");
    function closeOnDesktop() { if (desktop.matches) setOpen(false); }
    document.addEventListener("pointerdown", closeOutside);
    document.addEventListener("keydown", closeOnEscape);
    desktop.addEventListener("change", closeOnDesktop);
    return () => {
      document.removeEventListener("pointerdown", closeOutside);
      document.removeEventListener("keydown", closeOnEscape);
      desktop.removeEventListener("change", closeOnDesktop);
    };
  }, [open]);

  return <div className="public-mobile-navigation" ref={container}>
    <button className="mobile-menu-toggle" ref={toggle} type="button" aria-label={open ? "Close menu" : "Open menu"} aria-expanded={open} aria-controls="public-mobile-menu" onClick={() => setOpen(value => !value)}>
      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
        {open ? <path d="M6 6l12 12M18 6L6 18" /> : <path d="M4 6h16M4 12h16M4 18h16" />}
      </svg>
    </button>
    <nav id="public-mobile-menu" className="public-mobile-menu" aria-label="Mobile navigation" hidden={!open}>
      <Link href="/excellence/snapshot" className="nav-demo" onClick={() => setOpen(false)}>Maturity Assessment</Link>
      <Link href="/access?mode=login" className="nav-switch" onClick={() => setOpen(false)}>Login</Link>
    </nav>
  </div>;
}
