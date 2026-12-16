"use client";
import { useEffect, useRef, useState } from "react";
import {
  mergeReadiness,
  readinessRecord,
  type RecordBook,
} from "./readiness-record";

const endpoint = "/api/ai-readiness";
const empty = { results: [] };
const storagePrefix = "mid-readiness-v1-";
function readLocal(key: string) {
  try {
    const record = readinessRecord.safeParse(
      JSON.parse(localStorage.getItem(key) ?? "null"),
    );
    return record.success ? record.data : undefined;
  } catch {
    return undefined;
  }
}
export function readGuestReadinessResults() {
  return readLocal(storagePrefix + "guest")?.results ?? [];
}
async function writeAccount(
  account: string,
  revision: number,
  progress: RecordBook,
) {
  const response = await fetch(endpoint, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ account, revision, progress }),
  });
  if (response.status === 409)
    throw new Error(
      "This assessment changed on another device or tab. Reopen it to use the latest saved version.",
    );
  if (!response.ok)
    throw new Error(
      "Your changes haven’t been saved to your account. Try saving again.",
    );
  return (await response.json()).revision as number;
}
export function useReadiness(scope: string) {
  const key = storagePrefix + scope;
  const guest = scope === "guest";
  const [data, set] = useState<RecordBook>();
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const revision = useRef(0);
  const pending = useRef<RecordBook | undefined>(undefined);
  const writing = useRef(false);
  const active = useRef(false);

  useEffect(() => {
    active.current = true;
    const controller = new AbortController();
    async function load() {
      const local = readLocal(key);
      if (guest) {
        set(local ?? empty);
        return;
      }
      const response = await fetch(endpoint, {
        signal: controller.signal,
        cache: "no-store",
      });
      if (!response.ok)
        throw new Error("We couldn’t load the assessment from your account.");
      const saved = await response.json();
      if (controller.signal.aborted) return;
      if (saved.account !== scope)
        throw new Error("Your signed-in account has changed.");
      revision.current = saved.revision;
      let progress = readinessRecord.parse(saved.progress);
      if (local) {
        const merged = mergeReadiness(progress, local);
        revision.current = await writeAccount(scope, revision.current, merged);
        if (controller.signal.aborted) return;
        progress = merged;
        try {
          localStorage.removeItem(key);
        } catch {
          /* Import is safe to repeat. */
        }
      }
      set(progress);
    }
    void load().catch(() => {
      if (!controller.signal.aborted)
        setError(
          "We couldn’t load your AI Readiness Assessment. Reload to try again.",
        );
    });
    return () => {
      active.current = false;
      controller.abort();
    };
  }, [guest, key, scope]);

  async function flush() {
    if (writing.current) return;
    writing.current = true;
    setSaving(true);
    setError("");
    try {
      while (pending.current) {
        const next = pending.current;
        revision.current = await writeAccount(scope, revision.current, next);
        if (pending.current === next) pending.current = undefined;
      }
    } catch (cause) {
      if (active.current) setError((cause as Error).message);
    } finally {
      writing.current = false;
      if (active.current) setSaving(false);
    }
  }
  function save(next: RecordBook) {
    set(next);
    if (guest) {
      try {
        localStorage.setItem(key, JSON.stringify(next));
        setError("");
      } catch {
        setError(
          "Browser storage is unavailable. Keep this page open to retain your answers.",
        );
      }
    } else {
      pending.current = next;
      void flush();
    }
  }
  return { data, save, error, saving, retry: flush };
}
