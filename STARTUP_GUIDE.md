# Provider Network Optimization - Startup Guide

**Deadline:** August 14, 2026

---

## Architecture

```
┌─────────────────────────────────────────────────┐
│  NestJS Backend (Port 3000)                      │
│  ├── Providers Module                           │
│  ├── Network Module                             │
│  ├── ML Module (AI Integration)                 │
│  ├── Optimization Module                        │
│  └── Database (Prisma + PostgreSQL)             │
└─────────────────────────────────────────────────┘
         ↓
┌─────────────────────────────────────────────────┐
│  PostgreSQL Database (5432)                      │
│  └── ProviderNetworkOptimization (42k records)  │
└─────────────────────────────────────────────────┘
         
┌─────────────────────────────────────────────────┐
│  FastAPI ML Service (Port 8001) - Optional      │
│  └── Model predictions for new providers        │
└─────────────────────────────────────────────────┘
```

---

## Quick Start

### 1. Install Dependencies
```bash
cd /Users/andrew/network
npm install
```

### 2. Set Up Database (if not done)
```bash
# Create PostgreSQL database
createdb cts_hackathon

# Run migrations
npx prisma migrate dev
```

### 3. Load Data (if not done)
```bash
# Load 42k provider records with ML predictions
DATABASE_URL="postgresql://andrew@localhost:5432/cts_hackathon?schema=public" npx tsx load-data.ts

# Load optimized network reference
DATABASE_URL="postgresql://andrew@localhost:5432/cts_hackathon?schema=public" npx tsx load-optimized-network.ts
```

### 4. Start NestJS Backend
```bash
npm run start:dev
# Server runs on http://localhost:3000
```

### 5. (Optional) Start FastAPI ML Service
```bash
cd ml-service
pip install -r requirements.txt
python main.py
# API runs on http://localhost:8001
```

---

## API Endpoints

### Health & Status
- `GET /api/ml/health` — Service health check

### Provider Queries
- `GET /api/ml/provider/:id` — Get single provider with predictions
- `GET /api/ml/network/optimized?limit=100&offset=0` — Get optimized providers (Retain status)
- `GET /api/ml/providers/status/:status` — Get providers by status (Retain/Review/Gap)
- `GET /api/ml/search?state=NY&specialty=10&limit=50` — Search by state & specialty

### Analytics
- `GET /api/ml/analytics` — Network optimization KPIs
  - Geographic access compliance %
  - Cost reduction metrics
  - Quality ratings
  - Provider distribution by status

### Example Queries
```bash
# Get optimized network
curl "http://localhost:3000/api/ml/network/optimized?limit=10"

# Search NY providers
curl "http://localhost:3000/api/ml/search?state=NY&limit=20"

# Get analytics
curl "http://localhost:3000/api/ml/analytics"

# Get Review status providers (high priority)
curl "http://localhost:3000/api/ml/providers/status/Review?limit=50"
```

---

## Data Summary

| Metric | Value |
|--------|-------|
| Total Providers | 42,000 |
| Optimized Network | 38,099 |
| Database Table | `ProviderNetworkOptimization` |
| ML Model | `final_model_200k.pkl` (31MB) |
| Predictions Included | Yes (in database) |
| Access Compliance Target | 95%+ |
| Cost Reduction Target | 8-12% |

---

## Database Schema

```sql
CREATE TABLE "ProviderNetworkOptimization" (
  id INT PRIMARY KEY,
  -- Demographics
  specialtyEnc INT,
  ruralUrbanCode FLOAT,
  providerCity VARCHAR,
  providerState VARCHAR,
  
  -- Utilization
  totalBeneficiaries FLOAT,
  totalServices FLOAT,
  paymentPerBeneficiary FLOAT,
  servicesPerBeneficiary FLOAT,
  costPerService FLOAT,
  
  -- Access
  distanceToNearestHospitalMiles FLOAT,
  driveTimeMinutesEst FLOAT,
  accessWithin30min INT,
  
  -- Quality
  nearestHospitalQualityRating FLOAT,
  nearestFacilityName VARCHAR,
  nearestHospitalType VARCHAR,
  
  -- ML Predictions
  actualStatus VARCHAR,
  predictedStatus VARCHAR,
  predictionConfidence FLOAT,
  probGapRisk FLOAT,
  probRetain FLOAT,
  probReview FLOAT,
  
  -- Metadata
  createdAt TIMESTAMP,
  updatedAt TIMESTAMP
);
```

---

## Troubleshooting

### Database not found
```bash
# Create database
createdb cts_hackathon
```

### Port 3000 already in use
```bash
# Use different port
PORT=3001 npm run start:dev
```

### Prisma migration issues
```bash
# Reset database (careful!)
npx prisma migrate reset

# Or push schema directly
npx prisma db push
```

### FastAPI connection error
- Ensure FastAPI is running on port 8001
- Check `/ml-service/main.py` configuration
- ML endpoints are optional for MVP

---

## Testing

```bash
# Compile check
npx tsc --noEmit

# Build
npm run build

# Run tests
npm test

# E2E tests
npm run test:e2e
```

---

## Production Checklist

- [ ] Environment variables configured (`.env`)
- [ ] Database backup created
- [ ] SSL/TLS certificates installed
- [ ] API rate limiting enabled
- [ ] Authentication added (if needed)
- [ ] Monitoring/logging setup
- [ ] CI/CD pipeline configured
- [ ] Load testing completed

---

## Key Features Ready

✅ **42,000 provider records loaded**
✅ **ML predictions in database**
✅ **Optimized network identified (38k providers)**
✅ **API endpoints for queries**
✅ **Geographic access analysis**
✅ **Cost metrics calculated**
✅ **Quality ratings included**
✅ **Search & filter capabilities**

---

## Next Steps (Post August 14)

1. Add authentication (JWT/OAuth)
2. Set up FastAPI async processing
3. Add caching layer (Redis)
4. Build frontend UI (React)
5. Set up monitoring (Prometheus/Grafana)
6. Add more advanced analytics
7. Implement real-time updates via WebSocket

---

**Status:** Ready to deploy ✅
**Last Updated:** 2026-08-13
**Deadline:** August 14, 2026
