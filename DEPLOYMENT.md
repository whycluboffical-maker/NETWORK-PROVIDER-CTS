# Deployment Guide

Provider Network Optimization platform — what the app needs to run outside a
developer laptop. Written for whoever provisions the cloud infrastructure.

The application code is deployment-ready and containerised (§7), with CI on
every push (§8). Infrastructure itself — networking, IAM, cluster and RDS
provisioning — is not in this repo (§9).

---

## 1. Services required

| Service | Purpose | Notes |
|---|---|---|
| **NestJS API** | Backend, port `3000` | Stateless, horizontally scalable |
| **Static frontend** | React/Vite SPA | Build output is `frontend/dist/`, serve as static files |
| **PostgreSQL 14+** | Primary datastore | Needs the seeded dataset — see §5 |
| **Ollama + qwen3:8b** | AI chatbot only | Optional. Needs a GPU host — see §6 |

The FastAPI service in `ml-service/` is **not** called by the running
application and does not need deploying.

---

## 2. Environment variables

### Backend (runtime)

| Variable | Required | Default | Notes |
|---|---|---|---|
| `DATABASE_URL` | **Yes** | localhost dev URL | `postgresql://user:pass@host:5432/db` |
| `JWT_SECRET` | **Yes in production** | insecure dev fallback | App **refuses to start** if `NODE_ENV=production` and this is unset. Generate: `openssl rand -base64 48` |
| `NODE_ENV` | Yes | `development` | Set to `production` |
| `PORT` | No | `3000` | Server binds `0.0.0.0` |
| `CORS_ORIGINS` | **Yes** | `http://localhost:5173` | Comma-separated frontend origins. Browser blocks the app without this. |
| `DB_POOL_MAX` | No | `10` | Per-instance pool size. `instances × DB_POOL_MAX` must stay under the database connection limit. |
| `DB_SSL` | Yes for RDS | `false` | Set `true` for managed Postgres |
| `OLLAMA_BASE_URL` | Only if chatbot enabled | `http://localhost:11434` | |
| `OLLAMA_MODEL` | No | `qwen3:8b` | |

### Frontend (build-time)

| Variable | Required | Notes |
|---|---|---|
| `VITE_API_BASE_URL` | **Yes** | e.g. `https://api.your-domain.com` |

> **Vite inlines this at build time.** It cannot be changed after the bundle is
> built — setting it as a runtime variable on the host has no effect. It must be
> present in the environment during `npm run build`.

---

## 3. Build & run

```bash
# Backend
npm ci
npm run build          # -> dist/
npm run start:prod     # node dist/main

# Frontend
cd frontend
npm ci
VITE_API_BASE_URL="https://api.your-domain.com" npm run build   # -> frontend/dist/
```

Serve `frontend/dist/` as static files (S3 + CloudFront, Amplify, nginx, …).
It is a SPA: **all unmatched routes must fall back to `index.html`**.

---

## 4. Health checks

| Endpoint | Purpose | Behaviour |
|---|---|---|
| `GET /health` | Liveness | Process up. No database call. |
| `GET /ready` | Readiness | Verifies database connectivity. |

Point the load balancer's health check at `/health`, and gate traffic on
`/ready`. Do not use `/ready` for liveness — a transient database blip would
cause unnecessary task restarts.

The app handles `SIGTERM` gracefully (drains in-flight requests, closes the
pool), so allow a shutdown grace period of ~30s.

---

## 5. Database setup

The schema is **not** created by Prisma migrations — the live schema has
drifted from `prisma/migrations/`, and running `prisma migrate deploy` against
it is not safe. See `FINAL_AUDIT_REPORT.md` §14.

**Restore from the bundled dump instead.** `data/db-dump/cts_hackathon.dump`
(27MB, custom format) is committed to this repo and contains the full seeded
dataset: 210,000 provider rows, the `User` and `OptimizationRun` tables, and
all indexes.

```bash
# 1. Create an empty database on the target instance
createdb -h "$RDS_HOST" -U "$RDS_USER" cts_hackathon
# (or: psql -h "$RDS_HOST" -U "$RDS_USER" -d postgres -c 'CREATE DATABASE cts_hackathon;')

# 2. Restore
pg_restore \
  -h "$RDS_HOST" -U "$RDS_USER" -d cts_hackathon \
  --no-owner --no-privileges \
  data/db-dump/cts_hackathon.dump

# 3. Verify — expect 210000
psql -h "$RDS_HOST" -U "$RDS_USER" -d cts_hackathon \
  -c 'SELECT COUNT(*) FROM "ProviderNetworkOptimization";'
```

`--no-owner --no-privileges` matters: the dump was taken by a local role that
will not exist on RDS, and without these flags the restore emits ownership
errors.

To regenerate the dump after changing data locally:

```bash
pg_dump "$DATABASE_URL" -Fc -f data/db-dump/cts_hackathon.dump
```

### What is NOT in the repo

These are excluded because they are large and only needed to **re-train** the
ML model, not to deploy or run the app. Keep them in S3 if required:

| File | Size | Purpose |
|---|---|---|
| `provider_network_200k_dataset.csv` | 75MB | Raw input for `ml-service/model.py` |
| `final_model_200k.pkl` | 31MB | Trained RandomForest artifact |
| `detailed_predictions_200k.csv` | 8MB | Model output (already loaded into the dump) |

The database dump already contains the ML predictions these files produce, so
a normal deployment does not need any of them.

---

## 6. AI chatbot (optional)

The chatbot calls a local Ollama server running `qwen3:8b` (5.2GB). Options:

1. **Deploy Ollama on a GPU instance** (`g4dn`/`g5`), point `OLLAMA_BASE_URL` at
   it. Keep it on a private subnet — **do not expose Ollama publicly**, it has
   no authentication.
2. **Swap to a hosted LLM API** — requires changing `src/ai/services/llm.service.ts`.
3. **Leave it disabled** — the rest of the platform works fine. The chatbot's
   keyword-routed handlers (network overview, gap analysis, cost, provider
   review) are pure SQL and respond **without** the LLM; only open-ended
   questions need it, and those will error until Ollama is reachable.

CPU-only inference technically works but is far too slow for interactive use.

---

## 7. Containers

| File | Purpose |
|---|---|
| `Dockerfile` | Backend. Multi-stage; runtime image carries only production deps and compiled output. Runs as non-root, `dumb-init` as PID 1 so SIGTERM reaches Node and shutdown hooks fire. |
| `frontend/Dockerfile` | Frontend. Builds the Vite bundle, serves it with nginx. |
| `frontend/nginx.conf` | SPA fallback to `index.html`, immutable caching for hashed assets, no-cache on `index.html`. |
| `docker-compose.yml` | Full stack locally — Postgres, backend, frontend. |
| `.dockerignore` | Keeps the ~145MB of CSV/model artifacts out of every image layer. |

### Local stack

```bash
docker compose up --build
# Frontend  http://localhost:8080
# Backend   http://localhost:3000
```

First run only, load the dataset into the container's database:

```bash
docker compose exec -T db pg_restore -U postgres -d cts_hackathon \
  --no-owner --no-privileges < data/db-dump/cts_hackathon.dump
```

### Building for a registry

```bash
# Backend
docker build -t <registry>/cts-backend:latest .

# Frontend — the API URL is baked in at build time and cannot be changed later
docker build -t <registry>/cts-frontend:latest \
  --build-arg VITE_API_BASE_URL=https://api.your-domain.com \
  ./frontend
```

> The frontend image is environment-specific because of that build arg. A build
> pointed at staging cannot be promoted to production unchanged — rebuild it.

### Ports and health

| Service | Port | Health endpoint |
|---|---|---|
| Backend | 3000 | `/health`, `/ready` |
| Frontend | 80 | `/` |

---

## 8. CI

`.github/workflows/ci.yml` runs on every push and PR to `main`:

- **Backend** — `tsc --noEmit`, `jest`, `nest build`
- **Frontend** — `npm run build`
- **Docker** — both images build (not pushed), with layer caching

It does not deploy. Wiring it to push images to ECR is the natural next step.

---

## 9. Still not included

- Terraform / CDK / CloudFormation
- Log aggregation, metrics, alerting
- Automated deployment (CI builds images but does not publish them)

---

## 10. Known limitations before going live

Detail for each is in `FINAL_AUDIT_REPORT.md`.

| Issue | Impact | Severity |
|---|---|---|
| **Providers page loads all 210K rows (~83MB)** | Fails outright behind API Gateway (10MB cap) or Lambda (6MB cap). Slow but functional behind ALB. Significant egress cost. | **High** |
| No rate limiting | Login brute-force is unthrottled | Medium |
| ML predictions cover 36% of rows | `predictedStatus` is real for 75,543 of 210,000; the rest are unclassified due to missing source data | Medium |
| Prisma migration drift | Schema cannot be rebuilt from migrations (see §5) | Medium |
| Errors fall back to mock data | Some controllers return placeholder values on DB failure instead of a 5xx, so outages can look like real data | Medium |

---

## 11. Pre-deploy checklist

- [ ] `JWT_SECRET` generated and stored in a secrets manager (never committed)
- [ ] `DATABASE_URL` points at the managed database; `DB_SSL=true`
- [ ] `CORS_ORIGINS` set to the real frontend origin
- [ ] `NODE_ENV=production`
- [ ] `VITE_API_BASE_URL` set **at frontend build time**
- [ ] Database restored and row count verified (expect ~210,000)
- [ ] `instances × DB_POOL_MAX` < database connection limit
- [ ] Load balancer health check on `/health`, SPA fallback to `index.html`
- [ ] Decision made on §10 payload items (Providers page row cap)

`JwtAuthGuard` (`src/auth/jwt-auth.guard.ts`) is registered globally and now
enforces the existing JWT on every route except `/auth/register`,
`/auth/login`, `/health`, `/ready`, and `/` — mark additional routes exempt
with `@Public()` from `src/auth/public.decorator.ts` if needed.
