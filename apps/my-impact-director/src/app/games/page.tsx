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
        <section className={styles.explanation} aria-labelledby="why-games">
          <h2 id="why-games">Why an arcade on an impact website?</h2>
          <div>
            <p>
              In impact work, we ask what changes because someone takes action.
              A game lets you try that question for yourself. Light one window
              or set off a ripple and watch what happens to the town around you.
            </p>
            <p>
              At My Impact Director we use AI alongside human judgement. We
              brought these four games together so you can judge how different
              makers express the same idea. Play before you look at the credits.
              Did you have fun? Could you tell what your actions changed? Your
              ratings capture your own experience before a creator’s name can
              influence it.
            </p>
          </div>
        </section>
        <Gallery slots={[...slots]} />
      </div>
    </div>
  );
}
