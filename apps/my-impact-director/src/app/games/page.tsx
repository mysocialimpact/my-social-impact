import type { Metadata } from "next";
import { ArtworkGallery } from "./artworks/gallery";
import art from "./artworks/gallery.module.css";
import { Gallery } from "@/components/arcade/gallery";
import { slots } from "@/lib/arcade";
import { arcadeCredits } from "@/lib/arcade-credits";
import styles from "@/components/arcade/arcade.module.css";

export const metadata: Metadata = {
  title: "Games & Artworks",
  description:
    "Play the five Arcade games and explore the interactive portrait archive from The Future of Impact.",
};

export default function Games() {
  return (
    <>
      <nav
        className={styles.wrap + " " + art.jump}
        aria-label="Games and artworks"
      >
        <a href="#games">Games</a>
        <a href="#digital-artworks">Digital Artworks</a>
      </nav>
      <section
        id="games"
        className={styles.page + " " + art.games}
        aria-labelledby="arcade-heading"
      >
        <header className={styles.intro}>
          <div className={styles.introLayout}>
            <div>
              <p className={styles.kicker}>The Arcade / Games</p>
              <h1 id="arcade-heading">
                One brief.
                <br />
                <span>Four AI games.</span>
              </h1>
            </div>
            <div className={styles.lede}>
              <h2>Why games on an impact website?</h2>
              <p>
                We gave four AI models the same brief so you can play the
                differences for yourself. Which one makes the goal clear? Which
                choices make you want another turn?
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
              transform the Fun Police. Choosing what matters changes the game.
              In an impact review, people make that call too.
            </p>
          </section>
          <Gallery slots={[...slots]} credits={arcadeCredits(slots)} />
        </div>
      </section>
      <ArtworkGallery />
    </>
  );
}
