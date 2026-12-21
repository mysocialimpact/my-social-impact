"use client";
import type { Region } from "@/lib/challenge-regions";
import type { Group } from "@/lib/challenge";
import { useChallengeVisit } from "./challenge-activity";
import { Gift } from "./challenge-gift";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { reviewJourneyPath } from "@/lib/funder-journey";
import { MAX_FILE, MAX_FILE_LABEL, MAX_PAGES } from "@/lib/file-limits";
import {
  prepareTransfer,
  transferFile,
  type Transfer,
} from "./upload-transfer";
import { api, useSession } from "./session";
import { Arrow } from "./icons";
import type { Candidate } from "@/lib/discovery";

export function UploadShortcut() {
  return (
    <button
      type="button"
      className="mobile-upload"
      onClick={() => document.getElementById("hero-report-file")?.click()}
    >
      <span>First job: review your report. Free.</span>
      <strong>
        Let’s get started — free <Arrow />
      </strong>
    </button>
  );
}
export function Intake({
  challenge = false,
  festive = false,
  region = "uk",
  selection: chosenTypes,
  initialGroup = "bcorp",
  enabled,
  hero = false,
  fromFunders = false,
  sourcePlatform = "mid",
}: {
  challenge?: boolean;
  festive?: boolean;
  region?: Region;
  selection?: Group[];
  initialGroup?: Group;
  enabled: boolean;
  hero?: boolean;
  fromFunders?: boolean;
  sourcePlatform?: "mid" | "sorp2026";
}) {
  const { user, loading } = useSession();
  const [benchmarkOptIn, optIn] = useState(false);
  const trackVisit = useChallengeVisit(
    challenge && !loading && !user?.founder && !user?.founderInUserMode,
    initialGroup,
    region,
  );
  const [entryPlatform, setEntryPlatform] = useState(sourcePlatform);
  useEffect(() => {
    try {
      const viaSorp =
        !fromFunders &&
        (sourcePlatform === "sorp2026" ||
          sessionStorage.getItem("mid-charity-impact-reports") === "1");
      setEntryPlatform(viaSorp ? "sorp2026" : "mid");
    } catch {
      setEntryPlatform(sourcePlatform);
    }
  }, [fromFunders, sourcePlatform]);
  const [file, setFile] = useState<File | null>(null),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(0),
    [error, setError] = useState(""),
    [drag, setDrag] = useState(false),
    [candidates, setCandidates] = useState<Candidate[] | null>(null),
    [selection, setSelection] = useState<Candidate | null>(null),
    [find, setFind] = useState(false);
  const errorPanel = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (error)
      errorPanel.current?.scrollIntoView({
        block: "nearest",
        behavior: "instant",
      });
  }, [error]);
  const transfer = useRef<Transfer | null>(null),
    path = usePathname();
  function choose(value: File | undefined) {
    if (!enabled || busy || !value) return;
    setError("");
    setSelection(null);
    if (!value.name.toLowerCase().endsWith(".pdf") || value.size < 40) {
      setFile(null);
      setError(
        "We couldn’t recognise this file as a PDF. Please try a PDF version of your report.",
      );
      return;
    }
    if (value.size > MAX_FILE) {
      setFile(null);
      setError(
        `This report is larger than the ${MAX_FILE_LABEL} we can currently accept. You can try a smaller PDF, or tell us what you need using the link below.`,
      );
      return;
    }
    if (transfer.current)
      void api(`/api/uploads/${transfer.current.id}`, {
        method: "DELETE",
      }).catch(() => {});
    transfer.current = null;
    setProgress(0);
    trackVisit("selected");
    setFile(value);
    void upload(value);
    if (hero)
      requestAnimationFrame(() =>
        document.getElementById("upload")?.scrollIntoView({
          behavior: window.matchMedia("(prefers-reduced-motion: reduce)")
            .matches
            ? "instant"
            : "smooth",
          block: "start",
        }),
      );
  }
  async function upload(file: File) {
    if (!enabled || busy) return;
    const visit = trackVisit("started");
    setBusy(true);
    setError("");
    // Start work immediately. Let the lid close before navigating on fast uploads.
    const wrapped =
      festive && !window.matchMedia("(prefers-reduced-motion: reduce)").matches
        ? new Promise<void>((done) => window.setTimeout(done, 1300))
        : undefined;
    try {
      await api("/api/visitor", { method: "POST" });
      if (!transfer.current || transfer.current.file !== file)
        transfer.current = await prepareTransfer(file);
      await transferFile(transfer.current, setProgress);
      const review = await api(`/api/uploads/${transfer.current.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          // Selecting or dropping the PDF starts the review under the notice
          // displayed at the file control. Detailed inspection stays off.
          consent: true,
          qualityConsent: false,
          sourcePlatform: challenge ? "mid" : entryPlatform,
          campaign: challenge
            ? {
                region,
                visit,
                suggestedTypes: chosenTypes,
                benchmarkOptIn:
                  region === "africa" ? benchmarkOptIn : undefined,
              }
            : undefined,
        }),
      });
      await wrapped;
      window.location.assign(
        reviewJourneyPath(review.id, fromFunders) +
          (festive ? "?unwrap=1" : ""),
      );
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "The upload was interrupted. Please try again — we’ve kept your selected report.",
      );
      setBusy(false);
    }
  }
  async function search(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const organisation = new FormData(e.currentTarget).get("organisation");
    setBusy(true);
    setError("");
    setCandidates(null);
    setSelection(null);
    try {
      await api("/api/visitor", { method: "POST" });
      const d = await api("/api/discovery", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action: "search", organisation }),
      });
      setCandidates(d.candidates);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
    } finally {
      setBusy(false);
    }
  }
  async function confirm() {
    if (!selection || busy || !enabled) return;
    setBusy(true);
    setError("");
    try {
      const d = await api("/api/discovery", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          action: "confirm",
          url: selection.url,
          token: selection.token,
          expires: selection.expires,
          consent: true,
          qualityConsent: false,
          sourcePlatform: entryPlatform,
        }),
      });
      window.location.assign(reviewJourneyPath(d.id, fromFunders));
    } catch (e) {
      setError(e instanceof Error ? e.message : "Please try again.");
      setBusy(false);
    }
  }
  return (
    <div
      className={"intake upload-studio" + (hero ? " upload-hero" : "")}
      id={hero ? "upload" : undefined}
      data-working={busy || file || find ? "true" : undefined}
    >
      {!enabled && (
        <p className="intake-notice" role="status">
          <strong>Reviews are temporarily paused.</strong> We’re checking the
          live assessment service. You can explore the methodology or ask for
          expert help.
        </p>
      )}
      {!challenge && (
        <div className="upload-topline">
          <span>Your draft or finished report</span>
          {user?.email && <span>Signed in as {user.email}</span>}
        </div>
      )}
      {challenge && region === "africa" && !busy && (
        <label className="benchmark-choice">
          <input
            type="checkbox"
            checked={benchmarkOptIn}
            onChange={(e) => optIn(e.target.checked)}
          />{" "}
          Include my verified scores in anonymous benchmarks (optional)
        </label>
      )}
      {!find ? (
        <label
          className={
            "dropzone " + (drag ? "dragging " : "") + (file ? "has-file" : "")
          }
          onDragOver={(e) => {
            e.preventDefault();
            if (enabled) setDrag(true);
          }}
          onDragLeave={() => setDrag(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDrag(false);
            choose(e.dataTransfer.files[0]);
          }}
        >
          {challenge ? (
            <>
              {region === "africa" && !file && (
                <svg viewBox="0 0 320 208" aria-hidden="true">
                  <g transform="rotate(-15 160 130)">
                    <rect
                      x="76"
                      y="27"
                      width="135"
                      height="158"
                      rx="5"
                      fill="#ffc34d"
                    />
                  </g>
                  <g transform="rotate(13 170 130)">
                    <rect
                      x="108"
                      y="21"
                      width="135"
                      height="162"
                      rx="5"
                      fill="#ff551c"
                    />
                  </g>
                  <g transform="rotate(-4 160 130)">
                    <rect
                      x="92"
                      y="15"
                      width="135"
                      height="170"
                      rx="5"
                      fill="#101e3e"
                    />
                    <path
                      stroke="white"
                      strokeWidth="6"
                      d="M108 36H178 M108 48H150"
                    />
                    {[0, 1, 2, 3, 4].map((i) => (
                      <path
                        key={i}
                        stroke={
                          [
                            "#ff581d",
                            "#ff8d44",
                            "#ffc14a",
                            "#8deaca",
                            "#34cbb6",
                          ][i]
                        }
                        fill="none"
                        strokeWidth="10"
                        d={`M${92 + i * 13} 179a${125 - i * 13} ${112 - i * 12} 0 0 1 ${125 - i * 13} -${112 - i * 12}`}
                      />
                    ))}
                  </g>
                </svg>
              )}
              {festive && (
                <Gift
                  key={file?.name ?? "empty"}
                  state={busy ? "wrap" : "idle"}
                />
              )}
              <strong>
                {busy
                  ? "Review underway"
                  : file
                    ? "Report selected"
                    : drag
                      ? "Drop it right here!"
                      : "Drop your report here"}
              </strong>
              {file && <span>{file.name}</span>}
              {!busy && (
                <span className="choose-file">
                  {file ? "Change report" : "Get my free review"} <Arrow />
                </span>
              )}
            </>
          ) : (
            <>
              <strong>{file ? file.name : "Drop your PDF here"}</strong>
              <span>
                {file
                  ? `${(file.size / 1_000_000).toFixed(2)} MB`
                  : "or choose a PDF from your device"}
              </span>
              {!busy && (
                <span className="choose-file">
                  {file
                    ? "Choose a different file"
                    : hero
                      ? "Let’s get started — free"
                      : "Choose a PDF"}
                  <Arrow />
                </span>
              )}
            </>
          )}
          <input
            id={hero ? "hero-report-file" : "report-file"}
            aria-label={
              challenge
                ? file
                  ? "Change report"
                  : "Get my free review"
                : "Choose your impact report"
            }
            aria-describedby={
              challenge && region === "uk"
                ? "challenge-privacy upload-terms"
                : "upload-terms"
            }
            type="file"
            accept="application/pdf,.pdf"
            disabled={!enabled || busy}
            onChange={(e) => {
              choose(e.target.files?.[0]);
              e.target.value = "";
            }}
          />
          {(!challenge || !file) && (
            <small>
              {!challenge && "PDF · "}Up to {MAX_FILE_LABEL} · Up to {MAX_PAGES}{" "}
              pages
            </small>
          )}
        </label>
      ) : (
        <div className="discovery">
          <form onSubmit={search}>
            <label>
              Organisation name
              <input
                name="organisation"
                minLength={2}
                maxLength={160}
                placeholder="The organisation that published the report"
                required
                disabled={busy}
              />
            </label>
            <button className="button primary" disabled={busy || !enabled}>
              {busy ? "Finding public reports…" : "Find reports"}
              <Arrow />
            </button>
          </form>
          {candidates?.length === 0 && (
            <p role="status">
              We couldn’t verify an accessible PDF. Try another name or upload
              your report.
            </p>
          )}
          {candidates?.map((c) => (
            <div
              className={
                "candidate " + (selection?.url === c.url ? "selected" : "")
              }
              key={c.url}
            >
              <label>
                <input
                  type="radio"
                  name="candidate"
                  checked={selection?.url === c.url}
                  onChange={() => {
                    setSelection(c);
                  }}
                />
                <span>
                  <strong>{c.title}</strong>
                  <small>
                    {c.source} · {c.year || "Year not verified"}
                  </small>
                </span>
              </label>
              <a href={c.url} target="_blank" rel="noreferrer">
                Check source <Arrow diagonal />
              </a>
            </div>
          ))}
        </div>
      )}
      {!busy && (
        <p className="upload-terms" id="upload-terms">
          {challenge && region === "uk"
            ? "Upload only with permission for AI review. "
            : find
              ? "By starting your review, you confirm you have permission for AI review. "
              : "By uploading, you confirm you have permission for AI review. "}
          <a href={challenge ? "/privacy#challenge" : "/privacy#processing"}>
            Privacy notice
          </a>
        </p>
      )}
      {find && selection && (
        <button
          className="button primary full"
          disabled={busy || !enabled}
          onClick={confirm}
        >
          {busy ? "Preparing your review…" : "Start my free review"} <Arrow />
        </button>
      )}
      {busy && !find && (
        <div role="status" className="upload-status">
          <progress value={progress} max={100} aria-label="Upload progress" />
          <p>
            {progress === 100
              ? "Preparing your free Snapshot…"
              : progress
                ? `Uploading your report · ${progress}%`
                : "Starting your upload…"}
          </p>
        </div>
      )}
      {error && (
        <section
          ref={errorPanel}
          className="alert error upload-failure"
          role="alert"
        >
          <h3>We couldn’t start your review.</h3>
          <p>{error}</p>
          {file && !find && (
            <button
              className="button primary"
              disabled={busy || !enabled}
              onClick={() => void upload(file)}
            >
              Retry upload <Arrow />
            </button>
          )}
          <Link
            href={`/feedback?from=${encodeURIComponent(path)}&issue=upload`}
          >
            Get upload help <Arrow />
          </Link>
          <p className="failure-help">
            Please tell us what went wrong so we can improve it. Your report
            won’t be shared through this feedback link.
          </p>
        </section>
      )}
      {!challenge && (
        <>
          <div className="upload-foot">
            {user && !user.anonymous && (
              <button
                className="subtle-button"
                disabled={busy}
                onClick={() => {
                  setFind(!find);
                  setError("");
                }}
              >
                {find ? "Upload a PDF instead" : "Find a published report"}
              </button>
            )}
          </div>

          <p className="upload-privacy">
            {user && !user.anonymous
              ? "Each report displays its retention date."
              : "See your free result here for seven days. Sign in afterwards to save it and open your full digital report."}
          </p>
        </>
      )}
    </div>
  );
}
