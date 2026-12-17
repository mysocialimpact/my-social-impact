import { notFound, redirect } from "next/navigation";
import { requireClient } from "@/sie/lib/auth";
import { PILLARS } from "@/sie/lib/questions";
import { overview, bank, loadWork, interview } from "@/sie/lite/store";
import { Lite } from "@/sie/lite/Lite";
export const metadata = { title: "Diagnostic Lite · Social Impact Excellence" };
export default async function Page({
  params,
  searchParams,
}: {
  params: Promise<{ pillar: string }>;
  searchParams: Promise<{ view?: string; id?: string }>;
}) {
  const p = (await params).pillar;
  const pillar = PILLARS.find((x) => x.key === p);
  if (!pillar) notFound();
  const u = await requireClient("/excellence/lite/" + p);
  const scope = { org: u.organisation_id, user: u.id, pillar: pillar.key };
  const [work, questions, access, { view, id }] = await Promise.all([
    loadWork(scope),
    bank(scope),
    overview(scope.org, scope.user),
    searchParams,
  ]);
  if (id && !access.history.some((x) => x.id === id && x.pillar === p))
    redirect("/reviews#diagnostic");
  const record = id ? await interview(scope, id) : null;
  return (
    <Lite
      scope={scope}
      account={u.organisation_name || ""}
      questions={questions}
      work={work}
      access={access}
      initial={record}
      view={view}
    />
  );
}
