import { serverInfo } from "@/lib/bi/byoi-auth";
export function GET() {
  return Response.json(serverInfo);
}
