import { type PoolClient, query, transaction } from "../db";
import { capital, type Change } from "./capital";
import type { Item } from "./model";
export async function capture(
  c: PoolClient,
  reason: string,
  record?: string,
  person?: string,
) {
  await c.query("select pg_advisory_xact_lock(170061325)");
  const facts: Item[] = (
    await c.query(
      "select id,kind,person,created,data from director.bi_records where person is not null and ($1::uuid is null or person=$1) and (kind='relationship' or (kind='draft' and data?'replied')) order by created desc",
      [person],
    )
  ).rows;
  const last: Change[] = (
    await c.query(
      "select distinct on(person) * from director.bi_capital where ($1::uuid is null or person=$1) order by person,id desc",
      [person],
    )
  ).rows;
  const updates = [];
  for (const id of new Set([
    ...facts.map((f) => f.person!),
    ...last.map((x) => x.person),
  ])) {
    const prev = last.find((x) => x.person === id),
      next = capital(facts.filter((x) => x.person === id));
    if (
      prev
        ? prev.score === next.score &&
          Object.entries(next.dimensions).every(
            ([k, v]) => prev.dimensions[k] === v,
          )
        : next.score === null
    )
      continue;
    updates.push({
      person: id,
      score: next.score,
      dimensions: next.dimensions,
      reason: !prev && reason === "Time elapsed" ? "Opening evidence" : reason,
      record,
    });
  }
  if (updates.length)
    await c.query(
      "insert into director.bi_capital(person,score,dimensions,reason,record) select person,score,dimensions,reason,record from jsonb_to_recordset($1) as x(person uuid,score int,dimensions jsonb,reason text,record uuid)",
      [JSON.stringify(updates)],
    );
}
export async function dashboard() {
  await transaction((c) => capture(c, "Time elapsed"));
  return {
    history: await query<Change>(
      "select * from director.bi_capital order by id",
    ),
    choices: await query(
      "select org,choice from director.bi_choices where choice<>'Open'",
    ),
    run: (
      await query(
        "select * from director.bi_runs order by started desc limit 1",
      )
    )[0],
  };
}
