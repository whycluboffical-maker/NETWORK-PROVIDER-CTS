# Provider Page — Feature Specification

## CRITICAL INSTRUCTION FOR CLAUDE / NEXT DEVELOPER

**The Providers page is NOT just a directory.**

It is a **decision-support tool for network optimization**.

Each provider should be evaluated and actionable, not just displayed as raw data.

Keep existing:
- ✅ Search functionality
- ✅ Provider list table (50 per page)
- ✅ Real data from 210K provider dataset
- ✅ Pagination

Do NOT hardcode provider data — use existing `/providers` API.

---

## 1. Purpose: Provider-Level Analysis

The main purpose of the Providers page is to let the network manager **view, analyze, and make decisions about individual providers**.

Instead of treating 200K+ providers as a simple directory, evaluate each provider based on:

- **Quality** (does it meet 3.5/5 threshold?)
- **Geographic Access** (30-minute travel time?)
- **Utilization** (how heavily is it used?)
- **Network Role** (what specialty/gap does it fill?)
- **Optimization Recommendation** (add/retain/review/remove?)

For each provider, show:

```
Provider Name
Provider ID / NPI
Specialty
Location
Quality Score (X.X/5)
Travel Time (X min)
Utilization (X%)
Recommendation (RETAIN/REVIEW/REMOVE/ADD)
```

Example:

```
Dr. ABC Medical Center
ID: P10293
Specialty: Cardiology
Location: Chennai
Quality: 4.4/5      ✓
Travel: 18 min      ✓
Utilization: 72%    ✓
Decision: RETAIN    ✓
```

---

## 2. Search Provider

Add a search box that searches across:

- **Provider name**
- **Provider ID / NPI**
- **Specialty**
- **Location (city/state)**

Example:

```
Search: "Cardiology"
→ Shows all cardiology providers
```

```
Search: "Chennai"
→ Shows all providers in Chennai
```

```
Search: "P10293"
→ Shows specific provider by ID
```

### Why?

With 200K+ providers, manual searching is impossible. Search lets the manager find **problematic or important providers** instantly.

**Data source:** Existing `/providers` API with query parameters

---

## 3. Provider Filters

Add filter dropdowns for:

### Specialty
```
Primary Care
Cardiology
Orthopedics
Pediatrics
Neurology
... (all specialties in dataset)
```

### Quality Score
```
Below 3.5          (below threshold)
3.5–4.0            (acceptable)
Above 4.0          (good)
```

### Travel Time / Access
```
≤15 min            (excellent access)
15–30 min          (acceptable access)
30–45 min          (marginal access)
>45 min            (poor access)
```

### Recommendation
```
ADD                (optimization wants to add)
RETAIN             (keep this provider)
REVIEW             (needs analysis)
REMOVE             (candidate for removal)
```

### Utilization
```
Low                (<33%)
Medium             (33–66%)
High               (>66%)
```

### Network Status
```
At Risk            (see "At-Risk Providers" section)
Recommended        (top performers)
All
```

### Why?

The network manager can instantly filter to:
- "Show me all low-quality cardiology providers"
- "Show me all providers with poor travel access in Texas"
- "Show me all high-utilization providers recommended for review"

This turns a massive dataset into **actionable subsets**.

---

## 4. Provider Information in Table

Each row should display:

| Column | Example | Purpose |
|--------|---------|---------|
| **Name** | Dr. ABC | Provider identity |
| **Specialty** | Cardiology | Service type |
| **Location** | Chennai, TN | Geographic position |
| **Quality** | 4.4/5 | Quality score (threshold 3.5) |
| **Travel** | 18 min | Access (≤30 min required) |
| **Utilization** | 72% | How heavily used |
| **Members Served** | 1,240 | Network impact |
| **Recommendation** | RETAIN | Optimization decision |

---

## 5. Quality Score ⭐

Show each provider's quality metric.

Example:

```
Quality
4.6 / 5
```

With interpretation:

```
4.6/5  → ✓ Good (above 3.5 threshold)
3.8/5  → ✓ Acceptable (meets minimum)
3.2/5  → ⚠ Below threshold (3.5)
2.1/5  → ❌ Poor
```

The configured minimum threshold is **3.5/5**.

### Why?

The optimization must reduce cost **without sacrificing provider quality**.

Quality score is the primary metric preventing the system from blindly removing good providers for cost savings.

**Data source:** `nearestHospitalQualityRating` from `/providers` API

---

## 6. 30-Minute Travel Time 🚗

For each provider/access relationship, show the estimated travel time.

Example:

```
Travel Time
18 min
```

Interpretation:

```
≤30 min  → ✓ Meets access requirement
>30 min  → ⚠ Potential access gap
```

This directly connects the Providers page to the **geographic-access requirement in the use case**.

### Why?

The use case explicitly requires: **"Geographic access analysis (30-minute drive time)"**

Showing travel time reminds the user that distance/access matters for network adequacy.

**Data source:** `driveTimeMinutesEst` from `/providers` API

---

## 7. Utilization

Show how heavily a provider is being used.

Example:

```
Utilization
72%
```

Possible interpretation:

```
Low utilization (20%)
    ↓
Provider isn't being used much
    ↓
May be a candidate for REVIEW or REMOVE
    ↓
BUT: Only if quality/access requirements stay met

High utilization (85%+)
    ↓
Provider is heavily relied upon
    ↓
Removal would significantly impact network
```

### Why?

A provider with very low utilization may be:
- Redundant (other providers nearby)
- Undermarketed (real issue)
- Not suitable for the patient population

But low utilization alone should **never** trigger automatic removal.

It should be considered **together with** access, quality, specialty, and cost.

**Data source:** `servicesPerBeneficiary` or calculated from `/providers` API

---

## 8. Recommendation / Decision ⭐⭐⭐

Every provider should have an optimization recommendation.

```
🟢 RETAIN
🟡 REVIEW
🔴 REMOVE
🔵 ADD
```

### RETAIN

Provider is valuable to the network.

Reasons might include:

```
✓ High quality (>4.0)
✓ Good utilization (>60%)
✓ Important specialty
✓ Provides access to underserved area
✓ High member satisfaction
```

### REVIEW

Provider needs further analysis before deciding.

Reasons might include:

```
⚠ Moderate quality (3.5–4.0)
⚠ Moderate utilization (30–60%)
⚠ Some alternative providers nearby
⚠ Specialty may be over-represented
```

### REMOVE

Provider may be a candidate for removal.

**BUT ONLY IF:**
```
✗ Removing does NOT violate 95%+ access
✗ Removing does NOT violate 3.5+ quality threshold
✗ Removing does NOT leave specialty gaps
```

Reasons might include:

```
Low quality (<3.5)
Low utilization (<20%)
High cost
Multiple excellent alternatives nearby
```

### ADD

The optimization identifies a need to add a provider.

Reasons might include:

```
📍 Geographic gap (no providers within 30 min)
🏥 Specialty gap (insufficient cardiologists in area)
📈 High demand (existing providers over-capacity)
```

---

## 9. "Why?" Recommendation Explanation ⭐⭐⭐

**This is the single most important feature to add.**

When the user clicks a provider or its recommendation, show **why the system made that recommendation**.

Example:

```
PROVIDER: ABC Cardiology Medical Center

ID: P10293
Specialty: Cardiology
Location: Chennai, TN

CURRENT METRICS
Quality Score       3.6 / 5        ✓ Meets threshold
Travel Time         28 min         ✓ Within 30-min access
Utilization         41%            ⚠ Moderate use
Members Served      520
Cost/Year           $245K

RECOMMENDATION
🟡 REVIEW

WHY?

✓ Within 30-minute access requirement
✓ Meets minimum quality threshold (3.5)
⚠ Moderate utilization (41%)
⚠ Multiple alternative providers nearby
📍 Specialty may be over-represented in this region

Reason:
Provider is currently adequate for network requirements but
has moderate utilization with nearby alternatives. Recommend
monitoring utilization trends. No immediate action needed.

NEXT STEPS
- Monitor utilization quarterly
- Review market dynamics for cardiology in Chennai
- Keep if utilization >50%
```

Another example:

```
PROVIDER: XYZ Primary Care Clinic

RECOMMENDATION
🔴 REMOVE

Quality Score       2.1 / 5        ❌ Below threshold
Travel Time         32 min         ⚠ Beyond 30-min access
Utilization         8%             ❌ Very low use
Members Served      45
Cost/Year           $180K

WHY?

❌ Quality below 3.5 threshold
❌ Access time exceeds 30 minutes
❌ Very low utilization
✓ Excellent alternatives within 15 minutes

Reason:
Provider does not meet network quality or access requirements.
Removing would NOT reduce overall access or quality. Recommend
removal and reallocation of resources.

IMPACT OF REMOVAL
Access Compliance   96.2% → 96.1%   ✓ Still compliant
Quality            3.4 → 3.4       → No change
Cost               $15.5M → $15.3M ↓ $200K savings
```

### Why?

This makes the system **explainable**.

When CTS asks: "Why did your system recommend removing this provider?"

Your application can **answer with evidence**.

This builds trust and justifies recommendations.

---

## 10. Provider Details Panel

When clicking a provider row, open a side panel/modal showing detailed information.

```
╔═══════════════════════════════════════╗
║  ABC Cardiology Medical Center        ║
╠═══════════════════════════════════════╣
║                                       ║
║  Provider ID: P10293                  ║
║  Specialty: Cardiology                ║
║  Location: Chennai, Tamil Nadu        ║
║  Address: 123 Main Street             ║
║                                       ║
║  QUALITY SCORE                        ║
║  ⭐ 4.6 / 5                            ║
║  Threshold: 3.5 ✓ Exceeds             ║
║                                       ║
║  ACCESS TIME                          ║
║  🚗 18 minutes                         ║
║  Target: ≤30 min ✓ Compliant         ║
║                                       ║
║  UTILIZATION                          ║
║  📊 72%                                ║
║  Status: High Use                     ║
║                                       ║
║  NETWORK ROLE                         ║
║  Members Served: 1,240                ║
║  Market Share: 4.2%                   ║
║  Specialty Coverage: 8.7%             ║
║                                       ║
║  RECOMMENDATION                       ║
║  🟢 RETAIN                             ║
║                                       ║
║  [View on Map] [Simulate Removal]     ║
║                                       ║
╚═══════════════════════════════════════╝
```

**Data source:** Existing `/providers/:id` API

---

## 11. Provider Location Map 🗺️

When a provider is selected, show its location on the map.

Also show:
- **Nearby providers** (within 30 min)
- **Geographic gaps** (if any)
- **Competitor providers** (alternative specialists)

Example:

```
             Provider B (🟢 Retain)
                 ●
                  \
                   \  8 km
Provider C 🟢 — ● — ● Provider A (selected)
(🟡 Review)      |       (🟢 Retain)
                 |
                 | 32 km
                 ●
         Provider D (🔴 Remove)
```

### Why?

This helps the network manager understand:

> "Why is this provider geographically important?"

Visualization makes the geographic-access requirement tangible.

**Integration:** Connect to existing map component, add provider markers

---

## 12. Provider Impact Simulation ⭐⭐⭐

This is a **powerful feature** that demonstrates network-aware decision-making.

Add buttons:

```
[Simulate Removal] [Simulate Adding Provider]
```

### Simulate Removal

Show potential impact of removing this provider.

Example:

```
SIMULATE REMOVAL

Current Network
- Access Compliance    96.2%
- Quality              4.1
- Monthly Cost         $15.5M
- Total Providers      210,000

After Removing This Provider
- Access Compliance    95.8%  ⚠ Below target
- Quality              4.0    ✓ Maintained
- Monthly Cost         $15.3M ↓ Savings
- Total Providers      209,999

RESULT: ❌ NOT RECOMMENDED
Access falls below 95% compliance.
Removal would harm network adequacy.
```

Or:

```
After Removing This Provider
- Access Compliance    96.1%  ✓ Still compliant
- Quality              3.4    ✓ Maintained
- Monthly Cost         $15.2M ↓ $300K savings
- Total Providers      209,999

RESULT: ✓ SAFE TO REMOVE
All requirements maintained.
Projected savings: $300K/year
```

### Why?

This demonstrates that your system doesn't blindly remove providers for cost savings.

It proves the system is **constrained by access and quality requirements**.

This is exactly the kind of evidence CTS needs to trust your recommendations.

---

## 13. At-Risk Providers ⚠️

Add a filter/button:

```
⚠ Show At-Risk Providers
```

Identify providers that may require attention because of combinations like:

```
Quality < 3.5 threshold           (below standard)
AND/OR
Travel time >30 minutes           (access issue)
AND/OR
Utilization <20%                 (very low use)
AND/OR
Specialty gap or over-supply      (network issue)
```

Example result:

```
42 PROVIDERS REQUIRING REVIEW

- 12 have quality below 3.5
- 8 have travel time >30 minutes
- 18 have low utilization
- 4 have specialty issues
```

The manager can immediately focus on problematic providers.

**Data source:** Calculated from existing `/providers` data

---

## 14. Provider Optimization Score (Optional)

Optionally give each provider a composite score.

Example:

```
Optimization Score

87 / 100

Components:
- Quality         (90/100)
- Access          (95/100)
- Utilization     (72/100)
- Specialty Value (88/100)
- Cost Efficiency (85/100)
```

This is **your application's decision score**, not a CMS metric.

The UI should clearly explain how the score is calculated.

### Why?

It gives the manager a single number to understand provider value.

But **do not use this as the only decision criterion** — always explain with detailed metrics.

---

## 15. Pagination / Performance 🔧

**CRITICAL for scalability:**

Your dataset contains **210K providers**.

Do NOT load all 210,000 rows into the browser at once.

Use server-side pagination:

```
GET /providers?page=1&limit=50
GET /providers?page=2&limit=50
...
```

Display pagination controls:

```
[◄ Prev] Page 1 of 4200 [Next ►]
Showing 50 providers per page
```

This is important because:
- ✓ Keeps UI responsive
- ✓ Reduces memory usage
- ✓ Matches professional applications
- ✓ Shows architectural maturity

---

## 16. Full Provider Page Flow

The complete user journey should be:

```
                   210K+ PROVIDERS
                          ↓
              ┌─────────────────────┐
              │   SEARCH / FILTER   │
              │ Specialty, Quality, │
              │ Travel Time, Risk   │
              └─────────────────────┘
                          ↓
              ┌─────────────────────┐
              │  PROVIDER TABLE     │
              │  Paginated 50/page  │
              │  Click to select    │
              └─────────────────────┘
                          ↓
          ┌───────────────┴───────────────┐
          ↓                               ↓
    ┌──────────────┐          ┌──────────────────┐
    │PROVIDER DETAIL│         │  PROVIDER MAP    │
    ├──────────────┤          ├──────────────────┤
    │Quality/Access│          │ Location marker  │
    │Utilization   │          │ Nearby providers │
    │Network Role  │          │ Geographic gaps  │
    │              │          │                  │
    │RECOMMENDATION│          └──────────────────┘
    │+ WHY?        │
    │              │
    │[Simulate]    │
    └──────────────┘
           ↓
    ┌──────────────────┐
    │ IMPACT ANALYSIS  │
    │ If removed:      │
    │ Access: 96.2%→?% │
    │ Cost: -$XXX/yr   │
    │ Quality: OK?     │
    │                  │
    │ Safe? Yes/No     │
    └──────────────────┘
```

---

## 17. The Business Case (For CTS)

When CTS asks: **"What is your Providers page?"**

Answer:

> **"The Providers page is our provider-level analysis layer. Instead of treating the 200K+ provider records as a simple directory, we evaluate each provider based on quality, geographic accessibility, utilization, and network role. The system provides an actionable recommendation (RETAIN / REVIEW / REMOVE / ADD) along with an explanation of why. We can simulate the impact of any decision on network access and cost. This turns a massive provider dataset into a decision-support tool that respects the 95%+ access requirement, 3.5+ quality threshold, and 8–12% cost-saving target."**

That frames the Providers page as **strategic infrastructure**, not just UI.

---

## 18. Existing Features (Do NOT Break)

- ✅ Search box
- ✅ Provider list table
- ✅ Real `/providers` API integration
- ✅ Pagination (50 providers per page)
- ✅ Responsive design
- ✅ Filter by specialty / quality

---

## 19. API Requirements

The existing `/providers` API already provides:

```json
{
  "id": "npi_value",
  "name": "Provider Name",
  "specialty": "Cardiology",
  "location": "Chennai, TN",
  "qualityScore": 4.4,
  "driveTime": 18,
  "utilization": 72,
  "recommendedStatus": "RETAIN",
  "reason": "..."
}
```

For new features, the backend should extend this to include:

- Recommendation explanation (WHY)
- Members served
- Impact simulation data
- At-risk status
- Optimization score (optional)

---

## 20. Priority Implementation Order

1. **Quick wins** (existing data):
   - Better recommendation display (RETAIN/REVIEW/REMOVE/ADD badges)
   - Quality score coloring (green/amber/red by 3.5 threshold)
   - Travel time indicator (≤30 min vs >30 min)

2. **Medium effort** (API extension):
   - "Why?" recommendation explanation
   - Provider details panel
   - At-risk provider filter

3. **High impact** (backend + UI):
   - Impact simulation (what if we remove this provider?)
   - Provider location on map
   - Optimization score

---

## 21. Success Criteria

The Providers page should allow CTS to:

1. ✅ Find a specific provider (search)
2. ✅ Understand why a recommendation was made (WHY?)
3. ✅ See the impact of a decision before applying it (simulate)
4. ✅ Filter to providers needing attention (at-risk)
5. ✅ Understand how a provider fits geographically (map)
6. ✅ Navigate 210K records efficiently (pagination)

---

**Last Updated:** 2026-08-13  
**System:** Provider Network Optimization  
**Dataset:** 210,000 provider records  
**Target User:** CTS network managers  
**Deadline:** August 14, 2026
