"use client";
import { regions, type Region } from "@/lib/challenge-regions";
import { resultAction } from "./challenge-activity";
import { useEffect, useState } from "react";
import { Gift, Snow } from "./challenge-gift";
import { groups, benchmarkNames, pillars, type Group } from "@/lib/challenge";
import s from "./challenge-journey.module.css";
export function Unwrap({
  ready,
  read,
  message,
  onOpen,
}: {
  ready: boolean;
  read: boolean;
  message?: string;
  onOpen: () => void;
}) {
  const [opening, set] = useState(false);
  const [lit, light] = useState<string[]>([]);
  const [target, aim] = useState(0);
  useEffect(() => {
    if (!opening) return;
    const timer = setTimeout(
      onOpen,
      window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1150,
    );
    return () => clearTimeout(timer);
  }, [opening, onOpen]);
  return (
    <section className={s.scene}>
      <Snow />
      <div className={s.station}>
        <div className={s.kicker}>The Great British Impact Challenge</div>
        <Gift state={opening ? "open" : "waiting"} />
        <h1>
          {opening
            ? "Here you go!"
            : ready
              ? "Special delivery!"
              : "Inside Santa’s workshop"}
        </h1>
        <ol className={s.steps}>
          {["Report received", "Report read", "Review ready"].map((name, i) => (
            <li key={name} data-done={ready || i === 0 || (i === 1 && read)}>
              {ready || i === 0 || (i === 1 && read) ? "✓ " : ""}
              {name}
            </li>
          ))}
        </ol>
        <div role="status">
          {ready ? (
            <button
              type="button"
              className={s.open}
              disabled={opening}
              onClick={() => set(true)}
            >
              {opening ? "Unwrapping…" : "Open my present →"}
            </button>
          ) : (
            message || "Reading your report…"
          )}
        </div>
        {!ready && (
          <div className={s.game}>
            <h2>
              {lit.length === 5
                ? "All five lit! Santa can take it from here."
                : "Light the five pillars while you wait."}
            </h2>
            <p role="status">
              {lit.length === 5
                ? "Your review is still running."
                : "Find " + pillars[target] + " · " + lit.length + "/5"}
            </p>
            <div>
              {[2, 0, 4, 1, 3].map((i) => (
                <button
                  type="button"
                  key={i}
                  disabled={lit.includes(pillars[i])}
                  onClick={(e) => {
                    if (i === target) {
                      light([...lit, pillars[i]]);
                      aim(target + 1);
                    } else if (
                      !matchMedia("(prefers-reduced-motion: reduce)").matches
                    )
                      e.currentTarget.animate(
                        [
                          { transform: "rotate(6deg)" },
                          { transform: "rotate(-6deg)" },
                          { transform: "none" },
                        ],
                        { duration: 300 },
                      );
                  }}
                >
                  <span aria-hidden>★</span>
                  {pillars[i]}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

export function PassItOn({
  festive,
  region = "uk",
  reviewId,
}: {
  festive: boolean;
  region?: Region;
  reviewId?: string;
}) {
  const [group, choose] = useState<Group>("bcorp"),
    [copied, copy] = useState("");
  const url =
    "https://www.myimpactdirector.com" +
    regions[region].path +
    "?group=" +
    group;
  const subject = festive
    ? "A Christmas present for your impact team"
    : "A free review for your impact team";
  const invitation =
    (reviewId ? "We’ve joined " + regions[region].name + ". " : "") +
    "I thought your team might find this useful. Take five minutes to submit your impact report for a free, private digital review and help build the " +
    (region === "africa"
      ? "African " + groups[group].toLowerCase()
      : benchmarkNames[group]) +
    " benchmark.\n\n" +
    url +
    "\n\nPass it on to one more organisation when you’re done!";
  return (
    <div className={s.pass}>
      <h2>{festive ? "Pass the present." : "Pass it on."}</h2>
      <p>
        Know a B Corp, social enterprise, NGO or charity that would find this
        useful? Invite one. Each group builds its own benchmark.
      </p>
      <label>
        Invite another organisation{" "}
        <select
          value={group}
          onChange={(e) => {
            choose(e.target.value as Group);
            copy("");
          }}
        >
          {Object.entries(groups).map(([key, name]) => (
            <option key={key} value={key}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <div>
        <a
          onClick={() => reviewId && resultAction(reviewId, "email")}
          href={
            "mailto:?subject=" +
            encodeURIComponent(subject) +
            "&body=" +
            encodeURIComponent(invitation)
          }
        >
          Invite by email →
        </a>
        <button
          type="button"
          onClick={async () => {
            try {
              await navigator.clipboard.writeText(url);
              if (reviewId) resultAction(reviewId, "copied");
              copy("Link copied");
            } catch {
              copy(url);
            }
          }}
        >
          Copy link
        </button>
        <a
          onClick={() => reviewId && resultAction(reviewId, "linkedin")}
          target="_blank"
          rel="noreferrer"
          href={
            "https://www.linkedin.com/sharing/share-offsite/?url=" +
            encodeURIComponent(url)
          }
        >
          Share on LinkedIn →
        </a>
      </div>
      <span role="status">{copied}</span>
    </div>
  );
}
