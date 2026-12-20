import { z } from "zod";
import { transaction } from "../db";
import { bad, lock, mark, validate, hash } from "./store";
import type { Item, Data } from "./model";
import { AppError } from "../security";
export const lab =
  "https://analytics.bcorporation.net/public/dashboard/3c8f7399-16f5-4cc3-a86c-1f2f09159be8";
const allowed =
  "name country region town county headquarters website linkedin directory industry sector operations size certification certifiedSince checked africaCountries connection labId catalogue stagedKey mapCount mapSource mapArea stagedFields labSource latitude longitude precision place geoSource score scoreDate previousScores".split(
    " ",
  );
const columns = new Set(allowed);
const profile = (x: string) => x?.toLowerCase().replace(/\/$/, "");
const batch = z
  .array(z.record(z.string(), z.string().trim().min(1).max(4000)))
  .min(1)
  .max(125);
export async function ingest(actor: string, raw: unknown) {
  const records = batch.parse(raw);
  for (const d of records) {
    if (
      Object.keys(d).some((k) => !columns.has(k)) ||
      !/^https:\/\/www\.bcorporation\.net\/en-us\/find-a-b-corp\/company\/[a-z0-9-]+\/$/.test(
        d.directory,
      ) ||
      !d.country ||
      d.labSource !== lab ||
      !d.checked ||
      !d.certification ||
      (!d.labId && d.certification !== "Uncertain")
    )
      bad("Expected B Lab catalogue evidence");
    if (d.labId && !/^[A-Za-z0-9]{15,18}$/.test(d.labId))
      bad("Invalid B Lab ID");
    if (
      d.mapSource &&
      !d.mapSource.startsWith("https://www.google.com/maps/d/")
    )
      bad("Invalid map source");
    if (d.latitude || d.longitude || d.geoSource) {
      if (
        !d.place ||
        !["Town", "Area", "Country"].includes(d.precision) ||
        !/^https:\/\/www\.(geonames\.org|naturalearthdata\.com)\//.test(
          d.geoSource,
        ) ||
        !(
          Math.abs(Number(d.latitude)) <= 90 &&
          Math.abs(Number(d.longitude)) <= 180
        )
      )
        bad("Supply an approximate gazetteer location");
    }
    validate("organisation", d);
  }
  return transaction(async (c) => {
    await lock(c);
    const directory = records.map((x) => profile(x.directory));
    if (new Set(directory).size !== records.length)
      bad("Duplicate directory profile");
    const existing: Item[] = (
      await c.query(
        `select * from director.bi_records where kind='organisation' and
 (lower(rtrim(data->>'directory','/'))=any($1::text[]) or data->>'labId'=any($2::text[]) or data->>'identity'=any($3::text[]) or data->>'domain'=any($4::text[]))`,
        [
          directory,
          records.map((x) => x.labId),
          records.map((x) => x.identity),
          records.map((x) => x.domain),
        ],
      )
    ).rows;
    await mark(c, existing);
    const results: { id?: string; key: string; status: string }[] = [];
    const updates: Item[] = [];
    const at = new Date().toISOString();
    const occupied = [...existing];
    for (const d of records) {
      const key = profile(d.directory);
      const old = existing.find(
        (x) =>
          profile(x.data.directory) === key ||
          (d.labId && d.labId === x.data.labId),
      );
      if (old?.blocked || (old && old.data.checked > d.checked)) {
        results.push({ key, status: "protected" });
        continue;
      }
      if (old?.data.labId && d.labId && old.data.labId !== d.labId)
        throw new AppError(409, "Conflicting B Lab IDs");
      const data = { ...old?.data },
        evidence = { ...old?.evidence },
        changed = [];
      for (const [k, v] of Object.entries(d)) {
        if (["domain", "identity"].includes(k) || data[k] === v) continue;
        const source = [
          "place",
          "latitude",
          "longitude",
          "precision",
          "geoSource",
        ].includes(k)
          ? d.geoSource
          : ["mapCount", "mapArea", "mapSource"].includes(k)
            ? d.mapSource
            : d.stagedFields?.split(", ").includes(k) || k === "stagedFields"
              ? "Staged catalogue · " + d.stagedKey
              : d.labSource;
        const managed =
          evidence[k]?.source === source && evidence[k]?.confidence === 90;
        if ((data[k] && !managed) || (evidence[k] && !data[k] && !managed))
          continue;
        if (
          data[k] &&
          ["name", "website", "linkedin", "catalogue", "stagedKey"].includes(k)
        )
          continue;
        data[k] = v;
        evidence[k] = { source, confidence: 90, at };
        changed.push(k);
      }
      if (old && data.certification !== d.certification) {
        results.push({ key, status: "protected" });
        continue;
      }
      if (!changed.length) {
        results.push({ key, id: old!.id, status: "unchanged" });
        continue;
      }
      validate("organisation", data);
      for (const k of ["identity", "domain"]) {
        if (old?.data.labId && old.data[k] === data[k] + ":" + old.data.labId)
          data[k] = old.data[k];
        const other =
          data[k] &&
          occupied.find((x) => x.id !== old?.id && x.data[k] === data[k]);
        if (other) {
          if (
            !other.data.labId ||
            !data.labId ||
            other.data.labId === data.labId
          )
            throw new AppError(409, "Review ambiguous profile " + key);
          data[k] += ":" + data.labId;
        }
      }
      const row = {
        id: old?.id || crypto.randomUUID(),
        data,
        evidence,
        changed,
        kind: "organisation",
        revision: old?.revision || 0,
        created: old?.created || at,
        updated: at,
        request:
          "catalogue-" + hash(JSON.stringify([key, d, old?.revision || 0])),
      };
      updates.push(row);
      occupied.push(row);
      results.push({ key, id: row.id, status: old ? "updated" : "created" });
    }
    if (updates.length) {
      await mark(c, updates);
      if (updates.some((x) => x.blocked))
        throw new AppError(409, "Suppressed identity");
      await c.query(
        `with incoming as (select * from jsonb_to_recordset($1::jsonb) as x(id uuid,data jsonb,evidence jsonb,changed text[],request text,revision int)),
 saved as (insert into director.bi_records(id,kind,data,evidence) select id,'organisation',data,evidence from incoming
 on conflict(id) do update set data=excluded.data,evidence=excluded.evidence,revision=bi_records.revision+1,updated=now() returning id)
 insert into director.bi_history(actor,action,record,fields,source,confidence,request)
 select $2,case when revision=0 then 'catalogue-add' else 'catalogue-update' end,id,changed,$3,90,request from incoming join saved using(id)`,
        [JSON.stringify(updates), actor, lab],
      );
    }
    return results;
  });
}
