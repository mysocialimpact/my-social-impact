"use client";
import { CustomerError } from "@/components/customer-error";
export default function ErrorPage({ reset }: { reset: () => void }) {
  return (
    <section className="account-wrap">
      <CustomerError>
        <button className="button primary" onClick={reset}>
          Try again
        </button>
        <a href="/reviews">Return to saved results →</a>
      </CustomerError>
    </section>
  );
}
