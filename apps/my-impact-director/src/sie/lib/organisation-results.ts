import { maturityFor, scoreAssessment } from './scoring';
import { PILLARS, QUESTIONS } from './questions';
import type { PillarScore } from './models';

export type TeamAssessment = {
  id: string;
  respondentId: string;
  respondentName: string;
  userId: string;
  submittedAt: string;
  status: string;
  version: string;
  score: number | null;
  reportId: string | null;
  responses: { questionId: number; score: number }[];
  canViewReport: boolean;
};

export function validTeamAssessment(assessment: TeamAssessment) {
  if (assessment.status !== 'completed' || assessment.version !== 'snapshot-v1' || !assessment.respondentId ||
    !Number.isFinite(Date.parse(assessment.submittedAt)) || assessment.score === null || !Number.isFinite(assessment.score) ||
    assessment.responses.length !== QUESTIONS.length) return false;
  const answers = new Map(assessment.responses.map(response => [response.questionId, response.score]));
  if (answers.size !== QUESTIONS.length || QUESTIONS.some(question => {
    const value = answers.get(question.id);
    return value === undefined || !Number.isInteger(value) || value < 1 || value > 5;
  })) return false;
  const computed = scoreAssessment(QUESTIONS.map(question => answers.get(question.id)!));
  return Math.abs(computed.overall - assessment.score) < 0.000001;
}

// Latest *valid* completion per stable respondent identity. Invalid later attempts
// cannot displace a valid completion. Historical records are never modified.
export function organisationResults(assessments: TeamAssessment[]) {
  const latest = new Map<string, TeamAssessment>();
  for (const assessment of [...assessments].sort((a,b) => Date.parse(b.submittedAt) - Date.parse(a.submittedAt) || b.id.localeCompare(a.id))) {
    if (validTeamAssessment(assessment) && !latest.has(assessment.respondentId)) latest.set(assessment.respondentId, assessment);
  }
  const contributors = [...latest.values()];
  if (!contributors.length) return { score: null, maturity: 'Not yet assessed', count: 0, contributors, pillarScores: [] as PillarScore[] };
  const score = contributors.reduce((sum,item) => sum + item.score!, 0) / contributors.length;
  const scored = contributors.map(item => {
    const responses = new Map(item.responses.map(response => [response.questionId,response.score]));
    return scoreAssessment(QUESTIONS.map(question => responses.get(question.id)!));
  });
  return { score, maturity: maturityFor(score), count: contributors.length, contributors,
    pillarScores: PILLARS.map(pillar => ({ pillar: pillar.key, score: scored.reduce((sum,item) => sum + item.pillarScores.find(value => value.pillar === pillar.key)!.score, 0) / scored.length })) };
}

export type OrganisationResults = ReturnType<typeof organisationResults>;
