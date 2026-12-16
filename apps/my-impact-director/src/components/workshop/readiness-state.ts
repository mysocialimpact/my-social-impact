"use client";
import { useEffect, useState } from "react";
import { validateCompletedAnswers } from "./readiness";
type Answers = ReturnType<typeof validateCompletedAnswers>;
export type RecordBook = {
  draft?: Answers & { step: number };
  results: { date: string; ratings: number[] }[];
};
export function useReadiness(scope: string) {
  const key = "mid-readiness-v1-" + scope;
  const [data, set] = useState<RecordBook>();
  const [failed, fail] = useState(false);
  useEffect(() => {
    try {
      const raw = localStorage.getItem(key);
      const saved: RecordBook = raw ? JSON.parse(raw) : { results: [] };
      for (const entry of saved.results)
        validateCompletedAnswers({
          ...entry,
          comments: Array(21).fill(""),
          reflections: Array(4).fill(""),
        });
      set(saved);
    } catch {
      fail(true);
      set({ results: [] });
    }
  }, [key]);
  function save(next: RecordBook) {
    set(next);
    try {
      localStorage.setItem(key, JSON.stringify(next));
    } catch {
      fail(true);
    }
  }
  return { data, save, failed };
}
