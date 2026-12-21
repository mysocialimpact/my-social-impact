// Adapted from SORP2026's public-fetch safeguards; no cookies or credentials forwarded.
import { MAX_FILE, MAX_FILE_LABEL } from "./file-limits";
import { AppError } from "./security";
import { request } from "node:https";
import { lookup } from "node:dns/promises";
import ipaddr from "ipaddr.js";
import robotsParser from "robots-parser";
export const AGENT =
  "MyImpactDirector/1.0 (+https://www.myimpactdirector.com/privacy)";
export function publicUrl(input: string) {
  const u = new URL(input);
  if (
    u.protocol !== "https:" ||
    u.username ||
    u.password ||
    (u.port && u.port !== "443") ||
    u.hostname.endsWith(".local") ||
    u.hostname === "localhost"
  )
    throw new AppError(
      400,
      "Only public HTTPS documents can be retrieved.",
      "SOURCE_URL_INVALID",
    );
  return u;
}
export function assertPublicAddress(ip: string) {
  if (!ipaddr.isValid(ip) || ipaddr.process(ip).range() !== "unicast")
    throw new AppError(
      400,
      "Private or reserved source addresses are blocked.",
      "SOURCE_URL_INVALID",
    );
}
export async function publicFetch(
  input: string,
  maxBytes = MAX_FILE,
  redirects = 0,
  robots: boolean | Map<string, Promise<string>> = true,
  signal: AbortSignal = AbortSignal.timeout(90000),
): Promise<{ url: string; bytes: Buffer; type: string; status: number }> {
  signal?.throwIfAborted();
  const url = publicUrl(input);
  if (robots)
    await checkRobots(url.href, signal, robots === true ? undefined : robots);
  const addresses = await lookup(url.hostname.replace(/^\[|\]$/g, ""), {
    all: true,
  });
  if (!addresses.length) throw new Error("Website unavailable.");
  addresses.forEach((a) => assertPublicAddress(a.address));
  const address = addresses[0];
  const result = await new Promise<{
    status: number;
    bytes: Buffer;
    type: string;
    location?: string;
  }>((resolve, reject) => {
    const req = request(
      url,
      {
        headers: {
          "User-Agent": AGENT,
          Accept: "application/pdf,text/html,text/plain",
          "Accept-Encoding": "identity",
        },
        lookup: (_h, options, cb) =>
          options.all
            ? cb(null, [address])
            : cb(null, address.address, address.family),
        timeout: 12000,
        signal,
      },
      (res) => {
        const chunks: Buffer[] = [];
        let size = 0;
        res.on("data", (c: Buffer) => {
          size += c.length;
          if (size > maxBytes) {
            res.destroy(
              new AppError(
                422,
                `The source document exceeds our ${MAX_FILE_LABEL} limit. Please upload a smaller PDF.`,
                "SOURCE_FILE_LIMIT",
              ),
            );
            return;
          }
          chunks.push(c);
        });
        res.on("error", reject);
        res.on("end", () =>
          resolve({
            status: res.statusCode || 0,
            bytes: Buffer.concat(chunks),
            type: String(res.headers["content-type"] || ""),
            location: res.headers.location,
          }),
        );
      },
    );
    const timer = setTimeout(
      () => req.destroy(new Error("Website timed out.")),
      18000,
    );
    req.on("close", () => clearTimeout(timer));
    req.on("error", reject);
    req.on("timeout", () => req.destroy(new Error("Website timed out.")));
    req.end();
  });
  if (result.status >= 300 && result.status < 400 && result.location) {
    if (redirects >= 3)
      throw new AppError(
        422,
        "The report link redirects too many times. Please upload the PDF instead.",
        "SOURCE_REDIRECT_LIMIT",
      );
    return publicFetch(
      new URL(result.location, url).href,
      maxBytes,
      redirects + 1,
      robots,
      signal,
    );
  }
  return { ...result, url: url.href };
}
// Retrieval failures are separate from assessment failures. Retry temporary
// connection/host errors once; never bypass a site's access controls.
export async function fetchReportPdf(input: string, maxBytes = MAX_FILE) {
  const signal = AbortSignal.timeout(90000);
  for (let attempt = 0; ; attempt++) {
    try {
      const result = await publicFetch(input, maxBytes, 0, true, signal);
      if ([408, 500, 502, 503, 504].includes(result.status))
        throw new Error("Temporary source error");
      if (result.status !== 200)
        throw new AppError(
          422,
          "This source is not currently allowing the report to be downloaded. Please download it yourself and upload the PDF here.",
          "SOURCE_UNAVAILABLE",
        );
      if (!result.bytes.subarray(0, 5).equals(Buffer.from("%PDF-")))
        throw new AppError(
          422,
          "The source returned a web page instead of a PDF. Please upload the report file directly.",
          "SOURCE_NOT_PDF",
        );
      return result;
    } catch (error) {
      if (error instanceof AppError) throw error;
      if (attempt >= 1 || signal.aborted)
        throw new AppError(
          422,
          "The report’s website could not be reached after retrying. Please upload the PDF directly; your assessment can still continue.",
          "SOURCE_NETWORK_FAILED",
        );
      await new Promise((resolve) => setTimeout(resolve, 750));
    }
  }
}
async function fetchRobots(u: URL, signal?: AbortSignal) {
  const r = await publicFetch(
    new URL("/robots.txt", u).href,
    300000,
    0,
    false,
    signal,
  );
  if (r.status === 404 || r.status === 410) return "";
  if (
    r.status !== 200 ||
    /captcha|cf-chl-|access denied/i.test(r.bytes.toString())
  )
    throw new AppError(
      422,
      "The source website restricts automated retrieval. Please download the PDF yourself and upload it here.",
      "SOURCE_ACCESS_RESTRICTED",
    );
  return r.bytes.toString();
}

export async function checkRobots(
  input: string,
  signal?: AbortSignal,
  policies?: Map<string, Promise<string>>,
) {
  // Cache the file for one import, never the permission for a particular path.
  const u = publicUrl(input);
  const rules = policies?.get(u.origin) ?? fetchRobots(u, signal);
  policies?.set(u.origin, rules);
  const policy = await rules;
  if (
    robotsParser(new URL("/robots.txt", u).href, policy).isAllowed(
      input,
      AGENT,
    ) === false
  )
    throw new AppError(
      422,
      "The source website does not permit automated retrieval. Please download the PDF yourself and upload it here.",
      "SOURCE_ACCESS_RESTRICTED",
    );
}
