import { CustomerError } from "@/components/customer-error";
export default async function DownloadHelp({
  searchParams,
}: {
  searchParams: Promise<{ ref?: string; access?: string }>;
}) {
  const { ref, access } = await searchParams;
  return (
    <main className="account-wrap">
      <CustomerError
        reference={ref}
        unexpected={access !== "1"}
        message={
          access === "1"
            ? "This report may have expired or belong to another account. Sign in with the address you used to save it."
            : "We couldn’t download your PDF. Open the saved report to try again."
        }
      >
        {access === "1" && <a href="/login?next=/reviews">Sign in →</a>}
        <a href="/reviews">Return to saved results →</a>
      </CustomerError>
    </main>
  );
}
