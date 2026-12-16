import Link from "next/link";
import { PrivatePinkyBrief } from "@/components/workshop/PrivatePinkyBrief";
import s from "../workshop.module.css";
export const metadata = {
  title: "Your private project brief",
  robots: { index: false, follow: false },
  referrer: "no-referrer" as const,
};
export default function ProjectBrief() {
  return (
    <article className={s.page}>
      <div className={s.wrap}>
        <div className={s.copy}>
          <h1>
            Your brief <em>from Pinky.</em>
          </h1>
          <PrivatePinkyBrief />
          <Link href="/bespoke-solutions#kickoff">
            Return to We Build · £50 kickoff →
          </Link>
        </div>
      </div>
    </article>
  );
}
