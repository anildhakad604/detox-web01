export type Place = { city: string | null; tehsil: string | null; district: string | null; state: string | null };

const EMPTY: Place = { city: null, tehsil: null, district: null, state: null };
const clean = (v: unknown) => {
  const s = String(v ?? "").trim();
  return s && s.toUpperCase() !== "NA" ? s : null;
};

/** Looks up district / state for an Indian PIN code (India Post API). Never throws; returns nulls on failure. */
export async function lookupPincode(pin: string): Promise<Place> {
  try {
    const r = await fetch(`https://api.postalpincode.in/pincode/${encodeURIComponent(pin)}`, {
      signal: AbortSignal.timeout(4000),
      cache: "no-store",
    });
    const j = await r.json();
    const po = Array.isArray(j) && j[0]?.Status === "Success" ? j[0].PostOffice?.[0] : null;
    if (!po) return EMPTY;
    const district = clean(po.District);
    const state = clean(po.State);
    return {
      city: district,
      tehsil: clean(po.Block),
      district: district ? district.toUpperCase() : null,
      state: state ? state.toUpperCase() : null,
    };
  } catch {
    return EMPTY;
  }
}
