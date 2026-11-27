import { env } from "cloudflare:workers";
import { service } from "../../../domain/service.js";
export const dynamic = "force-dynamic";
export async function GET(request) {
  return service(request, env);
}
export async function POST(request) {
  return service(request, env);
}
