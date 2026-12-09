# Mehman Khana by Othman — Shared Order Backend (Phase A)

One API + PostgreSQL database for all five parts of the system:
customer website, customer app, admin panel, POS, rider app.
An order placed anywhere appears everywhere, with one status flow.

**Stack:** Next.js 14 (App Router) + TypeScript + Prisma + PostgreSQL.
**Hosting:** Vercel free tier (API) + Supabase free tier (Postgres). See DEPLOY.md.

## Rules baked in

- **Status flow (same everywhere):**
  `Placed → Accepted → Preparing → Ready → PickedUp → OnTheWay → Delivered`,
  plus `Cancelled` (only from Placed/Accepted; cancelling restocks items).
- **Delivery fee:** Rs. 50 on delivery orders, Rs. 0 on pickup.
- **Minimum order:** Rs. 550 on the items total (before delivery fee).
  Below 550 → order rejected with HTTP 422.
- **Prices always come from the DB** — clients never set prices.
- **Payment status is separate:** `pending → paid`. Test mode: staff taps
  "Mark paid". Live gateways come later (merchant accounts needed).
- **Rider assign:** auto (first free online rider) + manual, manual is
  the fallback when no rider is free.

## Local dev

```bash
npm install
cp .env.example .env   # set DATABASE_URL + tokens
npx prisma db push     # create tables (needs a Postgres DB)
npm run db:seed        # load the 44-item menu
npm run dev            # http://localhost:3000
```

No live DB handy? `npm run db:seed:dry` prints the menu without a DB,
and `npm run test:pricing` tests the order math without a DB.

## API (all under `/api`)

| Method & path | Who | What |
|---|---|---|
| GET `/api/health` | anyone | service check |
| GET `/api/menu` | anyone | menu list (`?all=true` + staff token: incl. unavailable) |
| GET `/api/menu/[id]` | anyone | one item |
| PATCH `/api/menu/[id]` | admin | price / sizes / stock / availability |
| POST `/api/orders` | anyone | create order (min 550, fee 50) |
| GET `/api/orders` | staff, or `?phone=` | list (filter: status, branch, riderId, phone) |
| GET `/api/orders/[id]` | anyone | one order (DB id or `MK-` code) |
| PATCH `/api/orders/[id]/status` | staff | move status (validated transition) |
| POST `/api/orders/[id]/cancel` | staff / customer | cancel + restock |
| POST `/api/orders/[id]/assign` | admin/pos | manual `{riderId}` or auto `{auto:true}` |
| POST `/api/orders/[id]/mark-paid` | admin/pos | payment pending → paid (test mode) |
| GET `/api/riders` | staff | rider list (`?online=true`) |
| POST `/api/riders` | admin | add rider |
| PATCH `/api/riders/[id]` | staff | toggle online/offline |
| GET `/api/track?code=&phone=` | anyone | customer live tracking |

**Auth:** staff endpoints need `Authorization: Bearer <ADMIN_TOKEN|POS_TOKEN|RIDER_TOKEN>`
(see `.env.example`). Customer endpoints are public; tracking requires the
order's phone number.

## Menu note

`full-menu.md` lists **44 items**. Earlier builds quoted 48, but only 44
are in the source file — no items were invented. If 4 more real items
exist, add them to `src/lib/menu-data.ts` and re-run the seed.

## What is NOT in Phase A

Wiring the 5 artifacts to this API (Phase B), real payment gateways,
Play Store publishing, domain setup. Test orders in the artifacts are
dummy and do not migrate — go-live starts fresh.
