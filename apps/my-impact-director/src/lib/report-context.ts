import { z } from "zod";

export const reportStages = {
  draft: "Work in progress",
  complete: "Completed, but not yet published",
  published: "Published report",
} as const;

export const reportContextSchema = z
  .object({
    stage: z.enum(["draft", "complete", "published"]),
    priorities: z.string().trim().max(1000).default(""),
  })
  .strict();
export type ReportContext = z.infer<typeof reportContextSchema>;
