import { Feature } from "../feature";

// Keep the comparison out of search results and the main navigation.
export const metadata = {
  title: { absolute: "The Future of Impact | Marcus Warry" },
  alternates: { canonical: "/beyond-the-report" },
  robots: { index: false, follow: false },
};

export default function Page() {
  return <Feature identity="marcus" />;
}
