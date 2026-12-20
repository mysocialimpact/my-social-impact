import { requireFounderPage } from "@/lib/founder-page";
import Board from "./board";
import "./style.css";
export const metadata = { title: "Business Intelligence · My Impact Director" };
export default async function Page() {
  await requireFounderPage("/founder/intelligence");
  return <Board />;
}
