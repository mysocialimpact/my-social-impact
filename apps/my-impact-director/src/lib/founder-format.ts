export const crmDate = (value: unknown) =>
  value
    ? new Intl.DateTimeFormat("en-GB", {
        dateStyle: "medium",
        timeZone: "Africa/Kampala",
      }).format(new Date(String(value)))
    : "Unavailable";
export const crmMoney = (pence: unknown) =>
  new Intl.NumberFormat("en-GB", { style: "currency", currency: "GBP" }).format(
    Number(pence) / 100,
  );
