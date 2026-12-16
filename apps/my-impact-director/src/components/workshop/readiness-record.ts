import { z } from "zod";

const rating = z.number().int().min(1).max(5);
const draft = z
  .object({
    step: z.number().int().min(0).max(21),
    ratings: z.array(z.number().int().min(0).max(5)).length(21),
    comments: z.array(z.string().max(2000)).length(21),
    reflections: z.array(z.string().max(4000)).length(4),
  })
  .refine((value) => value.ratings.slice(0, value.step).every(Boolean));

export const readinessRecord = z.object({
  draft: draft.optional(),
  results: z.array(
    z.object({
      date: z.iso.datetime({ offset: true }),
      ratings: z.array(rating).length(21),
    }),
  ),
});
export type RecordBook = z.infer<typeof readinessRecord>;

export function mergeReadiness(
  account: RecordBook,
  local: RecordBook,
): RecordBook {
  const results = new Map(local.results.map((entry) => [entry.date, entry]));
  for (const entry of account.results) results.set(entry.date, entry);
  return {
    draft: account.draft ?? local.draft,
    results: [...results.values()].sort(
      (a, b) => Date.parse(b.date) - Date.parse(a.date),
    ),
  };
}
