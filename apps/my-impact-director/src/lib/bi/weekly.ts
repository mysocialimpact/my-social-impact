import Papa from "papaparse";
import { ingest, lab } from "./catalogue";
import { query, transaction } from "../db";
import { capture } from "./ledger";
import type { Data } from "./model";
import { africa } from "./model";
export function parseLab(csv: string, latest: Map<string, Data>) {
  let count = 0;
  Papa.parse<Data>(csv, {
    header: true,
    skipEmptyLines: true,
    step: ({ data: r, errors }) => {
      if (
        errors.length ||
        !r.company_id ||
        !r.date_first_certified ||
        !["certified", "de-certified"].includes(r.current_status)
      )
        return;
      count++;
      if (
        !latest.has(r.company_id) ||
        latest.get(r.company_id)!.date_certified < r.date_certified
      ) {
        latest.set(r.company_id, {
          name: r.company_name,
          labId: r.company_id,
          certification:
            r.current_status === "certified" ? "Certified" : "Former",
          country: r.country,
          directory: r.b_corp_profile.replace(/\/?$/, "/"),
          certifiedSince: r.date_first_certified,
          date_certified: r.date_certified,
          industry: r.industry,
          town: r.city,
          headquarters: r.state,
        });
      }
    },
  });
  return count;
}
export async function weekly() {
  const [run] = await query<{ id: string }>(
    "insert into director.bi_runs(status) values('Checking') returning id",
  );
  try {
    const latest = new Map<string, Data>();
    for (const [path, min] of [
      ["531/card/863", 10000],
      ["538/card/866", 100],
    ] as const) {
      const res = await fetch(
        lab.replace("/public/", "/api/public/") + "/dashcard/" + path + "/csv",
        {
          method: "POST",
          body: new URLSearchParams({ parameters: "[]" }),
          cache: "no-store",
          signal: AbortSignal.timeout(60000),
        },
      );
      if (!res.ok || parseLab(await res.text(), latest) < min)
        throw Error("Check B Lab export format and availability");
    }
    const known = await query<{ data: Data }>(
      "select data from director.bi_records where kind='organisation' and data?'directory'",
    );
    const ids = new Map(known.map((x) => [x.data.labId, x.data]));
    const dirs = new Map(known.map((x) => [x.data.directory, x.data]));
    const checked = new Date().toISOString().slice(0, 10);
    const changes: Data[] = [];
    let conflicts = 0,
      created = 0,
      updated = 0;
    for (const [id, entry] of latest) {
      const existing = ids.get(id) || dirs.get(entry.directory);
      if (
        existing &&
        existing.certification === entry.certification &&
        existing.labId === id &&
        existing.directory === entry.directory
      )
        continue;
      if (
        !existing &&
        (entry.certification !== "Certified" ||
          !(
            africa.includes(entry.country) || entry.country === "United Kingdom"
          ))
      )
        continue;
      if (existing && existing.directory !== entry.directory) {
        conflicts++;
        continue;
      }
      const { date_certified, ...d } = entry;
      const patch = existing
        ? {
            name: existing.name,
            country: existing.country,
            directory: d.directory,
            labId: id,
            certification: d.certification,
            certifiedSince: d.certifiedSince,
          }
        : { ...d, catalogue: "B Lab data" };
      changes.push(
        Object.fromEntries(
          Object.entries({ ...patch, labSource: lab, checked }).filter(
            ([, v]) => v,
          ),
        ),
      );
    }
    if (changes.length > 250)
      throw Error("Unexpected volume. Reconcile before importing.");
    for (const d of changes) {
      try {
        const [x] = await ingest("weekly", [d]);
        if (x.status === "created") created++;
        else if (x.status === "updated") updated++;
        else conflicts++;
      } catch {
        conflicts++;
      }
    }
    const missing = known.filter(
      (x) => x.data.labId && !latest.has(x.data.labId),
    ).length;
    const summary = {
      checked: known.length,
      created,
      updated,
      missing,
      conflicts,
    };
    await transaction((c) => capture(c, "Time elapsed"));
    await query(
      "update director.bi_runs set status=$1,summary=$2 where id=$3",
      [conflicts || missing ? "Review needed" : "Complete", summary, run.id],
    );
    return summary;
  } catch (e) {
    await query(
      "update director.bi_runs set status='Check export' where id=$1",
      [run.id],
    );
    throw e;
  }
}
