import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { Arrow } from "@/components/icons";
import { Snow } from "@/components/challenge-gift";
import { challengePath, regions } from "@/lib/challenge-regions";
import s from "./choice.module.css";

export const metadata: Metadata = {
  title: "The Great Impact Challenge",
  description:
    "Join the Great British Impact Challenge or the African Impact Challenge for a free review of your impact report.",
  alternates: { canonical: challengePath },
};

export default function ChallengeChoice() {
  return (
    <section className={s.stage} aria-labelledby="challenge-title">
      <Snow />
      <h1 id="challenge-title">
        The Great Impact <span>Challenge.</span>
      </h1>
      <p id="region-prompt">Which region would you like to join?</p>
      <nav className={s.choices} aria-labelledby="region-prompt">
        {(["uk", "africa"] as const).map((region) => (
          <Link key={region} href={regions[region].path}>
            <Image
              src={`/challenge/${region}.svg`}
              alt=""
              width={180}
              height={180}
            />
            <strong>{regions[region].name}</strong>
            <span>
              <Arrow />
            </span>
          </Link>
        ))}
      </nav>
    </section>
  );
}
