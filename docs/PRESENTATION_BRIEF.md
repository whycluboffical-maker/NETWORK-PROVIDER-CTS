# Presentation Brief — AI & Database Layer
## CTS Hackathon: Provider Network Optimization Platform

I am presenting the **AI** and **Database** portions of this project.
Below is everything about how they work. Help me understand and rehearse it.

---

## 1. WHAT THE PROJECT IS

A decision-support platform for healthcare provider networks. It helps network
operations teams answer: is our provider network adequate, what does it cost,
where are the gaps, and what should we change?

**Core claim:** every number displayed is computed live from PostgreSQL. The AI
assistant answers questions by querying that same database, so it reports real
figures instead of generating plausible-sounding ones.

### Headline numbers (all verified from the live database)

| Metric | Value |
|---|---|
| Provider records | 210,000 |
| States/territories | 60 |
| Specialties | 106 |
| 30-minute access compliance | 98.2% (target ≥95%) |
| Average quality rating | 3.36 / 5 |
| Average cost per service | $73.65 |
| Providers outside 30-min access | 3,883 |

### Architecture

```
React + Vite frontend
        ↓
NestJS backend (10 modules)
        ↓
PostgreSQL — 210,000 rows   ← single source of truth
        ↓
Qwen 3:8B via Ollama (local) ← only phrases answers, never produces numbers
```

---

## 2. MY PART A — THE DATABASE

### Three tables

| Table | Size | Indexes | Contents |
|---|---|---|---|
| `ProviderNetworkOptimization` | 162 MB | 9 | The 210,000 providers: location, specialty, cost, utilization, drive time, quality, ML prediction |
| `OptimizationRun` | 48 kB | 2 | Saved optimizer scenarios — settings used + resulting network snapshot |
| `User` | 64 kB | 3 | Employee ID + bcrypt password hash |

### Why nine indexes

Every screen filters on the same columns: state, access flag, quality, cost,
drive time, specialty, predicted status. Those are exactly what's indexed.
Without them every dashboard load would full-scan 210,000 rows.

### Design decision 1 — raw SQL, not an ORM at runtime

Nearly every query is an aggregate (`COUNT`, `AVG`, `GROUP BY`, percentiles).
Those are clearer and faster written directly than through an ORM.
Prisma defines the schema; the queries are hand-written SQL.
All queries are **parameterized**, so there is no SQL injection risk.

### Design decision 2 — one shared connection pool

Originally every request opened its own database connection and closed it.
Fine on a laptop, fatal on managed Postgres (RDS) — it exhausts the connection
limit and pays a full TCP + TLS + auth handshake per request.

Now a single shared pool serves the whole application.
**Verified under load: 30 concurrent requests use 10 connections, not 30.**

### Deployment detail

The entire database ships as a **27 MB compressed dump** committed to the repo,
so a fresh environment restores the complete seeded dataset in one
`pg_restore` command — no CSV re-import, no rebuild.

---

## 3. HOW THE DATA WAS BUILT (the pipeline)

Two **real public CMS datasets**. Nothing synthetic.

1. **Sources** — CMS Hospital General Information (quality ratings) + Medicare
   Physician & Other Practitioners (providers, cost, utilization).
2. **Geocoding** — every provider and hospital ZIP mapped to real coordinates
   from an offline ZIP-centroid reference dataset.
3. **Cleaning** — military/APO addresses (state codes AA, AE, AP) removed;
   they have no domestic ZIP centroid and would corrupt distance calculations.
4. **Spatial join** — a BallTree haversine nearest-neighbour search matches each
   provider to their nearest real hospital. That hospital's CMS star rating
   becomes the provider's quality score.
5. **Derived metrics** — cost per service, payment per beneficiary, services per
   beneficiary, drive time, and the 30-minute access flag.

### IMPORTANT CAVEAT — drive time is estimated, not routed

Drive time = straight-line distance ÷ an assumed speed that varies by how rural
the area is (25 mph metro, 35 micropolitan, 45 rural), derived from the CMS RUCA
rural/urban classification.

There is **no live routing engine**, so real road networks and traffic are not
modelled. This is a documented, deliberate choice — I should volunteer it rather
than be caught by it.

---

## 4. MY PART B — THE AI

The key architectural idea: **there are two paths**, chosen by whether we
recognise the question.

1. **Question arrives** — e.g. "What are the top 3 network gaps?"
2. **Intent detection** — matched against nine known question types
   (overview, gaps, cost, cost reduction, provider review, quality/utilization,
   what-if, why-explain, general).
3. **FAST PATH (recognised question)** — runs SQL directly, returns structured
   data the UI renders as cards or tables.
   **Under 100 ms. The LLM is not involved at all.**
4. **REASONING PATH (novel question)** — handed to LangGraph, where the model
   selects a tool, the tool runs real SQL, and the model writes the answer using
   only those results.
5. **Follow-ups** — each answer suggests the next useful question, moving the
   user from data → analysis → decision.

### Why two paths instead of one

The common questions are the ones judges actually ask in a demo — those must be
instant and identical every time, so they never touch the model. The reasoning
path exists for everything we didn't anticipate. Reliability where it matters,
flexibility where it's needed.

### The LangGraph loop — three nodes

```
route    → which tool answers this question?
execute  → run that tool's SQL against Postgres
respond  → explain the real result
```

The model is explicitly instructed never to invent numbers, and only ever sees
genuine query output.

### The five AI tools (each is real SQL)

| Tool | Answers | Returns |
|---|---|---|
| `get_network_overview` | "How's the network doing?" | Totals, access %, quality, cost, gaps |
| `get_gap_analysis` | "Where are the worst gaps?" | States ranked by gap count |
| `get_providers_for_review` | "Who should we review?" | Providers failing quality/access thresholds |
| `get_cost_analysis` | "What's it costing us?" | Current vs optimized cost, savings |
| `compare_states` | "California vs Texas?" | Side-by-side on five metrics |

### A real engineering problem I solved (good story to tell)

Small local models are inconsistent about tool arguments. Qwen would correctly
choose `compare_states` and correctly extract "California" and "Texas" — but
label them `state1`/`state2` instead of the schema's `stateA`/`stateB`, so the
call failed schema validation and the user got an error.

**Fixed two ways:** the routing prompt now lists the exact argument names, and if
a call still fails validation, the arguments are positionally remapped and
retried. The fix is generic, so it protects every tool rather than patching one.

### Live demo example

Asking "Compare California and Texas" returns real figures:
CA has 17,087 providers at 99.1% access; TX has 13,883 at 97.9% with 299 gaps
versus California's 166. Every number came out of Postgres moments earlier.

---

## 5. THE ML MODEL (adjacent to my part — I will get asked)

A **RandomForest classifier** (200 trees, max depth 12, balanced class weights)
sorts each provider into Retain / Review / Gap Risk using twelve features:
specialty, rural-urban code, beneficiaries, services, payment per beneficiary,
services per beneficiary, cost per service, distance to nearest hospital,
drive time, hospital quality rating, ER availability, hospital type.

| Classification | Providers | Share | Meaning |
|---|---|---|---|
| Retain | 182,338 | 86.8% | Meets access, cost and quality bars |
| Review | 23,709 | 11.3% | High cost or low quality — needs human review |
| Gap Risk | 3,953 | 1.9% | Outside the 30-minute access window |

### Two caveats I must own, not hide

**1. The labels are rule-derived (target leakage).**
CMS publishes no ground truth for "should this provider stay in the network,"
so the training target was constructed from access/cost/quality thresholds.
The model therefore largely **re-derives that rule** rather than discovering
independent signal. This limitation is written into the training script itself.

**2. Predictions cover only 36% of rows.**
75,543 of 210,000 providers carry real model output. The remaining rows are
missing `distanceToNearestHospitalMiles` in the source data. Rather than guess,
those rows were left unscored. Filling the gap requires re-running the pipeline
against the original CMS source files, which aren't in the repo.

That is a **data-completeness limit, not a modelling failure** — and leaving the
gap visible is more honest than fabricating predictions to fill it.

---

## 6. HONEST STATUS OF EVERY CAPABILITY

| Area | Status | Where it stands |
|---|---|---|
| Network adequacy compliance | REAL | Computed live in three independent places, all agreeing |
| Cost modelling | REAL | Genuine arithmetic on live aggregates, nothing hardcoded |
| AI grounding | REAL | Every figure originates in SQL |
| Geographic access | PARTIAL | Real coordinates + spatial join; drive time estimated, not routed |
| ML predictions | PARTIAL | Real model, 36% coverage, rule-derived labels |
| Quality scoring | PARTIAL | Real CMS hospital ratings, but passed through — no multi-factor scoring algorithm |
| API authentication | GAP | Login and JWT work, but no guard yet enforces them on other routes |
| Provider list payload | GAP | Loads all 210K rows client-side; needs server-side pagination |

**How to frame this:** "We were deliberate about separating what's genuinely
computed from what's still approximate, and everything approximate is documented
rather than dressed up."

---

## 7. LIKELY QUESTIONS AND MY ANSWERS

**Q: Is this real data or synthetic?**
Entirely real — two public CMS datasets, 210,000 provider records, real
ZIP-centroid coordinates, real hospital quality ratings. The only estimated
value is drive time.

**Q: How do you know the AI isn't hallucinating numbers?**
It structurally can't. Tools run SQL, and the model only ever receives real
query output with an explicit instruction not to invent figures. The most
common questions bypass the model entirely and return SQL results directly.

**Q: Why a local model instead of a cloud API?**
Healthcare provider data — keeping inference on-premise avoids sending it to a
third party. Qwen 3:8B runs through Ollama. Trade-off is latency: fast-path
answers are instant, reasoning answers take longer.

**Q: Why is 30-minute access 98.2% if there are compliance issues?**
That's the network-wide figure. Per-state it varies sharply — Maine 85.4%,
Alaska 89.4%, Wyoming 90.8%, all below the 95% requirement. That state-level
breakdown is exactly what the alerts surface.

**Q: Can this scale beyond 210,000 records?**
The database layer, yes — everything is indexed aggregates and the connection
pool is in place. The known bottleneck is the provider list page, which loads
the full dataset into the browser instead of paginating. Identified and scoped.

**Q: What would you do next with more time?**
Three things in order: enforce the auth guard across all API routes, paginate
the provider list server-side, and swap the drive-time estimate for a real
routing engine (OSRM or Google). All three are documented with effort estimates.

**Q: What was the hardest technical problem?**
The tool-argument mismatch with the local model (section 4) — it produced
correct reasoning but malformed calls, which is a subtle failure mode because
the model *looks* like it's working.

---

## 8. PRE-DEMO CHECKLIST

- [ ] Start Ollama: `ollama serve` — without it, fast-path answers still work
      but open-ended questions fail
- [ ] Start backend: `npm run start:dev` (port 3000)
- [ ] Start frontend: `cd frontend && npm run dev` (port 5173)
- [ ] Verify database: should return 210000 rows
- [ ] Demo chatbot questions that hit the fast path (instant, reliable):
      "What are the top 3 network gaps?" / "Which providers should we review?"
      / "Where can we reduce network cost?"

---

## WHAT I WANT FROM YOU (ChatGPT)

Please help me by:
1. Quizzing me on this material with realistic judge questions
2. Telling me if any explanation above sounds weak or hand-wavy
3. Helping me tighten my 60-second opening summary
4. Flagging anything a technical judge would likely challenge
