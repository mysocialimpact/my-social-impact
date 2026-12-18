import { displayScore, brief, previewNote, publication } from "./publication";
import { pillarMaximum } from "./report-methodology";
import { COVERAGE, criteria, type Framework } from "./rubric";
import type { ReviewResult } from "./pipeline";

type Notes = NonNullable<ReviewResult["readingNotes"]>;
type Pillars = NonNullable<ReviewResult["scores"][Framework]>["principles"];

// Use the same editorial rules at creation and when reading legacy snapshots.
// Saved wording and evidence are preserved.
export function snapshotHighlights(
  notes: Notes,
  pillars: Pillars,
  framework: Framework,
  version: string,
) {
  const questions = criteria(framework, version);
  const ranked = pillars
    .flatMap((p) => {
      const rating = displayScore(p.score, pillarMaximum(p));
      return rating && p.coverage >= COVERAGE.minimumPerPrinciple
        ? [{ name: p.name, percent: rating.percent }]
        : [];
    })
    .sort((a, b) => b.percent - a.percent);
  const midpoint = ranked[Math.floor(ranked.length / 2)]?.percent;
  const candidates = notes.flatMap((note) => {
    const heading = questions.find(
      (q) => q.question === note.question,
    )?.principle;
    const pillar = ranked.find((p) => p.name === heading);
    if (!pillar) return [];
    const strength = note.focus === "A point to build on";
    // Legacy notes lack criterion marks. Require stronger aggregate evidence
    // for these notes because a legacy compliment may only reflect partial credit.
    if (
      strength &&
      (!note.evidence.length ||
        (midpoint !== undefined && pillar.percent < midpoint) ||
        (note.criterionScore === undefined
          ? pillar.percent < 60
          : note.criterionScore < 3))
    ) {
      return [];
    }
    if (!strength && (note.focus !== "As you revise" || pillar.percent === 100))
      return [];
    return [
      {
        ...note,
        heading: pillar.name,
        pillar: pillar.name,
        strength,
        percent: pillar.percent,
      },
    ];
  });
  const highlighted = new Set<string>();
  const improved = new Set<string>();
  const selected: typeof candidates = [];
  for (const strength of [true, false]) {
    let count = 0;
    for (const note of candidates
      .filter((n) => n.strength === strength)
      .sort((a, b) =>
        strength
          ? b.percent - a.percent ||
            (b.criterionScore ?? 0) - (a.criterionScore ?? 0)
          : Number(b.criterionScore === 0) - Number(a.criterionScore === 0) ||
            a.percent - b.percent,
      )) {
      if (strength ? highlighted.has(note.heading) : improved.has(note.heading))
        continue;
      const sharedPillar = !strength && highlighted.has(note.heading);
      // A distinct, entirely missing criterion merits consideration even where
      // the wider pillar is strong. Label the specific gap, not the whole pillar.
      if (
        sharedPillar &&
        (note.criterionScore !== 0 ||
          selected.some((item) => item.question === note.question))
      )
        continue;
      selected.push({
        ...note,
        ...(sharedPillar ? { heading: note.question } : {}),
      });
      (strength ? highlighted : improved).add(note.heading);
      if (++count === 2) break;
    }
  }
  return selected;
}

export function editorialNotes(result: ReviewResult, framework: Framework) {
  return snapshotHighlights(
    result.snapshotObservations ?? result.readingNotes ?? [],
    result.scores[framework]?.principles ?? [],
    framework,
    result.version,
  );
}

export function pillarObservations(
  notes: Notes,
  framework: Framework,
  version: string,
) {
  return criteria(framework, version).reduce(
    (pillars, criterion) => {
      const note = notes.find((item) => item.question === criterion.question);
      if (note) (pillars[criterion.principle] ??= []).push(note);
      return pillars;
    },
    {} as Record<string, Notes>,
  );
}

export function snapshotPillars(
  result: Pick<
    ReviewResult,
    "version" | "readingNotes" | "snapshotObservations"
  >,
  framework: Framework,
) {
  const pillars = pillarObservations(
    result.snapshotObservations ?? result.readingNotes ?? [],
    framework,
    result.version,
  );
  return Object.fromEntries(
    Object.entries(pillars).map(([name, notes]) => [
      name,
      [
        notes
          .filter(
            (note) =>
              note.focus === "A point to build on" && note.evidence.length,
          )
          .sort((a, b) => (b.criterionScore ?? 0) - (a.criterionScore ?? 0))[0],
        notes
          .filter((note) => note.focus === "As you revise")
          .sort((a, b) => (a.criterionScore ?? 2) - (b.criterionScore ?? 2))[0],
      ].filter((note) => note !== undefined),
    ]),
  );
}

export function reviewPreview(result: ReviewResult, framework: Framework) {
  const view = publication(result, framework);
  return {
    note: previewNote(result.editorialIntroduction || result.actions.summary),
    rating: view.overall,
    areas: view.pillars.map((p) => ({
      name: p.name,
      percent: p.rating?.percent ?? null,
      points: p.points,
      maximum: p.maximum,
    })),
    observations: Object.fromEntries(
      Object.entries(snapshotPillars(result, framework)).flatMap(
        ([name, notes]) => {
          const supported = notes.find((note) => note.evidence.length > 0);
          return supported
            ? [[name, previewNote(brief(supported.detail))]]
            : [];
        },
      ),
    ) as Record<string, string>,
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
