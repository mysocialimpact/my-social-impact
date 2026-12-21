export function responseMessage(
  data: { error?: string; reference?: string } | null,
  fallback = "We couldn’t complete this request. Please try again.",
) {
  const message =
    typeof data?.error === "string" && data.error ? data.error : fallback;
  return typeof data?.reference === "string" &&
    /^MID-[0-9a-f]{12}$/.test(data.reference)
    ? message + " " + data.reference
    : message;
}
