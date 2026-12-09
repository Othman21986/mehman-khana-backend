# Prisma engine download — 403 workaround (2026-12-09)

## Problem
`npx prisma generate` / `validate` fail in this workspace even though the
network is up. Prisma's own Node fetch to `binaries.prisma.sh` gets
`403 Forbidden`, while the same URL via `curl` returns 200. Earlier the
failure was `ECONNRESET`; on 2026-12-09 it changed to 403. The engines are
fine — only Prisma's downloader is blocked.

## Workaround that works (verified 2026-12-09)
Serve the real engine files from a local mirror and point Prisma at it:

```bash
COMMIT=605197351a3c8bdd595af2d2a9bc3025bca48ea2
M=/tmp/prisma-mirror/all_commits/$COMMIT/debian-openssl-3.0.x
mkdir -p "$M" && cd "$M"
for f in libquery_engine.so.node.gz schema-engine.gz \
         libquery_engine.so.node.gz.sha256 schema-engine.gz.sha256 \
         schema-engine.sha256 libquery_engine.so.node.sha256; do
  curl -sL -o "$f" \
    "https://binaries.prisma.sh/all_commits/$COMMIT/debian-openssl-3.0.x/$f"
done
cd /tmp/prisma-mirror && python3 -m http.server 8765 --bind 127.0.0.1 &
```

Then, with the server running:

```bash
export PRISMA_ENGINES_MIRROR=http://127.0.0.1:8765
npx prisma generate   # ✔ verified 2026-12-09 (Prisma Client v5.22.0)
npx prisma validate   # only error: DATABASE_URL not set (no .env yet)
npx tsc --noEmit      # ✔ clean after seed.ts Json fix (see below)
npm run db:seed:dry   # ✔ "Dry run OK", 44 items
npm run test:pricing  # ✔ all tests pass
```

Stop the server afterwards (`fuser -k 8765/tcp`). `/tmp` may be cleared on
reboot — re-run the download block above to rebuild the mirror. The same
`PRISMA_ENGINES_MIRROR` env is needed for `npm run build` (it runs
`prisma generate` first) until Prisma's direct download works again.

## Verified state (2026-12-09, ~18:53 PKT)
- `prisma generate` — OK, client in `node_modules/@prisma/client`.
- `prisma validate` — schema loads; single error is missing `DATABASE_URL`
  (only `.env.example` exists). Needs a Supabase (free tier) connection
  string before `prisma db push` / real `db:seed` can run.
- `tsc --noEmit` — clean. Fixed 4 errors in `prisma/seed.ts` (lines 29–36):
  `sizes` now cast `as unknown as Prisma.InputJsonValue`, and missing
  `extraTopping` now uses `Prisma.JsonNull` instead of JS `null`.
- Seed dry-run loads exactly 44 menu items, matching the corrected menu.

## Still open
- Create free Supabase + Vercel accounts and set `DATABASE_URL` (see
  `DEPLOY.md`) — then `prisma db push` + `npm run db:seed` can run for real.
- `next build` has not been run yet (needs the mirror env above).
