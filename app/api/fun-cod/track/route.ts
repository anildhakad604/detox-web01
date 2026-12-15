import { NextResponse } from "next/server";
import { badKey, readJson, save } from "@/lib/server";

export async function POST(req: Request) {
  const denied = badKey(req);
  if (denied) return denied;

  const b = await readJson(req);
  await save("visits.jsonl", {
    path: String(b.path || ""),
    sessionId: String(b.sessionId || ""),
    referrer: String(b.referrer || ""),
    utm_source: String(b.utm_source || ""),
    utm_medium: String(b.utm_medium || ""),
    utm_campaign: String(b.utm_campaign || ""),
    fbclid: String(b.fbclid || ""),
  });
  return NextResponse.json({ ok: true });
}
