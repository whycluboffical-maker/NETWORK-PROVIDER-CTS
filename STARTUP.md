# 🚀 CTS Provider Network Optimization - Startup Guide

## Quick Start (One Command)

```bash
cd /Users/andrew/network
chmod +x start-all.sh
./start-all.sh
```

This starts everything automatically:
1. ✅ PostgreSQL (database)
2. ✅ Ollama (LLM - Qwen3:8b)
3. ✅ NestJS Backend (port 3000)
4. ✅ React Frontend (port 5173)

---

## Manual Startup (If needed)

### 1️⃣ Start PostgreSQL
```bash
brew services start postgresql
# Verify: psql -U andrew -d cts_hackathon -c "SELECT COUNT(*) FROM \"ProviderNetworkOptimization\";"
```

### 2️⃣ Start Ollama (LLM)
```bash
# In a separate terminal:
ollama serve

# In another terminal, verify:
curl http://localhost:11434/api/tags | jq .
```

### 3️⃣ Build & Start Backend
```bash
cd /Users/andrew/network
npm run build
npm run start:prod

# Or for development with auto-reload:
npm run start:dev
```

### 4️⃣ Start Frontend
```bash
cd /Users/andrew/network/frontend
npm run dev
```

---

## System URLs

| Service | URL | Port |
|---------|-----|------|
| **Dashboard** | http://localhost:5173 | 5173 |
| **Backend API** | http://localhost:3000 | 3000 |
| **Ollama LLM** | http://localhost:11434 | 11434 |
| **PostgreSQL** | localhost:5432 | 5432 |

---

## Key Endpoints

### Dashboard & Analytics
- `GET /dashboard` - KPI summary (6 cards)
- `GET /providers` - Provider search
- `GET /optimization` - Optimization results
- `GET /network/state-analytics` - State-level breakdown (60 states)
- `GET /alerts` - Network alerts
- `GET /analytics/history` - Historical trends

### AI & Chatbot
- `POST /ai/chat` - Chatbot (Qwen3:8b + real data)

---

## Logs

```bash
# Backend logs
tail -f /tmp/backend.log

# Frontend logs
tail -f /tmp/frontend.log

# Ollama logs
tail -f /tmp/ollama.log
```

---

## Stop All Services

```bash
chmod +x stop-all.sh
./stop-all.sh
```

Or manually:
```bash
pkill -9 -f "node dist/main"  # Backend
pkill -f "vite"               # Frontend
pkill -f "ollama serve"       # Ollama
```

---

## Troubleshooting

### PostgreSQL not running
```bash
brew services start postgresql
# Or if that fails:
pg_ctl -D /usr/local/var/postgres start
```

### Backend won't start
```bash
# Check if port 3000 is in use:
lsof -i :3000
# Kill any existing process:
pkill -9 -f "node dist"
# Rebuild:
npm run build
npm run start:prod
```

### Frontend won't start
```bash
# Check port 5173:
lsof -i :5173
# Kill any existing process:
pkill -f "vite"
# Restart:
cd frontend && npm run dev
```

### Ollama/Qwen3:8b issues
```bash
# Verify model is available:
curl http://localhost:11434/api/tags | jq .

# If model missing, pull it:
ollama pull qwen3:8b

# Check logs:
tail -f /tmp/ollama.log
```

### Backend compilation errors
```bash
npm run build 2>&1 | head -50
# Fix TypeScript errors, then rebuild
npm run build
```

---

## Database

### Database details
```
Host: localhost
Port: 5432
User: andrew
Database: cts_hackathon
Providers: 210,000 records
```

### Connect to database
```bash
psql -U andrew -d cts_hackathon
```

### Query provider count
```sql
SELECT COUNT(*) FROM "ProviderNetworkOptimization";
-- Should return: 210000
```

---

## Development Commands

### Backend
```bash
npm run start:dev      # Watch mode
npm run build          # Compile
npm run test           # Run tests
npm run test:watch    # Watch test mode
```

### Frontend
```bash
cd frontend
npm run dev           # Development server
npm run build         # Production build
npm run preview       # Preview build
```

---

## Environment Variables

If needed, create `.env` file in project root:

```env
DATABASE_URL=postgresql://andrew@localhost:5432/cts_hackathon
OLLAMA_URL=http://localhost:11434
NODE_ENV=production
PORT=3000
```

---

## Performance Monitoring

### Check services status
```bash
# Backend
curl -s http://localhost:3000/dashboard | jq '.kpis'

# Frontend  
curl -s http://localhost:5173 | head -5

# Ollama
curl -s http://localhost:11434/api/tags | jq '.models | length'
```

---

## August 14, 2026 Demo Checklist

✅ PostgreSQL running (210K providers)
✅ Ollama running (Qwen3:8b ready)
✅ Backend compiled and running (all APIs working)
✅ Frontend running (all screens connected)
✅ Dashboard showing 6 KPI cards
✅ Chatbot responding with real data
✅ Alerts generating from live metrics
✅ History showing 12-month trends

---

**Created:** 2026-08-13  
**Status:** Production Ready ✅
