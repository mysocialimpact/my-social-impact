import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import { query, transaction } from "./db";
import { AppError } from "./security";
import { MAX_FILE, UPLOAD_CHUNK } from "./file-limits";
import { paidPerspectiveScores } from "./paid-perspective-scores";
import type { PaidReport } from "./paid-assessments";
import type { Framework } from "./rubric";
import {
  commercialInputsSchema,
  defaultCommercialInputs,
  evaluationSchema,
  experimentStates,
  experimentDataSchema,
  importExperimentSchema,
  journalEntrySchema,
  type LabAsset,
  type LabDocument,
  type LabEvaluation,
  type LabExperiment,
  type LabExperimentData,
  type LabJournal,
} from "./assessment-lab-types";

const experimentSelect = `SELECT x.id,x.document_id AS "documentId",x.name,x.kind,x.state,x.data,
       x.configuration_id AS "configurationId",x.approved_at AS "approvedAt",x.created_at AS "createdAt",
       (SELECT avg((q.data->'scores'->>'recommendations')::numeric)::float8
         FROM director.lab_evaluations q WHERE q.experiment_id=x.id) AS "recommendationQuality",
       d.title AS "documentTitle",d.version AS "documentVersion"
       FROM director.lab_experiments x JOIN director.lab_documents d ON d.id=x.document_id`;
const documentSelect = `SELECT id,title,version,organisation,pages,description,source,created_at AS "createdAt"
       FROM director.lab_documents`;

export const boxwiseDocument = "3ee32e8f-d026-49ae-8a6f-1d082024d714";
const boxwiseNativeOrders = [
  "df8be532-1695-445f-b632-ff6f2db2ecf2",
  "1cdaa5ff-f355-4d51-b9bb-9eb0fca9560e",
];
export function labDocuments() {
  return query<LabDocument>(`${documentSelect} ORDER BY title,version DESC`);
}
export async function labDocument(id: string) {
  return (await query<LabDocument>(`${documentSelect} WHERE id=$1`, [id]))[0];
}
export function labExperiments(documentId?: string) {
  return query<LabExperiment>(
    `${experimentSelect}
    WHERE ($1::uuid IS NULL OR x.document_id=$1) ORDER BY x.created_at DESC,x.id`,
    [documentId ?? null],
  );
}
export async function labExperiment(id: string) {
  return (
    await query<LabExperiment>(`${experimentSelect} WHERE x.id=$1`, [id])
  )[0];
}
export function labAssets(doc: string) {
  return query<LabAsset>(
    `SELECT id,name,kind,size,bytes IS NOT NULL AS available,experiment_id AS "experimentId"
     FROM director.lab_assets WHERE document_id=$1 ORDER BY (kind <> 'original'),name`,
    [doc],
  );
}
export function labJournal(doc?: string) {
  return query<LabJournal>(
    `SELECT id,document_id AS "documentId",experiment_id AS "experimentId",
    configuration_id AS "configurationId",created_at AS "createdAt",
    data->>'title' AS title,data->>'kind' AS kind,data->>'body' AS body,data->>'evidence' AS evidence
    FROM director.lab_journal WHERE ($1::uuid IS NULL OR document_id=$1) ORDER BY created_at DESC,id`,
    [doc ?? null],
  );
}
export async function labEvaluations(id: string) {
  const entries = await query<{
    data: Omit<LabEvaluation, "createdAt">;
    createdAt: string;
  }>(
    `SELECT data,created_at AS "createdAt" FROM director.lab_evaluations WHERE experiment_id=$1 ORDER BY created_at DESC`,
    [id],
  );
  return entries.map(({ data, createdAt }) => ({ ...data, createdAt }));
}
export async function labScenarios(actor: string) {
  const [row] = await query<{ inputs: unknown }>(
    "SELECT inputs FROM director.lab_scenarios WHERE actor_id=$1",
    [actor],
  );
  return (
    scenarios.safeParse(row?.inputs).data ?? [
      defaultCommercialInputs,
      {
        ...defaultCommercialInputs,
        priceGbp: 19,
        inputPriceUsd: 2,
        outputPriceUsd: 10,
      },
    ]
  );
}

const short = z.string().trim().min(1).max(180);
const note = z.string().trim().max(16000);
const labAssetKinds = [
  "original",
  "dashboard",
  "brief",
  "rubric",
  "results",
  "evidence",
] as const;
const scenarios = z.tuple([commercialInputsSchema, commercialInputsSchema]);
export const labUpdate = z.discriminatedUnion("action", [
  z.object({
    action: z.literal("document"),
    title: short,
    version: short,
    organisation: short.optional(),
    pages: z.number().int().min(1).max(10000).optional(),
    description: note.optional(),
    source: note.optional(),
  }),
  z.object({ action: z.literal("experiment"), record: importExperimentSchema }),
  z.object({
    action: z.literal("status"),
    experimentId: z.uuid(),
    state: z.enum(experimentStates),
    note: note.min(1),
    approveBudget: z.boolean().optional(),
  }),
  z.object({
    action: z.literal("supplement"),
    experimentId: z.uuid(),
    data: experimentDataSchema,
  }),
  z.object({ action: z.literal("evaluation"), record: evaluationSchema }),
  z.object({ action: z.literal("journal"), record: journalEntrySchema }),
  z.object({ action: z.literal("scenarios"), inputs: scenarios }),
  z.object({ action: z.literal("import-native"), orderId: z.uuid() }),
  z.object({
    action: z.literal("asset"),
    documentId: z.uuid(),
    experimentId: z.uuid().optional(),
    slot: z.uuid().optional(),
    kind: z.enum(labAssetKinds),
    name: short,
    size: z.number().int().min(1).max(MAX_FILE),
  }),
  z.object({
    action: z.literal("finish-asset"),
    id: z.uuid(),
    token: z.uuid(),
  }),
]);

export async function applyLabUpdate(
  actor: string,
  change: z.infer<typeof labUpdate>,
) {
  switch (change.action) {
    case "document": {
      const [row] = await query<{ id: string }>(
        `INSERT INTO director.lab_documents
        (title,version,organisation,pages,description,source) VALUES($1,$2,$3,$4,$5,$6)
        ON CONFLICT(title,version) DO NOTHING RETURNING id`,
        [
          change.title,
          change.version,
          change.organisation ?? "",
          change.pages ?? null,
          change.description ?? "",
          change.source ?? null,
        ],
      );
      if (!row)
        throw new AppError(409, "This document version already exists.");
      return row;
    }
    case "experiment": {
      const x = change.record;
      if (
        x.state === "approved" ||
        (x.kind === "prototype" && x.state !== "proposed")
      )
        throw new AppError(
          400,
          "Save the prototype as proposed and record its approval on the experiment page.",
        );
      const [row] = await query<{ id: string }>(
        `INSERT INTO director.lab_experiments
        (document_id,name,kind,state,data,configuration_id) VALUES($1,$2,$3,$4,$5,$6) RETURNING id`,
        [
          x.documentId,
          x.name,
          x.kind,
          x.state,
          x.data,
          x.configurationId ?? null,
        ],
      );
      return row;
    }
    case "status":
      return transaction(async (c) => {
        const {
          rows: [run],
        } = await c.query<{
          state: string;
          document_id: string;
          data: LabExperimentData;
        }>(
          "SELECT state,document_id,data FROM director.lab_experiments WHERE id=$1 FOR UPDATE",
          [change.experimentId],
        );
        if (!run) throw new AppError(404, "Experiment unavailable.");
        const transitions: Record<string, string[]> = {
          proposed: ["approved", "rejected"],
          approved: ["completed", "failed", "rejected"],
          completed: ["adopted", "rejected"],
          failed: ["rejected"],
          rejected: [],
          adopted: [],
        };
        if (!transitions[run.state].includes(change.state))
          throw new AppError(409, "This status change is unavailable.");
        if (
          change.state === "approved" &&
          (!change.approveBudget || run.data.estimatedUsd == null)
        )
          throw new AppError(
            400,
            "Record an estimated USD cost and confirm that budget before approval.",
          );
        await c.query(
          `UPDATE director.lab_experiments SET state=$2,
        approved_at=CASE WHEN $2='approved' THEN now() ELSE approved_at END,
        approved_by=CASE WHEN $2='approved' THEN $3 ELSE approved_by END WHERE id=$1`,
          [change.experimentId, change.state, actor],
        );
        await c.query(
          `INSERT INTO director.lab_journal(document_id,experiment_id,recorded_by,data) VALUES($1,$2,$3,$4)`,
          [
            run.document_id,
            change.experimentId,
            actor,
            {
              kind: "Decision",
              title: `Experiment ${change.state}`,
              body: change.note,
              evidence:
                change.state === "approved"
                  ? `Approved estimate: USD ${run.data.estimatedUsd}`
                  : undefined,
            },
          ],
        );
        return { id: change.experimentId };
      });
    case "supplement":
      return transaction(async (c) => {
        const {
          rows: [run],
        } = await c.query<{
          data: LabExperimentData;
          document_id: string;
          kind: string;
          approved_at: string | null;
          native_order: string | null;
        }>(
          "SELECT data,document_id,kind,approved_at,native_order FROM director.lab_experiments WHERE id=$1 FOR UPDATE",
          [change.experimentId],
        );
        if (
          !run ||
          (run.kind === "prototype" && !run.approved_at) ||
          run.native_order
        )
          throw new AppError(
            409,
            "The original record cannot accept a supplement.",
          );
        const recorded = run.data;
        const merged = {
          ...change.data,
          ...Object.fromEntries(
            Object.entries(recorded).filter(([, value]) => value != null),
          ),
        };
        const incoming = change.data.scores;
        const original = recorded.scores;
        if (original || incoming)
          merged.scores = {
            ...incoming,
            ...Object.fromEntries(
              Object.entries(original ?? {}).filter(
                ([, value]) => value != null,
              ),
            ),
            overall: {
              ...incoming?.overall,
              ...Object.fromEntries(
                Object.entries(original?.overall ?? {}).filter(
                  ([, value]) => value != null,
                ),
              ),
            },
            basis: { ...incoming?.basis, ...original?.basis },
          };
        const validated = experimentDataSchema.parse(merged);
        await c.query(
          "UPDATE director.lab_experiments SET data=$2 WHERE id=$1",
          [change.experimentId, validated],
        );
        await c.query(
          `INSERT INTO director.lab_journal(document_id,experiment_id,recorded_by,data)
        VALUES($1,$2,$3,$4)`,
          [
            run.document_id,
            change.experimentId,
            actor,
            {
              kind: "Finding",
              title: "Original result details supplemented",
              body: "Additional fields were imported from a research source. Previously recorded fields were retained.",
              evidence: change.data.provenance,
            },
          ],
        );
        return { id: change.experimentId };
      });
    case "evaluation": {
      const [row] = await query<{ id: string }>(
        `INSERT INTO director.lab_evaluations(experiment_id,recorded_by,data)
        VALUES($1,$2,$3) RETURNING id`,
        [change.record.experimentId, actor, change.record],
      );
      return row;
    }
    case "journal": {
      const { documentId, experimentId, configurationId, ...data } =
        change.record;
      const [row] = await query<{ id: string }>(
        `INSERT INTO director.lab_journal
        (document_id,experiment_id,configuration_id,recorded_by,data)
        SELECT coalesce($1::uuid,(SELECT document_id FROM director.lab_experiments WHERE id=$2)), $2,$3,$4,$5
        WHERE $2::uuid IS NULL OR ($1::uuid IS NULL OR EXISTS(SELECT 1 FROM director.lab_experiments WHERE id=$2 AND document_id=$1))
        RETURNING id`,
        [
          documentId ?? null,
          experimentId ?? null,
          configurationId ?? null,
          actor,
          data,
        ],
      );
      if (!row)
        throw new AppError(
          400,
          "Choose an experiment from the selected document.",
        );
      return row;
    }
    case "scenarios":
      await query(
        `INSERT INTO director.lab_scenarios(actor_id,inputs) VALUES($1,$2)
        ON CONFLICT(actor_id) DO UPDATE SET inputs=excluded.inputs,updated_at=now()`,
        [actor, JSON.stringify(change.inputs)],
      );
      return { saved: true };
    case "import-native":
      return importBoxwiseRun(change.orderId);
    case "asset":
      return transaction(async (c) => {
        const token = randomUUID();
        const {
          rows: [asset],
        } = change.slot
          ? await c.query<{ id: string }>(
              `UPDATE director.lab_assets SET size=$3,uploader=$4,filename=$5,upload_token=$6,
          upload_expires_at=now()+interval '2 hours' WHERE id=$1 AND document_id=$2 AND bytes IS NULL
          AND (uploader=$4 OR upload_expires_at IS NULL OR upload_expires_at<now()) RETURNING id`,
              [
                change.slot,
                change.documentId,
                change.size,
                actor,
                change.name,
                token,
              ],
            )
          : await c.query<{ id: string }>(
              `INSERT INTO director.lab_assets
          (document_id,experiment_id,name,filename,kind,size,uploader,upload_token,upload_expires_at)
          SELECT $1,$2,$3,$3,$4,$5,$6,$7,now()+interval '2 hours'
          WHERE $2::uuid IS NULL OR EXISTS(SELECT 1 FROM director.lab_experiments WHERE id=$2 AND document_id=$1)
          ON CONFLICT(document_id,name) DO UPDATE SET size=excluded.size,uploader=excluded.uploader,
          upload_token=excluded.upload_token,upload_expires_at=excluded.upload_expires_at
          WHERE lab_assets.bytes IS NULL AND lab_assets.experiment_id IS NOT DISTINCT FROM excluded.experiment_id
            AND lab_assets.kind=excluded.kind AND (lab_assets.uploader=$6 OR lab_assets.upload_expires_at<now())
          RETURNING id`,
              [
                change.documentId,
                change.experimentId ?? null,
                change.name,
                change.kind,
                change.size,
                actor,
                token,
              ],
            );
        if (!asset)
          throw new AppError(
            409,
            "This file already exists or an upload is in progress.",
          );
        await c.query(
          "DELETE FROM director.lab_asset_parts WHERE asset_id=$1",
          [asset.id],
        );
        return { id: asset.id, token };
      });
    case "finish-asset":
      return finishAsset(actor, change.id, change.token);
  }
}

export async function storeLabAssetPart(
  actor: string,
  id: string,
  token: string,
  part: number,
  bytes: Buffer,
) {
  return transaction(async (c) => {
    const {
      rows: [asset],
    } = await c.query<{ size: number }>(
      `SELECT size FROM director.lab_assets WHERE id=$1 AND uploader=$2 AND upload_token=$3 AND bytes IS NULL AND upload_expires_at>now() FOR UPDATE`,
      [id, actor, token],
    );
    if (!asset) throw new AppError(404, "The upload is unavailable.");
    const expected = Math.min(UPLOAD_CHUNK, asset.size - part * UPLOAD_CHUNK);
    if (expected <= 0 || bytes.length !== expected)
      throw new AppError(400, "This file part is incomplete.");
    const { rowCount } = await c.query(
      `INSERT INTO director.lab_asset_parts(asset_id,part,bytes)
      VALUES($1,$2,$3) ON CONFLICT DO NOTHING`,
      [id, part, bytes],
    );
    if (!rowCount) {
      const {
        rows: [previous],
      } = await c.query<{ equal: boolean }>(
        "SELECT bytes=$3 AS equal FROM director.lab_asset_parts WHERE asset_id=$1 AND part=$2",
        [id, part, bytes],
      );
      if (!previous?.equal)
        throw new AppError(409, "The selected file changed during upload.");
    }
    return { ok: true };
  });
}

async function finishAsset(actor: string, id: string, token: string) {
  return transaction(async (c) => {
    const {
      rows: [asset],
    } = await c.query<{
      size: number;
      available: boolean;
      active: boolean;
      kind: string;
    }>(
      `SELECT size, bytes IS NOT NULL AS available, upload_expires_at>now() AS active, kind
      FROM director.lab_assets WHERE id=$1 AND uploader=$2 AND upload_token=$3 FOR UPDATE`,
      [id, actor, token],
    );
    if (asset?.available) return { id };
    if (!asset?.active) throw new AppError(404, "The upload is unavailable.");
    const { rows: parts } = await c.query<{ bytes: Buffer }>(
      "SELECT bytes FROM director.lab_asset_parts WHERE asset_id=$1 ORDER BY part",
      [id],
    );
    const file = Buffer.concat(parts.map((part) => part.bytes));
    if (file.length !== asset.size)
      throw new AppError(409, "Some file parts are missing.");
    if (
      ["original", "brief"].includes(asset.kind) &&
      file.subarray(0, 5).toString() !== "%PDF-"
    )
      throw new AppError(400, "Choose a PDF for this record.");
    await c.query(
      "UPDATE director.lab_assets SET bytes=$2,sha256=$3,upload_expires_at=NULL WHERE id=$1",
      [id, file, createHash("sha256").update(file).digest("hex")],
    );
    await c.query("DELETE FROM director.lab_asset_parts WHERE asset_id=$1", [
      id,
    ]);
    return { id };
  });
}

export async function labDownload(id: string) {
  return (
    await query<{ name: string; bytes: Buffer }>(
      "SELECT coalesce(filename,name) AS name,bytes FROM director.lab_assets WHERE id=$1 AND bytes IS NOT NULL",
      [id],
    )
  )[0];
}

type NativePerspective = {
  framework: Framework;
  model: string | null;
  methodology_version: string | null;
  result: PaidReport;
};
type NativeRun = {
  tier: string;
  conducted: string;
  cost: number | null;
  elapsed: number | null;
  calls: number | null;
  input: number | null;
  output: number | null;
  cached: number | null;
  incomplete: boolean;
  failures: string[];
  perspectives: NativePerspective[];
};
async function importBoxwiseRun(order: string) {
  if (!boxwiseNativeOrders.includes(order))
    throw new AppError(404, "This historical run is unavailable.");
  const [native] = await query<NativeRun>(
    `SELECT o.tier,o.created_at AS conducted,o.processing_cost_usd::float8 AS cost,
    (SELECT extract(epoch FROM max(j.next_attempt_at)-min(j.created_at))::float8
       FROM director.paid_perspectives j WHERE j.order_id=o.id HAVING count(j.result)=3) AS elapsed,
    nullif(c.calls,0) AS calls,c.input,c.output,c.cached,c.incomplete,c.failures,
    (SELECT jsonb_agg(to_jsonb(j) ORDER BY j.framework) FROM (
      SELECT framework,model,methodology_version,result FROM director.paid_perspectives
      WHERE order_id=o.id AND result IS NOT NULL) j) AS perspectives
    FROM director.assessment_orders o CROSS JOIN LATERAL (
      SELECT count(*)::int AS calls,sum(input_tokens)::float8 AS input,sum(output_tokens)::float8 AS output,
        sum(cached_input_tokens)::float8 AS cached,bool_or(incomplete) AS incomplete,
        coalesce(array_agg(DISTINCT error_code) FILTER(WHERE error_code IS NOT NULL),'{}') AS failures
      FROM director.report_ai_costs WHERE order_id=o.id) c
    WHERE o.id=$1 AND o.stripe_account='founder-test' AND o.state='paid'
      AND o.report_id='decc2eb6-1ae0-4d12-b637-f7934fc249a0'`,
    [order],
  );
  if (!native?.perspectives?.length)
    throw new AppError(404, "The saved Founder results are unavailable.");
  const scores: NonNullable<LabExperimentData["scores"]> = {
    overall: {},
    principles: [],
    criteria: [],
    basis: {},
    totalCriteria: 65,
    scoredCriteria: 0,
  };
  const summaries: string[] = [];
  const recommendations: string[] = [];
  for (const item of native.perspectives) {
    const { framework, result } = item;
    const scoring = paidPerspectiveScores(framework, result);
    scores.overall![framework] = scoring?.overall ?? null;
    if (item.methodology_version)
      scores.basis![framework] =
        `${item.methodology_version} · paid passage and sampled-page bundle`;
    summaries.push(`${framework}: ${result.summary}`);
    for (const section of result.sections) {
      const firstId = section.criteria?.[0]?.id;
      const principle = scoring?.principles.find(
        (p) => p.name === section.principle,
      );
      if (firstId && principle)
        scores.principles!.push({
          id: firstId.slice(0, firstId.lastIndexOf(".")),
          label: section.principle,
          framework,
          score: principle.score,
          maximum: principle.maximum,
          rationale: [
            section.finding,
            section.uncertainty,
            section.challenge,
            section.example,
          ]
            .filter(Boolean)
            .join("\n"),
          evidence: section.evidence,
        });
      recommendations.push(`${section.principle}: ${section.action}`);
      for (const row of section.criteria ?? []) {
        scores.criteria!.push({
          ...row,
          label: row.question,
          framework,
          maximum: 4,
        });
        if (row.score !== null) scores.scoredCriteria!++;
      }
    }
  }
  const observed = [
    ...new Set(native.perspectives.map((x) => x.model).filter(Boolean)),
  ];
  const data: LabExperimentData = {
    provider: "OpenAI",
    model: observed.join(" / ") || undefined,
    architecture: "Saved paid perspective bundle",
    conductedAt: new Date(native.conducted).toISOString(),
    elapsedSeconds: native.elapsed,
    estimatedUsd: native.cost,
    calls: native.calls,
    inputTokens: native.input,
    outputTokens: native.output,
    cachedTokens: native.cached,
    failures: native.failures,
    findings: summaries.join("\n\n"),
    recommendations: recommendations.join("\n"),
    limitations: native.incomplete
      ? "Some usage events were incomplete. The cost is modelled usage and may be partial."
      : "Metered usage is a model-price estimate. Independent benchmark artifacts use their own accounting.",
    provenance: "Existing application Founder order " + order,
    scores,
  };
  const [row] = await query<{ id: string }>(
    `INSERT INTO director.lab_experiments(document_id,name,kind,state,data,native_order)
    VALUES($1,$2,'historical','completed',$3,$4) ON CONFLICT(native_order) DO NOTHING RETURNING id`,
    [
      boxwiseDocument,
      `Application ledger · ${native.tier === "advanced" ? "Advanced AI" : "Ultimate AI"}`,
      data,
      order,
    ],
  );
  return (
    row ??
    (
      await query<{ id: string }>(
        "SELECT id FROM director.lab_experiments WHERE native_order=$1",
        [order],
      )
    )[0]
  );
}

export async function availableNativeRuns() {
  return query<{ id: string; tier: string }>(
    `SELECT id,tier FROM director.assessment_orders
    WHERE id=ANY($1::uuid[]) AND stripe_account='founder-test' AND state='paid'
      AND NOT EXISTS (SELECT 1 FROM director.lab_experiments x WHERE x.native_order=assessment_orders.id)`,
    [boxwiseNativeOrders],
  );
}
