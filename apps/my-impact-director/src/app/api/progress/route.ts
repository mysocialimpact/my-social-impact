import { overview } from "@/sie/lite/store";
import { currentUser, excellenceEnabled } from "@/sie/lib/auth";
import {
  NoOpenRoundError,
  getCompletedSnapshotReportForCurrentRound,
  getAccountContexts,
  getAssessmentDraftForUser,
  getClientDashboard,
  getDataWorkspace,
  getPurposeWorkspace,
} from "@/sie/lib/database";
import { failure } from "@/lib/security";

function unavailableRound(error: unknown) {
  if (error instanceof NoOpenRoundError) return undefined;
  throw error;
}

async function progress() {
  if (!excellenceEnabled()) return { kind: "disabled" as const };
  const user = await currentUser();
  if (!user) return { kind: "login" as const };
  const org = user.organisation_id;
  const contexts = await getAccountContexts(user.id);
  if (!org || user.active_context_type !== "account")
    return { kind: "choose" as const, contexts };
  const d = await getClientDashboard(user.id, org);
  if (!d) throw new Error("Account unavailable");
  const personal = await getCompletedSnapshotReportForCurrentRound(
    user.id,
    org,
  ).catch(unavailableRound);
  const [draft, purpose, data, lite] = await Promise.all([
    personal === null
      ? getAssessmentDraftForUser(user.id, org).catch(unavailableRound)
      : null,
    personal && d.activePillars.includes("purpose")
      ? getPurposeWorkspace(user.id, org)
      : null,
    personal && d.activePillars.includes("data")
      ? getDataWorkspace(user.id, org).catch(unavailableRound)
      : null,
    overview(org, user.id).catch(() => null),
  ]);
  const { score, maturity, count, pillarScores } = d.results;
  return {
    kind: "account" as const,
    contexts,
    lite,
    member: user.id,
    org,
    name: d.organisation.name,
    individual: d.organisation.organisation_type === "individual",
    open: personal !== undefined && draft !== undefined,
    dataOpen: data !== undefined,
    personal,
    answered: draft ? draft.answers.filter((a) => a !== null).length : null,
    score,
    maturity,
    count,
    pillarScores,
    expected: d.journey.expectedResponses,
    received: d.journey.completedResponses,
    diagnostics: [
      { label: "Purpose", href: "/excellence/purpose", work: purpose },
      { label: "Data", href: "/excellence/data/assessment", work: data },
    ].flatMap(({ label, href, work }) =>
      work
        ? [{ label, href, status: work.status, progress: work.progress }]
        : [],
    ),
  };
}
export type Progress = Awaited<ReturnType<typeof progress>>;
export async function GET() {
  try {
    return Response.json(await progress(), {
      headers: { "Cache-Control": "private, no-store" },
    });
  } catch (error) {
    return failure(error);
  }
}
