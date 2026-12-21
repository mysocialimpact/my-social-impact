"use client";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
import { VoiceTextarea } from "../components/VoiceTextarea";
import { AssessmentFrame, Panel } from "../components/AssessmentFrame";
import type { Access, Send } from "./Lite";
import {
  fields,
  review,
  consent,
  type Interview,
  type Scope,
  type Question,
} from "./model";
import s from "../components/assessment.module.css";
import l from "./lite.module.css";
const home = "/reviews#diagnostic";
export function Conversation({
  scope,
  initial,
  access,
  send,
  title,
  account,
  questions,
}: {
  scope: Scope;
  initial: Interview | null;
  access: Access;
  send: Send;
  title: string;
  account: string;
  questions: Question[];
}) {
  const [tab, selectTab] = useState(
    Math.max(0, initial?.summary?.findIndex(Boolean) ?? 0),
  );
  const [r, set] = useState(initial),
    [text, write] = useState(r?.draft || ""),
    [summary, edit] = useState(r?.summary || []);
  const [agreed, agree] = useState(false),
    [busy, wait] = useState(false),
    [mic, listen] = useState(false),
    [speaking, speak] = useState(false),
    [voice, toggle] = useState(true);
  const [error, fail] = useState(""),
    [status, note] = useState(""),
    [offline, disconnected] = useState(false);
  const latest = useRef(initial?.draft || "");
  const queue = useRef(Promise.resolve(true)),
    current = useRef(r),
    dirty = useRef(false);
  const question = r?.turns.at(-1)?.question,
    active = r && !r.completed_at;
  function silence() {
    window.speechSynthesis?.cancel();
    speak(false);
  }
  function play(line: string) {
    silence();
    if (!window.speechSynthesis) {
      note("Read the question below. Audio playback is unavailable.");
      return;
    }
    const u = new SpeechSynthesisUtterance(line);
    u.lang = "en-GB";
    u.rate = 0.97;
    u.onend = () => speak(false);
    u.onerror = () => speak(false);
    speak(true);
    window.speechSynthesis.speak(u);
  }
  useEffect(() => {
    const down = () => {
        disconnected(true);
        silence();
      },
      up = () => {
        disconnected(false);
        track("interrupted");
      };
    const protect = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault();
    };
    window.addEventListener("offline", down);
    window.addEventListener("online", up);
    window.addEventListener("beforeunload", protect);
    return () => {
      window.speechSynthesis?.cancel();
      window.removeEventListener("offline", down);
      window.removeEventListener("online", up);
      window.removeEventListener("beforeunload", protect);
    };
  }, []);
  function update(action: string) {
    if (action !== "draft") {
      silence();
      wait(true);
      fail("");
    }
    queue.current = queue.current.then(async () => {
      const prev = current.current;
      try {
        if (action === "draft" && (prev?.draft === text || prev?.completed_at))
          return true;
        if (
          prev &&
          ["reply", "finish"].includes(action) &&
          text !== prev.draft
        ) {
          const draft = await send({
            action: "draft",
            text,
            id: prev.id,
            revision: prev.revision,
          });
          current.current = draft;
        }
        const next: Interview = await send({
          action,
          ...(prev
            ? { id: prev.id, revision: current.current!.revision }
            : { consent }),
          text,
          summary,
          enabled: !prev?.shared_at,
        });
        current.current = next;
        if (action !== "draft" && next.summary && !prev?.summary)
          selectTab(Math.max(0, next.summary.findIndex(Boolean)));
        fail("");
        if (action === "draft") {
          if (latest.current === text) {
            dirty.current = false;
            note("Draft saved");
          }
          return true;
        }
        dirty.current = false;
        set(next);
        write(next.draft);
        edit(next.summary || []);
        if (action === "pause") {
          location.assign(home);
          return true;
        }
        if (action === "start")
          history.replaceState(null, "", "?id=" + next.id);
        if (voice && !next.completed_at) play(next.turns.at(-1)!.question);
        note(
          action === "notes"
            ? "Corrections saved"
            : action === "share"
              ? next.shared_at
                ? "Shared with Marcus"
                : "Sharing off"
              : "Saved",
        );
        return true;
      } catch (e) {
        fail((e as Error).message);
        return false;
      } finally {
        if (action !== "draft") wait(false);
      }
    });
    return queue.current;
  }
  useEffect(() => {
    if (!active || busy || current.current?.draft === text) return;
    const timer = setTimeout(() => update("draft"), 800);
    return () => clearTimeout(timer);
  }, [text, busy, offline]);
  function track(action: string) {
    send({ action }).catch(() => {});
  }
  async function exit() {
    silence();
    if (active) await update("pause");
    else if (!dirty.current || (await update("notes"))) location.assign(home);
  }
  const help = (
    <a href={review} onClick={() => track("support")}>
      Talk to Marcus about {scope.pillar} →
    </a>
  );
  const permitted = access.free || access.paid;
  return (
    <AssessmentFrame
      title={title}
      account={account}
      journey={
        <p>
          You can stop at any time. We can review this pillar on its own or
          explore it in a human-led Deep Dive.
        </p>
      }
      exit={exit}
      busy={busy || mic}
      subtitle={
        r ? (
          <Panel label="Transcript" title="Your conversation">
            {r.turns.map((t) => (
              <div key={t.intent}>
                <strong>{t.question}</strong>
                <p>{t.answer || "Awaiting your reply"}</p>
              </div>
            ))}
          </Panel>
        ) : undefined
      }
    >
      <section className={s.card + " " + l.talk} aria-busy={busy}>
        <div className={l.byline}>
          <img src="/pinky/original.webp" alt="" />
          <div>
            <b>Pinky</b>
            <small>
              AI interviewer ·{" "}
              {r?.completed_at
                ? "Interview complete"
                : r
                  ? "Question " + r.turns.length + " of up to 10"
                  : "Diagnostic Lite"}
            </small>
          </div>
          {active && (
            <button
              aria-pressed={voice}
              onClick={() => {
                silence();
                toggle(!voice);
              }}
            >
              Audio {voice ? "on" : "off"}
            </button>
          )}
        </div>
        {!r ? (
          <>
            <h1>
              {permitted
                ? "Let’s explore your answers."
                : "Continue with support."}
            </h1>
            {!permitted ? (
              <>
                <p>
                  This account has used its free interview. All five
                  questionnaires and your saved work remain available.
                  Additional interviews can be included in an ongoing support
                  agreement.
                </p>
                <div className={l.actions}>
                  <a
                    className={l.primary}
                    href="/pricing"
                    onClick={() => track("plans")}
                  >
                    See support plans →
                  </a>
                  {help}
                </div>
              </>
            ) : (
              <>
                <p>
                  {access.free
                    ? "This reserves the account’s one free interview for " +
                      scope.pillar +
                      "."
                    : "Included in your current support agreement."}{" "}
                  Pause and return here any time. Speak or type, check each
                  reply, then send. You’ll get editable notes. No advice or
                  verification.
                </p>
                <p>
                  OpenAI processes this pillar’s answers and your replies. Your
                  browser’s speech service may process audio. We store text,
                  including drafts, transcript and notes in your account, never
                  audio. Avoid names or sensitive details. Sharing is off by
                  default. <a href="/privacy">Privacy</a>
                </p>
                <label className={l.consent}>
                  <input
                    type="checkbox"
                    checked={agreed}
                    onChange={(e) => agree(e.target.checked)}
                  />
                  I agree to this processing and storage, including
                  transcription if I use voice.
                </label>
                <div className={l.actions}>
                  {access.configured ? (
                    <button
                      disabled={!agreed || busy}
                      className={l.primary}
                      onClick={() => update("start")}
                    >
                      {busy ? "Connecting…" : "Start interview →"}
                    </button>
                  ) : (
                    <CustomerError message="Interviews are temporarily unavailable." />
                  )}
                  <a href={home}>Choose another pillar</a>
                </div>
              </>
            )}
          </>
        ) : active ? (
          <>
            <h1 aria-live="polite">{question}</h1>
            <div className={l.actions}>
              <button
                disabled={mic || busy}
                onClick={() => (speaking ? silence() : play(question!))}
              >
                {speaking ? "Stop playback" : "Hear question"}
              </button>
              <button disabled={busy || mic} onClick={exit}>
                Pause & return later
              </button>
            </div>
            <fieldset disabled={busy}>
              <VoiceTextarea
                key={r.turns.length}
                label="Your reply"
                value={text}
                rows={3}
                placeholder="Speak or type your reply…"
                onChange={(value) => {
                  dirty.current = true;
                  latest.current = value.slice(0, 3000);
                  write(value.slice(0, 3000));
                  note(value.length >= 3000 ? "3,000 character limit" : "");
                }}
                onBusyChange={(v) => {
                  if (v) silence();
                  listen(v);
                }}
                onVoiceError={() => track("voice_error")}
              />
            </fieldset>
            <div className={l.actions}>
              <button
                className={l.primary}
                disabled={mic || busy || !text.trim() || offline}
                onClick={() => update("reply")}
              >
                {busy
                  ? "Saving…"
                  : r.turns.length === 10
                    ? "Send & finish →"
                    : "Send reply →"}
              </button>
              {r.turns.length > 1 && (
                <button
                  disabled={mic || busy || offline}
                  onClick={() => update("finish")}
                >
                  {text.trim() ? "Send & finish now" : "Finish interview"}
                </button>
              )}
            </div>
          </>
        ) : (
          <>
            <h1>Your interview notes</h1>
            <p>
              Pinky grouped your words by topic. Check the excerpts against your
              transcript. A dot marks a section with notes.
            </p>
            <Panel
              title="Questionnaire used"
              label={"Original answers · revision " + r.basis_revision}
            >
              {r.basis.map((a, i) => (
                <p key={i}>
                  {questions[i].question}{" "}
                  <strong>
                    {a.score && a.score + " / 5 "}
                    {a.text}
                  </strong>
                </p>
              ))}
            </Panel>
            <nav aria-label="Notes sections" className={l.tabs}>
              {fields.map((label, i) => (
                <button
                  key={i}
                  aria-pressed={tab === i}
                  onClick={() => selectTab(i)}
                >
                  {label}
                  {summary[i] ? " •" : ""}
                </button>
              ))}
            </nav>
            {fields.map((label, i) =>
              tab !== i ? null : (
                <label key={label}>
                  {label}
                  <textarea
                    aria-label={label}
                    disabled={busy}
                    maxLength={32000}
                    value={summary[i]}
                    placeholder="Nothing recorded here yet"
                    onChange={(e) => {
                      dirty.current = true;
                      note("Unsaved changes");
                      edit(
                        summary.map((v, j) => (i === j ? e.target.value : v)),
                      );
                    }}
                  />
                </label>
              ),
            )}
            <div className={l.actions}>
              <button
                className={l.primary}
                disabled={busy}
                onClick={() => update("notes")}
              >
                Save corrections
              </button>
              {help}
            </div>
            <p>
              {r.shared_at ? "Marcus can read" : "Only you can see"} the
              original answers, transcript and saved notes. You can revoke
              future access here.
            </p>
            <button
              className={l.link}
              disabled={busy || dirty.current}
              onClick={() => update("share")}
            >
              {r.shared_at
                ? "Revoke access"
                : "Share these records with Marcus"}
            </button>
          </>
        )}
        <div role="status">
          {offline
            ? <CustomerError unexpected={false} message="You’re offline. Keep this window open and reconnect to save." />
            : error ? <CustomerError message={error} /> : status}
        </div>
      </section>
    </AssessmentFrame>
  );
}
