"use client";
import { countries, type Region } from "@/lib/challenge-regions";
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
  region = "uk",
  selection: chosenTypes,
  onSelection,
  initialGroup = "bcorp",
  chooseGroup = false,
  enabled,
  hero = false,
  fromFunders = false,
  sourcePlatform = "mid",
}: {
  challenge?: boolean;
  festive?: boolean;
  region?: Region;
  selection?: Group[];
  onSelection?: (types: Group[]) => void;
  initialGroup?: Group;
  chooseGroup?: boolean;
  enabled: boolean;
  hero?: boolean;
  fromFunders?: boolean;
  sourcePlatform?: "mid" | "sorp2026";
}) {
  const [localTypes, setLocalTypes] = useState<Group[]>(
    chooseGroup ? [] : [initialGroup],
  );
  const types = chosenTypes ?? localTypes;
  const [country, setCountry] = useState(
    region === "uk" ? "United Kingdom" : "",
  );
  const [organisation, setOrganisation] = useState("");
  const [choice, setChoice] = useState("");
  useEffect(() => {
    agree(false);
    setChoice("");
  }, [types, country]);
  const [domain, website] = useState(""),
    [join, agree] = useState(false);
  const { user, loading } = useSession();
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
    setChoice("");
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
      (challenge &&
        (!types.length ||
          !country ||
          !choice ||
          organisation.trim().length < 2 ||
          !join))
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
            ? {
                domain,
                types,
                region,
                organisation,
                country,
                join,
                contribute: choice === "yes",
                visit,
              }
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
                  state={busy ? "waiting" : file ? "wrap" : "idle"}
                />
              )}
              <strong>
                {busy
                  ? "Sending your report…"
                  : file
                    ? festive
                      ? "All wrapped up!"
                      : "Report selected"
                    : drag
                      ? "Drop it right here!"
                      : "Drop your report here"}
              </strong>
              {file && <span>{file.name}</span>}
              {!busy && (
                <span className="choose-file">
                  {file ? "Change report" : "Choose my report"} <Arrow />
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
            aria-label="Choose your impact report"
            type="file"
            accept="application/pdf,.pdf"
            disabled={!enabled || busy}
            onChange={(e) => choose(e.target.files?.[0])}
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
            <fieldset disabled={busy} className="challenge-identity">
              <legend>Your organisation</legend>
              <label>
                Organisation name
                <input
                  autoComplete="organization"
                  maxLength={150}
                  value={organisation}
                  onChange={(e) => setOrganisation(e.target.value)}
                />
              </label>
              <label>
                Country
                <select
                  aria-label="Country"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                >
                  <option disabled value="">
                    Choose your country
                  </option>
                  {countries[region].map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </label>
              <strong>Choose all that apply</strong>
              {Object.entries(groups).map(([key, label]) => {
                const g = key as Group;
                return (
                  <label className="checkbox" key={key}>
                    <input
                      type="checkbox"
                      checked={types.includes(g)}
                      onChange={(e) =>
                        (onSelection ?? setLocalTypes)(
                          e.target.checked
                            ? [...types, g]
                            : types.filter((x) => x !== g),
                        )
                      }
                    />
                    {g === "bcorp" ? "Certified B Corp" : label}
                  </label>
                );
              })}
            </fieldset>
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
                Your file and review are private by default. Sharing your
                digital review keeps your original file private.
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
                  placeholder={
                    region === "uk"
                      ? "yourorganisation.org.uk"
                      : "yourorganisation.org"
                  }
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
                  disabled={!types.length || busy}
                  onChange={(e) => agree(e.target.checked)}
                />
                <span>
                  I represent this organisation and want to join the{" "}
                  {region === "uk" ? "UK" : "African"} challenge. Count us in
                  the participation totals.
                </span>
              </label>
              <fieldset className="challenge-choice" disabled={busy}>
                <legend>Include our scores in anonymous benchmarks?</legend>
                <label className="checkbox">
                  <input
                    type="radio"
                    name="share-scores"
                    checked={choice === "yes"}
                    onChange={() => setChoice("yes")}
                  />
                  Yes, include our scores after verification.
                </label>
                <label className="checkbox">
                  <input
                    type="radio"
                    name="share-scores"
                    checked={choice === "no"}
                    onChange={() => setChoice("no")}
                  />
                  No, keep our scores out of the averages.
                </label>
                <small>
                  Either way, your review is free and private.{" "}
                  <a href="/privacy#challenge">How it works</a>
                </small>
              </fieldset>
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
              (challenge &&
                (!types.length ||
                  !domain.trim() ||
                  !country ||
                  organisation.trim().length < 2 ||
                  !choice ||
                  !join)) ||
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
              : "Your report is uploaded. Preparing your digital review…"}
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
