import { createHash, randomBytes } from "node:crypto";
import { query, transaction, type PoolClient } from "../db";
import { AppError } from "../security";
import { hash, audit } from "./store";
import { FOUNDER_OWNER } from "../founder-policy";

export const origin = "https://www.myimpactdirector.com",
  resource = origin + "/api/byoi/mcp",
  client = "https://chatgpt.com/oauth/client.json",
  redirect = "https://chatgpt.com/connector_platform_oauth_redirect",
  scopes = ["bi.read", "bi.write"];
export const protectedInfo = {
  resource,
  authorization_servers: [origin],
  scopes_supported: scopes,
  bearer_methods_supported: ["header"],
};
export const serverInfo = {
  issuer: origin,
  authorization_endpoint: origin + "/founder/intelligence/connect",
  token_endpoint: origin + "/api/byoi/token",
  response_types_supported: ["code"],
  grant_types_supported: ["authorization_code", "refresh_token"],
  token_endpoint_auth_methods_supported: ["none"],
  code_challenge_methods_supported: ["S256"],
  authorization_response_iss_parameter_supported: true,
  client_id_metadata_document_supported: true,
  scopes_supported: scopes,
};
const opaque = () => randomBytes(32).toString("base64url");
const denied = (): never => {
  throw new AppError(401, "Connect ChatGPT from the founder dashboard.");
};
export function authorization(p: URLSearchParams) {
  const requested = (p.get("scope") || "bi.read").split(" ");
  if (
    p.get("client_id") !== client ||
    p.get("redirect_uri") !== redirect ||
    p.get("resource") !== resource ||
    p.get("response_type") !== "code" ||
    p.get("code_challenge_method") !== "S256" ||
    !/^[-_a-zA-Z0-9]{43}$/.test(p.get("code_challenge") || "") ||
    !p.get("state") ||
    !requested.includes(scopes[0]) ||
    requested.some((x) => !scopes.includes(x))
  )
    throw new AppError(400, "Start a new connection from ChatGPT.");
  return requested.includes(scopes[1]);
}
export async function consent(params: URLSearchParams, write: boolean) {
  const canWrite = authorization(params);
  if (write && !canWrite) denied();
  const code = opaque();
  await transaction(async (c) => {
    await c.query("select pg_advisory_xact_lock(170061328)");
    await c.query(
      "delete from director.bi_byoi where code is not null or expires<=now()",
    );
    await c.query(
      "insert into director.bi_byoi(code,challenge,writable) values($1,$2,$3)",
      [hash(code), params.get("code_challenge"), write],
    );
    await audit(
      c,
      FOUNDER_OWNER,
      write ? "BYOI consent read and write" : "BYOI consent read",
    );
  });
  return (
    redirect +
    "?" +
    new URLSearchParams({ code, state: params.get("state")!, iss: origin })
  );
}
export async function status() {
  if (!(await query("select to_regclass('director.bi_byoi') as t"))[0].t)
    return {};
  return (
    (
      await query(
        "select writable, read_at, write_at, expires from director.bi_byoi where access_hash is not null and expires>now()",
      )
    )[0] || {}
  );
}
export async function revoke() {
  await transaction(async (c) => {
    await c.query("select pg_advisory_xact_lock(170061328)");
    await c.query("delete from director.bi_byoi");
    await audit(c, FOUNDER_OWNER, "BYOI revoked");
  });
}
export async function exchange(p: URLSearchParams) {
  const refresh = p.get("grant_type") === "refresh_token";
  const verifier = p.get("code_verifier") || "";
  if (
    p.get("client_id") !== client ||
    p.get("resource") !== resource ||
    (!refresh &&
      (p.get("grant_type") !== "authorization_code" ||
        p.get("redirect_uri") !== redirect ||
        !/^[-._~\w]{43,128}$/.test(verifier)))
  )
    return denied();
  const access_token = opaque(),
    refresh_token = opaque();
  const writable = await transaction(async (c) => {
    await c.query("select pg_advisory_xact_lock(170061328)");
    const {
      rows: [g],
    } = await c.query(
      "select * from director.bi_byoi where " +
        (refresh ? "refresh_hash" : "code") +
        "=$1 and expires>now() for update",
      [hash(p.get(refresh ? "refresh_token" : "code") || "")],
    );
    if (
      !g ||
      (!refresh &&
        createHash("sha256").update(verifier).digest("base64url") !==
          g.challenge)
    )
      return denied();
    if (!refresh)
      await c.query("delete from director.bi_byoi where id<>$1", [g.id]);
    await c.query(
      "update director.bi_byoi set code=null,challenge=null,access_hash=$1,refresh_hash=$2,access_until=now()+interval '30 minutes',expires=now()+interval '90 days' where id=$3",
      [hash(access_token), hash(refresh_token), g.id],
    );
    return g.writable;
  });
  return {
    access_token,
    refresh_token,
    token_type: "Bearer",
    expires_in: 1800,
    scope: writable ? scopes.join(" ") : scopes[0],
  };
}
export async function grant(req: Request) {
  const m = /^Bearer ([-_a-zA-Z0-9]{43})$/.exec(
    req.headers.get("authorization") || "",
  );
  if (!m) return denied();
  const digest = hash(m[1]);
  const [g] = await query(
    "select id,writable from director.bi_byoi where access_hash=$1 and access_until>now() and expires>now()",
    [digest],
  ).catch(() => []);
  if (!g) return denied();
  return { id: g.id as string, writable: g.writable as boolean, digest };
}
export type Grant = Awaited<ReturnType<typeof grant>>;
export async function checked(c: PoolClient, g: Grant, write: boolean) {
  const { rowCount } = await c.query(
    "update director.bi_byoi set read_at=now()" +
      (write ? ",write_at=now()" : "") +
      " where access_hash=$1 and access_until>now() and expires>now() and ($2=false or writable)",
    [g.digest, write],
  );
  if (!rowCount) denied();
}
