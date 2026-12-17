import { randomUUID } from "node:crypto";
import { query, transaction, type PoolClient } from "@/lib/db";
import { AppError, rateLimit } from "@/lib/security";
import { aiAvailable } from "@/lib/ai";
import { ask } from "./pinky";
import {
  complete,
  consent,
  notes,
  version,
  type Work,
  type Interview,
  type Scope,
  type Answer,
  type Question,
} from "./model";

export async function overview(org: string, user: string) {
  const [work, history, access, bank] = await Promise.all([
    query<{ pillar: string; answered: number }>(
      `select pillar,answered from mid_excellence.lite_answers where organisation_id=$1 and user_id=$2 and version=$3`,
      [org, user, version],
    ),
    query<{
      id: string;
      pillar: string;
      completed_at: string | null;
      paused: boolean;
      started_at: string;
    }>(
      `select id,pillar,completed_at,paused,started_at from mid_excellence.lite_interviews where organisation_id=$1 and user_id=$2 order by started_at desc`,
      [org, user],
    ),
    entitlement(org),
    query("select pillar from mid_excellence.lite_bank where version=$1", [
      version,
    ]),
  ]);
  return {
    work,
    history,
    ...access,
    available: bank.length === 5,
    configured: aiAvailable(),
  };
}
async function entitlement(org: string) {
  const [r] = await query<{ free: boolean; paid: string | null }>(
    `select not exists(select 1 from mid_excellence.lite_interviews where organisation_id=$1 and access_id is null) as free,
 (select id from mid_excellence.lite_access where organisation_id=$1 and revoked_at is null and expires_at>now() order by expires_at desc limit 1) as paid`,
    [org],
  );
  return { free: r.free, paid: !!r.paid };
}
const identity = (s: Scope) => [s.org, s.user, s.pillar, version];
const match = "organisation_id=$1 and user_id=$2 and pillar=$3 and version=$4";
export async function loadWork(s: Scope) {
  const [w] = await query<Work>(
    `select revision,answers,answered from mid_excellence.lite_answers where ${match}`,
    identity(s),
  );
  return (
    w || {
      revision: 0,
      answers: Array.from({ length: 25 }, () => ({ score: null, text: "" })),
      answered: 0,
    }
  );
}
export async function bank(s: Scope) {
  const [r] = await query<{ questions: Question[] }>(
    "select questions from mid_excellence.lite_bank where pillar=$1 and version=$2",
    [s.pillar, version],
  );
  if (!r)
    throw new AppError(503, "This questionnaire is temporarily unavailable.");
  return r.questions;
}
export async function interview(s: Scope, id: string) {
  const [r] = await query<Interview>(
    `select * from mid_excellence.lite_interviews where ${match} and id=$5`,
    [...identity(s), id],
  );
  if (!r) throw new AppError(404, "Interview unavailable for this account.");
  return r;
}
function conflict(): never {
  throw new AppError(
    409,
    "Your work changed in another window. Refresh to open the saved version.",
  );
}
export async function saveWork(s: Scope, revision: number, answers: Answer[]) {
  if (answers.some((a, i) => i >= 20 && a.score !== null))
    throw new AppError(400, "Reflections are unscored.");
  const answered = answers.filter(complete).length;
  const params = [...identity(s), JSON.stringify(answers), answered];
  const [w] = await query<{ revision: number }>(
    revision === 0
      ? `insert into mid_excellence.lite_answers(organisation_id,user_id,pillar,version,revision,answers,answered)
 values ($1,$2,$3,$4,1,$5,$6) on conflict do nothing returning revision`
      : `update mid_excellence.lite_answers set answers=$5,answered=$6,updated_at=now(),revision=revision+1
 where ${match} and revision=$7 returning revision`,
    revision === 0 ? params : [...params, revision],
  );
  if (!w) {
    const current = await loadWork(s);
    if (
      current.answers.every(
        (a, i) => a.text === answers[i].text && a.score === answers[i].score,
      )
    )
      return { revision: current.revision };
    conflict();
  }
  return w;
}
type Usage = Awaited<ReturnType<typeof ask>>["usage"];
export async function event(
  org: string,
  name: string,
  id?: string,
  usage?: Usage,
  db?: PoolClient,
) {
  const sql =
    "insert into mid_excellence.lite_events(id,organisation_id,event,interview,model,input_tokens,output_tokens,cost_usd,latency_ms) values($1,$2,$3,$4,$5,$6,$7,$8,$9)";
  const args = [
    randomUUID(),
    org,
    name,
    id,
    usage?.model,
    usage?.input,
    usage?.output,
    usage?.cost,
    usage?.ms,
  ];
  if (db) await db.query(sql, args);
  else await query(sql, args);
}
async function generate(
  s: Scope,
  basis: Answer[],
  turns: Interview["turns"],
  id?: string,
) {
  await rateLimit("lite-ai:" + s.org, 60, 3600);
  const questions = await bank(s);
  try {
    return await ask(s.pillar, questions, basis, turns);
  } catch {
    await event(s.org, "provider_failure", id);
    throw new AppError(
      503,
      "Pinky couldn’t connect. Try again here. No extra interview has been used.",
    );
  }
}
export async function start(s: Scope, revision: number) {
  const [w, a] = await Promise.all([loadWork(s), entitlement(s.org)]);
  if (w.answered !== 25)
    throw new AppError(422, "Complete all 25 questions first.");
  if (w.revision !== revision) conflict();
  const open = await query<Interview>(
    `select * from mid_excellence.lite_interviews where ${match} and completed_at is null`,
    identity(s),
  );
  if (open.length) return open[0];
  const denied = () =>
    new AppError(
      403,
      "Your free interview is allocated. You can resume saved interviews in My Progress.",
    );
  if (!a.free && !a.paid) throw denied();
  const { next, usage } = await generate(s, w.answers, []);
  return transaction(async (db) => {
    // Recheck after the provider responds. Never hold a pool connection during generation.
    await db.query("select pg_advisory_xact_lock(hashtextextended($1,0))", [
      "lite:" + s.org,
    ]);
    const {
      rows: [row],
    } = await db.query(
      `select exists(select 1 from mid_excellence.lite_interviews where organisation_id=$1 and access_id is null) used,
 (select id from mid_excellence.lite_access where organisation_id=$1 and revoked_at is null and expires_at>now() order by expires_at desc limit 1 for update) paid`,
      [s.org],
    );
    if (row.used && !row.paid) throw denied();
    const {
      rows: [r],
    } = await db.query<Interview>(
      `insert into mid_excellence.lite_interviews(organisation_id,user_id,pillar,version,id,basis,basis_revision,consent_version,access_id,turns)
 select organisation_id,user_id,pillar,version,$5,answers,revision,$6,$7,$8::jsonb from mid_excellence.lite_answers
 where ${match} and revision=$9 on conflict do nothing returning *`,
      [
        ...identity(s),
        randomUUID(),
        consent,
        row.used ? row.paid : null,
        JSON.stringify([next]),
        revision,
      ],
    );
    if (!r) conflict();
    await event(s.org, "opened", r.id, usage, db);
    return r;
  });
}
export type Change = { id: string; revision: number } & (
  | { action: "reply" | "pause" | "finish" | "draft"; text: string }
  | { action: "share"; enabled: boolean }
  | { action: "notes"; summary: string[] }
);
export async function change(s: Scope, c: Change) {
  const r = await interview(s, c.id);
  if (r.revision !== c.revision) conflict();
  let usage: Usage | undefined;
  if (c.action === "share" || c.action === "notes") {
    if (!r.completed_at) conflict();
    if (c.action === "notes") r.summary = c.summary;
    else r.shared_at = c.enabled ? new Date().toISOString() : null;
  } else {
    if (r.completed_at) conflict();
    r.draft = c.text;
    r.paused = c.action === "pause";
    if (c.action === "reply" || c.action === "finish") {
      const last = r.turns.at(-1)!;
      if (!c.text.trim() && r.turns.length === 1)
        throw new AppError(400, "Please answer the first question or pause.");
      if (c.text.trim()) last.answer = c.text.trim();
      if (c.action === "finish" || r.turns.length >= 10) {
        if (!last.answer) {
          last.field = 4;
          last.answer = "Unanswered — " + last.question;
        }
        r.completed_at = new Date().toISOString();
        r.summary = notes(r.turns);
      } else {
        if (!last.answer) throw new AppError(400, "Please add a reply first.");
        const result = await generate(s, r.basis, r.turns, r.id);
        last.field = result.category;
        last.excerpt = result.excerpt;
        usage = result.usage;
        r.turns.push(result.next);
      }
      r.draft = "";
    }
  }
  return transaction(async (db) => {
    const {
      rows: [updated],
    } = await db.query<Interview>(
      `update mid_excellence.lite_interviews set revision=revision+1,turns=$7,draft=$8,paused=$9,summary=$10,shared_at=$11,completed_at=$12,
 active_seconds=active_seconds+case when paused or completed_at is not null then 0 else least(180,greatest(0,extract(epoch from now()-updated_at)::int)) end,updated_at=now()
 where ${match} and id=$5 and revision=$6 returning *`,
      [
        ...identity(s),
        r.id,
        c.revision,
        JSON.stringify(r.turns),
        r.draft,
        r.paused,
        r.summary ? JSON.stringify(r.summary) : null,
        r.shared_at,
        r.completed_at,
      ],
    );
    if (!updated) conflict();
    if (c.action !== "draft")
      await event(
        s.org,
        c.action === "share" ? (c.enabled ? "shared" : "revoked") : c.action,
        c.id,
        usage,
        db,
      );
    return updated;
  });
}
