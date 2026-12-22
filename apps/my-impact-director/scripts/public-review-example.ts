/** One-off real assessments of a fixed public source, using only the validation database. */
import { createHash } from "node:crypto";
import { setTimeout as delay } from "node:timers/promises";
import { query, database } from "../src/lib/db";
import {
  createReview,
  getReview,
  startFramework,
  recordedAssessmentModels,
} from "../src/lib/reviews";
import { processOne } from "../src/lib/pipeline";
import { generateAssessmentFollowUp } from "../src/lib/paid-assessments";
import type { Usage } from "../src/lib/ai";
import type { Framework } from "../src/lib/rubric";
import type { Page } from "../src/lib/assessment";

const source =
  "https://assets.ctfassets.net/2w85ks0ylymt/4cROclPCnsZlyXB57vNiNv/3f38d91afa8e941496afbc85c5e9f1ac/FY2024_Annual_Report.pdf";
if (
  new URL(process.env.DATABASE_URL!).pathname !==
    "/my_impact_director_validation" ||
  !process.env.OPENAI_API_KEY ||
  !process.argv.includes("--run")
)
  throw Error(
    "Requires the validation database, managed model access and --run.",
  );
process.env.REVIEWS_ENABLED = "true";
process.env.DIRECTOR_TEST_ACTIVITY = "true";
process.env.AI_MODEL = "openai/gpt-5.4-nano";
const user = {
  id: "qa_public_charity_water_fy2024",
  name: "Public examples",
  email: "",
  founder: false,
};
async function complete(id: string) {
  for (let i = 0; i < 90; i++) {
    const row = await getReview(user, id);
    if (row.status === "complete") return row;
    if (row.status === "failed" || Number(row.cost_usd) > 2)
      throw Error(
        "Review stopped: " + row.error_code + " at stage " + row.stage,
      );
    if (!(await processOne(id))) await delay(4000);
  }
  throw Error("Review has not completed within bounded attempt window.");
}
async function main() {
  const response = await fetch(source, { signal: AbortSignal.timeout(30000) });
  if (!response.ok) throw Error("Public PDF HTTP " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  const sha = createHash("sha256").update(bytes).digest("hex");
  if (
    sha !== "8b8f48a4714c78ef63680956e13a812b04d065e70dfb66376ac384f55df67371"
  )
    throw Error(
      "The published PDF changed. Review the new edition before generating examples.",
    );
  await query(
    "INSERT INTO director.users(id,name,email,account_class) VALUES($1,$2,'','test') ON CONFLICT(id) DO NOTHING",
    [user.id, user.name],
  );
  const document = await createReview(
    user,
    bytes,
    "charity-water-FY2024.pdf",
    true,
    false,
    source,
    true,
  );
  await complete(document.id);
  const frameworks: Framework[] = ["claims", "excellence", "report"];
  const outcomes = await Promise.allSettled(
    frameworks.map(async (framework) => {
      const { id } = await startFramework(user, document.id, framework);
      const row = await complete(id);
      const key = "public-example:" + sha + ":" + id;
      if (
        (await query("SELECT 1 FROM director.audit WHERE event_key=$1", [key]))
          .length
      )
        return;
      let usage: Usage | undefined;
      const paid = await generateAssessmentFollowUp(
        {
          tier: "advanced",
          framework,
          version: String(row.version),
          findings: row.findings,
          pages: row.pages as Page[],
        },
        (value) => {
          usage = value;
        },
      );
      const models = await recordedAssessmentModels(id);
      await query(
        "INSERT INTO director.audit(actor_id,action,resource_id,event_key,metadata) VALUES($1,'public-example-generated',$2,$3,$4) ON CONFLICT(event_key) DO NOTHING",
        [
          user.id,
          id,
          key,
          JSON.stringify({
            framework,
            source,
            sha,
            models,
            advancedModel: usage!.model,
            paid,
          }),
        ],
      );
      console.log("Completed public example", framework, id);
    }),
  );
  for (const outcome of outcomes)
    if (outcome.status === "rejected") throw outcome.reason;
}
try {
  await main();
} finally {
  await database().end();
}
