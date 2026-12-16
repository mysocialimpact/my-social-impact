import { LinkedServiceContact } from "@/components/linked-service-contact";
import { DigitalOffer } from "@/components/report-services";
import { notFound, permanentRedirect } from "next/navigation";
import Link from "next/link";
import { designReviewPath } from "@/lib/service-journeys";
import { PageHero } from "@/components/page-hero";

import { services, type Service } from "@/lib/services";
export default async function ServicePage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ review?: string }>;
}) {
  const { slug } = await params;
  if (!Object.hasOwn(services, slug)) notFound();
  if (slug === "essentials") permanentRedirect("/pricing#human-support");
  const service = services[slug as Service];
  const review = (await searchParams).review;
  return (
    <>
      <PageHero>
        <div>
          <p className="eyebrow">{service.name}</p>
          <h1>{service.heading}</h1>
          <p>{service.intro}</p>
        </div>
        <aside className="hero-copy">
          <h2>How we can help</h2>
          <ul>
            {service.benefits.map((b) => (
              <li key={b}>{b}</li>
            ))}
          </ul>
        </aside>
      </PageHero>
      <section className="section">
        {slug === "digitisation" && <DigitalOffer />}
        {["preparation", "digitisation", "improvement"].includes(slug) && (
          <p>Meet <Link href={designReviewPath + "#purpose-works"}>Purpose Works</Link>, our specialist creative partner.</p>
        )}
        <div id="enquire" data-chapter="Enquire">
          <LinkedServiceContact
            service={slug as Service}
            reviewId={
              review && /^[a-f0-9-]{36}$/i.test(review) ? review : undefined
            }
          />
        </div>
      </section>
    </>
  );
}
