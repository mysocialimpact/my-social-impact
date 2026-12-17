// The authorised export is supplied privately. Never check the corpus into the public repository.
import { readFileSync } from "node:fs";
import { createHash } from "node:crypto";
import pg from "pg";
const bank = readFileSync(process.argv[2]);
if (
  createHash("sha256").update(bank).digest("hex") !==
  "c6e1e92215ec19c03d572f8835a2e64f7014ad6e3e1bcafe84ad2a6b1f029063"
)
  throw Error("Unexpected Build 55 export");
const db = new pg.Client({ connectionString: process.env.DATABASE_URL });
await db.connect();
try {
  await db.query("begin");
  for (const [pillar, questions] of Object.entries(JSON.parse(bank))) {
    const r = await db.query(
      "insert into mid_excellence.lite_bank values ('sorp-7bdb36d0',$1,$2) on conflict do nothing",
      [pillar, JSON.stringify(questions)],
    );
    if (
      !r.rowCount &&
      !(
        await db.query(
          "select 1 from mid_excellence.lite_bank where version='sorp-7bdb36d0' and pillar=$1 and questions=$2::jsonb",
          [pillar, JSON.stringify(questions)],
        )
      ).rowCount
    )
      throw Error("Methodology version conflict");
  }
  await db.query("commit");
} finally {
  await db.end();
}
