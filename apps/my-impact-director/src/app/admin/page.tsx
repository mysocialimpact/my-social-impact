import { Admin } from "@/components/admin";
import { PageIntro } from "@/components/shell";
export const metadata = {
  robots: { index: false, follow: false },
  title: "Founder control centre",
};
export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ feedback?: string; review?: string }>;
}) {
  const p = await searchParams;
  return (
    <>
      <PageIntro label="Founder control centre" title="The useful overview." />
      <section className="section founder-workspace">
        <Admin feedback={p.feedback} review={p.review} />
      </section>
    </>
  );
}
