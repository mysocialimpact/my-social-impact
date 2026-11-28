import Link from "next/link";
import { currentGame } from "@/lib/arcade";
import { Gallery } from "./gallery";
import styles from "./arcade.module.css";

export function ArcadeFeature() {
  if (!currentGame("A")) return null;
  return (
    <section id="play-arcade" className={styles.feature} aria-labelledby="arcade-title">
      <div className={styles.featureLayout}>
        <div className={styles.featureIntro}>
          <h2 id="arcade-title">One prompt, <em>four games.</em></h2>
          <p>
            We gave different intelligences the same prompt to make an arcade
            game about impact. In RIPPLE//RUN, one small action sets a ripple in
            motion. Play it here, then see what the other makers did with those
            same words.
          </p>
          <Link href="/games">Explore all four games</Link>
        </div>
        <Gallery slots={["A"]} />
      </div>
    </section>
  );
}
