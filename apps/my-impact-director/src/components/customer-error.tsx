import type { ReactNode } from "react";
import styles from "./customer-error.module.css";

export function CustomerError({
  message = "",
  children,
  unexpected,
  reference,
}: {
  message?: string | null;
  children?: ReactNode;
  unexpected?: boolean;
  reference?: string;
}) {
  const raw = typeof message === "string" ? message : "";
  const ref = reference || raw.match(/\bMID-[0-9a-f]{12}$/)?.[0];
  const safeRef =
    typeof ref === "string" && /^MID-[0-9a-f]{12}$/.test(ref) ? ref : "";
  const detail = raw.replace(/\s*MID-[0-9a-f]{12}$/, "");
  const technical =
    /failed to fetch|load failed|networkerror|fetch failed|unexpected token|json|typeerror|stack trace|internal server|application error|^error:|syntaxerror|referenceerror|not a function|cannot read propert|econn|etimedout|postgres|^network request failed|\b(sql|stacktrace)\b|^\d{3}\b|undefined|null is not|<html|sqlstate/i.test(
      detail,
    );
  const expected =
    /used your free|allowance|already signed|expired|too many requests|permission to|please check|passwords don.t match|enter a valid|larger than|recognise this file|storage is full|still in progress|^choose |^select |^enter |^please (confirm|select|sign|enter|choose)|^sign in|^log in|already complete|not confirmed|hasn.t confirmed|view.only|not currently active|is incomplete|invalid or|refunded|no appointments|try a smaller|too large|not available in this browser|used this consultation|not have access|use the complete|paused|locked|^complete |^answer |^add a |^shorten /i.test(
      detail,
    );
  const problem = technical || (unexpected ?? !expected);
  const subject = "My Impact Director help" + (safeRef ? " · " + safeRef : "");
  return (
    <span className={styles.panel} role="alert">
      {problem && (
        <>
          <strong>Oh dear. Something hasn’t quite gone to plan.</strong>
          <span>
            I’m really sorry about that. Please email Marcus directly. He’ll
            look into what happened and get back to you personally.
          </span>
        </>
      )}
      {!technical && detail && detail !== "Please try again." && (
        <span>{detail}</span>
      )}
      {children}
      <a
        href={
          "mailto:marcus@mysocialimpact.org?subject=" +
          encodeURIComponent(subject)
        }
      >
        Email Marcus →
      </a>
      {safeRef && <small>Reference {safeRef}</small>}
    </span>
  );
}
