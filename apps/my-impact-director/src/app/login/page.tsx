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
  return (
    <section className="signin-page">
      <div className="signin-story">
        <h1>
          Your report <em>workspace.</em>
        </h1>
        <p>
          Choose one free perspective on your report, revisit a saved result or
          open a complete review. You can decide whether to pay after reading
          your snapshot.
        </p>
      </div>
      <div className="signin-panel">
        {q.auth_error && (
          <p className="alert error" role="alert">
            Sign-in wasn’t completed. Please try again or continue with email.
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
