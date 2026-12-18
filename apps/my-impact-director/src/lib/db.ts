import { releaseRehearsalReview } from "./release-rehearsal";
import { Pool, neonConfig } from "@neondatabase/serverless";
import WebSocket from "ws";
import { HttpsProxyAgent } from "https-proxy-agent";
import { attachDatabasePool } from "@vercel/functions";
import { Pool as LocalPool } from "pg";
interface Connection {
  query<T extends Record<string, unknown> = any>(
    sql: string,
    values?: unknown[],
  ): Promise<{ rows: T[]; rowCount: number | null }>;
}
export interface PoolClient extends Connection {
  release(): void;
}
interface DatabasePool extends Connection {
  connect(): Promise<PoolClient>;
  end(): Promise<void>;
}
let pool: DatabasePool | undefined;
const proxy = process.env.https_proxy || process.env.HTTPS_PROXY;
neonConfig.webSocketConstructor = proxy
  ? class extends WebSocket {
      constructor(address: string, protocols?: string | string[]) {
        super(address, protocols, { agent: new HttpsProxyAgent(proxy!) });
      }
    }
  : WebSocket;
export function database() {
  const url = releaseRehearsalReview()
    ? process.env.MID_RELEASE_DATABASE_URL
    : process.env.DATABASE_URL;
  if (!url) throw new Error("Database connection unavailable.");
  if (!pool) {
    const Driver = ["localhost", "127.0.0.1", "[::1]"].includes(
      new URL(url).hostname,
    )
      ? LocalPool
      : Pool;
    const connection = new Driver({
      connectionString: url,
      max: 4,
      connectionTimeoutMillis: 10000,
      idleTimeoutMillis: 10000,
      statement_timeout: 20000,
    });
    connection.on("error", () => {
      console.error("An idle database connection closed unexpectedly.");
    });
    attachDatabasePool(connection);
    pool = connection;
  }
  return pool;
}
export async function query<T = Record<string, unknown>>(
  sql: string,
  values: unknown[] = [],
) {
  return (await database().query(sql, values)).rows as T[];
}
export async function transaction<T>(fn: (client: PoolClient) => Promise<T>) {
  const c = await database().connect();
  try {
    await c.query("BEGIN");
    const v = await fn(c);
    await c.query("COMMIT");
    return v;
  } catch (e) {
    await c.query("ROLLBACK");
    throw e;
  } finally {
    c.release();
  }
}
