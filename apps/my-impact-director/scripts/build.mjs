import { writeAssessmentConfiguration } from "./assessment-configuration.mjs";
import { spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import pg from "pg";

async function productionBuildNumber() {
  const { DATABASE_URL: connectionString, VERCEL_DEPLOYMENT_ID: deployment } =
    process.env;
  if (!connectionString || !deployment?.match(/^dpl_[A-Za-z0-9]+$/))
    throw new Error(
      "Production builds require a database and a Vercel deployment ID.",
    );

  const client = new pg.Client({
    connectionString,
    connectionTimeoutMillis: 10000,
    statement_timeout: 15000,
  });
  try {
    await client.connect();
    const {
      rows: [build],
    } = await client.query(
      "SELECT director.allocate_production_build_number($1) AS number",
      [deployment],
    );
    return String(build.number);
  } finally {
    await client.end();
  }
}

const assessmentTests = spawnSync(
  process.execPath,
  [
    "--import",
    "tsx",
    "--test",
    "tests/snapshot-ocr-release.test.ts",
    "tests/ultimate-stream.test.ts",
    "tests/methodology-governance.test.ts",
    "tests/design-visual-first.test.ts",
    "tests/design-calibration-parity.test.ts",
  ],
  { stdio: "inherit" },
);
if (assessmentTests.error) throw assessmentTests.error;
if (assessmentTests.status !== 0) process.exit(assessmentTests.status ?? 1);

if (process.env.VERCEL_ENV === "production") {
  try {
    process.env.MID_BUILD_NUMBER = await productionBuildNumber();
    console.log(`Assigned production build ${process.env.MID_BUILD_NUMBER}`);
  } catch (error) {
    console.error(
      "Could not assign a production build number.",
      error.code ?? error.message,
    );
    process.exit(1);
  }
}

await writeAssessmentConfiguration();

const next = fileURLToPath(
  new URL("../node_modules/next/dist/bin/next", import.meta.url),
);
const { error, status, signal } = spawnSync(
  process.execPath,
  [next, "build", ...process.argv.slice(2)],
  { stdio: "inherit" },
);
if (error) throw error;
if (signal) process.kill(process.pid, signal);
process.exitCode = status ?? 1;
