import { NextResponse } from "next/server";
import { PRICES, nm10, toQty } from "@/lib/pricing";
import { badKey, readJson } from "@/lib/server";
import { insertOrder } from "@/lib/db";
import { lookupPincode } from "@/lib/pincode";

export const runtime = "nodejs";

const PRODUCT_NAME = "Anti Addiction Dose 1 + Dose 2";
const PACK_TEXT: Record<number, string> = { 1: "1 Set (1 month)", 2: "2 Set (2 months)", 3: "3 Months Course" };

export async function POST(req: Request) {
  const denied = badKey(req);
  if (denied) return denied;

  const b = await readJson(req);
  const name = String(b.name || "").trim();
  const mobile = nm10(b.mobile);
  const fullAddress = String(b.address || "").trim(); // page sends "<address>, <pincode>"
  const qty = toQty(b.qty);

  if (name.length < 2) return NextResponse.json({ ok: false, error: "कृपया अपना पूरा नाम लिखें" });
  if (!/^[6-9][0-9]{9}$/.test(mobile)) return NextResponse.json({ ok: false, error: "सही 10 अंकों का मोबाइल नंबर लिखें" });
  const m = fullAddress.match(/^([\s\S]*?)[,\s]*([0-9]{6})$/);
  if (!m || m[1].trim().length < 8) return NextResponse.json({ ok: false, error: "कृपया पूरा पता लिखें" });
  const address = m[1].trim();
  const pincode = m[2];

  const amount = PRICES[qty];
  const host = (req.headers.get("x-forwarded-host") || req.headers.get("host") || "").replace(/^www\./, "");
  const source = process.env.ORDER_SOURCE || host || "website";
  const place = await lookupPincode(pincode);

  try {
    const { orderId } = await insertOrder({
      name,
      mobile,
      address,
      pincode,
      ...place,
      source,
      productName: PRODUCT_NAME,
      quantity: qty,
      price: amount,
      remark: `Website order - ${PACK_TEXT[qty]} - COD Rs ${amount}`,
    });
    return NextResponse.json({ ok: true, order_code: orderId, amount, qty, event_id: "purchase_" + orderId });
  } catch (e) {
    // Keep the full order in the server logs so it can be entered by hand if the DB was unreachable.
    console.error("ORDER_SAVE_FAILED", (e as Error).message, JSON.stringify({ name, mobile, address, pincode, qty, amount, source, utm: b.utm }));
    return NextResponse.json({
      ok: false,
      error: "ऑर्डर सेव नहीं हो पाया। कृपया दोबारा कोशिश करें या कॉल करें: +91 8699286724",
    });
  }
}
