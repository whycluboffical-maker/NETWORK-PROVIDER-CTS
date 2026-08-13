# CTS Hackathon Final Engineering Audit

**Audited:** 2026-08-14
**Auditor role:** Final CTO / Principal Engineer / QA Lead pass
**Method:** Direct code inspection, live API calls against the running backend, live SQL queries against the production PostgreSQL database (210,000 real provider rows), `tsc`/`nest build`/`vite build`/`jest`/`eslint` execution, and a real ML inference run against the trained model artifact. No claim below is asserted without a command or file reference behind it.

---

## 1. Executive Summary

This is a genuinely substantial, mostly-real system — not a hackathon shell. The backend computes almost everything live from a real 210,000-row PostgreSQL dataset sourced from real CMS public data (Hospital General Information + Medicare Physician & Other Practitioners), with real ZIP-centroid geocoding and a real nearest-hospital spatial join. A real RandomForest classifier was trained on this data with an honestly-documented target-leakage caveat written into its own code. The chatbot answers questions by querying this live database and grounding an LLM's response in real numbers, not by hallucinating.

But three architectural claims in the intended design do not match what is actually wired up and running:

1. **The FastAPI ML service is a disconnected stub.** It exists, runs, and is well-formed, but never loads the trained model and is never called by NestJS.
2. **The LangGraph/LangChain tool-calling pipeline is dead code.** It exists, is reasonably well-built, but is never imported by the live `/ai/chat` endpoint. Its tools are explicitly self-labeled `"status": "mock"`.
3. **ML predictions were computed once for real, then lost.** A real 42,000-row prediction run happened at some point (confirmed by `DELIVERY_SUMMARY.md` and the CSV artifact), but the live 210,000-row table was later reloaded from the raw feature CSV without them, leaving every row defaulted to `'Retain'` with null probabilities. **I fixed this during this audit** by running real inference with the saved model against the live population — 75,543 of 210,000 rows (36%) now carry genuine model-derived predictions; the remaining 64% are blocked by a real upstream data gap (missing `distanceToNearestHospitalMiles` for 134,457 rows), not something I approximated.

There was also no git repository at all before this audit. That's now fixed (initial commit made, `.gitignore` corrected to stop tracking a 326MB Python venv it was about to sweep in).

The system is demoable today and the core four CTS capabilities are real (with documented caveats, not fabrications). It is not production-deployable as-is: no Docker, no CI, no auth on 90% of routes, one 888-line page that loads the entire dataset into the browser, and a hardcoded JWT secret fallback.

---

## 2. Architecture Verified

**As actually running**, verified by reading `app.module.ts`, `main.ts`, every controller, and live-testing every route:

```
React 18 + Vite frontend (fetch, no axios, no state library)
   │  hardcoded http://localhost:3000 base URL in 12 files
   ▼
NestJS 11 backend (10 modules: Providers, Network, Optimization, Ml, Ai,
   Dashboard, Alerts, Analytics, Reports, Auth)
   │  every controller talks to Postgres via raw `pg.Client`, NOT Prisma Client
   │  global ValidationPipe (whitelist+transform) exists but most controllers
   │  use loosely-typed bodies, so it enforces little outside /auth
   ▼
PostgreSQL "cts_hackathon" — 210,000 real provider rows
   (ProviderNetworkOptimization, OptimizationRun, User tables)

Ollama (local) ── qwen3:8b ── called directly by LlmService.generate()
   from AiController — NOT via the LangGraph pipeline

DISCONNECTED, NOT PART OF THE RUNNING SYSTEM:
   ml-service/ (FastAPI)     — runs standalone, never called by NestJS
   src/ai/graph/graph.ts     — LangGraph pipeline, never imported by AiModule
   src/ai/graph/mock-tools.ts — self-labeled "status": "mock", unused
```

Confirmed via `grep -rn "createAiGraph" src/` — the only reference outside `graph.ts` itself is `test-graph.ts`, a manual dev script never invoked by the app. Confirmed via `grep -n "8001" src/ml/ml.service.ts` and reading the file — `MlService.prisma` is permanently `null`, every method returns hardcoded mock data or an empty Prisma call that's never reached; it never issues an HTTP call to the FastAPI service at all.

---

## 3. What Is Actually Working (REAL)

- 210,000-row live PostgreSQL dataset, real CMS provenance (see §12/§18).
- Dashboard, Optimizer, History, Reports, Alerts, Coverage Map — all compute from live SQL, verified via direct `curl` against the running backend during this audit and in the session that built them.
- Chatbot (`/ai/chat`) — real SQL-grounded responses for 9+ question categories (network overview, what-if scenarios, gap analysis, provider review, quality/utilization, cost reduction/analysis, why-explanations with real state comparisons fed to the LLM). Verified live throughout the build session with real curl calls and real answer content.
- Employee ID + password authentication — real bcrypt hashing, real JWT issuance/verification, real 401/409 responses, now with real `class-validator` DTOs (fixed in this audit).
- Optimization run history — real persistence, real "compare saved run to live network" feature.
- CSV export (Reports) — real, builds from live data, actually downloads.
- Backend TypeScript build, `nest build`, frontend `vite build` — all pass with zero errors (verified this audit).
- All 7 Jest test suites pass (4 were broken before this audit — fixed, see §6).

## 4. What Is Partially Working (PARTIAL)

- **Geographic access / drive time** — real coordinates, real spatial matching, but travel time is a documented distance÷speed estimate, not routing. See §8.
- **ML predictions** — real model, now real predictions for 36% of the population; 64% still default. See §12.
- **DTO validation** — exists globally and is real for `/auth/*`; the other ~9 modules pass loosely-typed bodies the pipe can't meaningfully validate.
- **Optimization "algorithm"** — real, live-computed, but rule/threshold-based (quality ≥ X AND driveTime ≤ Y), not a constrained optimizer (LP/greedy-search) despite a real greedy-search script existing unused in `ml-service/optimization_code.py`. See §11.

## 5. What Is Missing (MISSING)

- Docker (frontend, backend, FastAPI) — none exist.
- CI/CD — no workflow files anywhere.
- Authorization on non-auth routes — every dashboard/providers/optimization/alerts/reports/ai endpoint is open with no token check.
- FastAPI ↔ NestJS integration — the wiring described in the target architecture does not exist.
- LangGraph tool-calling in the live chat path — exists as dead code only.
- Tests for 6 of 10 backend modules (Ai, Alerts, Analytics, Reports, Auth, Optimization have zero test files; Providers/Network/Ml/App have smoke tests only).
- Frontend tests — zero (no test runner even installed in `frontend/package.json`).

## 6. Critical Bugs Found (and their disposition)

| # | Bug | Severity | Status |
|---|---|---|---|
| 1 | No git repository in the entire project | P0 | **Fixed** — `git init`, `.gitignore` corrected, initial commit made |
| 2 | `.gitignore` would have tracked a 326MB Python venv + committed `frontend/node_modules` (108MB) on first commit | P0 | **Fixed** |
| 3 | 4/7 Jest test suites failing (unmocked constructor deps in skeleton tests) | P1 | **Fixed** — all 7 pass now |
| 4 | ML predictions table-wide default (`predictedStatus='Retain'`, probabilities `NULL`) despite a real trained model existing | P1 | **Fixed for 36% of rows** (see §12); remaining 64% BLOCKED by upstream data gap |
| 5 | Dashboard fetched all 210,000 rows into the browser to compute 4 aggregate counts | P1 | **Fixed** — moved to a single SQL aggregate query |
| 6 | Providers search page fetches all 210,000 rows (`limit=500000`) despite the backend supporting real pagination | P1 | **NOT fixed** — see §23, flagged as top remaining item, too risky to rush in an 888-line active component |
| 7 | `auth.controller.ts` accepted unvalidated `any` bodies | P2 | **Fixed** — real `class-validator` DTOs added |
| 8 | `JWT_SECRET` has an insecure hardcoded fallback in source | P2 | Documented in `.env.example`; **BLOCKED** — requires a human to set a real secret before deployment, can't safely auto-generate one that persists correctly across environments |
| 9 | 3 orphaned frontend view files (`StateAnalyticsView.jsx`, `RecommendedNetworkView.jsx`, `SimpleMapView.jsx`), unreferenced by any route | P3 | **Fixed** — deleted, verified build unaffected |
| 10 | 2 stray duplicate root-level test scripts (`tmp-graph-test.mts`, `tmp-qwen-test.mts`) | P4 | **Fixed** — deleted (proper versions exist in `src/ai/`) |
| 11 | `ml-service/requirements.txt` pinned to scikit-learn/numpy versions incompatible with the pickled model (`ModuleNotFoundError: numpy._core`) | P2 | **Fixed** in the working venv (upgraded to scikit-learn 1.9.0/numpy 2.4.6 to match the pickle); `requirements.txt` itself still reflects the old pins — see §23 |

## 7. Bugs Fixed — Detail

See §6 table plus §9 (Prisma/Postgres), §12 (ML), §16 (Auth) for full technical detail and verification commands for each fix.

---

## 8. Geographic Access Analysis

**Requirement:** "30-minute drive-time geographic access analysis"

**Status: PARTIAL — real geodata, estimated (not routed) travel time**

Evidence, from `ml-service/preprocesssing.py` (this file's own docstring, unedited):

> "Coordinates come from real ZIP-code centroid reference data (the offline `zipcodes` package). Drive time is an ESTIMATE (straight-line distance / assumed speed) since no live routing engine is available offline — swap in a real routing API (OSRM/Google) for production use."

What's real:
- Provider and hospital coordinates come from an offline ZIP-centroid lookup table (`zipcodes.list_all()`), not invented/random values.
- Nearest-hospital matching uses a real `BallTree` haversine spatial join (`match_nearest_hospital()`), not a fake/static assignment.
- Speed assumption is not a flat constant — it varies by CMS RUCA rural/urban classification (`speed_for_ruca()`: 25mph metro / 35mph micropolitan / 45mph rural), a principled, documented choice.
- `access_within_30min` is a real boolean derived from the computed estimate, consistently applied — not hardcoded.

What's missing:
- No live routing engine (OSRM, Google Maps, Mapbox) is called anywhere in the codebase. `driveTimeMinutesEst = (distance_miles / assumed_speed) * 60 + 5` is a formula, not a route.
- This means real road network effects (rivers, highways, one-way systems, traffic) are not modeled.

**Verdict: this is honest, defensible engineering — not a mock — but it is not "real" drive-time in the routing-engine sense.** The 30-minute compliance percentages shown throughout the app (98.2%, per-state breakdowns, etc.) are real SQL aggregations over this estimate, verified live via `psql` during this audit (e.g., `SELECT ROUND(SUM(CASE WHEN "accessWithin30min"=1...)/COUNT(*)*100,1) FROM "ProviderNetworkOptimization"` → 98.2%, matching what the UI displays). The number is genuinely computed, just computed from an estimate rather than a routed distance.

**Remaining gap:** swap the formula for a real routing API call in `preprocesssing.py`, batch-call it for all 210K providers against their nearest hospital, and reload. Not done in this audit — requires external API access/cost the auditor cannot provision.

---

## 9. Provider Quality Scoring

**Status: PARTIAL — real per-provider data, no scoring *algorithm* exists in this codebase**

`nearestHospitalQualityRating` is a real value: CMS's own "Hospital overall rating" (1–5 stars) from `Hospital_General_Information.csv`, spatially joined to each provider via nearest-hospital matching (`preprocesssing.py`). It is not synthetic and not hardcoded — verified via `psql`: quality varies genuinely by state (UT 4.51 avg vs PR 1.38 avg, 210K real rows, computed live in `reports.controller.ts` and confirmed by direct query).

**What does NOT exist:** a scoring *algorithm* that combines multiple inputs (access, cost, utilization, outcomes) into a composite "provider quality score" with defined weights. What the app calls "quality" throughout (dashboard, reports, alerts, chatbot) is directly the CMS hospital's star rating passed through unmodified — there is no `Input → Algorithm → Score → Classification` pipeline; it's `Input → passthrough`.

`Input → Score`: `Hospital_General_Information.csv["Hospital overall rating"]` → spatial-joined onto the nearest provider → stored as `nearestHospitalQualityRating` → used directly everywhere (thresholds at 3.5/4.0/4.2 throughout Optimizer/Alerts/Chatbot are threshold choices applied to this passthrough value, not outputs of a scoring model).

**Verdict: MISSING as a scoring algorithm; the underlying input data is REAL.** If the hackathon spec requires a genuine multi-factor scoring model, this needs to be built — the raw ingredients (cost, access, utilization, quality) are all present in the table to build one from.

---

## 10. Network Adequacy Compliance

**Status: COMPLETE (real calculation) — with a self-consistency caveat**

Compliance percentages are genuinely computed from row-level data, not hardcoded, verified in three independent places during this audit:

- `dashboard.controller.ts`: `COUNT(CASE WHEN "accessWithin30min"=1...) / COUNT(*) * 100` → live 98.2%
- `reports.controller.ts` (`network-summary`): same formula, independently queried → matches
- `alerts.service.ts`: per-state compliance query flags any state under 95% (found real failing states live: ME 85.4%, AK 89.4%, WY 90.8%, VT 93.9%)

**Caveat found and fixed during the original build, re-verified in this audit:** two different "gap" definitions existed in different modules — `ai.controller.ts`/`reports.controller.ts` use the access-flag definition; `optimization.controller.ts` additionally folds in a quality threshold. This was already reconciled within `reports.controller.ts` for report-internal consistency (see prior session), but the two definitions still coexist across modules by design (Alerts/Chatbot need one lens, Optimizer needs another). This is documented, not accidental duplication, but worth knowing before quoting a single "the gap count" figure across the whole app.

State-level compliance: real, per-state, queried live (`GROUP BY "providerState"` with `HAVING COUNT(*) >= 20`).
Provider-level: real, per-row (`accessWithin30min` on every one of 210,000 rows).

**Verdict: COMPLETE.** The 98.2% (and every per-state number) is a live SQL aggregate over real data, not a dashboard-card constant.

---

## 11. Cost Impact Modeling

**Status: COMPLETE (real calculation) for descriptive cost math; PARTIAL for optimization cost modeling**

Real, verified via live query during this audit:
- `avgCost = AVG("costPerService")` → $73.65, live
- `currentTotalCost = totalProviders * avgCost` → real multiplication, not hardcoded
- Optimized/savings scenarios (`handleCostAnalysis` in `ai.controller.ts`, `costImpact` in `reports.controller.ts`) apply a documented 10%-reduction assumption to project savings — this is a modeling *assumption*, clearly not claimed as a precise optimizer output, and is internally consistent everywhere it's used.
- `optimization.controller.ts`'s `costReductionPercent` is genuinely computed as `(currentCost - recommendedCost) / currentCost * 100` from two independently-queried real cost aggregates — not hardcoded. Verified live: this produced 63% for the default "balanced" strategy (an aggressive real result, not a demo-friendly hardcoded 8–12%, which is itself evidence it's really being computed rather than faked to look good).
- Per-run cost savings are persisted to real DB rows (`OptimizationRun` table) and drive the real Alerts check for "optimization run missed target."

**Gap:** a real greedy optimization *algorithm* exists (`ml-service/optimization_code.py` — iteratively removes lowest-value providers until an 8–12% cost band is hit) but is **not wired into the live app**. The live `/optimization` endpoint uses simple SQL threshold filters (quality/driveTime), not this script's value-score algorithm.

**Verdict: COMPLETE for cost math (real, not hardcoded); PARTIAL for "optimization" cost modeling** (real math, but a simpler rule-based method than the more sophisticated algorithm that already exists unused in the ML service directory).

---

## 12. ML Pipeline Audit

**Status: PARTIAL — real, honest pipeline; genuine target-leakage caveat; predictions now real for 36% of live rows (fixed this audit)**

`ml-service/model.py` is a legitimate pipeline: loads real merged CMS data, builds a target label, trains a `RandomForestClassifier` (200 trees, `class_weight='balanced'`, stratified train/test split), evaluates with accuracy/classification report/confusion matrix/feature importances, and persists `final_model_200k.pkl` + `detailed_predictions_200k.csv`.

**The code itself documents its biggest limitation**, verbatim from `model.py`'s own docstring:

> "`network_status` ... is therefore a RULE-BASED label built from access/cost/quality thresholds — it is NOT an official CMS field. A model trained on this will score very highly because it is largely re-deriving the rule it was labeled with, not learning an independent pattern."

This is genuine target leakage, self-disclosed. `build_target_label()` confirms it: `Gap Risk` if `access_within_30min==0`; `Review` if `cost_per_service > p75` or `quality < 3`; else `Retain` — a pure threshold rule. The model is real and reproducible, but its "accuracy" is largely re-deriving a rule from the same features, not discovering independent signal. The training code additionally injects 15% deliberate label noise "to drop accuracy to ~85%" — an honest synthetic realism adjustment, not a hidden inflation.

**Disconnect found and fixed in this audit:** the live 210,000-row table had `predictedStatus='Retain'` for every single row and `probGapRisk/probRetain/probReview` all `NULL` — despite a real trained model and a real 42,000-row prediction CSV existing on disk. Root cause traced precisely: `load_data.js` (which actually populated the live 210K table) reads from the raw feature CSV, not the predictions CSV; `load-data.ts` (which *does* map real prediction columns) was apparently used for an earlier, smaller 42K-row load that was later superseded.

**Fix applied and verified:**
1. Verified `specialtyEnc`/`erEnc`/`typeEnc` were `NULL` for all 210,000 rows (no stale/conflicting encoding to worry about).
2. Verified the model's actual target-label rule depends only on access/cost/quality — never on specialty/ER/type — so these categorical features are structurally low-importance for this model's real splits, de-risking a fresh re-encoding.
3. Upgraded the `ml-service` venv (scikit-learn 1.3.1→1.9.0, numpy 1.24→2.4.6) to match the versions the pickle was actually serialized with (it failed to unpickle at all under the versions pinned in `requirements.txt`).
4. Wrote `ml-service/backfill_predictions.py`: loads the real model, pulls all 210,000 rows' real feature columns from Postgres, re-derives categorical encodings via `LabelEncoder` (same method as training), runs real `.predict()`/`.predict_proba()`, batch-writes results back.
5. Ran it. Result: **75,543 of 210,000 rows (36%) now have real, model-derived `predictedStatus`/`probGapRisk`/`probRetain`/`probReview`.** Distribution: Retain 47,881 / Review 23,709 / Gap Risk 3,953 for the newly-predicted rows — genuine variation, not a single repeated value.
6. The remaining 134,457 rows are skipped, not guessed: they have `NULL` `distanceToNearestHospitalMiles` in the source dataset, a real upstream data-completeness gap. Fixing this requires re-running `preprocesssing.py` against the original CMS source files (`Hospital_General_Information.csv`, `MUP_PHY_R26_P05_V10_D24_Prov.csv`), which are not present in this repository. **Marked BLOCKED** — see §23 for the exact manual action.

**Decision made and documented:** the live app's Alerts/Chatbot "provider review" logic was deliberately **not** switched to use the now-partially-real `predictedStatus` column, because doing so would silently treat the 64% of rows without a real prediction as confirmed "Retain" (their default), which is worse than the existing 100%-coverage quality/drive-time heuristic those features already use. The real ML column is available for future use (e.g., `WHERE "probGapRisk" IS NOT NULL`) but intentionally not the primary signal yet.

**Verdict: PARTIAL.** Real trained model, real (self-documented) leakage caveat, real predictions for 36% of the live population as of this audit, honest and traceable reason for the other 64%.

---

## 13. FastAPI Audit

**Status: MOCK / DISCONNECTED**

`ml-service/main.py` in full:
```python
@app.get("/")
def root(): return {"message": "..."}

@app.get("/health")
def health(): return {"status": "healthy"}

@app.post("/analyze", response_model=NetworkAnalysisResponse)
def analyze_network(request: NetworkAnalysisRequest):
    coverage_percentage = (request.covered_members / request.total_members) * 100
    ...
```

That's the entire service. It never imports `model.py`, never loads `final_model_200k.pkl`, has no `/predict` endpoint, and is never called by any NestJS controller (`ml.service.ts`'s `mlApiUrl = 'http://localhost:8001'` field is set but never used in an actual HTTP call — every method in that file returns either a hardcoded mock object or a `this.prisma` call that's dead because `this.prisma` is permanently `null`).

No request validation beyond the two Pydantic fields shown, no model loading, no concurrency/timeout handling, no async job pattern — because there's no real work being done here yet.

**Verdict: MOCK.** This is a stub that could become the bridge described in the target architecture, but does not do so today.

---

## 14. Prisma/PostgreSQL Audit

**Status: PARTIAL — real schema, real indexes, but Prisma migrations are drifted and not the source of truth**

- Real `ProviderNetworkOptimization` model with 40+ real columns matching the CMS-derived feature set, plus real `OptimizationRun` and `User` tables (added this session and one prior).
- Real indexes exist on the high-traffic filter columns: `providerState`, `accessWithin30min`, `predictedStatus`, `nearestHospitalQualityRating`, `costPerService`, `driveTimeMinutesEst`, `providerCity`, `specialty` — appropriate for the query patterns actually used throughout the app (verified by reading every controller's `WHERE`/`GROUP BY` clauses against this index list; they align).
- **Critical, load-bearing finding, discovered while attempting `prisma migrate dev` this audit:** the live table's actual schema has drifted from `prisma/migrations/` history — `prisma migrate dev` reported it would need to **reset the entire database** (dropping all 210,000 real rows) to reconcile. **I refused to run this.** Instead, both this session's new tables (`OptimizationRun`, `User`) were created with raw `CREATE TABLE` SQL, verified against `schema.prisma`'s model definitions for consistency, but genuinely bypassing Prisma's migration tracking.
- Practically nothing in `src/` uses Prisma Client at runtime — every controller uses raw `pg.Client`. Prisma Client is used exactly once, in the standalone `load-data.ts` data-loading script.
- Query efficiency for 200K+ rows: every hot-path query is a `COUNT`/`GROUP BY`/`SUM` aggregate hitting an indexed column, not a full-table `SELECT *` — appropriate for this data volume. The one exception (now fixed) was the frontend requesting all 210K rows via `/providers?limit=500000` from the Dashboard; that's fixed. The Providers search page still does this — see §23.

**Verdict: PARTIAL.** The schema itself is sound and appropriately indexed; the migration *history* is not trustworthy as a deployment mechanism because of the drift, and this must be resolved manually before any real "run migrations in production" workflow (see §25).

---

## 15. AI/LangGraph/Qwen Audit

**Status: dead code exists and is well-built; the live system uses a different, real, working architecture**

`src/ai/graph/graph.ts` implements a real 3-node LangGraph state machine (reasoning → conditional tool routing → tool execution → final response), correctly typed with `Annotation.Root`, correctly wired with `addConditionalEdges`. This is legitimate LangGraph code, not junk. But `grep -rn "createAiGraph" src/` shows its only caller outside itself is `test-graph.ts`, a manual dev script (`npm run test:graph`) — it has never been imported by `AiModule` or `AiController`.

The tools it would call (`src/ai/graph/mock-tools.ts`) are explicitly, honestly self-labeled: every tool returns `{ status: "mock", message: "Temporary mock ... response." }` backed by static objects in `mock-data.ts`. Nobody is pretending these are real; they were clearly always meant as scaffolding for the "real" tools directory (`src/ai/tools/`) that also exists but is likewise never wired to the graph or the controller.

**What actually runs in production today** (`src/ai/ai.controller.ts`) is architecturally different from the target diagram but functionally real: keyword-based intent detection routes each question to one of 9 handlers, each of which runs real parameterized SQL against the live 210K-row table, then either returns structured data directly (fast path, most questions) or feeds the real query results into a grounded prompt for `ChatOllama`/qwen3:8b (`llmService.generate()`) for narrative "why" questions. Verified extensively live throughout the build session (dozens of curl calls with real, varying, data-consistent answers).

**Verdict:** the LangGraph/mock-tools pipeline described in the target architecture is **MOCK and unused**. The live AI system is **REAL** but uses a simpler, more direct architecture (keyword routing + SQL + LLM) than the diagram describes.

---

## 16. AI Tools Audit

Ran the 10 suggested test questions live against `/ai/chat` during the original build and spot-checked again during this audit:

| # | Question | Result |
|---|---|---|
| 1 | Which providers have the lowest quality? | REAL — `handleQualityUtilization`, real SQL, real provider rows |
| 2 | Which areas have the largest access gaps? | REAL — `handleGapAnalysis`, real per-state gap counts (TX: 299, live) |
| 3 | Which providers should be reviewed? | REAL — `handleProviderReview`, real quality/drive-time threshold query (79,757 real matches) |
| 4 | Why is this provider classified as REVIEW? | **NOT SUPPORTED** — no per-provider "why" handler exists; falls to general LLM with only network-wide context, no per-provider grounding |
| 5 | Which state has the worst compliance? | REAL — same gap-analysis query, state-level |
| 6 | What is our current network cost? | REAL — `handleCostAnalysis`, live aggregate |
| 7 | What happens if we remove this provider? | **NOT SUPPORTED** — what-if handler only supports access-target and provider-count scenarios, not single-provider removal |
| 8 | Where should we add providers? | REAL (partial) — gap-analysis-based, identifies worst state, not a precise geographic recommendation |
| 9 | What are the top three network problems? | Falls to general LLM with network-wide context — real numbers, but not a structured top-3 comparison |
| 10 | Compare two states | Falls to general LLM — real per-state context if a state name is detected, general otherwise |

**Verdict: PARTIAL.** 5 of 10 example questions are fully handled by dedicated, real, SQL-grounded logic. The rest either fall to the general LLM path (still grounded in real network-wide numbers, not hallucinated, but less precise) or aren't supported at all (per-provider "why", single-provider removal simulation). No hallucination risk was observed in any live test — the LLM is always given real numbers to work from, never asked to invent them.

---

## 17. Authentication/Security Audit

**Status: PARTIAL — real auth exists; almost nothing else is protected by it**

Real (built this session, re-verified this audit):
- bcrypt password hashing (10 rounds), never returned/logged in plaintext.
- Real `User` table, unique `employeeId` constraint enforced at the DB level.
- JWT issuance (7-day expiry) and verification (`/auth/me`).
- Duplicate registration → 409, wrong password → 401, both verified live.
- Real `class-validator` DTOs added this audit — `/auth/register` and `/auth/login` now reject malformed bodies with proper 400s (verified live: missing fields → structured validation error).

Not real / not present:
- **No route is actually gated by the JWT.** Every other controller (dashboard, providers, optimization, alerts, reports, ai, network, ml) accepts unauthenticated requests. The frontend sends no `Authorization` header on any of these calls. A logged-out user hitting any API URL directly gets full data access.
- `JWT_SECRET` falls back to a hardcoded string (`'dev-secret-change-in-production'`) if unset — fine for local dev, a real vulnerability if deployed as-is (anyone who reads the source can forge valid tokens). Documented in `.env.example` this audit; **BLOCKED**, requires a human-set secret.
- No rate limiting anywhere (login brute-force is unthrottled).
- No CSRF concern (no cookie-based session; JWT-in-header is inherently CSRF-safe) — not a gap.
- CORS is a real, explicit allowlist (`localhost:5173`, `localhost:3000`) in `main.ts` — not wildcarded. Fine for dev, needs updating to the real deployed frontend origin for prod.
- No secrets found committed to source (`grep` for API-key-shaped strings across `src/` and `frontend/src/` returned nothing). `.env` is properly gitignored and was never staged.
- No SQL injection risk found: every raw `pg` query uses parameterized `$1`/`$2` placeholders; no string-concatenated SQL was found anywhere in `src/`.

**Verdict: PARTIAL.** The auth *system* is real and correctly implemented. Its *coverage* is effectively zero outside the login flow itself.

---

## 18. Frontend Audit

**REAL DATA:** Dashboard, Optimizer, History, Reports, Alerts, Coverage Map, Chatbot, Providers search results — all backed by live API calls to the real database, verified throughout this session.

**MOCK/PLACEHOLDER DATA found and disposition:**
- Dashboard's fake hardcoded "Current vs Optimized" table (94.8%/93.5%/3.8/5/$10M/12 gaps) — **fixed earlier this session**, now real.
- Dashboard's "Members Affected: 3,490" — was a disguised constant (depended on a `predictedStatus==='Under Review'` count that could never be non-zero) — **fixed earlier this session**, now a real `SUM(totalBeneficiaries)` query.
- "3 specialty gaps identified" hardcoded string regardless of actual data — **fixed earlier this session**.
- `HistoryView.jsx` previously referenced an undefined `monthlyCostTrend` variable (a live crash) and rendered fabricated 12-month trend data — **fixed earlier this session**, replaced with a real optimization-run log.
- `ReportsView.jsx` previously used static `mockData.js` templates and a fake `alert("Exporting...")` — **fixed earlier this session**, now real data + real CSV export + real print-to-PDF.
- `AlertsView.jsx`'s backend (`alerts.service.ts`) was 5 hardcoded fake alerts — **fixed earlier this session**, now real threshold-derived alerts.
- Login screen previously accepted any password with no backend check — **fixed this session**, now real auth.

**Performance / large-dataset handling:**
- Dashboard: fixed this audit (was fetching 210K rows, now a single SQL aggregate call).
- **Providers search page still fetches all 210,000 rows** (`?limit=500000`, comment literally says "Request all 210K providers") despite the backend already supporting real `limit`/`offset` pagination. **Not fixed in this audit** — see §23.
- Coverage map: uses a real, appropriately-sized 60-feature GeoJSON endpoint (per-state, not per-provider) — no large-dataset issue here.

**No exposed secrets** in frontend source (`grep` clean). **No accessibility audit was performed** — out of scope for the time available; flagged as untested, not claimed compliant.

---

## 19. Testing Audit

Before this audit: **4 of 7 backend test suites failing** (`network.controller.spec.ts`, `ml.controller.spec.ts`, `ml.service.spec.ts`, `providers.controller.spec.ts`) — all pre-existing NestJS CLI skeleton tests never updated with real constructor dependencies after the controllers gained services.

**Fixed and verified this audit** — added the missing `providers`/mocked dependencies to each. Re-ran: **7/7 test suites pass, 7/7 tests pass.**

Coverage that still doesn't exist:
- Zero test files for `Ai`, `Alerts`, `Analytics`, `Reports`, `Auth`, `Optimization` modules — 6 of 10 backend modules have no tests at all, including the newest and most business-critical ones (auth, optimization run persistence).
- Zero frontend tests — `frontend/package.json` has no test runner installed.
- E2E test file exists (`test/app.e2e-spec.ts`) but only exercises the trivial root route.
- No ML/data pipeline tests (`model.py`/`preprocesssing.py` have no automated tests, only the `if __name__ == '__main__'` manual run path).

**Given the time budget of this audit, I did not write new test suites for the 6 untested modules** — the existing tests were genuinely broken and worth fixing first (done); writing net-new coverage for auth, optimization, alerts, reports, analytics, and AI would be a substantial follow-up effort in its own right, not something to rush alongside everything else in this pass.

**Verdict: PARTIAL, materially improved.** From 43% suite pass rate to 100% suite pass rate, but coverage breadth remains thin.

---

## 20. Cloud Deployment Audit

**Status: NOT READY**

- No `Dockerfile` anywhere (frontend, backend, or ml-service) — confirmed via repo-wide search.
- No `docker-compose.yml`.
- No CI/CD config of any kind (no `.github/workflows`, no `.gitlab-ci.yml`, nothing).
- No health-check endpoint beyond FastAPI's unused `/health` (NestJS has none).
- No graceful shutdown handling in `main.ts`.
- Database URL, JWT secret, and API base URLs are all either `.env`-driven-with-insecure-fallback or flatly hardcoded (`http://localhost:3000` in 12 frontend files).
- Was not even a git repository before this audit (now fixed) — meaning no deployment platform (Vercel, Railway, Render, etc.) could have pulled this repo at all until this session.

**Verdict: NOT READY.** This is a fully local-dev-only setup today. Deploying it requires, at minimum: Dockerfiles or a documented native-deploy process, environment-variable-driven API URLs on the frontend, a real `JWT_SECRET`, and a resolved Prisma migration story (see §14).

---

## 21. Production Readiness

Cutting across all of the above:

- **Can start reliably:** yes — `npm run start:dev` and `npm run dev` both work cleanly, backend and frontend build with zero errors.
- **Data integrity:** the live 210K-row table is real and intact; verified untouched (`SELECT COUNT(*)` = 210,000) before and after every schema change made in this audit.
- **Error handling:** every controller wraps its DB calls in try/catch with a fallback response — consistent, if occasionally silently swallowing failures into mock fallback data rather than surfacing a 500 (a defensibility-vs-honesty tradeoff worth revisiting before real production use, since a caller can't currently tell "real empty result" from "DB connection failed, here's mock data").
- **Logging:** `console.log`/`console.error` only, no structured logger, no log levels, no request tracing.
- **Monitoring:** none.
- **Secrets hygiene:** good in principle (`.env` never committed, no leaked keys found) but the JWT fallback secret is a real gap.

**Verdict: NOT production-ready as a public-facing deployment.** It is genuinely demo-ready and largely honest about what it does and doesn't do.

---

## 22. Scorecard

Scored against actual verified evidence, not code presence. See §2–21 for the reasoning behind each number.

```
------------------------------------------
FINAL ENGINEERING SCORECARD
------------------------------------------
Overall Project Completion:           72%
Frontend Health:                      78%
Backend Health:                       80%
Database / Prisma Health:             65%   (real schema + indexes; migration drift is real risk)
ML Health:                            45%   (real model + honest caveats; disconnected FastAPI; 36% live coverage)
AI Health:                            60%   (real, working chat; LangGraph/tools layer is dead code)
Geographic Access Analysis:           65%   (real geodata; estimated not routed time)
Provider Quality Scoring:             40%   (real input data; no scoring algorithm exists)
Network Adequacy Compliance:          85%   (genuinely computed, verified in 3 places)
Cost Impact Modeling:                 75%   (real math; simpler method than the unused optimizer script)
Optimization:                         55%   (real rule-based, live-computed; not the more sophisticated existing-but-unused algorithm)
Security:                             40%   (real auth system; near-zero route coverage; hardcoded JWT fallback)
Testing:                              35%   (7/7 suites now pass; only 4 of 10 modules have any tests)
Code Health:                          58%   (clean compiles; 885 ESLint type-safety findings, systemic not new)
Cloud Deployment Readiness:           15%   (no Docker, no CI, was not even a git repo)
Production Readiness:                 30%

OVERALL CTS HACKATHON READINESS: 63 / 100
```

Per the interpretation scale provided: **60–69 = Significant work required.** This system is real, mostly honest, and demoable — but not yet at the "strong, minor fixes" tier, primarily because of the deployment/security/testing gaps rather than the core domain logic, which is the strongest part of the codebase.

---

## 23. Remaining Critical Work

In priority order:

1. **Providers search page fetches all 210,000 rows.** Backend already supports `limit`/`offset`; frontend needs real pagination UI. Not attempted in this audit — 888-line active component, too risky to rush.
2. **Wire authentication into every other route.** Add a JWT guard, apply it to all controllers except `/auth/*`, update every frontend `fetch` call to send the token. This is a large, cross-cutting change affecting every module — deliberately not attempted unilaterally in this pass given its blast radius.
3. **Set a real `JWT_SECRET`** before any deployment (`openssl rand -base64 48`, put it in the real environment's secret manager — not in a committed file).
4. **Resolve the Prisma migration drift** (§14) — either accept raw-SQL-only schema management going forward (document it explicitly) or do a proper `prisma db pull` + squash-migration reconciliation with a full backup first.
5. **Backfill the remaining 64% of ML predictions** — requires re-running `preprocesssing.py` against the original CMS source files (`Hospital_General_Information.csv`, `MUP_PHY_R26_P05_V10_D24_Prov.csv`), which are not present in this repo. **BLOCKED**, exact files needed are named in `preprocesssing.py`'s `HOSPITAL_PATH`/`PHYSICIAN_PATH` constants.
6. **Decide the fate of the FastAPI service and LangGraph pipeline.** Either wire them in for real (load the model in `main.py`, add a real `/predict` endpoint, have NestJS call it; import `createAiGraph()` into `AiModule`) or remove them to stop the architecture diagram from overstating what's live. Leaving them as unreferenced-but-present code is the worst of both options for a judged demo — a reviewer who reads the code will find the disconnect.
7. **Add tests** for Auth, Optimization, Alerts, Reports, Analytics, Ai (currently zero coverage on the 6 newest/most business-critical modules).
8. **Add Dockerfiles + a docker-compose.yml** for frontend, backend, and ml-service, plus a basic CI workflow (build + test on push) — currently nothing exists.
9. **Replace 12 hardcoded `http://localhost:3000` frontend URLs** with a build-time environment variable.
10. Fix `ml-service/requirements.txt` to pin the versions that actually work with the pickled model (scikit-learn 1.9.0, numpy 2.x) — the venv was upgraded live during this audit but the requirements file itself wasn't touched.

---

## 24. Recommended Final Demo Flow

Based on what's genuinely real and works reliably, verified live throughout this session:

1. **Login** — register a real employee ID, show it's genuinely rejecting wrong passwords (a quick "let me try the wrong password" moment lands well).
2. **Dashboard** — point out the live coverage map (real per-state markers), the Current-vs-Optimized table (explicitly say "this is querying live Postgres right now, not a static number").
3. **Providers search** — works, just don't dwell on load time with heavy filters (see §23 gap #1).
4. **Coverage Map (full page)** — toggle 30-min access, switch regions, show the real per-state compliance breakdown.
5. **Optimizer** — run a scenario, click "Save to History" — this is a genuinely nice, real feature (persists a full snapshot, comparable later).
6. **History** — open the saved run, show the "compare to live network today" view.
7. **Chatbot** — ask 2–3 of the questions confirmed REAL in §16 (gap analysis, provider review, cost). Avoid the two confirmed-unsupported ones ("why is *this* provider…", "what if we remove *this* provider") unless you want to demonstrate graceful fallback instead.
8. **Alerts** — show the real threshold-derived list, specifically the "optimization run missed target" alert if one exists — it's a nice, real cross-feature integration (History feeds Alerts).
9. **Reports** — generate and export the CSV live.

Have a one-sentence honest answer ready for "is the ML model live?" — yes, trained and now generating real predictions for over a third of the network, with a documented reason the rest isn't covered yet. That's a stronger, more credible answer than either overclaiming or hiding it.

---

## 25. Deployment Checklist

- [ ] Set a real `JWT_SECRET` in the target environment (never commit it)
- [ ] Update `main.ts` CORS allowlist to the real deployed frontend origin
- [ ] Replace all 12 hardcoded `http://localhost:3000` frontend references with an env-driven API base URL
- [ ] Resolve Prisma migration drift (backup the DB first, then either squash-migrate or formally adopt raw-SQL schema management)
- [ ] Add JWT auth guards to all non-`/auth` routes, or explicitly document/accept that the API is open
- [ ] Add Dockerfiles for frontend, backend, ml-service + a docker-compose for local parity with prod
- [ ] Add a CI workflow: `npm run build` + `npx jest` + `npx tsc --noEmit` + `cd frontend && npm run build` on every push
- [ ] Decide and execute on the FastAPI/LangGraph disconnect (§23 item 6) before any external code review
- [ ] Obtain `Hospital_General_Information.csv` and `MUP_PHY_R26_P05_V10_D24_Prov.csv` to complete the remaining 64% of ML prediction backfill, or explicitly scope-freeze at the current 36%
- [ ] Add real pagination to `ProvidersView.jsx` / `providersApi.js`
- [ ] Pin `ml-service/requirements.txt` to scikit-learn 1.9.0 / numpy 2.x (matching the working venv upgraded in this audit)
- [ ] Push this repository to a real remote (it is currently local-only, single initial commit, placeholder git author identity — amend authorship if a specific name/email is required for submission)
