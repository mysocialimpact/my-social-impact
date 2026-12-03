import Link from "next/link";
import { ImpactForm } from "./impact-form";
import { founderImpactAction } from "@/lib/impact-actions";
export function FounderNav() {
  return (
    <nav aria-label="Founder workspace">
      <Link href="/founder">← Founder Dashboard</Link> ·{" "}
      <Link href="/founder/impact">Impact</Link> ·{" "}
      <Link href="/founder/roadmap">Roadmap</Link>
    </nav>
  );
}
export function FounderForm({
  action,
  submit,
  children,
}: {
  action: string;
  submit: string;
  children?: React.ReactNode;
}) {
  return (
    <ImpactForm action={founderImpactAction} submit={submit}>
      <input type="hidden" name="action" value={action} />
      {children}
    </ImpactForm>
  );
}
export function Field({
  name,
  label,
  type = "text",
  optional = false,
  value,
}: {
  name: string;
  label: string;
  type?: string;
  optional?: boolean;
  value?: string;
}) {
  return (
    <label>
      {label}
      <input
        type={type}
        name={name}
        defaultValue={value}
        required={!optional}
        maxLength={1000}
        min={type === "number" ? 0 : undefined}
      />
    </label>
  );
}
export function Choice({
  name,
  label,
  values,
  value,
}: {
  name: string;
  label: string;
  values: readonly string[];
  value?: string;
}) {
  return (
    <label>
      {label}
      <select name={name} defaultValue={value}>
        {values.map((v) => (
          <option key={v}>{v}</option>
        ))}
      </select>
    </label>
  );
}
export function EvidenceTable({
  columns,
  rows,
  empty,
}: {
  columns: string[];
  rows: (string | number)[][];
  empty: string;
}) {
  if (!rows.length) return <p>{empty}</p>;
  return (
    <div className="impact-scroll" tabIndex={0}>
      <table>
        <thead>
          <tr>
            {columns.map((c) => (
              <th key={c} scope="col">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, i) => (
            <tr key={i}>
              {row.map((c, j) => (
                <td key={j}>{c}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
