import Link from "next/link";
import { Arrow } from "@/components/icons";

export function StartReportReview() {
  return (
    <Link className="button primary" href="/review">
      Review my report for free <Arrow />
    </Link>
  );
}
