"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { CustomerError } from "./customer-error";
import styles from "./customer-error.module.css";

// Render boundaries don't catch errors in event handlers or asynchronous work.
export function RuntimeError() {
  const path = usePathname();
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    setVisible(false);
    function show(reason: unknown) {
      if (reason instanceof Error && reason.name === "AbortError") return;
      if (!document.querySelector('[role="alert"]')) setVisible(true);
    }
    function handleError(event: ErrorEvent) {
      if (
        event.error &&
        !event.defaultPrevented &&
        (!event.filename || event.filename.startsWith(location.origin + "/"))
      )
        show(event.error);
    }
    function handleRejection(event: PromiseRejectionEvent) {
      if (!event.defaultPrevented) show(event.reason);
    }
    window.addEventListener("error", handleError);
    window.addEventListener("unhandledrejection", handleRejection);
    return () => {
      window.removeEventListener("error", handleError);
      window.removeEventListener("unhandledrejection", handleRejection);
    };
  }, [path]);
  if (!visible) return null;
  return (
    <aside className={styles.fallback}>
      <CustomerError message="Keep this page open to protect any unsaved answers. If you were paying, check your order before trying again.">
        <button className="button secondary" onClick={() => setVisible(false)}>
          Stay on this page
        </button>
        <a href="/reviews" target="_blank" rel="noopener">
          Open saved results in a new tab →
        </a>
      </CustomerError>
    </aside>
  );
}
