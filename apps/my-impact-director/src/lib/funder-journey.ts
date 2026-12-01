// A presentation hint for this navigation only. Account and report access are
// always established by the existing review endpoints.
export const funderReviewEntry = "/review?from=funders";

export function reviewJourneyPath(
  id: string,
  fromFunders: boolean,
  results = false,
) {
  const params = new URLSearchParams();
  if (results) params.set("results", "1");
  if (fromFunders) params.set("from", "funders");
  const query = params.toString();
  return "/reviews/" + encodeURIComponent(id) + (query ? "?" + query : "");
}
