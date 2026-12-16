export const usd = (value: number | null | undefined) =>
  value == null
    ? "Unknown"
    : new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "USD",
        maximumFractionDigits: 4,
      }).format(value);
export function duration(
  seconds: number | null | undefined,
  approximate = false,
) {
  if (seconds == null) return "Unknown";
  const rounded = Math.round(seconds);
  return (
    (approximate ? "≈ " : "") +
    (rounded < 60
      ? `${rounded} sec`
      : `${Math.floor(rounded / 60)}m ${rounded % 60 === 0 ? "" : `${rounded % 60}s`}`.trim())
  );
}

export const gbp = (value: number | null | undefined) =>
  value == null
    ? "Unknown"
    : new Intl.NumberFormat("en-GB", {
        style: "currency",
        currency: "GBP",
      }).format(value);
export const qty = (value: number | null | undefined) =>
  value == null
    ? "Unknown"
    : new Intl.NumberFormat("en-GB", { maximumFractionDigits: 1 }).format(
        value,
      );
export const kampala = (date: string | null | undefined) =>
  date
    ? new Intl.DateTimeFormat("en-GB", {
        timeZone: "Africa/Kampala",
        dateStyle: "medium",
        timeStyle: "short",
      }).format(new Date(date)) + " EAT"
    : "Unknown";
