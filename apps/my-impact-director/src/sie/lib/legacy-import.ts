export function parseDelimited(text: string, delimiter = "\t") {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (char === '"') {
      if (quoted && text[index + 1] === '"') {
        field += '"';
        index += 1;
      } else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(field);
      field = "";
    } else if ((char === "\n" || char === "\r") && !quoted) {
      if (char === "\r" && text[index + 1] === "\n") index += 1;
      row.push(field);
      if (row.some((value) => value.trim())) rows.push(row);
      row = [];
      field = "";
    } else field += char;
  }
  if (field || row.length) {
    row.push(field);
    if (row.some((value) => value.trim())) rows.push(row);
  }
  return rows;
}

export function splitLocation(value: string) {
  const source = value.trim();
  const lower = source.toLowerCase();
  if (lower.includes("nairobi")) return { city: "Nairobi", country: "Kenya" };
  if (lower.includes("kampala")) return { city: "Kampala", country: "Uganda" };
  if (lower.includes("lyatonde")) return { city: "Lyatonde District", country: "Uganda" };
  if (lower.includes("london")) return { city: source, country: "United Kingdom" };
  if (lower.includes("leeds")) return { city: "Leeds", country: "United Kingdom" };
  return { city: source, country: "Unspecified" };
}

export function slugify(value: string) {
  return value.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
