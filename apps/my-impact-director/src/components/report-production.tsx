import Link from "next/link";
import { designReviewPath } from "@/lib/service-journeys";
import s from "./offering.module.css";

export function ReportProduction({ branding }: { branding?: React.ReactNode }) {
  return (
    <>
      <div className={s.offerIntro}>
        <div>
          <h2>Better impact reports. In less time.</h2>
          <p>
            Our impact, marketing and design professionals use AI to speed up
            research, writing, editing and design exploration. People lead the
            creative direction and check the final work.
          </p>
        </div>
        {branding}
      </div>
      <div className={s.offerList}>
        <article>
          <h3>Create an impact report</h3>
          <p className={s.fee}>From £1,000</p>
          <p>
            Turn evidence into a straightforward, professionally presented
            report. We can agree help with planning, writing, editing,
            storytelling, design and data presentation.
          </p>
          <Link href="/services/preparation#enquire">
            Discuss a new report →
          </Link>
        </article>
        <article>
          <h3>Digitise an existing report</h3>
          <p className={s.fee}>From £500</p>
          <p>
            Start with an agreed part of your report. Explore responsive pages,
            interactive charts, digital storytelling and clearer navigation.
          </p>
          <Link href="/services/digitisation#enquire">
            Discuss a digital report →
          </Link>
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
        One-off starting prices cover the scope we agree. Your quote depends on
        the scale, complexity, source material and requirements.
      </p>
    </>
  );
}
