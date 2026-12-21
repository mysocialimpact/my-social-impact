import { CustomerError } from "@/components/customer-error";
export default async function DownloadHelp({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; access?: string; open?: string }>;
}) {
  const { ref, access, open } = await searchParams;
  return (
    <section className="account-wrap">
      <CustomerError
        reference={ref}
        unexpected={access !== "1"}
        message={
          access === "1"
            ? open === "1"
              ? "This report link is incomplete. Open the original email or find your report in My Progress."
              : "This report may have expired or belong to another account. Sign in with the address you used to save it."
            : open === "1"
              ? "We couldn’t open this report. Try opening it from My Progress."
              : "We couldn’t download your PDF. Open the saved report to try again."
        }
      >
        {access === "1" && <a href="/login?next=/reviews">Sign in →</a>}
        <a href="/reviews">Return to saved results →</a>
      </CustomerError>
    </section>
  );
}
