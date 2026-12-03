import type { Metadata } from "next";
import { Gallery } from "@/components/arcade/gallery";
import { slots } from "@/lib/arcade";
import { arcadeCredits } from "@/lib/arcade-credits";
import styles from "@/components/arcade/arcade.module.css";

export const metadata: Metadata = {
  title: "The Arcade",
  description:
    "Play four games made from the same brief by different AI models, then see how a human director reimagined one of them.",
};

export default function Games() {
  return (
    <article className={styles.page} aria-labelledby="arcade-heading">
      <header className={styles.intro}>
        <div className={styles.introLayout}>
          <div>
            <p className={styles.kicker}>My Impact Director / The Arcade</p>
            <h1 id="arcade-heading">
              One brief.
              <br />
              <span>Four AI games.</span>
            </h1>
          </div>
          <div className={styles.lede}>
            <h2>Why games on an impact website?</h2>
            <p>
              An arcade might seem like a distraction. Give four AI models the
              same brief, though, and you can play the differences. Which one
              makes the goal clear? Which makes you want another turn?
            </p>
          </div>
        </div>
      </header>
      <div className={styles.wrap}>
        <section
          className={styles.explanation}
          aria-labelledby="human-direction"
        >
          <h2 id="human-direction">What does a human bring?</h2>
          <p>
            Try Game D, then Game E. A human director took the rooftop shooter
            and asked for a street festival where you protect the stewards and
            transform the Fun Police. Choosing what matters changes the game. In
            an impact review, people make that call too.
          </p>
        </section>
        <Gallery slots={[...slots]} credits={arcadeCredits(slots)} />
      </div>
    </article>
  );
}
