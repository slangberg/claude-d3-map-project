# 1. Database: SQLite → Aurora Postgres

Move the app from the local SQLite file to Aurora PostgreSQL Serverless v2 (decision D2).

## Infrastructure: ✅ done

`infra/lib/constructs/database.ts`: Aurora PostgreSQL 16.13, 0–2 ACU in dev and 0–4 in prod, isolated subnets, encrypted, a generated secret, and the Data API enabled. The app Lambda gets only `DB_SECRET_ARN`. On cold start, `infra/runtime/start.cjs` reads the secret from Secrets Manager and builds `DATABASE_URL` with `sslmode=require&connection_limit=1`.

## App tasks

### Prisma
- [ ] `schema.prisma`: `provider = "postgresql"` (the `binaryTargets` for Lambda are already added)
- [ ] Re-baseline the migrations. SQLite migrations don't work on Postgres, and `migration_lock.toml` pins the provider:
  - [ ] Start a local Postgres (`docker run -p 5432:5432 -e POSTGRES_PASSWORD=dev postgres:16`, or Postgres.app)
  - [ ] Delete `prisma/migrations/`, then run `npx prisma migrate dev --name init`
  - [ ] Commit the new migrations folder
- [ ] Add indexes: `Pin @@index([mapId, order])`, and later `Map @@index([userId])` (plan 03)
- [ ] Add `.env.example` with `DATABASE_URL=postgresql://postgres:dev@localhost:5432/mapapp`, and add `!.env.example` to `.gitignore`

### Applying migrations to Aurora
- [ ] `npm run migrate:dev` (`infra/scripts/migrate.ts`) applies `prisma/migrations/*/migration.sql` through the Data API, and records them in `_app_migrations`
- [ ] Workflow from then on: make the schema change, run `prisma migrate dev` locally, commit, deploy, then `npm run migrate:<stage>`

### Connection behavior on Lambda
- [ ] `connection_limit=1` per Lambda instance is set. Lambda's maximum concurrency × 1 must stay under Aurora's `max_connections` (~100+ at 0.5 ACU). Add RDS Proxy later only if concurrency grows
- [ ] Handle the cold resume: the first query after a pause takes ~15 s. Show a loading state; the Lambda timeout is 30 s

### Optional: upgrade Prisma
Prisma is pinned to v5 for Node 20.12. This machine runs Node 24 and Lambda runs Node 22, so the reason for the pin is gone.
- [ ] Upgrade before more code depends on v5, or after launch. Either way, update the Node note in `README.md`, `spec.md` and `.ai/CLAUDE.md`

## Done when
- [ ] The app runs locally against Postgres
- [ ] `npm run migrate:dev` applies cleanly to a freshly deployed `MapApp-dev`
- [ ] The deployed dev app creates and reads maps
