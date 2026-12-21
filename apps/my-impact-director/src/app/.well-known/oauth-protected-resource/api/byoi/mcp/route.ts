import { protectedInfo } from "@/lib/bi/byoi-auth";
export function GET() {
  return Response.json(protectedInfo);
}
