import type { Metadata } from "next";
import { SharedExcellenceReport } from "@/sie/components/SharedExcellenceReport";

export const metadata: Metadata = {
  title: "Shared Maturity Assessment",
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function SharedReportPage() {
  return <SharedExcellenceReport />;
}
