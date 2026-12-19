"use client";
import "./commercial-policy-controls.css";
import { useEffect, useState } from "react";
import { api } from "./session";
import {
  assessmentTiers,
  assessmentTierNames,
  type AssessmentTier,
} from "@/lib/assessment-pricing";
import {
  commercialModels,
  deliveryFloor,
  type CommercialPolicy,
} from "@/lib/commercial-policy-types";

export function CommercialPolicyControls() {
  const [policy, setPolicy] = useState<CommercialPolicy>(),
    [revision, setRevision] = useState(0),
    [spend, setSpend] = useState<number>(0),
    [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  const [presets, setPresets] = useState("");
  const url = "/api/founder/commercial/policy";
  async function load() {
    const data = await api(url);
    setPolicy(data.policy);
    setRevision(data.revision);
    setSpend(data.spendUsd);
    setPresets(data.policy.contributionOptions.join(", "));
  }
  useEffect(() => {
    void load().catch((e) => setNotice(e.message));
  }, []);
  async function submit(body: object) {
    setBusy(true);
    setNotice("");
    try {
      await api(url, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      await load();
      setNotice("Saved.");
    } catch (e) {
      setNotice(e instanceof Error ? e.message : "Could not save settings.");
    } finally {
      setBusy(false);
    }
  }
  function numberField(
    label: string,
    value: number | null,
    update: (n: number | null) => void,
    nullable = false,
    step = 1,
  ) {
    return (
      <label key={label}>
        {label}
        <input
          type="number"
          min="0"
          step={step}
          required={!nullable}
          value={value ?? ""}
          onChange={(e) =>
            update(e.target.value === "" ? null : Number(e.target.value))
          }
        />
      </label>
    );
  }
  return (
    <details className="founder-policy">
      <summary>Prices, access and delivery controls</summary>
      {policy && (
        <>
          <p>
            Recorded AI spend in the current daily budget window is{" "}
            <strong>${spend.toFixed(2)}</strong>. Alert threshold $
            {policy.alertUsd.toFixed(2)}. Daily limit $
            {policy.dailyBudgetUsd.toFixed(2)}.
          </p>
          {spend >= policy.alertUsd && (
            <p role="alert">AI spend has reached the alert threshold.</p>
          )}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit({
                action: "save",
                revision,
                policy: {
                  ...policy,
                  contributionOptions: presets
                    .split(",")
                    .map((p) => Number(p.trim())),
                },
              });
            }}
          >
            <fieldset disabled={busy}>
              <legend>Bundle prices and sustainable minimums</legend>
              <p>
                Use GBP pence for amounts. Enter payment fees and tax in basis
                points (100 basis points = 1%). Accessible pricing requires a
                documented cost basis. Until then the suggested price is the
                minimum.
              </p>
              {(["paymentFixedPence", "paymentFeeBps", "taxBps"] as const).map(
                (k, i) =>
                  numberField(
                    [
                      "Fixed payment fee (pence)",
                      "Payment fee (basis points)",
                      "Applicable tax included in price (basis points)",
                    ][i],
                    policy[k],
                    (n) => setPolicy({ ...policy, [k]: n }),
                    true,
                  ),
              )}
              {assessmentTiers.map((t) => {
                const tier = policy.tiers[t],
                  floor = deliveryFloor(tier, policy);
                function setTier(changes: Partial<typeof tier>) {
                  setPolicy({
                    ...policy!,
                    tiers: { ...policy!.tiers, [t]: { ...tier, ...changes } },
                  });
                }
                return (
                  <details key={t}>
                    <summary>{assessmentTierNames[t]}</summary>
                    {(
                      [
                        "suggested",
                        "minimum",
                        "ai",
                        "labour",
                        "overhead",
                      ] as const
                    ).map((k, i) =>
                      numberField(
                        [
                          "Suggested price (pence)",
                          "Founder minimum (pence)",
                          "AI delivery cost (pence)",
                          "Human delivery cost (pence)",
                          "Operating cost allowance (pence)",
                        ][i],
                        tier[k],
                        (n) => setTier({ [k]: n }),
                        i >= 2,
                      ),
                    )}
                    <label>
                      Cost source and period
                      <input
                        maxLength={500}
                        value={tier.basis}
                        onChange={(e) => setTier({ basis: e.target.value })}
                      />
                    </label>
                    <p>
                      {floor === null
                        ? "Delivery cost basis incomplete."
                        : "Calculated sustainable minimum £" +
                          (Math.max(tier.minimum, floor) / 100).toFixed(2) +
                          "."}
                    </p>
                  </details>
                );
              })}
            </fieldset>
            <fieldset disabled={busy}>
              <legend>Free access and intelligence</legend>
              {numberField(
                "Free snapshots per verified account in 24 hours",
                policy.freeReports,
                (n) => setPolicy({ ...policy, freeReports: n ?? 0 }),
              )}
              <label>
                <input
                  type="checkbox"
                  checked={policy.freeExcellence}
                  onChange={(e) =>
                    setPolicy({
                      ...policy,
                      freeExcellence: e.target.checked,
                      freeClaims: false,
                    })
                  }
                />
                Offer free Social Impact Excellence snapshots
              </label>
              <p>
                New Claims Code and Design reviews require a premium review.
                Saved results remain available.
              </p>
              {(
                ["snapshotModel", "advancedModel", "ultimateModel"] as const
              ).map((k, i) => (
                <label key={k}>
                  {["Snapshot model", "Advanced model", "Ultimate model"][i]}
                  <select
                    value={policy[k]}
                    onChange={(e) =>
                      setPolicy({ ...policy, [k]: e.target.value })
                    }
                  >
                    {commercialModels.map((m) => (
                      <option key={m}>{m}</option>
                    ))}
                  </select>
                </label>
              ))}
              {numberField(
                "Daily AI budget (USD)",
                policy.dailyBudgetUsd,
                (n) => setPolicy({ ...policy, dailyBudgetUsd: n ?? 0 }),
                false,
                0.01,
              )}
              {numberField(
                "AI spend alert threshold (USD)",
                policy.alertUsd,
                (n) => setPolicy({ ...policy, alertUsd: n ?? 0 }),
                false,
                0.01,
              )}
            </fieldset>
            <fieldset disabled={busy}>
              <legend>Human availability and contributions</legend>
              {numberField(
                "Human bookings per rolling seven days (0 pauses bookings)",
                policy.humanCapacity,
                (n) => setPolicy({ ...policy, humanCapacity: n ?? 0 }),
              )}
              <p>
                This limit covers paid professional reviews and Human
                Intelligence packages. The £150 review is available after
                Ultimate AI, subject to diary availability. Flexible package
                pricing also requires documented delivery costs.
              </p>
              <label>
                Contribution choices, in pence, separated by commas
                <input
                  required
                  value={presets}
                  onChange={(e) => setPresets(e.target.value)}
                />
              </label>
            </fieldset>
            <button className="button primary" disabled={busy}>
              Save settings
            </button>
          </form>
          <details>
            <summary>Authorise a report-specific subsidy</summary>
            <p>
              This permits the report owner to pay the authorised minimum,
              including below delivery cost, until expiry.
            </p>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const d = new FormData(e.currentTarget);
                void submit({
                  action: "subsidy",
                  report: d.get("report"),
                  tier: d.get("tier"),
                  minimum: Number(d.get("minimum")),
                  days: Number(d.get("days")),
                  reason: d.get("reason"),
                });
              }}
            >
              <label>
                Report ID
                <input name="report" required />
              </label>
              <label>
                Tier
                <select name="tier">
                  {assessmentTiers.map((t) => (
                    <option key={t} value={t}>
                      {assessmentTierNames[t as AssessmentTier]}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                Authorised minimum (pence)
                <input name="minimum" required type="number" min={30} />
              </label>
              <label>
                Valid for days
                <input
                  name="days"
                  required
                  type="number"
                  min={1}
                  max={365}
                  defaultValue={30}
                />
              </label>
              <label>
                Reason
                <input name="reason" required maxLength={300} />
              </label>
              <button className="button secondary" disabled={busy}>
                Authorise subsidy
              </button>
            </form>
          </details>
        </>
      )}
      {notice && <p role="status">{notice}</p>}
    </details>
  );
}
