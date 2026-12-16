"use client";

import { useState, type FormEvent, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { UPLOAD_CHUNK, MAX_FILE } from "@/lib/file-limits";
import {
  labApi,
  labPath,
  journalKinds,
  qualityDimensions,
  type LabAsset,
  type LabDocument,
  type LabExperiment,
} from "@/lib/assessment-lab-types";

export async function saveLab(data: unknown) {
  const response = await fetch(labApi, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(data),
  });
  const result = await response.json();
  if (!response.ok)
    throw new Error(result.error || "The record could not be saved.");
  return result as { id?: string; token?: string };
}
const get = (form: FormData, key: string) => String(form.get(key) ?? "").trim();
const optional = (form: FormData, key: string) => get(form, key) || undefined;
const number = (form: FormData, key: string) =>
  optional(form, key) === undefined ? undefined : Number(get(form, key));
export function LabForm({
  children,
  label,
  send,
  open = false,
}: {
  children: ReactNode;
  label: string;
  open?: boolean;
  send: (form: FormData) => Promise<{ path?: string }>;
}) {
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState("");
  const [failed, setFailed] = useState(false);
  const router = useRouter();
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const element = event.currentTarget;
    const form = new FormData(element);
    setPending(true);
    setMessage("");
    setFailed(false);
    try {
      const result = await send(form);
      element.reset();
      setMessage("Saved.");
      if (result.path) router.push(result.path);
      router.refresh();
    } catch (error) {
      setFailed(true);
      setMessage(
        error instanceof Error
          ? error.message
          : "The record could not be saved.",
      );
    } finally {
      setPending(false);
    }
  }
  return (
    <details className="lab-detail lab-form-detail" open={open || undefined}>
      <summary>{label}</summary>
      <form className="lab-form" onSubmit={submit}>
        <fieldset disabled={pending} className="lab-fields">
          {children}
          <div className="lab-field-wide lab-form-footer">
            <button className="lab-button" type="submit">
              {pending ? "Saving…" : "Save record"}
            </button>
            {message && (
              <span role={failed ? "alert" : "status"}>{message}</span>
            )}
          </div>
        </fieldset>
      </form>
    </details>
  );
}
function Field({
  name,
  label,
  type = "text",
  required = false,
  wide = false,
}: {
  name: string;
  label: string;
  type?: string;
  required?: boolean;
  wide?: boolean;
}) {
  return (
    <label className={wide ? "lab-field-wide" : undefined}>
      {label}
      {type === "area" ? (
        <textarea name={name} rows={4} maxLength={16000} required={required} />
      ) : (
        <input
          type={type}
          name={name}
          required={required}
          min={type === "number" ? 0 : undefined}
          step={type === "number" ? "any" : undefined}
        />
      )}
    </label>
  );
}
function Documents({
  documents,
  selected,
  required = true,
}: {
  documents: LabDocument[];
  selected?: string;
  required?: boolean;
}) {
  return (
    <label>
      Document version
      <select
        name="documentId"
        defaultValue={selected ?? ""}
        required={required}
      >
        <option value="">
          {required ? "Choose a document" : "No document"}
        </option>
        {documents.map((d) => (
          <option key={d.id} value={d.id}>
            {d.title} · {d.version}
          </option>
        ))}
      </select>
    </label>
  );
}
export function DocumentForm() {
  return (
    <LabForm
      label="Add document version"
      send={async (form) => {
        const row = await saveLab({
          action: "document",
          title: get(form, "title"),
          version: get(form, "version"),
          organisation: optional(form, "organisation"),
          pages: number(form, "pages"),
          description: optional(form, "description"),
          source: optional(form, "source"),
        });
        return { path: `${labPath}/documents/${row.id}` };
      }}
    >
      <Field name="title" label="Document title" required />
      <Field name="version" label="Version" required />
      <Field name="organisation" label="Organisation" />
      <Field name="pages" label="Physical pages" type="number" />
      <Field name="source" label="Source and provenance" wide />
      <Field name="description" label="Research context" type="area" wide />
    </LabForm>
  );
}
export function ExperimentForms({
  documents,
  documentId,
  configurationId,
}: {
  documents: LabDocument[];
  documentId?: string;
  configurationId?: string;
}) {
  return (
    <>
      <LabForm
        label="Propose an experiment"
        send={async (form) => {
          const row = await saveLab({
            action: "experiment",
            record: {
              name: get(form, "name"),
              documentId: get(form, "documentId"),
              kind: "prototype",
              state: "proposed",
              configurationId: optional(form, "configurationId"),
              data: {
                hypothesis: get(form, "hypothesis"),
                provider: optional(form, "provider"),
                model: optional(form, "model"),
                reasoning: optional(form, "reasoning"),
                architecture: optional(form, "architecture"),
                evidencePreparation: optional(form, "evidencePreparation"),
                verification: optional(form, "verification"),
                promptVersion: optional(form, "promptVersion"),
                rubricVersion: optional(form, "rubricVersion"),
                expectedCalls: number(form, "calls"),
                estimatedUsd: number(form, "estimatedUsd"),
                estimatedSeconds: number(form, "estimatedSeconds"),
                acceptance: get(form, "acceptance"),
              },
            },
          });
          return { path: `${labPath}/experiments/${row.id}` };
        }}
      >
        <Field name="name" label="Experiment name" required />
        <Documents documents={documents} selected={documentId} />
        <Field name="hypothesis" label="Hypothesis" type="area" wide required />
        <Field name="provider" label="Provider" />
        <Field name="model" label="Exact proposed model" />
        <Field name="reasoning" label="Reasoning effort" />
        <Field name="calls" label="Expected calls" type="number" />
        <Field
          name="estimatedUsd"
          label="Estimated cost (USD)"
          type="number"
          required
        />
        <Field
          name="estimatedSeconds"
          label="Estimated processing time (seconds)"
          type="number"
        />
        <Field name="promptVersion" label="Prompt strategy or version" />
        <Field name="rubricVersion" label="Rubric version" />
        {configurationId && (
          <label>
            <input
              type="checkbox"
              name="configurationId"
              value={configurationId}
              defaultChecked
            />{" "}
            Link the current configuration as the baseline
          </label>
        )}
        <Field
          name="architecture"
          label="Assessment architecture"
          type="area"
          wide
        />
        <Field
          name="evidencePreparation"
          label="Evidence preparation"
          type="area"
          wide
        />
        <Field
          name="verification"
          label="Verification and recovery"
          type="area"
          wide
        />
        <Field
          name="acceptance"
          label="Acceptance criteria and testing approach"
          type="area"
          wide
          required
        />
      </LabForm>
      <LabForm
        label="Import completed or historical results"
        send={async (form) => {
          const file = form.get("file");
          const raw =
            file instanceof File && file.size
              ? await file.text()
              : get(form, "json");
          const parsed = JSON.parse(raw);
          const row = await saveLab({
            action: "experiment",
            record: { ...parsed, documentId: get(form, "documentId") },
          });
          return { path: `${labPath}/experiments/${row.id}` };
        }}
      >
        <Documents documents={documents} selected={documentId} />
        <label>
          Experiment file{" "}
          <input name="file" type="file" accept="application/json,.json" />
        </label>
        <label className="lab-field-wide">
          Or paste experiment JSON
          <textarea
            name="json"
            rows={7}
            placeholder={JSON.stringify(
              {
                name: "Independent full-rubric review",
                kind: "external",
                state: "completed",
                data: {
                  provider: "ChatGPT",
                  scores: { overall: { claims: 32.5 }, totalCriteria: 65 },
                },
              },
              null,
              2,
            )}
          />
        </label>
        <details className="lab-guide lab-field-wide">
          <summary>Import fields and score records</summary>
          <p>
            Provide name, kind (external, historical or human), state and data.
            Add configurationId when the exact configuration is documented. Omit
            unknown values or use null for unmeasured numbers.
          </p>
          <p>
            Data accepts model, reasoning, promptVersion, rubricVersion,
            conductedAt, calls, retries, inputTokens, outputTokens,
            reasoningTokens, cachedTokens, elapsedSeconds, estimatedUsd,
            actualUsd, manual, findings, recommendations, conclusions,
            limitations and provenance.
          </p>
          <p>
            Use scores.overall for percentage scores. For scores.principles and
            scores.criteria supply entries with id, framework (claims,
            excellence or report), score and maximum. Include label, rationale,
            evidence entries with page and quote, and visualPages where
            recorded. Supply scores.basis keyed by framework for compatible
            comparisons.
          </p>
        </details>
      </LabForm>
    </>
  );
}
export function JournalForm({
  documents,
  experiments,
  documentId,
  experimentId,
  configurationId,
}: {
  documents: LabDocument[];
  experiments: LabExperiment[];
  documentId?: string;
  experimentId?: string;
  configurationId?: string;
}) {
  return (
    <LabForm
      label="Add a journal entry"
      send={async (form) => {
        await saveLab({
          action: "journal",
          record: {
            title: get(form, "title"),
            kind: get(form, "kind"),
            body: get(form, "body"),
            evidence: optional(form, "evidence"),
            documentId: optional(form, "documentId"),
            experimentId: optional(form, "experimentId"),
            configurationId,
          },
        });
        return {};
      }}
    >
      <Field name="title" label="Entry title" required />
      <label>
        Entry type{" "}
        <select name="kind">
          {journalKinds.map((k) => (
            <option key={k}>{k}</option>
          ))}
        </select>
      </label>
      <Documents documents={documents} selected={documentId} required={false} />
      <label>
        Related experiment{" "}
        <select name="experimentId" defaultValue={experimentId ?? ""}>
          <option value="">No experiment</option>
          {experiments.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </label>
      <Field
        name="body"
        label="Finding, decision or question"
        type="area"
        wide
        required
      />
      <Field
        name="evidence"
        label="Evidence, rationale and expected or measured improvement"
        type="area"
        wide
      />
    </LabForm>
  );
}
export function EvaluationForm({
  experimentId,
  founderName,
}: {
  experimentId: string;
  founderName: string;
}) {
  return (
    <LabForm
      label="Record a human evaluation"
      send={async (form) => {
        await saveLab({
          action: "evaluation",
          record: {
            experimentId,
            reviewer: get(form, "reviewer"),
            role: get(form, "role"),
            scores: Object.fromEntries(
              Object.keys(qualityDimensions).flatMap((key) =>
                number(form, key) === undefined
                  ? []
                  : [[key, number(form, key)]],
              ),
            ),
            notes: optional(form, "notes"),
            goodFinding: optional(form, "goodFinding"),
            poorFinding: optional(form, "poorFinding"),
          },
        });
        return {};
      }}
    >
      <label>
        Reviewer name
        <input name="reviewer" defaultValue={founderName} required />
      </label>
      <label>
        Reviewer role{" "}
        <select name="role">
          <option>Founder</option>
          <option>Specialist</option>
        </select>
      </label>
      <p className="lab-field-wide">
        Record the reviewer’s assessment of the intelligence from 1 (weak) to 5
        (excellent). Leave any unassessed dimension blank.
      </p>
      {Object.entries(qualityDimensions).map(([key, label]) => (
        <label key={key}>
          {label}
          <select name={key} defaultValue="">
            <option value="">Unassessed</option>
            {[1, 2, 3, 4, 5].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
        </label>
      ))}
      <Field name="notes" label="Review notes" type="area" wide />
      <Field
        name="goodFinding"
        label="Particularly strong finding"
        type="area"
      />
      <Field
        name="poorFinding"
        label="Finding needing improvement"
        type="area"
      />
    </LabForm>
  );
}
export function SupplementExperiment({ id }: { id: string }) {
  return (
    <LabForm
      label="Add missing details from an original result"
      send={async (form) => {
        const file = form.get("file");
        const source =
          file instanceof File && file.size
            ? await file.text()
            : get(form, "json");
        const parsed = JSON.parse(source);
        await saveLab({
          action: "supplement",
          experimentId: id,
          data: parsed.data ?? parsed,
        });
        return {};
      }}
    >
      <label>
        Original structured JSON{" "}
        <input name="file" type="file" accept=".json,application/json" />
      </label>
      <label className="lab-field-wide">
        Or paste the data object <textarea name="json" rows={5} />
      </label>
      <p className="lab-field-wide">
        Supply the original criterion and principle scores, page references,
        findings and provenance. The lab retains existing recorded values.
      </p>
    </LabForm>
  );
}

export function ExperimentStatus({
  experiment,
}: {
  experiment: LabExperiment;
}) {
  const next: Partial<Record<LabExperiment["state"], string[]>> = {
    proposed: ["approved", "rejected"],
    approved: ["completed", "failed", "rejected"],
    completed: ["adopted", "rejected"],
    failed: ["rejected"],
  };
  const choices = next[experiment.state];
  if (!choices?.length) return null;
  return (
    <LabForm
      label="Record a decision"
      send={async (form) => {
        await saveLab({
          action: "status",
          experimentId: experiment.id,
          state: get(form, "state"),
          note: get(form, "note"),
          approveBudget: get(form, "approveBudget") === "yes",
        });
        return {};
      }}
    >
      <label>
        New status{" "}
        <select name="state">
          {choices.map((status) => (
            <option
              key={status}
              value={status}
              disabled={
                status === "approved" && experiment.data.estimatedUsd == null
              }
            >
              {status}
            </option>
          ))}
        </select>
      </label>
      <Field
        name="note"
        label="Reason and supporting evidence"
        type="area"
        wide
        required
      />
      {experiment.state === "proposed" && (
        <label className="lab-field-wide">
          <input type="checkbox" name="approveBudget" value="yes" />
          Record approval of the estimated budget{" "}
          {experiment.data.estimatedUsd == null
            ? "(estimate unavailable)"
            : `of USD ${experiment.data.estimatedUsd}`}
          . This action saves a decision only.
        </label>
      )}
    </LabForm>
  );
}
export function AssetForm({
  documentId,
  assets,
  experimentId,
}: {
  documentId: string;
  assets: LabAsset[];
  experimentId?: string;
}) {
  return (
    <LabForm
      label="Upload a research file"
      send={async (form) => {
        const file = form.get("file");
        if (!(file instanceof File) || file.size < 1 || file.size > MAX_FILE)
          throw new Error("Choose a file up to 50 MB.");
        const destination = optional(form, "slot");
        const slot = assets.find((a) => a.id === destination);
        const { id, token } = await saveLab({
          action: "asset",
          documentId,
          experimentId,
          slot: destination,
          name: file.name,
          kind: slot?.kind ?? get(form, "kind"),
          size: file.size,
        });
        for (let offset = 0; offset < file.size; offset += UPLOAD_CHUNK) {
          const response = await fetch(
            `${labApi}/assets/${id}?part=${offset / UPLOAD_CHUNK}`,
            {
              method: "PUT",
              headers: { "x-lab-upload": token! },
              body: file.slice(offset, offset + UPLOAD_CHUNK),
            },
          );
          if (!response.ok)
            throw new Error(
              (await response.json()).error ||
                "The file part could not be uploaded.",
            );
        }
        await saveLab({ action: "finish-asset", id, token });
        return {};
      }}
    >
      <label>
        Pending research file{" "}
        <select name="slot">
          <option value="">Add a new file</option>
          {assets
            .filter((a) => !a.available)
            .map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
        </select>
      </label>
      <label>
        New file category{" "}
        <select name="kind">
          {[
            "original",
            "dashboard",
            "brief",
            "rubric",
            "results",
            "evidence",
          ].map((kind) => (
            <option key={kind}>{kind}</option>
          ))}
        </select>
      </label>
      <label className="lab-field-wide">
        Original file (up to 50 MB)
        <input name="file" type="file" required />
      </label>
    </LabForm>
  );
}
export function NativeImport({ id, tier }: { id: string; tier: string }) {
  return (
    <LabForm
      label={`Import saved ${tier} application run`}
      send={async () => {
        const saved = await saveLab({ action: "import-native", orderId: id });
        return { path: `${labPath}/experiments/${saved.id}` };
      }}
    >
      <p className="lab-field-wide">
        Copy the existing Founder result and usage records into the document’s
        research history.
      </p>
    </LabForm>
  );
}
