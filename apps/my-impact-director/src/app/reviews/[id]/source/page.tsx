import { ReviewView } from "@/components/review-view";
export default async function Source({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Number((await searchParams).page);
  return (
    <section className="section narrow">
      <ReviewView
        id={(await params).id}
        sourcePage={Number.isSafeInteger(page) && page > 0 ? page : 1}
      />
    </section>
  );
}
