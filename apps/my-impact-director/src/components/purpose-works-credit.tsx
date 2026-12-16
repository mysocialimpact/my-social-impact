import Image from "next/image";
import { purposeWorksUrl } from "@/lib/service-journeys";
import s from "./offering.module.css";

export function PurposeWorksCredit() {
  return (
    <div className={s.partner}>
      <Image
        className={s.partnerPhoto}
        src="/brand/chris-arnold.webp"
        width={840}
        height={900}
        sizes="(max-width: 740px) 90vw, 42vw"
        alt="Dr Chris Arnold"
      />
      <div>
        <a href={purposeWorksUrl}>
          <Image
            className={s.partnerLogo}
            src="/brand/purpose-works.png"
            width={900}
            height={375}
            sizes="230px"
            alt="Purpose Works"
          />
        </a>
        <h2>Creative judgement you can work with.</h2>
        <p>
          Dr Chris Arnold, co-founder of My Social Impact and a former board
          director at Saatchi &amp; Saatchi, brings experience in creative
          strategy, ethical marketing, behaviour change and communications.
          Purpose Works connects that expertise with impact evidence and
          storytelling.
        </p>
        <p>
          The team’s portfolio includes developing Agri Evolve’s first social
          impact report and strategic communications for ActionAid.
        </p>
        <a href={purposeWorksUrl + "#experience"}>See Purpose Works’ work →</a>
      </div>
    </div>
  );
}
