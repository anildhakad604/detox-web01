import { NextResponse } from "next/server";
import { PRICES, nm10, toQty } from "@/lib/pricing";
import { badKey, readJson, save } from "@/lib/server";

export async function POST(req: Request) {
  const denied = badKey(req);
  if (denied) return denied;

  const b = await readJson(req);
  const name = String(b.name || "").trim();
  const mobile = nm10(b.mobile);
  const address = String(b.address || "").trim();
  const qty = toQty(b.qty);

  if (name.length < 2) return NextResponse.json({ ok: false, error: "कृपया अपना पूरा नाम लिखें" });
  if (!/^[6-9][0-9]{9}$/.test(mobile)) return NextResponse.json({ ok: false, error: "सही 10 अंकों का मोबाइल नंबर लिखें" });
  if (!/[0-9]{6}$/.test(address) || address.length < 10) return NextResponse.json({ ok: false, error: "कृपया पूरा पता लिखें" });

  const amount = PRICES[qty];
  const order_code = "PH" + String(Date.now()).slice(-8);
  const event_id = "purchase_" + order_code;

  await save("orders.jsonl", {
    order_code,
    name,
    mobile,
    address,
    qty,
    amount,
    utm: b.utm || {},
    fbp: b.fbp || "",
    fbc: b.fbc || "",
  });

  return NextResponse.json({ ok: true, order_code, amount, qty, event_id });
}
