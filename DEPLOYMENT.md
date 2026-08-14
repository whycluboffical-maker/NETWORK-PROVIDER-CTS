# Deployment Guide

Provider Network Optimization platform — what the app needs to run outside a
developer laptop. Written for whoever provisions the cloud infrastructure.

The application code is deployment-ready as described below. Infrastructure
(networking, IAM, container orchestration, RDS provisioning) is **not** in this
repo — see [Not included](#not-included).

---

## 1. Services required

| Service | Purpose | Notes |
|---|---|---|
| **NestJS API** | Backend, port `3000` | Stateless, horizontally scalable |
| **Static frontend** | React/Vite SPA | Build output is `frontend/dist/`, serve as static files |
| **PostgreSQL 14+** | Primary datastore | Needs the seeded dataset — see §5 |
| **Ollama + qwen3:8b** | AI chatbot only | Optional. Needs a GPU host — see §6 |

The FastAPI service in `ml-service/` is **not** called by the running
application and does not need deploying. See §7.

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

The schema is **not** currently created by Prisma migrations — the live schema
has drifted from `prisma/migrations/`, and running `prisma migrate deploy`
against it is not safe. See `FINAL_AUDIT_REPORT.md` §14.

For a fresh environment, either:

- **(a)** Dump and restore from the working database:
  ```bash
  pg_dump "$SOURCE_DATABASE_URL" -Fc -f network.dump
  pg_restore -d "$TARGET_DATABASE_URL" network.dump
  ```
- **(b)** Reconcile the Prisma migration history first (requires a backup and a
  deliberate squash/baseline), then `prisma migrate deploy`.

**(a) is the recommended path for now.** The dataset is ~210,000 provider rows.

### Data files are not in the repo

`provider_network_200k_dataset.csv` (75MB), `final_model_200k.pkl` (31MB) and
`detailed_predictions_200k.csv` (8MB) are intentionally excluded from git.
Store them in S3 and download them where needed — they are only required for
re-running the ML pipeline (`ml-service/`), **not** for serving the app.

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

## 7. Not included

These are genuinely absent from this repo — no Dockerfile exists, and no
infrastructure-as-code:

- Dockerfiles / `docker-compose.yml`
- CI/CD pipeline
- Terraform / CDK / CloudFormation
- Reverse proxy config
- Log aggregation, metrics, alerting

---

## 8. Known limitations before going live

Detail for each is in `FINAL_AUDIT_REPORT.md`.

| Issue | Impact | Severity |
|---|---|---|
| **API routes are unauthenticated** | Every endpoint except `/auth/*` is publicly readable. JWT is issued and verified, but **no route guard enforces it**. | **High** if public |
| **Providers page loads all 210K rows (~83MB)** | Fails outright behind API Gateway (10MB cap) or Lambda (6MB cap). Slow but functional behind ALB. Significant egress cost. | **High** |
| No rate limiting | Login brute-force is unthrottled | Medium |
| ML predictions cover 36% of rows | `predictedStatus` is real for 75,543 of 210,000; the rest are unclassified due to missing source data | Medium |
| Prisma migration drift | Schema cannot be rebuilt from migrations (see §5) | Medium |
| Errors fall back to mock data | Some controllers return placeholder values on DB failure instead of a 5xx, so outages can look like real data | Medium |

---

## 9. Pre-deploy checklist

- [ ] `JWT_SECRET` generated and stored in a secrets manager (never committed)
- [ ] `DATABASE_URL` points at the managed database; `DB_SSL=true`
- [ ] `CORS_ORIGINS` set to the real frontend origin
- [ ] `NODE_ENV=production`
- [ ] `VITE_API_BASE_URL` set **at frontend build time**
- [ ] Database restored and row count verified (expect ~210,000)
- [ ] `instances × DB_POOL_MAX` < database connection limit
- [ ] Load balancer health check on `/health`, SPA fallback to `index.html`
- [ ] Decision made on the chatbot (§6)
- [ ] Decision made on §8 authentication and payload items
