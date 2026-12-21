"use client";
import {responseMessage} from "@/lib/customer-message";

import { CustomerError } from "@/components/customer-error";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { evidencePartBytes, maxEvidenceBytes } from "@/sie/lib/evidence-size";
import { useState } from "react";
import { PURPOSE_EVIDENCE_CATEGORIES, type PurposeWorkspace } from "@/sie/lib/purpose";

type PendingFile = { uploadId: string; file: File; category: string; notes: string };

function fileSize(bytes: number) { return bytes < 1024 * 1024 ? `${Math.max(1, Math.round(bytes / 1024))} KB` : `${(bytes / 1024 / 1024).toFixed(1)} MB`; }

export function PurposeEvidenceUpload({ principalId, organisationId, initial }: { principalId: string; organisationId: string; initial: PurposeWorkspace }) {
  const router = useRouter();
  const [workspace, setWorkspace] = useState(initial);
  const [pending, setPending] = useState<PendingFile[]>([]);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  function chooseFiles(files: FileList | null) {
    if (!files) return;
    setPending(Array.from(files).map((file) => ({ uploadId: crypto.randomUUID(), file, category: "Other Relevant Documents", notes: "" })));
    setError("");
  }

  function updatePending(index: number, patch: Partial<PendingFile>) {
    setPending((current) => current.map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item));
  }

  async function upload() {
    if (!pending.length) return setError("Choose one or more documents, or continue without evidence.");
    setUploading(true); setError(""); setMessage("");
    try {
      let latest = workspace;
      for (const item of pending) {
        const { file } = item;
        if (!file.size || file.size > maxEvidenceBytes) throw new Error("Each document must contain data and be 15 MB or smaller.");
        for (let offset = 0; offset < file.size; offset += evidencePartBytes) {
          const form = new FormData();
          form.set("organisationId", organisationId);
          form.set("principalId", principalId);
          form.set("uploadId", item.uploadId);
          form.set("fileName", file.name);
          form.set("mimeType", file.type);
          form.set("size", String(file.size));
          form.set("part", String(offset / evidencePartBytes));
          form.set("file", file.slice(offset, offset + evidencePartBytes));
          form.set("category", item.category);
          form.set("notes", item.notes);
          const response = await fetch("/excellence/api/purpose/evidence", { method: "POST", body: form });
          const result = await response.json();
          if (!response.ok) throw new Error(responseMessage(result, `Unable to upload ${file.name}.`));
          if (result.complete) {
            latest = result.workspace;
            break;
          }
        }
      }
      setWorkspace(latest); setPending([]); setMessage("Your supporting evidence has been uploaded securely for MSI review.");
    } catch (uploadError) { setError(uploadError instanceof Error ? uploadError.message : "Unable to upload your documents."); }
    finally { setUploading(false); }
  }

  async function finish() {
    setUploading(true); setError("");
    try {
      const response = await fetch("/excellence/api/purpose/evidence/complete", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ principalId, organisationId }) });
      const result = await response.json();
      if (!response.ok) throw new Error(responseMessage(result, "Unable to complete this step."));
      setWorkspace(result.workspace); router.refresh();
    } catch (finishError) { setError(finishError instanceof Error ? finishError.message : "Unable to complete this step."); }
    finally { setUploading(false); }
  }

  if (workspace.status === "complete") return <section className="purpose-evidence-complete"><span>✓</span><p className="eyebrow">Evidence step complete</p><h1>Your Purpose materials are ready for MSI review.</h1><p>My Social Impact will review your assessment and any supporting evidence, then provide challenge and guidance at the next checkpoint.</p><div className="hero-actions"><Link className="button button-orange" href="/excellence/dashboard">Return to dashboard</Link><Link className="button button-secondary" href="/excellence/purpose">View Purpose pathway</Link></div></section>;

  return <section className="purpose-evidence-layout">
    <div className="purpose-evidence-main"><p className="eyebrow">Stage 02 · Supporting Evidence</p><h1>Add context to your purpose.</h1><p className="purpose-intro">Please upload any documents that may help us understand your organisation&apos;s purpose, ambitions and intended impact.</p><div className="purpose-reassurance"><strong>No formal documents? That is completely normal.</strong><p>Upload anything you believe may help explain your organisation&apos;s purpose and intended impact. We can help identify useful documents or gather evidence with you.</p></div>
      <label className="evidence-dropzone"><input type="file" multiple accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.rtf,.odt" onChange={(event) => chooseFiles(event.target.files)} /><strong>Choose documents to upload</strong><span>PDF, Office, presentation or text files · up to 15 MB each and 60 MB per assessment</span></label>
      {pending.length > 0 && <div className="pending-evidence">{pending.map((item, index) => <article key={`${item.file.name}-${index}`}><div><strong>{item.file.name}</strong><span>{fileSize(item.file.size)}</span></div><label>Category<select value={item.category} onChange={(event) => updatePending(index, { category: event.target.value })}>{PURPOSE_EVIDENCE_CATEGORIES.map((category) => <option key={category}>{category}</option>)}</select></label><label>Notes about this document (optional)<textarea rows={3} value={item.notes} onChange={(event) => updatePending(index, { notes: event.target.value })} placeholder="What should MSI know about this document?" /></label></article>)}</div>}
      {error && <CustomerError message={error} />}{message && <p className="newsletter-message" role="status">{message}</p>}
      <div className="purpose-evidence-actions">{pending.length > 0 && <button className="button button-orange" type="button" disabled={uploading} onClick={upload}>{uploading ? "Uploading…" : `Upload ${pending.length} document${pending.length === 1 ? "" : "s"}`}</button>}<button className="button button-secondary" type="button" disabled={uploading || pending.length > 0} onClick={finish}>{workspace.evidence.length ? "Finish evidence step" : "Continue without documents"}</button></div>
    </div>
    <aside className="purpose-evidence-sidebar"><p className="eyebrow">Uploaded evidence</p><h2>{workspace.evidence.length} document{workspace.evidence.length === 1 ? "" : "s"}</h2>{workspace.evidence.length === 0 ? <p>Nothing uploaded yet. This does not prevent you from continuing.</p> : <div className="evidence-list">{workspace.evidence.map((item) => <article key={item.id}><strong>{item.fileName}</strong><span>{item.category} · {fileSize(item.size)}</span>{item.notes && <p>{item.notes}</p>}</article>)}</div>}<div className="msi-support-note"><strong>MSI support is part of the process.</strong><p>We can help gather evidence, identify relevant documents and prepare for stakeholder interviews.</p></div></aside>
  </section>;
}
