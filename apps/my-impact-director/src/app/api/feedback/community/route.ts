import { query } from "@/lib/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    // One current rating per verified customer. Comments and account details stay private.
    const [score] = await query<{ average: number; count: number }>(`
      SELECT round(avg(rating), 1)::float8 AS average, count(*)::int AS count
      FROM (
        SELECT DISTINCT ON (coalesce(u.canonical_owner_id, u.id)) f.rating
        FROM director.feedback f
        JOIN director.users u ON u.id = f.owner_id
        WHERE NOT f.usefulness AND f.signed_in AND f.rating IS NOT NULL AND u.email_verified_at IS NOT NULL
          AND u.account_class = 'customer' AND u.retired_at IS NULL AND NOT u.is_anonymous
          AND lower(u.email) !~ '(@(.*[.])?(example[.](com|net|org|invalid)|invalid|test|localhost)$|^marcus[+]mid-(qa|reset)-)'
        ORDER BY coalesce(u.canonical_owner_id, u.id), f.created_at DESC, f.id DESC
      ) ratings HAVING count(*) >= 5`);
    return Response.json(
      { score: score ?? null },
      { headers: { "Cache-Control": "public, s-maxage=300" } },
    );
  } catch {
    return Response.json(
      { score: null },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
