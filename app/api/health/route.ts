import { ok } from "@/utils/response";

export async function GET() {
  return ok({
    status: "ok",
    service: "NeuroNote AI",
    timestamp: new Date().toISOString()
  });
}
