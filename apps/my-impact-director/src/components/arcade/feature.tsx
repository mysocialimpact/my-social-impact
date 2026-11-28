import Link from "next/link";
import { catalogue } from "@/lib/arcade";
import { Gallery } from "./gallery";
import styles from "./arcade.module.css";

export function ArcadeFeature() {
  const first = catalogue[0];
  if (!first) return null;
  return (
    <section className={styles.feature} aria-label="Featured arcade game">
      <h2>The Arcade</h2>
      <Gallery slots={[first.slot]} />
      <Link href="/games">Explore all four games</Link>
    </section>
  );
}
