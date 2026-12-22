import { brief, previewNote, publication } from "./publication";
import { criteria, type Framework } from "./rubric";
import type { ReviewResult } from "./pipeline";

export function editorialNotes(result: ReviewResult, framework: Framework) {
  const questions = criteria(framework, result.version);
  return (result.readingNotes || []).map((note) => ({
    ...note,
    heading:
      questions.find((item) => item.question === note.question)?.principle ??
      note.question,
    strength: note.focus === "A point to build on" && note.evidence.length > 0,
  }));
}

export function reviewPreview(result: ReviewResult, framework: Framework) {
  const view = publication(result, framework);
  return {
    note: previewNote(result.editorialIntroduction || result.actions.summary),
    rating: view.overall,
    areas: view.pillars.map((p) => ({
      name: p.name,
      percent: p.rating?.percent ?? null,
    })),
    strengths: editorialNotes(result, framework)
      .filter((n) => n.strength)
      .slice(0, 2)
      .map((n) => ({
        heading: n.heading,
        detail: previewNote(
          brief(n.detail)
            .replace(/^Page\s+\d+\s+(?=[a-z])/i, "Your report ")
            .replace(
              /^Pages\s+\d+(?:\s*(?:[-–—,]|and)\s*\d+)*\s+(?=[a-z])/i,
              "These passages ",
            ),
        ).replace(/^\s*(?=[a-z])([a-z])/, (_, c: string) => c.toUpperCase()),
      })),
  };
}
export type ReviewPreviewData = ReturnType<typeof reviewPreview>;
