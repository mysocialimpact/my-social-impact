"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import s from "./start-dock.module.css";
const pages = new Set([
  "/",
  "/about",
  "/pricing",
  "/contact",
  "/bespoke-solutions",
  "/ongoing-impact-support",
  "/impact",
  "/social-impact-excellence",
  "/impact-report-reviews",
  "/impact-design-review",
  "/social-impact-claims-code",
  "/for-funders",
  "/for-b-corps",
  "/services",
  "/methodology",
  "/ai-strategy-starter",
  "/get-started",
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
          "/excellence/snapshot",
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
          "/bespoke-solutions#kickoff",
          "the-ideas-shed.png",
          "Let’s build something",
          "Let’s build",
          "Get started for £50",
        ],
      ].map(([href, img, title, short, label]) => (
        <Link key={href} href={href} aria-label={title + " · " + label}>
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
