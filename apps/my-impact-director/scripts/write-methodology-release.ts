import { writeFileSync } from "node:fs";
import { recoverableMethodologies } from "../src/lib/methodology-definitions";

const literal = (value: string) => "'" + value.replaceAll("'", "''") + "'";
const rows = recoverableMethodologies.map(
  (entry) =>
    `(${literal(entry.framework)},${literal(entry.version)},${literal(JSON.stringify(entry, null, 2))}::jsonb)`,
);
writeFileSync(
  "migrations/20261222_methodology_release_2_2.sql",
  "BEGIN;\nINSERT INTO director.methodology_versions(framework,version,definition) VALUES\n" +
    rows.join(",\n") +
    "\nON CONFLICT (framework,version) DO NOTHING;\nCOMMIT;\n",
);
