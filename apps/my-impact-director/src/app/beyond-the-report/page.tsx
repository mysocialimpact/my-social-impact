import { Feature } from "./feature";

export const metadata = {
  title: { absolute: "The Future of Impact" },
  description:
    "Explore a future where every organisation has an Impact Director. Shape an agentic AI role alongside your people and try a working example.",
  alternates: { canonical: "/beyond-the-report" },
};

export default function Page() {
  return <Feature identity="marcus" />;
}
