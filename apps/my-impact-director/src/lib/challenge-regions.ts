export type Region = "uk" | "africa";
export const regionOf = (value: unknown): Region =>
  value === "africa" ? "africa" : "uk";
export const regions = {
  uk: {
    name: "The Great British Impact Challenge",
    short: "UK",
    path: "/great-british-impact-challenge",
    campaign: "gbic",
  },
  africa: {
    name: "The Great African Impact Challenge",
    short: "Africa",
    path: "/great-african-impact-challenge",
    campaign: "gaic",
  },
} as const;
export const countries = {
  uk: ["United Kingdom"],
  africa:
    "Algeria|Angola|Benin|Botswana|Burkina Faso|Burundi|Cabo Verde|Cameroon|Central African Republic|Chad|Comoros|Congo|Côte d’Ivoire|Democratic Republic of the Congo|Djibouti|Egypt|Equatorial Guinea|Eritrea|Eswatini|Ethiopia|Gabon|Gambia|Ghana|Guinea|Guinea-Bissau|Kenya|Lesotho|Liberia|Libya|Madagascar|Malawi|Mali|Mauritania|Mauritius|Morocco|Mozambique|Namibia|Niger|Nigeria|Rwanda|São Tomé and Príncipe|Senegal|Seychelles|Sierra Leone|Somalia|South Africa|South Sudan|Sudan|Tanzania|Togo|Tunisia|Uganda|Western Sahara|Zambia|Zimbabwe".split(
      "|",
    ),
};
export function countryLabel(name: string) {
  return name === "Ivory Coast" || name === "Cote D Ivoire"
    ? "Côte d’Ivoire"
    : name === "Sao Tome and Principe"
      ? "São Tomé and Príncipe"
      : name;
}
