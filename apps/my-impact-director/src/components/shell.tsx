import { PageHero } from "@/components/page-hero";
import Link from "next/link";
import Image from "next/image";
import {
  bespokeSolutionsPath,
  designReviewPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
export { Header } from "./header";
export function Brand({ className = "" }: { className?: string }) {
  return (
    <Image
      className={className}
      src="/brand/my-impact-director-horizontal.svg"
      width={580}
      height={190}
      alt="My Impact Director"
      sizes="(max-width: 700px) 164px, 222px"
    />
  );
}
export function Footer() {
  return (
    <footer className="signature-footer">
      <div className="signature-inner">
        <div className="signature-pair">
          <p className="signature-statement">
            <strong>Good intelligence informs.</strong>{" "}
            <em>Human intelligence transforms.</em>
          </p>
          <div className="signature-credits">
            <a href="https://www.mysocialimpact.org/">
              <span className="signature-art">
                <Image
                  src="/brand/my-social-impact-stacked.png"
                  alt="My Social Impact"
                  width={958}
                  height={644}
                  sizes="(max-width: 600px) 90px, 142px"
                />
              </span>
              <span>
                Developed by <strong>My Social Impact</strong>
              </span>
            </a>
            <svg
              className="signature-thread"
              viewBox="0 0 112 40"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M6 30C32 32 37 7 56 9C68 10 64 25 54 20C47 16 66 5 105 8"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
              <circle cx="5" cy="30" r="2.7" fill="currentColor" />
              <circle cx="106" cy="8" r="3.3" fill="currentColor" />
            </svg>
            <a href="https://www.theideasshed.com/">
              <span className="signature-art shed-art">
                <Image
                  src="/brand/the-ideas-shed.png"
                  alt="The Ideas Shed"
                  width={1254}
                  height={1254}
                  sizes="(max-width: 600px) 100px, 150px"
                />
              </span>
              <span>
                Built by <strong>The Ideas Shed</strong>
              </span>
            </a>
          </div>
        </div>
        <div className="signature-end">
          <div>
            © {new Date().getFullYear()} My Social Impact
            <br />
            The Ideas Shed Limited · Registered in England and Wales ·{" "}
            <a href="https://find-and-update.company-information.service.gov.uk/company/17380053">
              Company number 17380053
            </a>
          </div>
          <nav aria-label="Footer navigation">
            {[
              ["About Us", "/about"],
              ["Impact Report Reviews", "/impact-report-reviews"],
              ["Our Impact", "/impact"],
              ["Social Impact Excellence", "/social-impact-excellence"],
              ["Social Impact Claims Code", "/social-impact-claims-code"],
              ["The Impact Design Review", designReviewPath],
              ["The Future of Impact", "/beyond-the-report"],
              ["Games & Artworks", "/games"],
              ["For funders and investors", "/for-funders"],
              ["For B Corps", "/for-b-corps"],
              [
                "The Great British Impact Challenge",
                "/great-british-impact-challenge",
              ],
              [
                "The Great African Impact Challenge",
                "/great-african-impact-challenge",
              ],
              ["Pricing", "/pricing"],
              ["Contact", "/about#contact"],
              ["Methodology", "/methodology"],
              ["Ongoing support", ongoingSupportPath],
              ["Bespoke solutions", bespokeSolutionsPath],
              ["Expert help", "/services"],
              ["Feedback", "/feedback"],
              ["Privacy", "/privacy"],
              ["Terms & accessibility", "/terms"],
            ].map(([name, url]) => (
              <Link key={url} href={url}>
                {name}
              </Link>
            ))}
          </nav>
        </div>
      </div>
    </footer>
  );
}
export function PageIntro({
  label,
  title,
  children,
}: {
  label: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <PageHero className="reading-intro">
      <div>
        <p className="eyebrow">{label}</p>
        <h1>{title}</h1>
      </div>
      {children && <div className="hero-copy">{children}</div>}
    </PageHero>
  );
}
