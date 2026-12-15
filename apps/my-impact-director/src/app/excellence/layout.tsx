import type { ReactNode } from "react";
import { notFound } from "next/navigation";
import "./excellence.css";
export default function Layout({ children }: { children: ReactNode }) {
  if (process.env.MID_EXCELLENCE_ENABLED !== "true") notFound();
  return <div className="sie-integration">{children}</div>;
}
