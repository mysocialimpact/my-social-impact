"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./session";
import {
  prepareTransfer,
  transferFile,
  type Transfer,
} from "./upload-transfer";
export function PwcQueue({
  entryKey,
  hasPdf,
  linked,
  failed,
}: {
  entryKey: string;
  hasPdf: boolean;
  linked: boolean;
  failed: boolean;
}) {
  const router = useRouter();
  const [confirmed, setConfirmed] = useState(false),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState(""),
    [file, setFile] = useState<File | null>(null),
    [transfer, setTransfer] = useState<Transfer | null>(null);
  async function start() {
    if (busy || !confirmed || (!linked && !hasPdf && !file)) return;
    setBusy(true);
    setMessage("Preparing the free assessment…");
    try {
      let uploadId: string | undefined;
      if (file && !linked) {
        const current =
          transfer?.file === file ? transfer : await prepareTransfer(file);
        setTransfer(current);
        await transferFile(current, (p) => setMessage(`Uploading ${p}%…`));
        uploadId = current.id;
      }
      await api("/api/founder/pwc-impact-reporting", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ key: entryKey, confirmed: true, uploadId }),
      });
      setMessage("Free SIE assessment queued.");
      router.refresh();
    } catch (e) {
      setMessage(
        e instanceof Error ? e.message : "Unable to start the assessment.",
      );
      router.refresh();
    } finally {
      setBusy(false);
    }
  }
  return (
    <details className="pwc-queue">
      <summary>
        {failed
          ? "Retry assessment"
          : linked
            ? "Resume free assessment"
            : "Assess report"}
      </summary>
      {!linked && (
        <label>
          {hasPdf
            ? "Optional: upload the verified PDF instead"
            : "Upload the verified report (PDF)"}
          <input
            type="file"
            accept="application/pdf,.pdf"
            disabled={busy}
            onChange={(e) => {
              setFile(e.target.files?.[0] ?? null);
              setTransfer(null);
            }}
          />
        </label>
      )}
      <label className="pwc-confirm">
        <input
          type="checkbox"
          checked={confirmed}
          disabled={busy}
          onChange={(e) => setConfirmed(e.target.checked)}
        />{" "}
        I have checked the report edition and have permission to submit it for
        AI processing.
      </label>
      <button
        type="button"
        disabled={busy || !confirmed || (!linked && !hasPdf && !file)}
        onClick={start}
      >
        {busy
          ? "Working…"
          : failed
            ? "Retry free SIE"
            : linked
              ? "Resume free SIE"
              : "Run free SIE"}
      </button>
      {message && <p role="status">{message}</p>}
    </details>
  );
}
