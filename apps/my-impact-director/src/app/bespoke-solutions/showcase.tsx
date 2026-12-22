"use client";
import Image from "next/image";
import { useRef, useState } from "react";
import s from "./showcase.module.css";

const artists = ["Patricia Mitirikpwe", "The Dark Empress", "Kezerod"];
const projects = [
  [
    "rellio",
    "Rellio",
    "Building relationship capital.",
    "Live web · Private app testing",
    "https://rellio.net/",
  ],
  [
    "happy",
    "Happy Five",
    "Making wellbeing accessible.",
    "Live web · Apps in development",
    "https://happy5.org/",
  ],
  [
    "moo",
    "MooBooks",
    "Making bookkeeping enjoyable for entrepreneurs and creatives.",
    "Internal testing · Public demo",
    "https://moobooks.theideasshed.com/",
  ],
  [
    "hero",
    "Superhero",
    "Making creative intelligence more accessible.",
    "Live web · In development",
    "https://superhero.theideasshed.com/play",
  ],
  [
    "arts",
    "London Community Arts CIC",
    "Helping community creativity thrive.",
    "Live",
    "https://londoncommunityarts.theideasshed.com/",
  ],
  [
    "sorp2",
    "SORP 2026",
    "Helping charities get SORP ready.",
    "Live",
    "https://sorp2026.org/",
  ],
  [
    "festival",
    "Festival Impact Reports",
    "Showing the impact of festivals.",
    "Live",
    "https://www.festivalimpact.org/",
  ],
];

export function Showcase({ start }: { start: () => void }) {
  const [index, pick] = useState(0);
  const [phase, setPhase] = useState<"discover" | "note" | "sent">("discover");
  const [played, mark] = useState<number[]>([]);
  const origin = useRef<{ x: number; y: number } | null>(null);
  const artist = artists[index];
  const screen =
    phase === "discover" ? "artist" + index : "note" + (index || "");
  function change(delta: number) {
    pick((i) => (i + delta + artists.length) % artists.length);
    setPhase("discover");
  }
  function advance() {
    if (phase === "discover") setPhase("note");
    else if (phase === "note") {
      mark((old) => (old.includes(index) ? old : [...old, index]));
      setPhase("sent");
    } else change(1);
  }
  const action =
    phase === "discover"
      ? "Reveal a demo note"
      : phase === "note"
        ? "Send a demo BigUp"
        : "Discover another artist";
  return (
    <>
      <section className={s.stage} id="bigup" aria-label="BigUp Africa">
        <div className={s.feature}>
          <div className={s.intro}>
            <Image
              className={s.logo}
              width={800}
              height={172}
              src="/we-build/big-logo.webp"
              alt="BigUp Africa"
            />
            <h2>
              Building the creative economy <em>from the bottom up.</em>
            </h2>
            <p>
              Artists find an audience. Venues find their next act. Fans
              discover gigs and back the talent they love. More ways for African
              creatives to earn a living.
            </p>
          </div>
          <div className={s.demo}>
            <div className={s.deck}>
              <div
                className={s.phone}
                onTouchCancel={() => {
                  origin.current = null;
                }}
                onTouchStart={(e) => {
                  const finger = e.touches[0];
                  origin.current = { x: finger.clientX, y: finger.clientY };
                }}
                onTouchEnd={(e) => {
                  if (!origin.current) return;
                  const t = e.changedTouches[0];
                  const x = t.clientX - origin.current.x,
                    y = t.clientY - origin.current.y;
                  origin.current = null;
                  if (Math.abs(x) > 55 && Math.abs(x) > Math.abs(y))
                    change(x < 0 ? 1 : -1);
                  else if (y < -50 && Math.abs(x) < 45) advance();
                }}
              >
                <button
                  type="button"
                  onClick={advance}
                  aria-label={action + " · " + artist}
                >
                  <Image
                    key={screen}
                    src={"/we-build/" + screen + ".webp"}
                    alt={
                      artist +
                      " in BigUp’s " +
                      (phase === "discover"
                        ? "Discover view"
                        : "practice wallet")
                    }
                    width={540}
                    height={1169}
                    unoptimized
                  />
                  {phase === "sent" && (
                    <span className={s.sent}>
                      BigUp, <em>{artist}!</em>
                      <small>Practice complete. No money sent.</small>
                    </span>
                  )}
                </button>
              </div>
              <button
                type="button"
                className={s.prev}
                aria-label="Previous artist"
                onClick={() => change(-1)}
              >
                ←
              </button>
              <button
                type="button"
                className={s.next}
                aria-label="Next artist"
                onClick={() => change(1)}
              >
                →
              </button>
            </div>
            <div className={s.console}>
              <span aria-live="polite">
                {artist} · {phase === "sent" ? "Practice complete · " : ""}
                {played.length}/3 backed in this demo
              </span>
              <button type="button" className={s.action} onClick={advance}>
                {action} ↑
              </button>
              <small>
                Real screens. Practice only. No money changes hands.
              </small>
            </div>
          </div>
          <div className={s.links}>
            <a href="https://bigup.africa/">Explore BigUp Africa ↗</a>
            <a href="https://bigup.africa/discover?preview=1">
              Try the full BigUp demo ↗
            </a>
            <a href="https://bigup.africa/download/beta">
              Join the beta testing programme ↗
            </a>
            <details id="testing">
              <summary>Already invited? Get the app</summary>
              <p>Use your approved tester account.</p>
              <a href="https://testflight.apple.com/join/3SFDUVJD">
                iPhone · TestFlight ↗
              </a>
              <a href="https://play.google.com/apps/internaltest/4700410109677869303">
                Android · Google Play internal test ↗
              </a>
            </details>
          </div>
        </div>
      </section>
      <section id="shed" className={s.gallery}>
        <h2>
          See what else is <em>in the Shed.</em>
        </h2>
        <div className={s.grid}>
          {projects.map(([key, name, copy, stage, url]) => (
            <a id={"shed-" + key} key={key} href={url}>
              <div>
                <Image
                  width={800}
                  height={512}
                  src={"/we-build/" + key + ".webp"}
                  unoptimized
                  alt={name + " website preview"}
                />
              </div>
              <small>{stage}</small>
              <strong>
                {name} <span aria-hidden>↗</span>
              </strong>
              <p>{copy}</p>
            </a>
          ))}
          <a
            className={s.invite}
            href="#conversation"
            onClick={(e) => {
              e.preventDefault();
              start();
            }}
          >
            <Image
              src="/pinky/original.webp"
              width={104}
              height={201}
              alt="Pinky"
            />
            <strong>Yours next?</strong>
            <p>Meet Pinky ↓</p>
          </a>
        </div>
      </section>
    </>
  );
}
