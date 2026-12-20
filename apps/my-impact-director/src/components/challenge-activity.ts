"use client";
import { useEffect, useRef } from "react";
import type { Region } from "@/lib/challenge-regions";
import type { Group } from "@/lib/challenge";
import type { ResultEvent, visitEvents } from "@/lib/challenge-events";
import { challengePath } from "@/lib/challenge";

function send(payload: object) {
  void fetch("/api" + challengePath, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
    keepalive: true,
  }).catch(() => {});
}

// No cross-page identifier. Only a submitted challenge review carries this visit forward.
export function useChallengeVisit(
  enabled: boolean,
  group: Group,
  region: Region,
) {
  const visit = useRef<string | undefined>(undefined);
  function mark(event: (typeof visitEvents)[number]) {
    if (!enabled || !crypto.randomUUID) return;
    if (!visit.current) {
      visit.current = crypto.randomUUID();
      send({ visit: visit.current, event: "landed", group, region });
    }
    if (event !== "landed")
      send({ visit: visit.current, event, group, region });
    return visit.current;
  }
  useEffect(() => {
    if (!enabled) return;
    const show = () => {
      if (!document.hidden) mark("landed");
    };
    show();
    document.addEventListener("visibilitychange", show);
    return () => document.removeEventListener("visibilitychange", show);
  }, [enabled, group, region]);
  return mark;
}

export function resultAction(review: string, event: ResultEvent) {
  send({ review, event });
}

export function useChallengeResults(review: string) {
  useEffect(() => {
    let opened = false;
    const show = () => {
      if (!opened && !document.hidden) {
        opened = true;
        resultAction(review, "opened");
      }
    };
    show();
    document.addEventListener("visibilitychange", show);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting || document.hidden) continue;
          resultAction(
            review,
            e.target.id === "challenge-comparison" ? "compare" : "findings",
          );
          observer.unobserve(e.target);
        }
      },
      { threshold: 0.2 },
    );
    for (const id of [
      "challenge-comparison",
      "report-strengths",
      "report-opportunities",
    ]) {
      const node = document.getElementById(id);
      if (node) observer.observe(node);
    }
    return () => {
      document.removeEventListener("visibilitychange", show);
      observer.disconnect();
    };
  }, [review]);
}
