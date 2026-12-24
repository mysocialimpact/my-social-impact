import { British } from "./british";
import type { Metadata } from "next";
import { festiveChallenge } from "@/lib/challenge-season";
import { groupOf } from "@/lib/challenge";
import { regions, type Region } from "@/lib/challenge-regions";
export type Props = { searchParams: Promise<{ group?: string }> };
export async function metadataFor(
  region: Region,
  { searchParams }: Props,
): Promise<Metadata> {
  const { path, name: title } = regions[region],
    festive = region === "uk" && festiveChallenge();
  const { group } = await searchParams;
  const base = "https://www.myimpactdirector.com" + path;
  const url = new URL(base);
  if (group && group === groupOf(group)) url.searchParams.set("group", group);
  const description =
    "Five minutes. Everyone wins. A free Social Impact Excellence Snapshot for B Corps, social enterprises, NGOs and charities across " +
    (region === "uk" ? "the UK." : "Africa.");
  const images = [
    {
      url:
        region === "africa"
          ? base + "/share"
          : base + (festive ? "-christmas.jpg" : ".jpg"),
      width: 1200,
      height: 630,
      type: region === "africa" ? "image/png" : "image/jpeg",
      alt:
        title +
        (festive
          ? ". An early Christmas gift inside. Father Christmas holds a wrapped present."
          : ". Five minutes. Everyone wins."),
    },
  ];
  const share = { title, description, images };
  return {
    title,
    description,
    alternates: { canonical: path },
    openGraph: {
      ...share,
      type: "website",
      url,
      siteName: "My Impact Director",
      locale: "en_GB",
    },
    twitter: { ...share, card: "summary_large_image" },
  };
}
export async function Campaign({
  region,
  searchParams,
}: Props & { region: Region }) {
  return (
    <British
      requested={(await searchParams).group}
      region={region}
      festive={region === "uk" && festiveChallenge()}
    />
  );
}
