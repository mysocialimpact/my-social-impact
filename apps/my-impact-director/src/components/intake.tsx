"use client";
import { groups, type Group } from "@/lib/challenge";
import { useChallengeVisit } from "./challenge-activity";
import { Gift } from "./challenge-gift";
import { reportStages, type ReportContext } from "@/lib/report-context";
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
  initialGroup = "bcorp",
  chooseGroup = false,
  enabled,
  hero = false,
  fromFunders = false,
  sourcePlatform = "mid",
}: {
  challenge?: boolean;
  festive?: boolean;
  initialGroup?: Group;
  chooseGroup?: boolean;
  enabled: boolean;
  hero?: boolean;
  fromFunders?: boolean;
  sourcePlatform?: "mid" | "sorp2026";
}) {
  const [group, setGroup] = useState<Group | "">(
    chooseGroup ? "" : initialGroup,
  );
  const [domain, website] = useState(""),
    [join, agree] = useState(false);
  const { user, loading } = useSession();
  const trackVisit = useChallengeVisit(
    challenge && !loading && !user?.founder && !user?.founderInUserMode,
    initialGroup,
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
  const [stage, setStage] = useState<ReportContext["stage"] | "">("");
  const [priorities, setPriorities] = useState("");
  const [file, setFile] = useState<File | null>(null),
    [consent, setConsent] = useState(false),
    [quality, setQuality] = useState(false),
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
    setConsent(false);
    agree(false);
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
  async function upload() {
    if (
      !file ||
      !stage ||
      !consent ||
      !enabled ||
      busy ||
      (challenge && (!group || !join))
    )
      return;
    if (
      challenge &&
      !/^(?:https?:\/\/)?(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}\/?$/i.test(
        domain.trim(),
      )
    ) {
      setError(
        "Enter your organisation’s website domain, for example yourorganisation.org.uk. Leave out page names.",
      );
      return;
    }
    const visit = trackVisit("started");
    setBusy(true);
    setError("");
    try {
      await api("/api/visitor", { method: "POST" });
      if (!transfer.current || transfer.current.file !== file)
        transfer.current = await prepareTransfer(file);
      await transferFile(transfer.current, setProgress);
      const review = await api(`/api/uploads/${transfer.current.id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          consent,
          qualityConsent: quality,
          reportContext: { stage, priorities },
          sourcePlatform: challenge ? "mid" : entryPlatform,
          challenge: challenge
            ? group === "bcorp"
              ? { domain, ukBCorp: join, visit }
              : { domain, group, contribute: join, visit }
            : undefined,
        }),
      });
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
    if (!selection || !stage || !consent) return;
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
          consent,
          qualityConsent: quality,
          reportContext: { stage, priorities },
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
              {festive && (
                <Gift
                  key={file?.name ?? "empty"}
                  state={busy ? "waiting" : file ? "wrap" : "idle"}
                />
              )}
              <strong>
                {busy
                  ? "Sending your report…"
                  : file
                    ? festive
                      ? "All wrapped up!"
                      : "PDF selected"
                    : drag
                      ? "Drop it right here!"
                      : "Drop your report here"}
              </strong>
              {file && <span>{file.name}</span>}
              {!busy && (
                <span className="choose-file">
                  {file ? "Change PDF" : "Choose a PDF"} <Arrow />
                </span>
              )}
            </>
          ) : (
            <>
              <strong>{file ? file.name : "Drop your PDF here"}</strong>
              <span>
                {file
                  ? `${(file.size / 1_000_000).toFixed(2)} MB · Ready when you are`
                  : "or choose a PDF from your device"}
              </span>
              <span className="choose-file">
                {file
                  ? "Choose a different file"
                  : hero
                    ? "Let’s get started — free"
                    : "Choose a PDF"}
                <Arrow />
              </span>
            </>
          )}
          <input
            id={hero ? "hero-report-file" : "report-file"}
            aria-label="Choose a PDF report"
            type="file"
            accept="application/pdf,.pdf"
            disabled={!enabled || busy}
            onChange={(e) => choose(e.target.files?.[0])}
          />
          {(!challenge || !file) && (
            <small>
              PDF · Up to {MAX_FILE_LABEL} · Up to {MAX_PAGES} pages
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
                    setConsent(false);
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
      {((file && !find) || (selection && find)) && (
        <div className="upload-confirm" hidden={challenge && busy}>
          {challenge && (
            <label>
              Benchmark group
              <select
                value={group}
                disabled={busy}
                onChange={(e) => {
                  setGroup(e.target.value as Group);
                  agree(false);
                }}
              >
                {chooseGroup && (
                  <option disabled value="">
                    Choose your group
                  </option>
                )}
                {Object.entries(groups).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
          )}
          <fieldset className="upload-stage" disabled={busy}>
            <legend>What stage is your report at?</legend>
            {Object.entries(reportStages).map(([key, label]) => (
              <label key={key}>
                <input
                  type="radio"
                  name="report-stage"
                  required
                  checked={stage === key}
                  onChange={() => setStage(key as ReportContext["stage"])}
                />
                {label}
              </label>
            ))}
          </fieldset>
          {!challenge && (
            <>
              <label className="upload-priorities">
                Anything you’d like us to know? <small>Optional</small>
                <textarea
                  value={priorities}
                  disabled={busy}
                  maxLength={1000}
                  rows={3}
                  placeholder="For example, we’d like help explaining what changed for participants."
                  onChange={(e) => setPriorities(e.target.value)}
                />
              </label>
              <p className="fine-print">
                We use this context to focus your feedback. Reopening the same
                PDF keeps its original review and context.
              </p>
              <p className="intake-privacy">
                Your PDF and review are private by default. Sharing your digital
                review leaves the PDF private.
              </p>
            </>
          )}
          <label className="checkbox">
            <input
              type="checkbox"
              checked={consent}
              onChange={(e) => setConsent(e.target.checked)}
            />
            <span>
              I have permission to share this report for AI processing, as
              explained in the <a href="/privacy">privacy notice</a>.
            </span>
          </label>
          {challenge && (
            <>
              <label className="upload-priorities">
                Your organisation’s website
                <input
                  type="text"
                  autoComplete="url"
                  inputMode="url"
                  placeholder="yourorganisation.org.uk"
                  value={domain}
                  onChange={(e) => website(e.target.value)}
                  disabled={busy}
                  style={{
                    width: "100%",
                    padding: 12,
                    background: "white",
                    color: "black",
                    border: "1px solid",
                  }}
                />
              </label>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={join}
                  disabled={!group || busy}
                  onChange={(e) => agree(e.target.checked)}
                />
                <span>
                  {!group
                    ? "Choose your group above."
                    : group === "bcorp"
                      ? "I represent a certified UK B Corp."
                      : group === "charity"
                        ? "I represent an NGO or charity."
                        : "I represent a social enterprise."}{" "}
                  Include our review in this group’s anonymous averages after
                  checking our website and report name.{" "}
                  <a href="/privacy#challenge">How it works</a>
                </span>
              </label>
            </>
          )}
          {!challenge && (
            <details className="optional-consent">
              <summary>Optional research participation</summary>
              <label className="checkbox">
                <input
                  type="checkbox"
                  checked={quality}
                  onChange={(e) => setQuality(e.target.checked)}
                />
                <span>
                  Allow My Social Impact to inspect my detailed review to
                  improve the service. You can decline and still get the same
                  review.
                </span>
              </label>
            </details>
          )}
          <button
            className="button primary full"
            disabled={
              (challenge && (!group || !domain.trim() || !join)) ||
              !stage ||
              !consent ||
              !enabled ||
              busy
            }
            onClick={find ? confirm : upload}
          >
            {busy ? "Preparing your review…" : "Start my free review"}
            <Arrow />
          </button>
        </div>
      )}
      {busy && progress > 0 && (
        <div role="status">
          <progress value={progress} max={100} aria-label="Upload progress" />
          <p>
            {progress < 100
              ? `Uploading ${progress}%`
              : "Your PDF is uploaded. Preparing the evidence review…"}
          </p>
        </div>
      )}
      {error && (
        <section
          ref={errorPanel}
          className="alert error upload-failure"
          role="alert"
        >
          <h3>
            We’re really sorry — we haven’t been able to do what you wanted.
          </h3>
          <p>{error}</p>
          <Link
            href={`/feedback?from=${encodeURIComponent(path)}&issue=upload`}
          >
            Help us make this better <Arrow />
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
            {!challenge && user && !user.anonymous && (
              <button
                className="subtle-button"
                disabled={busy}
                onClick={() => {
                  setFind(!find);
                  setConsent(false);
                  setError("");
                }}
              >
                {find ? "Upload a PDF instead" : "Find a published report"}
              </button>
            )}
          </div>
          <p className="review-disclosure">
            Your free Social Impact Excellence review starts automatically.
          </p>
          <p className="upload-privacy">
            {user && !user.anonymous
              ? "Each report displays its retention date."
              : "Your private preview is available in this browser for seven days. Sign in to save the review."}
          </p>
        </>
      )}
    </div>
  );
}
