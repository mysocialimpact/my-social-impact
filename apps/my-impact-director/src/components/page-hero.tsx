import { HeroSpread } from "./hero-spread";
import type { ReactNode } from "react";

export function PageHero({
  children,
  tools,
  id,
  labelledBy,
  className = "",
}: {
  children: ReactNode;
  tools?: ReactNode;
  id?: string;
  labelledBy?: string;
  className?: string;
}) {
  return (
    <header
      id={id ?? "page-opening"}
      data-chapter={id === "introduction" ? "Introduction" : "Overview"}
      aria-labelledby={labelledBy}
      className={`page-hero ${className}`}
    >
      {tools && <div className="hero-tools">{tools}</div>}
      <HeroSpread>{children}</HeroSpread>
    </header>
  );
}
