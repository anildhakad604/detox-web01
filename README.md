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
- `app/api/fun-cod/route.ts`: receives COD orders and saves each one as a line in `data/orders.jsonl`
- `app/api/fun-cod/lead/route.ts`: saves abandoned-cart leads (`data/leads.jsonl`)
- `app/api/fun-cod/track/route.ts`: saves page visits (`data/visits.jsonl`)
- `lib/pricing.ts`: pack prices and labels (₹1470 / ₹2700 / ₹3900)

## Settings (`.env.local`)

- `NEXT_PUBLIC_SITE_KEY`: the key the API requires in the `x-site-key` header
- `NEXT_PUBLIC_FB_PIXEL_IDS`: Meta Pixel IDs, comma separated (empty = pixel off)

Saving to a file only works on a server with a writable disk (VPS or `next start`). On Vercel or other serverless hosts the orders are only written to the logs, so before you go live, connect `save()` in `lib/server.ts` to a database, Google Sheet or CRM.
