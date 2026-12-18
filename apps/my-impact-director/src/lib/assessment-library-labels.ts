import type { Framework } from "./rubric";
export const assessmentLibraryPath = "/founder/assessments";
export const libraryScopes = {
  all: "All assessments",
  mine: "My assessments",
  customer: "Customer assessments",
  experiment: "Internal experiments",
  unknown: "Unclassified history",
} as const;
export const libraryTypes = {
  free: "Free Snapshot",
  everyday: "Earlier free review",
  ultimate: "Ultimate AI",
  advanced: "Advanced AI",
  human: "Human Intelligence",
} as const;
export const libraryStatuses = {
  completed: "Completed",
  queued: "Queued",
  reviewing: "In progress",
  retrying: "Retrying",
  interrupted: "Interrupted",
  unavailable: "Unavailable",
} as const;
export const librarySort = {
  recent: "Newest first",
  earliest: "Oldest first",
  excellence: "Excellence score",
  claims: "Claims Code score",
  report: "Design Review score",
  cost: "Highest recorded AI cost",
  time: "Longest processing time",
} as const;
export type AssessmentStatus = keyof typeof libraryStatuses;
export type AssessmentScope = keyof typeof libraryScopes;
export type AssessmentType = keyof typeof libraryTypes;
export type Scores = Partial<Record<Framework, number | null>>;
