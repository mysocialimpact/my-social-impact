// Adapted from The Ideas Shed (7bbecef), UK workshop. See INTEGRATION.md.
"use client";
import { CustomerError } from "@/components/customer-error";
import { useEffect, useRef, useState } from "react";
import type { StripeEmbeddedCheckout } from "@stripe/stripe-js";
import styles from "./booking.module.css";
export function EmbeddedPayment({
  clientSecret,
  publishableKey,
  onComplete,
}: {
  clientSecret: string;
  publishableKey: string;
  onComplete: () => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  const completed = useRef(onComplete);
  const [error, setError] = useState("");
  const [retry, setRetry] = useState(0);
  const [loading, setLoading] = useState(true);
  useEffect(() => {
    completed.current = onComplete;
  }, [onComplete]);
  useEffect(() => {
    let disposed = false;
    let checkout: StripeEmbeddedCheckout | undefined;
    const frameListeners = new Map<HTMLIFrameElement, () => void>();
    const ready = () => {
      if (disposed) return;
      clearTimeout(timeout);
      setLoading(false);
      setError("");
    };
    const watchFrames = () => {
      target.current
        ?.querySelectorAll<HTMLIFrameElement>(
          'iframe[name="embedded-checkout"]',
        )
        .forEach((frame) => {
          if (frameListeners.has(frame)) return;
          frameListeners.set(frame, ready);
          frame.addEventListener("load", ready);
        });
    };
    const observer = new MutationObserver(watchFrames);
    if (target.current)
      observer.observe(target.current, { childList: true, subtree: true });
    const timeout = setTimeout(() => {
      if (!disposed) {
        setLoading(false);
        setError(
          "Stripe is taking longer than expected. Check your connection and reload this same payment. Nothing new will be reserved.",
        );
      }
    }, 30000);
    void (async () => {
      const { loadStripe } = await import("@stripe/stripe-js/pure");
      const stripe = await loadStripe(publishableKey);
      if (disposed) return;
      if (!stripe)
        throw new Error(
          "Stripe could not load. Check your connection and retry.",
        );
      const instance = await stripe.initEmbeddedCheckout({
        clientSecret,
        onAnalyticsEvent: (event) => {
          if (!disposed && event.eventType === "checkoutRendered") {
            clearTimeout(timeout);
            setLoading(false);
            setError("");
          }
        },
        onComplete: () => {
          if (!disposed) completed.current();
        },
      });
      if (disposed) {
        instance.destroy();
        return;
      }
      checkout = instance;
      if (target.current) instance.mount(target.current);
    })().catch(() => {
      clearTimeout(timeout);
      if (!disposed) {
        setLoading(false);
        setError(
          "Secure payment couldn’t load. Check your connection, then reload the same payment.",
        );
      }
    });
    return () => {
      disposed = true;
      clearTimeout(timeout);
      observer.disconnect();
      frameListeners.forEach((listener, frame) =>
        frame.removeEventListener("load", listener),
      );
      checkout?.destroy();
    };
  }, [clientSecret, publishableKey, retry]);
  return (
    <div className={styles.securePayment} data-gesture-lock>
      {loading && (
        <p role="status" className={styles.paymentLoading}>
          Opening your secure payment…
        </p>
      )}
      <div ref={target} aria-label="Stripe secure checkout" />
      {error ? (
        <div role="alert">
          <CustomerError message={error} />
          <button
            type="button"
            onClick={() => {
              setError("");
              setLoading(true);
              setRetry((n) => n + 1);
            }}
          >
            Reload the same secure payment
          </button>
        </div>
      ) : null}
      <small>
        Card details are handled only by Stripe. Essential bank authentication
        may open your bank’s page.
      </small>
    </div>
  );
}
