import { MeetingCalendar } from "@/components/meeting-calendar";
export const metadata = { title: "Book a Human Intelligence consultation" };
export default async function Book({
  searchParams,
}: {
  searchParams: Promise<{ review?: string; slot?: string }>;
}) {
  const { review, slot = "" } = await searchParams;
  const initialSlot =
    /^\d{4}-\d{2}-\d{2}T\d{2}:(00|30):00\.000Z$/.test(slot) &&
    Number.isFinite(Date.parse(slot))
      ? slot
      : "";
  return (
    <>
      <h1 className="sr-only">Human Intelligence consultation</h1>
      <MeetingCalendar initialSlot={initialSlot} initialReview={review} />
    </>
  );
}
