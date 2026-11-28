import type { Metadata } from "next";
import { Gallery } from "@/components/arcade/gallery";
import { slots } from "@/lib/arcade";
import styles from "@/components/arcade/arcade.module.css";

export const metadata: Metadata = {
  title: "The Arcade",
  description:
    "Play four games blind, rate each experience, then discover who made it.",
};

export default function Games() {
  return (
    <div className={styles.page}>
      <div className={styles.wrap}>
        <header className={styles.intro}>
          <div>
            <p className={styles.kicker}>
              <span aria-hidden="true">✳︎</span> My Impact Director / Experiments
            </p>
            <h1>
              The <em>Arcade.</em>
            </h1>
          </div>
          <div className={styles.lede}>
            <h2>Who made the game?</h2>
            <p>
              Play each game blind. Rate the experience, then reveal the
              intelligence behind it.
            </p>
          </div>
        </header>
        <Gallery slots={[...slots]} />
      </div>
    </div>
  );
}
