import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import "./excellence.css";
export default function Layout({ children }: { children: ReactNode }) {
  if (process.env.NODE_ENV === "production" || !process.env.SIE_FRESH_DATABASE_URL) notFound();
  return <div className="sie-integration">{children}</div>;
}
