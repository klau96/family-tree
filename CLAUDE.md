# Family Tree Website: Project Context

## Purpose
A small, editable family tree website with an interactive tree visualizer (100–200 people max).
This is also a **learning project**: the developer is a recent CS graduate building
industry-standard full-stack skills, with emphasis on **writing SQL by hand** and understanding
system design trade-offs.

## How to work with me
- **Explain the "why"** behind each design decision and non-obvious line, briefly. Point out trade-offs and alternatives.
- **Don't write all the SQL for me.** For new queries, describe the approach (tables, joins, CTE shape) and let me attempt it first. Review my SQL critically: correctness, edge cases, index usage, injection safety.
- Make small, reviewable changes. Explain what each one does before or after making it.
- Flag anything that would be a red flag in a code review or a systems-design interview.
- Never run `npm audit fix --force`, `--legacy-peer-deps`, or `--force` installs without asking first.
- Ask before adding any dependency not listed below.

## Stack (pinned decisions, don't change without discussing)
| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js** (App Router, created with `create-next-app --yes`) | TypeScript, Tailwind v4, ESLint, Turbopack, `@/*` alias |
| Language | **TypeScript** (strict) | |
| Styling | **Tailwind CSS v4** | CSS-first config (`@import "tailwindcss"`), no `tailwind.config.js` |
| Visualizer | **React Flow (`@xyflow/react`) + `@dagrejs/dagre`** | React Flow 13 is current; many online examples target v12, so check the API |
| Validation | **Zod** | Validate every Route Handler / Server Action input before touching the DB |
| ORM | **Prisma ORM 7** (`prisma@7`, `@prisma/client@7`) | **Do NOT upgrade to Prisma 8.** It's a ground-up rewrite, still a release candidate. `npm install prisma` without `@7` installs v8 |
| DB driver | `@prisma/adapter-pg` + `pg` | Prisma 7 requires a driver adapter |
| Raw SQL | **Prisma TypedSQL** (`previewFeatures = ["typedSql"]`) | Complex queries live in `prisma/sql/*.sql`, run via `prisma.$queryRawTyped()`. Fallback: `prisma.$queryRaw` tagged template (still parameterized) |
| Database (local) | **PostgreSQL 17 in Docker** (`docker-compose.yml`) | `postgresql://postgres:postgres@localhost:5432/familytree` |
| Database (prod) | **Neon Postgres via Vercel Marketplace** | Pooled URL for the app; direct/unpooled URL for migrations |
| Hosting | **Vercel** (Hobby tier) | Serverless functions: no persistent disk, so no file writes at runtime |
| Linting | **ESLint 9** (pinned) | `eslint-config-next` plugins don't declare ESLint 10 support yet |
| Runtime | Node.js ≥ 20.19 (Prisma 7 requirement) | |

### Query philosophy
- **SQL-first.** Anything involving joins, recursion, or aggregation goes in TypedSQL `.sql` files.
- Prisma Client's object API (`findUnique`, `create`, `update`) is fine for trivial single-row CRUD.
- Always use parameters (`$1`, `$2`). Never build SQL with string concatenation.

## Prisma 7 specifics (differs from most older tutorials)
- `prisma.config.ts` at the project root holds the datasource URL. `schema.prisma`'s `datasource` block has **no `url`**.
- `prisma.config.ts` must `import "dotenv/config"`. `DATABASE_URL` lives in `.env` (Prisma doesn't read `.env.local`).
- Generator: `provider = "prisma-client"` (not `prisma-client-js`), `output = "../app/generated/prisma"`. `/app/generated` is gitignored.
- Import the client from `@/app/generated/prisma/client`, and TypedSQL functions from `@/app/generated/prisma/sql`.
- `lib/prisma.ts` exports a **`globalThis` singleton** `PrismaClient` with the `PrismaPg` adapter, so hot reload doesn't leak connections.
- `prisma generate --sql` connects to a **running database** to infer types.

## Data model (genealogy is a DAG, not a tree)
```
persons        (id, given_name, surname, birth_date, death_date, is_living, notes, created_at, updated_at)
unions         (id, type, start_date, end_date)          -- type: marriage | partnership | unknown
union_partners (union_id, person_id)                      -- usually 2 partners; 1 allowed (unknown parent)
union_children (union_id, person_id, relation)            -- relation: biological | adoptive | step
```
- A **union node** connects partners to children. Children link to a union, never directly to two parents. This handles multiple marriages, unknown parents, and step/adoptive relationships.
- **Pedigree collapse** is possible (the same ancestor reached by multiple paths). Recursive queries must dedupe (`UNION`, not `UNION ALL`).
- `is_living` exists so living relatives' details can be hidden from public view.

### Invariants (enforce in the service layer and test them)
1. No cycles: a person can't be their own ancestor (check on every union_children / union_partners insert).
2. A child can't be a partner in their own parents' union.
3. Birth date after a parent's birth date: **warn, don't reject** (genealogy data is messy).

## API shape
- `GET /api/tree` returns `{ persons, unions, unionPartners, unionChildren }`. The **whole graph in one response**: 200 people is about 50 KB, so no pagination and no server-side traversal. Revisit only past ~10k nodes.
- Writes: Route Handlers or Server Actions for create/update/delete on persons and unions, Zod-validated.
- Edits require authentication (not built yet; the MVP plan is a single admin account).

## Visualizer design
- Server Component fetches the tree, then passes it as props to a `"use client"` component that renders React Flow.
- Transform DB rows into React Flow nodes and edges: Person nodes plus small Union nodes, with edges `partner → union → child`.
- Layout with dagre (top-to-bottom ranks). **Dagre returns center coordinates; React Flow uses top-left**, so offset by half the width and height.
- Keep the transform and layout as **pure functions** in `lib/tree/` so they can be unit-tested.
- Import `@xyflow/react/dist/style.css`.

## Environments & deployment
- Local: `docker compose up -d`, then `npx prisma migrate dev`, then `npx prisma generate --sql`, then `npm run dev`.
- Migrations: created locally with `prisma migrate dev`, committed to git, applied to prod with `prisma migrate deploy` (direct/unpooled URL).
- Vercel build script: `prisma generate --sql && next build`.
- Never `vercel env pull` into `.env` (it would overwrite the local Docker URL).
- Never commit `.env*` files. Never put secrets in client components or `NEXT_PUBLIC_*` vars.
- Photos (later) go in object storage (e.g. Vercel Blob), with only the URL stored in Postgres.

## Supply-chain hygiene
- Commit `package-lock.json`. CI/Vercel uses `npm ci`.
- Avoid installing package versions published in the last few days.
- Current known `npm audit` findings (`effect` ReDoS, `mysql2` SQL injection) come from the **Prisma CLI's dev-only dependencies** and can't be reached from this app (no untrusted input reaches `effect`; no MySQL is used). Accept them, or fix with `overrides`. Don't fix them by upgrading to Prisma 8.

## Roadmap (current milestone first)
1. **Static render**: hardcoded ~15-person JSON, rendered with React Flow + dagre, styled with Tailwind.
2. **Database**: Docker Postgres, Prisma schema, first migration, seed script, `GET /api/tree`.
3. **SQL queries**: ancestors/descendants (recursive CTE), "how are A and B related" (lowest common ancestor, then cousin degree = `min(m,n) − 1`, removed = `|m − n|`).
4. **Editing**: forms, Zod validation, invariant checks, error handling end to end.
5. **Auth**: single admin login protecting write routes.
6. **Ship**: Neon + Vercel deploy, GitHub Actions running tests (Vitest), README.

## Commands
```bash
docker compose up -d                # start local Postgres
npx prisma migrate dev --name <x>   # schema change → SQL migration → apply locally
npx prisma generate --sql           # regenerate client + TypedSQL functions
npx prisma studio                   # browse data
npm run dev                         # http://localhost:3000
npm run lint
```