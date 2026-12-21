import type { NextConfig } from "next";
import registry from "./src/lib/arcade-releases.json";

const gameOrigins = new Set<string>();
const owners = new Map<string, string>();
for (const game of registry as {
  slot: string;
  sha256: string;
  url: string;
}[]) {
  if (
    /^\/games\/(?:ripple-run|sparkline|afterglow|afterglow-relay|fun-police|fun-police-v1)\/index\.html(?:\?embed=1)?$/.test(
      game.url,
    )
  )
    continue;
  const url = new URL(game.url);
  if (
    !/^[ABCDE]$/.test(game.slot) ||
    !/^[a-f0-9]{64}$/.test(game.sha256) ||
    url.protocol !== "https:" ||
    url.username ||
    url.password ||
    url.search ||
    url.hash ||
    ["myimpactdirector.com", "www.myimpactdirector.com"].includes(url.hostname)
  ) {
    throw new Error("Invalid arcade release");
  }
  if (owners.has(url.origin) && owners.get(url.origin) !== game.slot)
    throw new Error("Games require separate origins");
  owners.set(url.origin, game.slot);
  gameOrigins.add(url.origin);
}
const arcadeSources = [...gameOrigins].map((origin) => " " + origin).join("");
const config: NextConfig = {
  // Embed the compilation time in the client bundle so an older tab identifies its own build.
  env: {
    MID_BUILD_TIME: new Date().toISOString(),
    MID_BUILD_LABEL: process.env.MID_BUILD_NUMBER
      ? `Build ${process.env.MID_BUILD_NUMBER}`
      : process.env.VERCEL_ENV === "preview"
        ? "Preview build"
        : "Local build",
  },
  poweredByHeader: false,
  serverExternalPackages: [
    "@sparticuz/chromium",
    "puppeteer-core",
    "pg",
    "unpdf",
    "@napi-rs/canvas",
    "pdfjs-dist",
  ],
  outputFileTracingIncludes: {
    "/api/uploads/link": ["./node_modules/@sparticuz/chromium/bin/**/*"],
    "/*": ["./node_modules/pdfjs-dist/standard_fonts/**/*"],
    "/founder/assessment-lab/**": ["./artifacts/assessment-configuration.json"],
    "/api/internal/assessment-configuration": [
      "./artifacts/assessment-configuration.json",
    ],
  },
  async rewrites() {
    return {
      beforeFiles: [
        {
          source:
            "/games/:slug(ripple-run|sparkline|afterglow|afterglow-relay|fun-police)/index.html",
          has: [{ type: "header", key: "sec-fetch-dest", value: "iframe" }],
          destination: "/api/arcade/embed/:slug",
        },
      ],
      afterFiles: [],
      fallback: [],
    };
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=()",
          },
          {
            key: "Content-Security-Policy",
            value: `default-src 'self'; script-src 'self' 'unsafe-inline' https://js.stripe.com; frame-src 'self' https://js.stripe.com https://hooks.stripe.com https://checkout.stripe.com https://m.stripe.network${arcadeSources}; style-src 'self' 'unsafe-inline'; img-src 'self' data: https://*.stripe.com; font-src 'self'; connect-src 'self' https://api.stripe.com https://*.stripe.com https://m.stripe.network; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'`,
          },
        ],
      },
      {
        source: "/excellence/lite/:pillar",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=()",
          },
        ],
      },
      {
        source: "/bespoke-solutions",
        headers: [
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(self), geolocation=()",
          },
        ],
      },
      {
        source:
          "/games/:slug(ripple-run|sparkline|afterglow|afterglow-relay|fun-police|fun-police-v1)/:file*",
        headers: [
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          {
            key: "Content-Security-Policy",
            value:
              "default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; frame-ancestors 'self'; connect-src 'none'; base-uri 'none'; form-action 'none'",
          },
          { key: "Vary", value: "Sec-Fetch-Dest" },
        ],
      },
      {
        source: "/games/afterglow-relay/relay.ttf",
        headers: [{ key: "Access-Control-Allow-Origin", value: "*" }],
      },
    ];
  },
};
export default config;
