"use client";
import { CustomerError } from "@/components/customer-error";
import { useState, type FormEvent } from "react";
import { PassItOn } from "./challenge-journey";
import { groups, type Membership } from "@/lib/challenge";
import { countries, regions } from "@/lib/challenge-regions";
import { useChallengeResults } from "./challenge-activity";
import { api, useSession } from "./session";
import s from "./challenge-journey.module.css";

export function ChallengeProfile({
  membership: { region, types, contribute, festive },
  reviewId,
  organisation,
}: {
  membership: Extract<Membership, { pending: true }>;
  reviewId: string;
  organisation: string;
}) {
  useChallengeResults(reviewId);
  const { user } = useSession();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  if (user?.founder || user?.founderInUserMode) return null;
  const share = (
    <PassItOn region={region} reviewId={reviewId} festive={festive} />
  );
  const intro = (
    <section className={s.details}>
      <h2>Welcome to {regions[region].name}.</h2>
      <p>
        {contribute
          ? "Once we verify your organisation, eligible scores contribute anonymously to the benchmark."
          : "Your score is private and excluded from benchmarking."}{" "}
        <a href={regions[region].path + "#benchmark"}>See live progress →</a>
      </p>
    </section>
  );
  if (!user?.emailVerified || user.anonymous)
    return (
      <>
        {intro}
        {share}
      </>
    );
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (busy) return;
    const fields = new FormData(event.currentTarget);
    const types = fields.getAll("types");
    if (!types.length) {
      setError("Select at least one organisation type.");
      return;
    }
    setBusy(true);
    setError("");
    try {
      await api("/api/reviews/" + reviewId + "/challenge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          organisation: fields.get("organisation"),
          country: region === "uk" ? "United Kingdom" : fields.get("country"),
          types,
          domain: fields.get("domain"),
        }),
      });
      setSaved(true);
      window.dispatchEvent(new Event("mid-review-refresh"));
    } catch (e) {
      setError(
        e instanceof Error
          ? e.message
          : "We couldn’t save these details. Please try again.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {intro}
      <section className={s.profile}>
        {saved ? (
          <p role="status">Organisation details saved for verification.</p>
        ) : (
          <details>
            <summary>
              Compare with similar organisations in{" "}
              {region === "uk" ? "the UK" : "Africa"}
            </summary>
            <p>
              Confirm your details to see comparisons when there are enough
              similar reports. Your report stays private.
            </p>
            <form onSubmit={submit}>
              <label>
                Organisation name
                <input
                  name="organisation"
                  autoComplete="organization"
                  defaultValue={
                    organisation && organisation !== "Unknown"
                      ? organisation
                      : user.organisation
                  }
                  minLength={2}
                  maxLength={150}
                  required
                />
              </label>
              <label>
                Website domain
                <input
                  name="domain"
                  autoComplete="url"
                  inputMode="url"
                  placeholder="example.org"
                  maxLength={253}
                  required
                />
              </label>
              {region === "africa" && (
                <label>
                  Country
                  <select name="country" required defaultValue="">
                    <option disabled value="">
                      Choose your country
                    </option>
                    {countries.africa.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
              )}
              <fieldset>
                <legend>Organisation type · select all that apply</legend>
                {Object.entries(groups).map(([key, label]) => (
                  <label key={key}>
                    <input
                      type="checkbox"
                      name="types"
                      value={key}
                      defaultChecked={types.some((t) => t === key)}
                    />
                    {key === "bcorp" ? "Certified B Corp" : label}
                  </label>
                ))}
              </fieldset>
              {error && <CustomerError message={error} />}
              <button disabled={busy}>
                {busy ? "Saving…" : "Save organisation details →"}
              </button>
            </form>
          </details>
        )}
      </section>
      {share}
    </>
  );
}
