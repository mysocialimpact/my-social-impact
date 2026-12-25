import { recordChallengeEmailOpen } from "@/lib/challenge-outreach";

const image = Buffer.from(
  "R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7",
  "base64",
);

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ token: string }> },
) {
  const { token } = await params;
  await recordChallengeEmailOpen(token).catch(() => {});
  return new Response(new Uint8Array(image), {
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex, nofollow",
    },
  });
}

export function HEAD() {
  return new Response(null, {
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "private, no-store",
    },
  });
}
