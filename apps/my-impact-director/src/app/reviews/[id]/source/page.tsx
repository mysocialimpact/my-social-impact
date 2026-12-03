import SourceReader from "@/components/source-reader";
import "@/components/report-library.css";
import { ReviewView } from "@/components/review-view";
export default async function Source({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ page?: string }>;
}) {
  const page = Number((await searchParams).page);
  const pageNumber = Number.isSafeInteger(page) && page > 0 ? page : 1;
  const { id } = await params;
  return (
    <section className="section narrow">
      <ReviewView
        id={id}
        sourcePage={pageNumber}
        visualSource={
          <SourceReader
            url={`/api/reviews/${id}/source`}
            initialPage={pageNumber}
          />
        }
      />
    </section>
  );
}
