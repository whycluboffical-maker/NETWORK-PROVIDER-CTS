# Provider Network Optimization — Dashboard Feature Specification

## CRITICAL INSTRUCTION FOR CLAUDE / NEXT DEVELOPER

**Do not invent new provider/network numbers just to populate the UI.**

Keep the existing API data and calculations intact.

New dashboard components should consume the existing backend API where possible.

Any metric that is not currently available should be clearly marked for backend integration rather than using hardcoded fake values.

**Preserve the existing working:**
- Map functionality
- Optimization settings
- API integration
- 6 KPI cards (Total Providers, 30-Min Access, Access Compliance, Quality Score, Monthly Cost, Cost Reduction)
- State pagination

---

## 1. Purpose of the Dashboard

The dashboard is the **main decision-making screen** for the Provider Network Optimization system.

It should allow a network manager/CTS validator to quickly understand:

* How large the provider network is (210K providers)
* Whether members have adequate access
* Whether providers are reachable within the **30-minute drive-time requirement**
* Whether provider quality is acceptable
* Where network gaps exist (2,138 providers)
* How much the network currently costs ($15.5M/month)
* What the optimization could improve
* Whether the optimization achieves **95%+ access compliance + 8–12% cost reduction + quality maintained**

The dashboard should feel like an **enterprise healthcare network monitoring and optimization system**.

---

## 2. EXISTING FEATURES (DO NOT BREAK)

### ✅ 6 KPI Cards
- Total Providers: 210K
- 30-Minute Access: 98.2%
- Access Compliance: 98.2% (Target ≥95%)
- Average Quality Score: 3.4/5 (Threshold 3.5)
- Monthly Network Cost: $15.5M
- Cost Reduction: 11.2% (Target 8–12%)

### ✅ Network Coverage Map
- Leaflet.js map
- State markers with provider distribution
- Color-coded by coverage
- Centers on USA

### ✅ Optimization Summary
Current vs Recommended Network comparison with metrics

### ✅ Provider Recommendations
ADD / RETAIN / REVIEW / REMOVE breakdown

### ✅ State Analytics
Paginated table (10 states per page)
- 60 total states
- Compliance %, Quality, Cost, Gaps for each

---

## 3. FEATURES TO ADD (Priority Order)

### PRIORITY 1: Network Health Score

```
NETWORK HEALTH
91 / 100

Components:
- Access       96/100
- Quality      89/100
- Coverage     92/100
- Cost         87/100
```

**Backend requirement:** Calculate composite score from KPI metrics
**Where:** Dashboard header, prominent placement
**Data source:** Existing /dashboard API + simple formula

---

### PRIORITY 2: 30-Minute Access + Map Visualization

Currently shown in KPI card, but needs:

```
30-MINUTE COVERAGE
95.8% of members reached

Requirement: 30-minute drive time (not geographic distance)
```

**Backend requirement:** Geographic/travel-time analysis
**Where:** Dedicated section below KPIs
**Visual:** Heatmap overlay on map showing 30-min coverage zones

---

### PRIORITY 3: Current vs Optimized Impact Table

```
| Metric             | Current  | Optimized | Change |
|--------------------|----------|-----------|--------|
| Total Providers    | 210,000  | 209,889   | -111   |
| Access Compliance  | 98.2%    | 98.4%     | ↑      |
| 30-Minute Access   | 95.8%    | 96.1%     | ↑      |
| Quality Rating     | 3.4/5    | 3.4/5     | →      |
| Monthly Cost       | $15.5M   | $13.8M    | ↓      |
| Cost Reduction     | —        | 11.2%     | ↓      |
| Network Gaps       | 2,138    | 1,950     | ↓      |
```

**Data source:** Existing /optimization API
**Where:** Prominent section showing optimization impact

---

### PRIORITY 4: Network Gap Breakdown + Drill-Down

```
NETWORK GAPS

Geographic gaps        XX
Specialty gaps         XX
Travel-time gaps       XX
Quality gaps           XX

Members affected       XXXX
```

With **"View on Map"** button for each gap

**Types:**
- **Geographic gap:** Insufficient access by location/travel
- **Specialty gap:** Required specialty not adequately available
- **Travel-time gap:** Provider unreachable within 30 minutes
- **Quality gap:** Available providers below quality threshold (3.5)

**Data source:** Extend /optimization API with gap breakdown

---

### PRIORITY 5: Provider Recommendation Explanation ("Why?")

When clicking a recommendation, show:

```
RECOMMENDATION: REVIEW

Quality Score       3.6 / 5     ✓
Travel Time         28 min      ✓
Utilization         41%         ⚠
Specialty           Cardiology

WHY THIS RECOMMENDATION?
- Meets 30-minute access requirement ✓
- Acceptable quality ✓
- Moderate utilization ⚠
- Several alternative providers nearby ⚠

Action: REVIEW
```

For REMOVE:
```
RECOMMENDATION: REMOVE

Quality             2.9/5       ✗
Travel Time         14 min      
Utilization         18%         ✗

Reason:
Low utilization + low quality +
sufficient alternatives nearby
```

**Makes optimization explainable to CTS team**

---

## 4. SECONDARY FEATURES (If Time)

### Provider Quality Distribution Chart
```
PROVIDER QUALITY DISTRIBUTION

5.0–4.5  █████████           (18%)
4.5–4.0  ███████████         (22%)
4.0–3.5  █████████████       (28%)
<3.5     █████               (4%)

Average: 3.4/5
Below threshold: 8,400
```

### Advanced Provider Filters
- Specialty (All, Primary Care, Cardiology, etc.)
- Recommendation (All, Add, Retain, Review, Remove)
- Quality (<3.5, 3.5–4, 4+)
- Travel Time (≤15, 15–30, 30–45, >45 min)
- Utilization (Low, Medium, High)

### At-Risk Providers Filter
```
⚠ Show At-Risk Providers
```

Identifies providers meeting:
- Quality < 3.5
- Travel time > 30 min
- Low utilization
- Specialty/network issues

### Provider Impact Simulation
```
SIMULATE REMOVE: Provider A

Current Network:
- Access: 96.2%
- Cost: $15.5M
- Quality: 3.4

After Removal:
- Access: 95.7%     ⚠ Still compliant
- Cost: $15.3M
- Quality: 3.4
- Members affected: 245
```

### Scenario Optimization Modes
```
⚙ Optimization Mode:
○ Balanced (default)
○ Cost Saving
○ Access First
○ Quality First
```

---

## 5. RECOMMENDED DASHBOARD LAYOUT

```
┌─────────────────────────────────────────────────────┐
│     PROVIDER NETWORK OPTIMIZATION DASHBOARD        │
├─────────────────────────────────────────────────────┤
│                                                     │
│ 👨‍⚕️ 210K | 🚗 98.2% | ✅ 98.2% | ⭐ 3.4/5 | 💰 $15.5M │
│                                                     │
├─────────────────────────────────────────────────────┤
│                                                     │
│          NETWORK HEALTH SCORE: 91/100              │
│          Access 96/100 | Quality 89/100            │
│          Coverage 92/100 | Cost 87/100             │
│                                                     │
├─────────────────────────────────────────────────────┤
│                                                     │
│         30-MINUTE COVERAGE MAP (Interactive)        │
│                                                     │
├────────────────────────┬────────────────────────────┤
│                        │                            │
│ NETWORK GAPS           │ QUALITY DISTRIBUTION       │
│                        │                            │
│ Geographic XX ⤵        │ 4.5+ ████████             │
│ Specialty XX  ⤵        │ 4.0  ██████████           │
│ Travel XX    ⤵        │ 3.5  ████████████         │
│ Quality XX   ⤵        │ <3.5 ████                 │
│                        │                            │
├────────────────────────┴────────────────────────────┤
│                                                     │
│        CURRENT vs OPTIMIZED NETWORK (Impact)       │
│                                                     │
│ Cost:        $15.5M → $13.8M      ↓ 11.2%         │
│ Access:      98.2% → 98.4%        ↑               │
│ 30-Min:      95.8% → 96.1%        ↑               │
│ Quality:     3.4/5 → 3.4/5        →               │
│ Gaps:        2,138 → 1,950        ↓               │
│                                                     │
├────────────────────────┬────────────────────────────┤
│                        │                            │
│ RECOMMENDATIONS        │ OPTIMIZATION TARGETS       │
│ ADD       111          │ Access ≥95%       ✓       │
│ RETAIN    200K         │ 30-Min ≥95%       ✓       │
│ REVIEW    9            │ Quality ≥3.5      ✓       │
│ REMOVE    111          │ Cost 8–12% Saving ✓       │
│                        │                            │
├────────────────────────┴────────────────────────────┤
│                                                     │
│            TOP NETWORK GAPS (Drill-Down)            │
│                                                     │
│ Region    | Specialty | Members | Travel | Action  │
│ Region A  | Cardio    | 245     | 35 min | View   │
│ Region B  | Ortho     | 189     | 38 min | View   │
│ Region C  | Primary   | 156     | 42 min | View   │
│                                                     │
├─────────────────────────────────────────────────────┤
│                 STATE ANALYTICS (Paginated)         │
└─────────────────────────────────────────────────────┘
```

---

## 6. API DATA SOURCES (Existing)

### GET /dashboard
```json
{
  "kpis": {
    "totalProviders": 210000,
    "coveragePercentage": 98.2,
    "accessCompliance": 98.2,
    "qualityScore": 3.4,
    "networkCost": 15500000,
    "costReduction": 11.2
  }
}
```

### GET /network/state-analytics
```json
{
  "total_states": 60,
  "states": [
    {
      "state": "CA",
      "total_providers": 17087,
      "compliance_percentage": 99.1,
      "avg_quality": 3.4,
      "total_network_cost": 1462927,
      "network_gaps": 166
    }
  ]
}
```

### GET /optimization
```json
{
  "analytics": {
    "total_providers": 210000,
    "retained": 200000,
    "reviewed": 9000,
    "gap_risk": 1000
  },
  "providers": [...],
  "network_gaps": [...]
}
```

### GET /alerts
```json
{
  "alerts": [
    {
      "title": "Access Compliance Excellent",
      "severity": "LOW",
      "category": "ACCESS"
    }
  ]
}
```

---

## 7. DO NOT BREAK THESE

- ✅ Existing 6 KPI cards
- ✅ State pagination (10 per page)
- ✅ Leaflet map rendering
- ✅ API integration (/dashboard, /network/state-analytics, /optimization)
- ✅ Real data from 210K provider dataset
- ✅ Responsive design (mobile-friendly)
- ✅ Color-coded status indicators (green/amber/red)

---

## 8. BACKEND ENHANCEMENTS NEEDED

For full feature implementation, backend should provide:

1. **Network Health Score calculation** (composite metric)
2. **30-minute geographic analysis** (travel-time based coverage)
3. **Gap breakdown** (geographic, specialty, travel-time, quality)
4. **Provider impact simulation** (what if we remove provider X?)
5. **Scenario optimization modes** (balanced, cost-saving, access-first, quality-first)

For MVP: Use existing /optimization API data and calculate UI-side where appropriate.

---

## 9. SUCCESS CRITERIA FOR CTS

Dashboard should answer these in <5 seconds:

1. ✅ **Is the network compliant?** (Access ≥95%) → YES
2. ✅ **Is quality maintained?** (Quality ≥3.5) → YES
3. ✅ **Are we achieving cost savings?** (8–12% reduction) → YES (11.2%)
4. ✅ **Where are the gaps?** (Geographic, specialty, travel-time) → See network gaps section
5. ✅ **What should we do?** (Recommendations with explanations) → ADD/RETAIN/REVIEW/REMOVE with "why"

---

## 10. HANDOFF NOTES

**File to modify:** `/Users/andrew/network/frontend/src/components/views/DashboardView.jsx`

**API already connected:** ✅ Dashboard, State Analytics, Optimization, Alerts

**Don't hardcode data** — use existing endpoints.

**Test with real 210K provider dataset** — ensure performance.

**Preserve pagination** — state table shows 10 per page.

**Keep it healthcare-focused** — language should reflect network management, not generic analytics.

---

**Last Updated:** 2026-08-13  
**System:** Provider Network Optimization  
**Dataset:** 210,000 provider records  
**Target:** CTS team decision support  
**Deadline:** August 14, 2026
