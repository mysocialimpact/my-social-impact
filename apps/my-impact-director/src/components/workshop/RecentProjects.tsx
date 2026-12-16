"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { bespokeSolutionsPath } from "@/lib/service-journeys";

type Reference = { id: string; expires: number };
export function RecentProjects({ scope }: { scope: string }) {
  const [recent, setRecent] = useState<Reference[]>([]);
  useEffect(() => {
    try {
      const key = "mid-shed-visits-" + scope;
      const visits = JSON.parse(
        localStorage.getItem(key) || "[]",
      ) as Reference[];
      const list = visits
        .filter(
          (item) =>
            item.expires > Date.now() && /^[0-9a-f-]{36}$/.test(item.id),
        )
        .slice(0, 8);
      if (list.length !== visits.length)
        localStorage.setItem(key, JSON.stringify(list));
      setRecent(list);
    } catch {
      /* Browser history is optional. */
    }
  }, [scope]);
  return (
    <>
      <Link href={bespokeSolutionsPath + "#conversation"}>
        Open Pinky on this device →
      </Link>
      {recent.map(({ id }) => (
        <Link
          key={id}
          href={bespokeSolutionsPath + "?project_session=" + id + "#kickoff"}
        >
          View booking {id.slice(0, 8)} →
        </Link>
      ))}
    </>
  );
}
