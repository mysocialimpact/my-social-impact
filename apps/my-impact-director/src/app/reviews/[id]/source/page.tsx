import { ReviewView } from "@/components/review-view";
export default async function Source({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const requestedPage = Number((await searchParams).page);
  return (
    <section className="section narrow">
      <ReviewView
        id={(await params).id}
        sourcePage={
          Number.isSafeInteger(requestedPage) && requestedPage > 0
            ? requestedPage
            : 1
        }
      />
    </section>
  );
}
