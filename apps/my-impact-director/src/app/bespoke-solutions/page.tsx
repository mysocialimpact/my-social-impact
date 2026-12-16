import type { Metadata } from "next";
import { bespokeSolutionsPath } from "@/lib/service-journeys";
import { Workshop } from "./workshop";
export const metadata: Metadata = {
  title: "We Build",
  description:
    "Talk to Pinky, explore your project brief and book a £50 creative kickoff with The Ideas Shed. Build practical software for social impact.",
  alternates: { canonical: bespokeSolutionsPath },
};
export default function BespokeSolutionsPage() {
  return <Workshop />;
}
