"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import s from "./start-dock.module.css";
const pages = new Set([
  "/",
  "/about",
  "/contact",
  "/bespoke-solutions",
  "/ai-ready",
  "/ongoing-impact-support",
  "/impact",
  "/social-impact-excellence",
  "/impact-report-reviews",
  "/impact-design-review",
  "/for-funders",
  "/for-b-corps",
  "/services",
  "/methodology",
  "/ai-strategy-starter",
  "/privacy",
  "/terms",
]);
export function StartDock() {
  const path = usePathname();
  if (!pages.has(path) && !path.startsWith("/services/")) return null;
  return (
    <nav aria-label="Get started" className={s.dock}>
      {[
        [
          "/social-impact-excellence",
          "excellence.png",
          "Assess your impact maturity",
          "Impact maturity",
          "Social Impact Excellence",
        ],
        [
          "/impact-report-reviews#upload",
          "impact-report-excellence-symbol.svg",
          "Review your impact report",
          "Review report",
          "Start for free",
        ],
        [
          "/bespoke-solutions",
          "the-ideas-shed.png",
          "Let’s build something",
          "Let’s build",
          "Get started for £50",
        ],
      ].map(([href, img, title, short, label]) => (
        <Link
          key={href}
          href={href}
          aria-label={title + " · " + label}
          onNavigate={() => {
            if (path === href) window.scrollTo({ top: 0, behavior: "instant" });
          }}
        >
          <Image src={"/brand/" + img} alt="" width={44} height={44} />
          <span>
            <strong>{title}</strong>
            <b>{short}</b>
            <small>{label}</small>
          </span>
        </Link>
      ))}
    </nav>
  );
}
