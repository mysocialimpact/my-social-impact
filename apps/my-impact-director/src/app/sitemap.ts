import {
  aiReadyPath,
  bespokeSolutionsPath,
  designReviewPath,
  ongoingSupportPath,
} from "@/lib/service-journeys";
import type { MetadataRoute } from "next";
import { impactFrameworks, starterPath } from "@/lib/impact-frameworks";
export default function sitemap(): MetadataRoute.Sitemap {
  return [
    "",
    "/about",
    "/impact-report-reviews",
    "/pwc-impact-reporting",
    designReviewPath,
    ongoingSupportPath,
    bespokeSolutionsPath,
    aiReadyPath,
    "/beyond-the-report",
    ...impactFrameworks.map(({ path }) => path),
    starterPath,
    "/impact",
    "/for-funders",
    "/for-b-corps",
    "/great-british-impact-challenge",
    "/great-african-impact-challenge",
    "/pricing",
    "/methodology",
    "/methodology/impact-report-excellence",
    "/services",
    "/services/expert-review",
    "/services/preparation",
    "/services/digitisation",
    "/privacy",
    "/terms",
  ].map((p) => ({ url: "https://www.myimpactdirector.com" + p }));
}
