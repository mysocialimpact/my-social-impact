"use client";
import {responseMessage} from "@/lib/customer-message";

import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
import { ReportContent } from "@/sie/components/ReportContent";
import type { ReportDetail } from "@/sie/lib/models";

export function SharedExcellenceReport() {
  const loading = useRef(false);
  const [report, setReport] = useState<ReportDetail>();
  const [error, setError] = useState("");
  useEffect(() => {
    if (loading.current) return;
    loading.current = true;
    const token = window.location.hash.slice(1);
    window.history.replaceState(null, "", window.location.pathname);
    if (!token) {
      setError("Open the complete link supplied by the person who shared this report.");
      return;
    }
    fetch("/excellence/api/shared", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ token }),
    })
      .then(async (response) => {
        const result = await response.json();
        if (!response.ok) throw new Error(responseMessage(result, "Could not open this report."));
        setReport(result.report);
      })
      .catch((problem: unknown) => setError(problem instanceof Error ? problem.message : "Could not open this report."));
  }, []);
  return (
    <main className="page-wrap">
      <h1>Shared Maturity Assessment</h1>
      {report ? <ReportContent report={report} meetingHref="mailto:marcus@mysocialimpact.org?subject=Social%20Impact%20Maturity%20Assessment" /> : error ? <CustomerError message={error} /> : <p role="status">Opening this report…</p>}
    </main>
  );
}
