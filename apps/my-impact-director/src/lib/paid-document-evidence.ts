import { createHash } from "node:crypto";
import type { Page } from "./assessment";
import { sourcePassages } from "./passages";
import { visualSample } from "./report-visual";

function prepare(pages: Page[]) {
  const passages = sourcePassages(pages).map((p, i) => ({ ...p, id: i + 1 }));
  return {
    passages,
    references: new Set(passages.map((p) => p.page + ":" + p.quote)),
    unreadablePages: pages.filter((p) => !p.readable).map((p) => p.page),
    visualPages: visualSample(pages),
    dataPages: pages
      .filter((p) =>
        /[%£]|chart|table|figure|outcomes?|indicators?/i.test(p.text),
      )
      .map((p) => p.page),
  };
}

// Persisted page extraction is authoritative across workers. Keep the derived
// catalogue private and bounded in warm workers, keyed by report and content.
const cache = new Map<
  string,
  { evidence: ReturnType<typeof prepare>; expires: number }
>();
export function paidDocumentEvidence(
  reportId: string | undefined,
  pages: Page[],
) {
  if (!reportId) return prepare(pages);
  const hash = createHash("sha256").update(JSON.stringify(pages)).digest("hex");
  const key = reportId + ":" + hash;
  const now = Date.now();
  for (const [id, entry] of cache) if (entry.expires <= now) cache.delete(id);
  const cached = cache.get(key);
  if (cached) return cached.evidence;
  const evidence = prepare(pages);
  if (cache.size >= 8) cache.delete(cache.keys().next().value!);
  cache.set(key, { evidence, expires: now + 5 * 60_000 });
  return evidence;
}
