import { DigitalExample } from "./digital-example";
import { TalkToMarcus } from "./report-help";
import { reportPrices } from "@/lib/services";
import Link from "next/link";
import { designReviewPath } from "@/lib/service-journeys";
import s from "./offering.module.css";

export function ReportProduction({
  branding,
  demo,
}: {
  branding?: React.ReactNode;
  demo?: boolean;
}) {
  return (
    <>
      <div className={s.offerIntro}>
        <div>
          <h2>Bring your impact to life.</h2>
          <p>
            Turn a PDF into an interactive report. Or start from scratch with
            our writers, researchers and designers.
          </p>
        </div>
        {branding}
      </div>
      <div className={s.offerList}>
        <article>
          <h3>Make it interactive</h3>
          <p className={s.fee}>From {reportPrices.digital}</p>
          <p>
            Digitise your existing impact report or bring together information
            from your website and documents in an online report, interactive
            presentation or showcase.
          </p>
          <TalkToMarcus topic="digital" />
        </article>
        <article>
          <h3>Create an impact report</h3>
          <p className={s.fee}>From {reportPrices.creation}</p>
          <p>
            Need new research or help gathering evidence? We can plan, write and
            design your next report with you.
          </p>
          <TalkToMarcus topic="creation" />
        </article>
        <article>
          <h3>Design and communications</h3>
          <p className={s.fee}>Quoted to scope</p>
          <p>
            Work with experienced creative professionals through Purpose Works
            to sharpen the narrative, improve readability or rethink how your
            report reaches its audience.
          </p>
          <Link href={designReviewPath + "#purpose-works"}>
            Meet Purpose Works →
          </Link>
        </article>
      </div>
      <p className={s.terms}>
        We agree scope and fees with you before work starts. Digitisation uses
        existing material only.
      </p>
      {demo && <DigitalExample />}
    </>
  );
}
