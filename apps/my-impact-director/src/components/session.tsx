"use client";
import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { usePathname } from "next/navigation";
import type { Identity } from "@/lib/auth";
const SessionContext = createContext<{
  user: Identity | null;
  loading: boolean;
  error: string;
}>({ user: null, loading: true, error: "" });
export function useSession() {
  return useContext(SessionContext);
}
export function SessionProvider({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [user, setUser] = useState<Identity | null>(null),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    let c: AbortController;
    const refresh = () => {
      c?.abort();
      c = new AbortController();
      const request = c;
      fetch("/api/account", { signal: request.signal })
        .then(async (r) => {
          const d = await r.json();
          if (!r.ok) throw new Error(responseMessage(d));
          if (!request.signal.aborted) {
            setUser(d.user);
            setError("");
          }
        })
        .catch((e) => {
          if (!request.signal.aborted) setError(e.message);
        })
        .finally(() => {
          if (!request.signal.aborted) setLoading(false);
        });
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload();
    };
    refresh();
    window.addEventListener("pageshow", restored);
    window.addEventListener("mid-session-refresh", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      c.abort();
      window.removeEventListener("pageshow", restored);
      window.removeEventListener("mid-session-refresh", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, [path]);
  return (
    <SessionContext.Provider value={{ user, loading, error }}>
      {children}
    </SessionContext.Provider>
  );
}
export function responseMessage(
  data: { error?: string; reference?: string } | null,
) {
  const message =
    data?.error || "We couldn’t complete this request. Please try again.";
  return data?.reference && /^MID-[0-9a-f]{12}$/.test(data.reference)
    ? message + " " + data.reference
    : message;
}
export async function api(url: string, init?: RequestInit) {
  let r: Response;
  try {
    r = await fetch(url, init);
  } catch {
    throw new Error(
      "The connection was interrupted. Please try again — your selected report and saved work are safe.",
    );
  }
  const d = await r.json().catch(() => null);
  if (!r.ok)
    throw Object.assign(new Error(responseMessage(d)), {
      code: d?.code,
      status: r.status,
    });
  if (d === null)
    throw new Error("We couldn’t read the response. Please try again.");
  return d;
}

export async function logOut() {
  await api("/api/account", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ action: "logout" }),
  });
  window.location.assign("/");
}
