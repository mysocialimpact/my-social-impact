"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "./session";
import { relationshipStatuses, sourceLabels } from "@/lib/engagement-options";
import type { relationship } from "@/lib/founder-engagement";
export type Relationship = NonNullable<
  Awaited<ReturnType<typeof relationship>>
>;
export function FollowupEditor({ record }: { record: Relationship }) {
  const { id, status, source, note, last_contact, next_followup, revision } =
    record;
  const [form, setForm] = useState({
      status,
      source,
      note,
      last_contact,
      next_followup,
      revision,
    }),
    [busy, setBusy] = useState(false),
    [message, setMessage] = useState("");
  const router = useRouter();
  const field = (key: keyof Omit<typeof form, "revision">, value: string) =>
    setForm({ ...form, [key]: value });
  return (
    <section>
      <h2>Relationship and follow-up</h2>
      <form
        className="crm-note engagement-form"
        onSubmit={async (e) => {
          e.preventDefault();
          setBusy(true);
          setMessage("");
          try {
            const d = await api(
              "/api/founder/followup/" + encodeURIComponent(id),
              {
                method: "POST",
                headers: { "content-type": "application/json" },
                body: JSON.stringify(form),
              },
            );
            setForm({ ...form, revision: d.revision });
            setMessage("Follow-up saved.");
            router.refresh();
          } catch (err) {
            setMessage(
              err instanceof Error ? err.message : "Please try again.",
            );
          } finally {
            setBusy(false);
          }
        }}
      >
        <label>
          Follow-up status
          <select
            value={form.status}
            onChange={(e) => field("status", e.target.value)}
          >
            {relationshipStatuses.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <label>
          Confirmed relationship source
          <select
            value={form.source}
            onChange={(e) => field("source", e.target.value)}
          >
            <option value="">Use recorded evidence</option>
            {(["organic", "existing", "outreach", "test"] as const).map((s) => (
              <option key={s} value={s}>
                {sourceLabels[s]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Last contact
          <input
            type="date"
            value={form.last_contact}
            onChange={(e) => field("last_contact", e.target.value)}
          />
        </label>
        <label>
          Next follow-up
          <input
            type="date"
            value={form.next_followup}
            onChange={(e) => field("next_followup", e.target.value)}
          />
        </label>
        <label className="eng-wide">
          Private relationship note
          <textarea
            value={form.note}
            maxLength={2000}
            rows={3}
            onChange={(e) => field("note", e.target.value)}
          />
        </label>
        <button className="button secondary" disabled={busy}>
          {busy ? "Saving…" : "Save follow-up"}
        </button>
        <span role="status">{message}</span>
      </form>
    </section>
  );
}
export function FollowupDraft({
  record,
  title,
  perspective,
  finding,
  offerBundle = false,
  outreach = false,
}: {
  record: Relationship;
  title?: string;
  perspective?: string;
  finding?: string;
  offerBundle?: boolean;
  outreach?: boolean;
}) {
  const [draft, setDraft] = useState(""),
    [message, setMessage] = useState("");
  const subject = title
    ? "Your review of " + title
    : "Your experience of My Impact Director";
  function prepare() {
    const greeting = record.name.trim()
      ? "Hi " + record.name.trim().split(/\s+/)[0] + ","
      : "Hello,";
    setDraft(
      [
        greeting,
        title
          ? outreach
            ? `I wanted to follow up on “${title}” and the ${perspective || "impact report"} perspective.`
            : `Thank you for bringing “${title}” to My Impact Director${perspective ? " for feedback through the " + perspective + " perspective" : ""}.`
          : "Thank you for spending time with My Impact Director.",
        finding || null,
        title
          ? "Did the feedback give you something you could use when working on the report? I’d welcome your thoughts, especially if a finding missed some important context."
          : "I’d love to hear what brought you to the product and what would make it more useful for your team.",
        offerBundle && record.marketing && record.verified && title
          ? "If you’d like to explore the report further, a paid review goes deeper on your first perspective and adds the other two. I’d be happy to talk through what that would give your team."
          : null,
        "Best wishes,\nMarcus",
      ]
        .filter(Boolean)
        .join("\n\n"),
    );
    setMessage("");
  }
  return (
    <section>
      <h2>Personal follow-up</h2>
      <p>
        {record.marketing && record.verified
          ? "Product marketing opt-in recorded for this account."
          : "Marketing permission is unconfirmed or declined. Use a service follow-up only when appropriate. Feedback reply permission applies to that feedback alone."}
      </p>
      <button className="button secondary" onClick={prepare}>
        {draft ? "Regenerate draft" : "Prepare email draft"}
      </button>
      {draft && (
        <div className="crm-note">
          <label>
            Edit draft
            <textarea
              rows={9}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
            />
          </label>
          <button
            type="button"
            onClick={async () => {
              try {
                await navigator.clipboard.writeText(
                  "Subject: " + subject + "\n\n" + draft,
                );
                setMessage("Copied.");
              } catch {
                setMessage("Select and copy the draft above.");
              }
            }}
          >
            Copy draft
          </button>{" "}
          {record.verified && record.email && (
            <a
              href={
                "mailto:" +
                encodeURIComponent(record.email) +
                "?subject=" +
                encodeURIComponent(subject) +
                "&body=" +
                encodeURIComponent(draft)
              }
            >
              Open in email app →
            </a>
          )}
          <span role="status">{message}</span>
        </div>
      )}
    </section>
  );
}
