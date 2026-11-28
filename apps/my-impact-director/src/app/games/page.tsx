import type { Metadata } from "next";
import { Gallery } from "@/components/arcade/gallery";
import { slots } from "@/lib/arcade";
import styles from "@/components/arcade/arcade.module.css";

export const metadata: Metadata = {
  title: "The Arcade",
  description:
    "Four games made from the same prompt. Play them blind and compare how different intelligences interpreted the brief.",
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
            <h2>One prompt, four games.</h2>
            <p>
              Each maker received the same prompt. Play the games before you
              look at the credits. Can you tell what each maker chose to emphasise?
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
              Giving each maker the same brief lets you see their choices side by
              side. What counts as a good move in each game? Who benefits from
              it? Compare what you find fun, how the controls feel and what each
              game suggests about making a difference.
            </p>
          </div>
        </section>
        <Gallery slots={[...slots]} />
      </div>
    </div>
  );
}
