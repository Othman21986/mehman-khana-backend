# Deploy — free tier (Vercel + Supabase)

No credentials are stored in this repo. You create two free accounts and
paste values into Vercel's dashboard. Nothing here asks for passwords.

## 1. Supabase — free Postgres (about 5 minutes)

1. Go to https://supabase.com and sign up (free plan).
2. **New project** → name it `mehman-khana` → set a strong **database
   password** (save it somewhere safe) → pick the nearest region →
   Create.
3. Wait for the project to finish provisioning.
4. Left menu → **Settings → Database** → **Connection string → URI**.
   Copy it. It looks like:
   `postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres`
5. That is your `DATABASE_URL`. Add `?sslmode=require` at the end if it
   is not already there.

Free-tier notes: the free plan includes 500 MB database. A free project
**pauses after 7 days of inactivity** — wake it from the Supabase
dashboard (one click). If you prefer Neon instead, the same steps apply
at https://neon.tech (free tier, `DATABASE_URL` from its dashboard).

## 2. Put the code in Git (Vercel deploys from Git)

```bash
cd backend
git init
git add .
git commit -m "Mehman Khana shared order backend (Phase A)"
# create an empty repo on GitHub, then:
git remote add origin https://github.com/<you>/mehman-khana-backend.git
git push -u origin main
```

(If the code already lives in a repo, skip this — just point Vercel at it.)

## 3. Vercel — free hosting (about 5 minutes)

1. Go to https://vercel.com and sign up (free Hobby plan).
2. **Add New → Project → Import** the Git repo above.
3. Vercel detects Next.js automatically. Leave build settings as they
   are (`vercel.json` already sets the build command).
4. **Environment Variables** — add these four (Production):
   - `DATABASE_URL` → the Supabase URI from step 1
   - `ADMIN_TOKEN` → generate: `openssl rand -hex 32`
   - `POS_TOKEN` → generate: `openssl rand -hex 32`
   - `RIDER_TOKEN` → generate: `openssl rand -hex 32`
   Keep the three tokens secret — the website, app, admin, POS and rider
   apps will send them as `Authorization: Bearer <token>`.
5. **Deploy.** You get a URL like `https://mehman-khana-backend.vercel.app`.
   Check `https://<your-url>/api/health` — it should return `{"ok":true,...}`.

## 4. Create tables + load the menu (once, from your own computer)

```bash
cd backend
# point at the SAME Supabase database (copy DATABASE_URL from step 1)
export DATABASE_URL="postgresql://postgres:YOUR_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres?sslmode=require"
npx prisma db push
npm run db:seed
```

Then verify the menu loads:
```bash
curl https://<your-url>/api/menu
```
You should see 44 items.

## 5. Give the apps their keys

Each of the 5 apps needs two values (Phase B wiring will use them):

- `NEXT_PUBLIC_API_URL` = `https://<your-url>` (the Vercel URL)
- The matching token: admin panel → `ADMIN_TOKEN`, POS → `POS_TOKEN`,
  rider app → `RIDER_TOKEN` (customer website/app need no token).

## Checklist before go-live

- [ ] Supabase project created, `DATABASE_URL` works
- [ ] Vercel deployed, `/api/health` returns ok
- [ ] `npx prisma db push` + `npm run db:seed` done (44 items)
- [ ] `curl <url>/api/menu` shows the menu
- [ ] Test order created via API, visible in `/api/orders` (staff token)
- [ ] Tokens stored safely (not in chat, not in the repo)
- [ ] Real stock quantities set in admin (if tracked stock is wanted)
- [ ] Merchant accounts for JazzCash/Easypaisa/card (live payments — later)
