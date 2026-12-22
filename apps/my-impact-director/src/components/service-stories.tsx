import { reportPrices } from "@/lib/services";
import { Arrow } from "./icons";
import Link from "next/link";
import {
  bespokeSolutionsPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
export function ServiceStories() {
  return (
    <div className="service-lines">
      <Link href="/book">
        <span>01</span>
        <div>
          <h3>Let’s discuss your report.</h3>
          <p>A prepared consultation with Marcus. £50 deposit.</p>
        </div>
        <Arrow diagonal />
      </Link>
      <Link href="/services/improvement">
        <span>02</span>
        <div>
          <h3>Improve your existing report.</h3>
          <p>Creative improvements from £500, with scope agreed.</p>
        </div>
        <Arrow diagonal />
      </Link>
      <Link href="/services/preparation">
        <span>03</span>
        <div>
          <h3>Create an impact report.</h3>
          <p>Research, writing and design from {reportPrices.creation}.</p>
        </div>
        <span aria-hidden="true">
          <Arrow diagonal />
        </span>
      </Link>
      <Link href="/services/digitisation">
        <span>04</span>
        <div>
          <h3>Digitise your report.</h3>
          <p>
            Interactive reports and presentations using existing material from{" "}
            {reportPrices.digital}.
          </p>
        </div>
        <span aria-hidden="true">
          <Arrow diagonal />
        </span>
      </Link>
      <Link href={ongoingSupportPath}>
        <span>05</span>
        <div>
          <h3>Ongoing impact management.</h3>
          <p>
            Supported from £149, Director from £500 and Bespoke from £1,500 per
            month.
          </p>
        </div>
        <span aria-hidden="true">
          <Arrow diagonal />
        </span>
      </Link>
      <Link href={bespokeSolutionsPath}>
        <span>06</span>
        <div>
          <h3>Bespoke solutions and builds.</h3>
          <p>
            Explore a practical solution with The Ideas Shed. Start with a £50
            kickoff.
          </p>
        </div>
        <Arrow diagonal />
      </Link>
    </div>
  );
}
