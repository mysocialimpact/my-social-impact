import type { Metadata } from "next";
import { Gallery } from "@/components/arcade/gallery";
import { slots } from "@/lib/arcade";
import styles from "@/components/arcade/arcade.module.css";

export const metadata: Metadata = {
  title: "The Arcade",
  description:
    "Play four original arcade games made from one prompt and a fifth, human-directed challenger. Rate each game before revealing its maker.",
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
            <h2>Four originals and a fifth challenger.</h2>
            <p>
              Games A–D began with the same prompt. Game E takes Game D in a new
              direction with a human-led creative brief. Play each one and rate it
              before you reveal its maker.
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
              At My Impact Director, we work with different kinds of intelligence.
              What counts as a good move in each game? Who benefits from it?
              Score Fun, Design, Creativity and Impact &amp; Meaning from 1 to 5.
              Each counts for 25%.
            </p>
          </div>
        </section>
        <Gallery slots={[...slots]} />
      </div>
    </div>
  );
}
