export const challengePath = "/great-impact-challenge";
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
    name: "The African Impact Challenge",
    short: "Africa",
    path: "/african-impact-challenge",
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
export const directoryAliases: Record<string, string> = {
  "Ivory Coast": "Côte d’Ivoire",
  "Cote D Ivoire": "Côte d’Ivoire",
  "Côte d'Ivoire": "Côte d’Ivoire",
  "Sao Tome and Principe": "São Tomé and Príncipe",
  "Cape Verde": "Cabo Verde",
  "The Gambia": "Gambia",
};
export function countryLabel(name: string) {
  return Object.hasOwn(directoryAliases, name) ? directoryAliases[name] : name;
}
export const africanDirectoryCountries = [
  ...countries.africa,
  ...Object.keys(directoryAliases),
];
