"use client";
import { useState, useEffect } from "react";
import { challengePath, type Benchmark } from "@/lib/challenge";
import type { Region } from "@/lib/challenge-regions";
export function useProgress<T extends Benchmark>(
  initial: T | null,
  region: Region,
) {
  const [data, set] = useState(initial);
  useEffect(() => {
    const refresh = async () => {
      if (document.hidden) return;
      try {
        const r = await fetch("/api" + challengePath + "?region=" + region, {
          cache: "no-store",
        });
        set(r.ok ? await r.json() : null);
      } catch {
        set(null);
      }
    };
    const timer = setInterval(refresh, 60000);
    document.addEventListener("visibilitychange", refresh);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", refresh);
    };
  }, [region]);
  return data;
}
