export const PRICES: Record<number, number> = { 1: 1470, 2: 2700, 3: 3900 };
export const LABELS: Record<number, string> = { 1: "1 सेट", 2: "2 सेट", 3: "3 महीने का कोर्स" };

/**
 * Cleans a mobile number: digits only, no leading 0, and a +91 / 0091 / +91 0 prefix removed
 * once the rest is a full 10-digit number. It never cuts digits off: a number of the wrong
 * length stays wrong, so validation rejects it instead of saving a different number.
 */
export function nm10(value: unknown): string {
  let v = String(value || "").replace(/[^0-9]/g, "").replace(/^0+/, "");
  if (v.length > 10 && v.startsWith("91")) {
    const rest = v.slice(2).replace(/^0+/, "");
    if (rest.length === 10) v = rest;
  }
  return v;
}

/** What the mobile field shows while the customer types: cleaned, at most 13 digits. */
export function typingMobile(value: unknown): string {
  return nm10(value).slice(0, 13);
}

export function toQty(value: unknown): number {
  const n = Number(value);
  return n === 2 || n === 3 ? n : 1;
}

/** Splits the "<address>, <pincode>" string the page sends. Returns null if there is no 6-digit PIN at the end. */
export function splitAddress(full: unknown): { address: string; pincode: string } | null {
  const m = String(full || "").trim().match(/^([\s\S]*?)[,\s]*([0-9]{6})$/);
  return m ? { address: m[1].trim(), pincode: m[2] } : null;
}
