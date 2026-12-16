"use client";
import { useState } from "react";
import { gbp, qty, usd } from "@/lib/assessment-lab-format";
import {
  modelEconomics,
  type CommercialInputs,
} from "@/lib/assessment-lab-types";
import { saveLab } from "./assessment-lab-forms";

const groups: {
  label: string;
  fields: [keyof CommercialInputs, string, number][];
}[] = [
  {
    label: "Price and volume",
    fields: [
      ["priceGbp", "Selling price, including applicable VAT (£)", 0.01],
      ["monthlyVolume", "Monthly assessments", 1],
      ["vatPercent", "VAT included in selling price (%)", 0.01],
      ["gbpPerUsd", "Exchange rate (£ per USD)", 0.001],
      ["creditsUsd", "Available API credits (USD)", 0.01],
    ],
  },
  {
    label: "Model and architecture",
    fields: [
      ["inputPriceUsd", "Input price per million tokens (USD)", 0.01],
      ["outputPriceUsd", "Output price per million tokens (USD)", 0.01],
      ["inputTokens", "Input tokens per call", 1],
      ["outputTokens", "Output tokens per call", 1],
      ["calls", "Calls per assessment", 1],
      ["retries", "Extra calls per retry budget", 1],
      ["cachedPercent", "Input tokens read from cache (%)", 0.01],
      ["cacheDiscountPercent", "Discount on cached input (%)", 0.01],
    ],
  },
  {
    label: "Other variable costs",
    fields: [
      ["processorPercent", "Payment processing rate (%)", 0.01],
      ["processorFixedGbp", "Fixed payment fee (£)", 0.01],
      ["infrastructureGbp", "Infrastructure per assessment (£)", 0.01],
      ["supportGbp", "Human support per assessment (£)", 0.01],
    ],
  },
];
const outputs: {
  label: string;
  format: (result: ReturnType<typeof modelEconomics>) => string;
  formula: string;
}[] = [
  {
    label: "AI cost per assessment",
    format: (r) => `${usd(r.aiUsd)} · ${gbp(r.ai)}`,
    formula:
      "(Input tokens × input rate × (1 − cache share × cache discount) + output tokens × output rate) ÷ 1,000,000 × (calls + retries). Convert USD at the supplied exchange rate.",
  },
  {
    label: "Total cost per assessment",
    format: (r) => gbp(r.cost),
    formula:
      "AI cost in GBP + payment fees + infrastructure + human support. Payment fees use the gross selling price.",
  },
  {
    label: "Contribution per assessment",
    format: (r) => gbp(r.contribution),
    formula:
      "Selling price excluding VAT − total variable cost per assessment.",
  },
  {
    label: "Contribution margin",
    format: (r) =>
      r.margin == null
        ? "Unavailable at zero net revenue"
        : qty(r.margin) + "%",
    formula: "Contribution ÷ selling price excluding VAT × 100.",
  },
  {
    label: "Monthly revenue excluding VAT",
    format: (r) => gbp(r.monthlyRevenue),
    formula: "Gross selling price ÷ (1 + VAT rate) × assessment volume.",
  },
  {
    label: "Monthly contribution without credits",
    format: (r) => gbp(r.monthlyContribution),
    formula: "Contribution at full AI cost × monthly assessment volume.",
  },
  {
    label: "Monthly contribution with credits",
    format: (r) => gbp(r.monthlyWithCredits),
    formula:
      "Monthly contribution without credits + the lower of available credits or monthly AI spend, converted to GBP.",
  },
  {
    label: "Promotional credits applied",
    format: (r) => gbp(r.creditApplied),
    formula:
      "Minimum of the available USD credits and monthly modelled USD AI spend × GBP per USD.",
  },
  {
    label: "Break-even selling price",
    format: (r) =>
      r.breakEven === null
        ? "Unavailable at these fee and VAT rates"
        : gbp(r.breakEven),
    formula:
      "(AI, infrastructure, support and fixed payment fee) ÷ (1 ÷ (1 + VAT rate) − percentage payment fee).",
  },
  {
    label: "Assessments within API credits",
    format: (r) =>
      r.creditCapacity === null
        ? "No AI charge in this scenario"
        : qty(r.creditCapacity),
    formula:
      "Available USD credits ÷ AI cost per assessment in USD, rounded down.",
  },
];
export function LabCommercial({
  initial,
}: {
  initial: [CommercialInputs, CommercialInputs];
}) {
  const [values, setValues] = useState(initial);
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState(false);
  const results = values.map(modelEconomics);
  return (
    <form
      onSubmit={async (e) => {
        e.preventDefault();
        setPending(true);
        setMessage("");
        setError(false);
        try {
          await saveLab({ action: "scenarios", inputs: values });
          setMessage("Scenarios saved.");
        } catch (e) {
          setError(true);
          setMessage(
            e instanceof Error ? e.message : "Scenarios could not be saved.",
          );
        } finally {
          setPending(false);
        }
      }}
    >
      <p>
        Compare two editable assumptions for pricing, architecture and delivery.
        Initial figures are modelling assumptions. Actual expenditure may
        differ.
      </p>
      <div className="lab-scroll" aria-label="Commercial outcomes" tabIndex={0}>
        <table className="lab-table">
          <thead>
            <tr>
              <th scope="col">Calculation</th>
              <th scope="col">Scenario A</th>
              <th scope="col">Scenario B</th>
            </tr>
          </thead>
          <tbody>
            {outputs.map((item) => (
              <tr key={item.label}>
                <th scope="row">
                  <details>
                    <summary>{item.label}</summary>
                    <p>{item.formula}</p>
                  </details>
                </th>
                {results.map((r, i) => (
                  <td key={i}>{item.format(r)}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {groups.map(({ label, fields }) => (
        <details key={label} className="lab-detail">
          <summary>{label}</summary>
          <div className="lab-scenarios">
            {values.map((scenario, index) => (
              <fieldset key={index} className="lab-fields">
                <legend>Scenario {index === 0 ? "A" : "B"}</legend>
                {fields.map(([key, label, step]) => (
                  <label key={key}>
                    {label}
                    <input
                      type="number"
                      step={step}
                      min={key === "gbpPerUsd" ? 0.001 : 0}
                      max={
                        key.endsWith("Percent") || key === "gbpPerUsd"
                          ? 100
                          : 1_000_000_000
                      }
                      value={scenario[key]}
                      onChange={(e) => {
                        const n = e.target.valueAsNumber;
                        if (Number.isFinite(n))
                          setValues(
                            (old) =>
                              old.map((item, i) =>
                                i === index ? { ...item, [key]: n } : item,
                              ) as [CommercialInputs, CommercialInputs],
                          );
                      }}
                      required
                    />
                  </label>
                ))}
              </fieldset>
            ))}
          </div>
        </details>
      ))}
      <div className="lab-form-footer">
        <button className="lab-button" disabled={pending}>
          {pending ? "Saving…" : "Save both scenarios"}
        </button>
        {message && <span role={error ? "alert" : "status"}>{message}</span>}
      </div>
    </form>
  );
}
