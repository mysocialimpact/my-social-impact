import Link from "next/link";
import { arcadeCredits } from "@/lib/arcade-credits";
import { currentGame } from "@/lib/arcade";
import { Gallery } from "./gallery";
import styles from "./arcade.module.css";

export function ArcadeFeature() {
  const game = currentGame("A");
  if (!game) return null;
  return (
    <section
      id="play-arcade"
      data-chapter="Arcade"
      className={styles.feature}
      aria-labelledby="arcade-title"
    >
      <div className={styles.featureLayout}>
        <div className={styles.featureIntro}>
          <p className={styles.featureLabel}>The arcade</p>
          <h2 id="arcade-title">What changes when a human directs the game?</h2>
          <p>
            Four AI models turned one brief into four different games. For the
            fifth, a human director changed what the player was trying to
            achieve. Play them and judge what those choices added.
          </p>
        </div>
        <Gallery slots={["A"]} credits={arcadeCredits(["A"])} featured />
        <div className={styles.featureTools}>
          {game.instructions && (
            <details className={styles.fieldGuide}>
              <summary>How to play {game.title}</summary>
              <p>{game.instructions.goal}</p>
              <dl>
                <dt>Start</dt>
                <dd>{game.instructions.start}</dd>
                <dt>Keyboard</dt>
                <dd>{game.instructions.keyboard}</dd>
                <dt>Touch</dt>
                <dd>{game.instructions.touch}</dd>
              </dl>
            </details>
          )}
          <Link href="/games">Explore all five games</Link>
        </div>
      </div>
    </section>
  );
}
