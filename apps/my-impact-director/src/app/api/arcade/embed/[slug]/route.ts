import { readFile } from "node:fs/promises";
import path from "node:path";

const games = [
  "afterglow-relay",
  "ripple-run",
  "afterglow",
  "sparkline",
  "fun-police",
];
export const dynamic = "force-static";
export const dynamicParams = false;
export const generateStaticParams = () => games.map((slug) => ({ slug }));

// Only iframe navigations use this view. The original entry and all its assets
// stay intact on disk and at their standalone URLs.
export async function GET(
  _: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  if (!games.includes(slug)) return new Response(null, { status: 404 });
  const filename = path.join(
    process.cwd(),
    "public",
    "games",
    slug,
    "index.html",
  );
  const original = await readFile(filename, "utf8");
  const html = original.replace(
    "<head>",
    '<head><script src="/arcade/standalone.js"></script>',
  );
  return new Response(html, {
    headers: {
      "Content-Type": "text/html; charset=utf-8",
      Vary: "Sec-Fetch-Dest",
    },
  });
}
