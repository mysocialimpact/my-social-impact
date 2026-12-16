"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useLayoutEffect, useState, type ReactNode } from "react";
import "./charity-report-navigation.css";

const charityPage = "https://sorp2026.org/charity-impact-reports/";
const workspaceRoutes =
  /^\/(?:review|reviews|services|pricing|impact|account|login|register|signup|auth|access|forgot-password|reset-password|methodology|book|privacy|terms|contact)(?:\/|$)/;
const tabKey = "mid-charity-impact-reports";

// Presentation only. The existing session and server permissions own all access.
export function CharityReportNavigation({
  header,
  footer,
}: {
  header?: ReactNode;
  footer?: ReactNode;
}) {
  const path = usePathname();
  const [active, setActive] = useState(false);

  useLayoutEffect(() => {
    const entry =
      new URLSearchParams(location.search).get("from") === "sorp2026";
    const allowed = workspaceRoutes.test(path);
    let enabled = entry && allowed;
    try {
      enabled = allowed && (entry || sessionStorage.getItem(tabKey) === "1");
      if (enabled) sessionStorage.setItem(tabKey, "1");
      else sessionStorage.removeItem(tabKey);
    } catch {
      /* The entry page still works when browser storage is disabled. */
    }
    setActive(enabled);
  }, [path]);

  if (!active) return header ?? footer;
  if (footer)
    return (
      <footer className="charity-report-footer">
        <a href={charityPage}>Return to Charity Impact Reports</a>
        <Link href="/privacy">Privacy notice</Link>
        <Link href="/account/research">Research participation</Link>
      </footer>
    );
  return (
    <>
      <a href="#main" className="skip">
        Skip to content
      </a>
      <header className="charity-report-header">
        <a className="charity-report-brand" href="https://sorp2026.org/">
          SORP 2026
        </a>
        <nav aria-label="Charity Impact Reports">
          <a href={charityPage}>Charity Impact Reports</a>
          <Link className="progress-link" href="/reviews">My Progress</Link>
          <Link href="/account">My account</Link>
        </nav>
        <small>Powered by My Impact Director</small>
      </header>
    </>
  );
}
