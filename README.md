# Rohtak Ayurveda landing page (Next.js)

A Next.js (App Router) copy of the single-page COD landing page. It has the same markup, CSS, images, order sheet, exit-intent popup and tracking events.

## Run

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production
```

## Files

- `app/globals.css`: the original CSS, unchanged
- `components/Landing.tsx`: the whole page plus the order sheet and exit-intent logic
- `app/api/fun-cod/route.ts`: receives COD orders and saves them to SQL Server `dbo.TblOrders`
- `lib/db.ts`: SQL Server connection + Order ID generation (`RRRCRM00920`, `RRRCRM00921`, …)
- `lib/pincode.ts`: fills City / District / State / Tehsil from the PIN code (India Post API)
- `app/api/fun-cod/lead/route.ts`: saves abandoned-cart leads (`data/leads.jsonl`)
- `app/api/fun-cod/track/route.ts`: saves page visits (`data/visits.jsonl`)
- `lib/pricing.ts`: pack prices and labels (₹1470 / ₹2700 / ₹3900)

## Settings (`.env.local`)

- `NEXT_PUBLIC_SITE_KEY`: the key the API requires in the `x-site-key` header
- `NEXT_PUBLIC_FB_PIXEL_IDS`: extra Meta Pixel IDs, comma separated. The desipowerhub.com dataset `3067255646983371` is always loaded (set in `app/layout.tsx`).
- `MSSQL_CONNECTION`: SQL Server connection string for the orders table (required)
- `ORDER_ID_PREFIX` (optional, default `RRRCRM`) and `ORDER_SOURCE` (optional, default = site domain)

Orders go to SQL Server, so they work on Vercel too. Leads and page visits are still only written to `data/*.jsonl` (or to the logs on Vercel).
