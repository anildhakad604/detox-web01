import { NextResponse } from "next/server";
import { PRICES, nm10, toQty } from "@/lib/pricing";
import { badKey, readJson, save } from "@/lib/server";

export async function POST(req: Request) {
  const denied = badKey(req);
  if (denied) return denied;

  const b = await readJson(req);
  const mobile = nm10(b.mobile);
  if (mobile.length !== 10) return NextResponse.json({ ok: false });

  const qty = toQty(b.qty);
  const amount = PRICES[qty];
  const event_id = "lead_" + mobile + "_" + Date.now();

  await save("leads.jsonl", {
    mobile,
    name: String(b.name || ""),
    address: String(b.address || ""),
    qty,
    amount,
    utm: b.utm || {},
    fbp: b.fbp || "",
    fbc: b.fbc || "",
  });

  return NextResponse.json({ ok: true, amount, event_id });
}
