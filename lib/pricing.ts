export const PRICES: Record<number, number> = { 1: 1470, 2: 2700, 3: 3900 };
export const LABELS: Record<number, string> = { 1: "1 सेट", 2: "2 सेट", 3: "3 महीने का कोर्स" };

/** Same normalisation as the original page: digits only, no leading 0, strip a 91 prefix, keep 10 digits. */
export function nm10(value: unknown): string {
  let v = String(value || "").replace(/[^0-9]/g, "").replace(/^0+/, "");
  if (v.length >= 12 && v.slice(0, 2) === "91") v = v.slice(2);
  return v.slice(0, 10);
}

export function toQty(value: unknown): number {
  const n = Number(value);
  return n === 2 || n === 3 ? n : 1;
}
