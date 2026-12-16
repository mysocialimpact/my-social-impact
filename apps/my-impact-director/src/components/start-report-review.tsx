import Link from "next/link";
import { Arrow } from "@/components/icons";

export function StartReportReview({ href = "/review" }: { href?: string }) {
  return (
    <Link className="button primary" href={href}>
      Review my report for free <Arrow />
    </Link>
  );
}
