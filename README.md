# Mantoric

A quiet, text-only club for men. No pictures, no videos, no AI posts, no algorithm.

## Run it

1. `npm install`
2. Copy `.env.example` to `.env.local` and fill in the Clerk keys and `ADMIN_EMAILS`.
3. `npm run db:migrate` creates or updates the tables (in `local.db`, or in Turso when `TURSO_DATABASE_URL` is set).
4. `npm run dev`

Sign in with an address from `ADMIN_EMAILS` first. Admins skip the queue; everyone else waits at the door until an admin lets him in from `/admin`.

## Where things are

- `src/lib/rooms.ts`: the rooms
- `src/lib/shelf.ts`: wording for books, films and series, and how many ratings the club average needs
- `src/app/rules/page.tsx`: the house rules
- `src/lib/limits.ts`: text lengths and report reasons
- `src/actions/club.ts`: everything that writes, with its permission checks
- `src/lib/queries.ts`: everything that reads
- `src/db/schema.ts`: tables. After a change run `npm run db:generate`, then `npm run db:migrate`

## Deploying

A Vercel deployment needs a Turso database, because `local.db` does not survive there. Run `npm run db:migrate` against it before the first visit.
