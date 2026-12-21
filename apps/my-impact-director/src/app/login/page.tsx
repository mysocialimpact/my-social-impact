import { CustomerError } from "@/components/customer-error";
import { safeReturnPath } from "@/lib/return-path";
import { onboardingTestAddress } from "@/lib/onboarding-test";
import { Account } from "@/components/account";
export const metadata = {
  title: "Sign in — My Impact Director",
  robots: { index: false, follow: false },
};
export default async function Login({
  searchParams,
}: {
  searchParams: Promise<{
    next?: string;
    auth_error?: string;
    connect?: string;
    rehearsal?: string;
  }>;
}) {
  const q = await searchParams;
  const next = safeReturnPath(q.next);
  const maturity = /^(\/excellence\/(snapshot|dashboard))/.test(next);
  const review = /^\/reviews\/[a-f0-9-]{36}(?:[?#]|$)/i.test(next);
  const named = next.startsWith("/shared#named.");
  return (
    <section className="signin-page">
      <div className="signin-story">
        <h1>
          {maturity ? (
            <>
              Your Impact <em>Maturity Assessment.</em>
            </>
          ) : named ? (
            <>
              Open your <em>shared review.</em>
            </>
          ) : review ? (
            <>
              Save your <em>report review.</em>
            </>
          ) : (
            <>
              Open <em>My Progress.</em>
            </>
          )}
        </h1>
        <p>
          {maturity
            ? "Sign in to save your answers and return to your 25-question assessment."
            : named
              ? "Sign in with the email address used for your invitation to open the view-only review."
              : review
                ? "Sign in to open your full digital report, save your findings and revisit them in My Progress. Your Snapshot is free."
                : "Find your saved reviews, assessments and next steps in one place."}
        </p>
      </div>
      <div className="signin-panel">
        {q.auth_error && (
          <p className="alert error" role="alert">
            <CustomerError message="Sign-in wasn’t completed. Please try again or continue with email." />
          </p>
        )}
        {q.connect && (
          <p className="alert">
            Sign in to the account you want to keep. We’ll connect the workspace
            you just authorised, including its existing reports.
          </p>
        )}
        <Account
          next={q.next}
          email={onboardingTestAddress(q.rehearsal || "")}
        />
      </div>
    </section>
  );
}
