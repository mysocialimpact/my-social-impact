"use client";
import { CustomerError } from "@/components/customer-error";
import Image from "next/image";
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
  error,
  onOpen,
}: {
  ready: boolean;
  read: boolean;
  message?: string;
  error?: string;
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
            error ? <CustomerError message={error}><a href="/reviews">Return to saved results →</a></CustomerError> : message || "Reading your report…"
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
  type Channel = "email" | "linkedin" | "copied";
  const [gifts, setGifts] = useState<Record<Channel, string> | null>(null);
  const [mode, setMode] = useState<"initial" | "joining" | "ready" | "error">(
    "initial",
  );
  const endpoint = "/api/great-british-impact-challenge/elf";
  async function joinElf() {
    setMode("joining");
    try {
      const response = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ join: true, review: reviewId }),
      });
      if (!response.ok) throw new Error();
      const { gifts } = await response.json();
      setGifts(gifts);
      setMode("ready");
    } catch {
      setMode("error");
    }
  }
  function share(channel: Channel) {
    if (reviewId) resultAction(reviewId, channel);
    if (gifts)
      void fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ shared: gifts[channel] }),
        keepalive: true,
      }).catch(() => {});
  }
  const url = (channel: Channel) =>
    "https://www.myimpactdirector.com" +
    regions[region].path +
    "?group=" +
    group +
    (gifts ? "&gift=" + gifts[channel] : "");
  const elf = festive && region === "uk";
  const subject = elf
    ? "A Christmas present for your impact team"
    : "A free review for your impact team";
  const invitation =
    (reviewId ? "We’ve joined " + regions[region].name + ". " : "") +
    (elf
      ? "I’m on elf duty this Christmas and thought of your team. Take five minutes to submit your impact report for a free, private digital review. Eligible scores automatically help build the anonymous UK "
      : region === "uk"
        ? "Get a free, private digital review of your impact report in five minutes. Eligible scores automatically help build the anonymous UK "
        : "I thought your team might find this useful. Take five minutes to submit your impact report for a free, private digital review and choose whether to help build the ") +
    (region === "africa"
      ? "African " + groups[group].toLowerCase()
      : benchmarkNames[group]) +
    " benchmark.\n\n" +
    url("email") +
    "\n\nPass it on to one more organisation when you’re done!";
  return (
    <div className={s.pass} data-elf={elf || undefined}>
      {elf && (
        <div className={s.helper}>
          <Image
            src="/christmas-elf.webp"
            alt="A grinning elf offering a red present with a golden bow"
            width={1254}
            height={1254}
            sizes="(max-width: 700px) 45vw, (max-width: 1280px) 28vw, 390px"
          />
          <span>
            {reviewId ? "I wrap. You deliver." : "Pointy ears optional."}
          </span>
        </div>
      )}
      <section>
        <h2>
          {!elf
            ? "Pass it on."
            : reviewId
              ? "Your turn to play elf."
              : "Fancy a shift as an elf?"}
        </h2>
        <p>
          {!elf
            ? "Know a B Corp, social enterprise, NGO or charity that would find this useful? Invite one. Each group builds its own benchmark."
            : reviewId
              ? "You’ve unwrapped your review. Give another team a free one of their own. Only the invitation is shared. Your score stays private."
              : "Give another organisation a free review this Christmas."}
        </p>
        {elf && mode !== "ready" ? (
          <>
            <div className={s.actions}>
              <button
                type="button"
                className={s.join}
                onClick={joinElf}
                disabled={mode === "joining"}
              >
                {mode === "joining"
                  ? "Finding your hat…"
                  : mode === "error"
                    ? "Try again →"
                    : "Count me in as an elf →"}
              </button>
              <button
                type="button"
                disabled={mode === "joining"}
                onClick={() => setMode("ready")}
              >
                Share without a referral link
              </button>
            </div>
            <small className={s.notice}>
              We count visits and reviews. Your contacts stay private.{" "}
              <a href="/privacy#challenge">How it works</a>
            </small>
            {mode === "error" && (
              <p>
                <CustomerError message="We couldn’t create your gift links. Try again or share the public invitation." />
              </p>
            )}
          </>
        ) : (
          <>
            {elf && (
              <strong className={s.ready} role="status">
                {gifts ? "You’re on elf duty!" : "Share the public invitation"}
              </strong>
            )}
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
            <div className={s.actions}>
              <a
                onClick={() => share("email")}
                href={
                  "mailto:?subject=" +
                  encodeURIComponent(subject) +
                  "&body=" +
                  encodeURIComponent(invitation)
                }
              >
                {elf ? "Give a gift by email →" : "Invite by email →"}
              </a>
              <button
                type="button"
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(url("copied"));
                    share("copied");
                    copy("Link copied");
                  } catch {
                    copy(url("copied"));
                  }
                }}
              >
                Copy link
              </button>
              <a
                onClick={() => share("linkedin")}
                target="_blank"
                rel="noreferrer"
                href={
                  "https://www.linkedin.com/sharing/share-offsite/?url=" +
                  encodeURIComponent(url("linkedin"))
                }
              >
                Share on LinkedIn →
              </a>
            </div>
            <span role="status">{copied}</span>
          </>
        )}
      </section>
    </div>
  );
}
