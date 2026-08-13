#!/bin/bash

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}════════════════════════════════════════════════════════${NC}"
echo -e "${BLUE}  CTS Provider Network Optimization - System Startup${NC}"
echo -e "${BLUE}════════════════════════════════════════════════════════${NC}"
echo ""

# Check PostgreSQL
echo -e "${YELLOW}[1/5] Checking PostgreSQL...${NC}"
if pg_isready -h localhost -p 5432 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ PostgreSQL is running${NC}"
else
    echo -e "${RED}✗ PostgreSQL not running${NC}"
    echo -e "${YELLOW}  Start with: brew services start postgresql${NC}"
    exit 1
fi
echo ""

# Start Ollama
echo -e "${YELLOW}[2/5] Starting Ollama (LLM)...${NC}"
if pgrep -f "ollama serve" > /dev/null; then
    echo -e "${GREEN}✓ Ollama already running${NC}"
else
    nohup ollama serve > /tmp/ollama.log 2>&1 &
    sleep 3
    if pgrep -f "ollama serve" > /dev/null; then
        echo -e "${GREEN}✓ Ollama started${NC}"
    else
        echo -e "${RED}✗ Failed to start Ollama${NC}"
        exit 1
    fi
fi

# Verify Qwen3:8b model
echo -e "${YELLOW}[3/5] Verifying Qwen3:8b model...${NC}"
if curl -s http://localhost:11434/api/tags | grep -q "qwen3:8b"; then
    echo -e "${GREEN}✓ Qwen3:8b model available${NC}"
else
    echo -e "${RED}✗ Qwen3:8b model not found${NC}"
    echo -e "${YELLOW}  Pulling model (this may take a few minutes)...${NC}"
    ollama pull qwen3:8b
fi
echo ""

# Start NestJS Backend
echo -e "${YELLOW}[4/5] Starting NestJS Backend (port 3000)...${NC}"
pkill -9 -f "node dist/main" 2>/dev/null
sleep 1
npm run start:prod > /tmp/backend.log 2>&1 &
BACKEND_PID=$!
sleep 5

if curl -s http://localhost:3000/dashboard > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Backend started (PID: $BACKEND_PID)${NC}"
else
    echo -e "${RED}✗ Backend failed to start${NC}"
    echo -e "${YELLOW}  Check logs: tail -f /tmp/backend.log${NC}"
    exit 1
fi
echo ""

# Start React Frontend
echo -e "${YELLOW}[5/5] Starting React Frontend (port 5173)...${NC}"
pkill -f "vite" 2>/dev/null
sleep 1
cd frontend && npm run dev > /tmp/frontend.log 2>&1 &
FRONTEND_PID=$!
sleep 4

if curl -s http://localhost:5173 > /dev/null 2>&1; then
    echo -e "${GREEN}✓ Frontend started (PID: $FRONTEND_PID)${NC}"
else
    echo -e "${RED}✗ Frontend failed to start${NC}"
    echo -e "${YELLOW}  Check logs: tail -f /tmp/frontend.log${NC}"
    exit 1
fi
echo ""

# Summary
echo -e "${BLUE}════════════════════════════════════════════════════════${NC}"
echo -e "${GREEN}✓ All systems operational!${NC}"
echo -e "${BLUE}════════════════════════════════════════════════════════${NC}"
echo ""
echo -e "${YELLOW}Services:${NC}"
echo -e "  🗄️  PostgreSQL     → localhost:5432"
echo -e "  🤖 Ollama (LLM)   → localhost:11434"
echo -e "  🔧 NestJS Backend  → ${GREEN}http://localhost:3000${NC}"
echo -e "  🌐 React Frontend  → ${GREEN}http://localhost:5173${NC}"
echo ""
echo -e "${YELLOW}Endpoints:${NC}"
echo -e "  Dashboard:      ${GREEN}http://localhost:5173${NC}"
echo -e "  API:            ${GREEN}http://localhost:3000${NC}"
echo ""
echo -e "${YELLOW}Logs:${NC}"
echo -e "  Backend:  tail -f /tmp/backend.log"
echo -e "  Frontend: tail -f /tmp/frontend.log"
echo -e "  Ollama:   tail -f /tmp/ollama.log"
echo ""
echo -e "${BLUE}════════════════════════════════════════════════════════${NC}"
echo -e "${YELLOW}Press Ctrl+C to stop all services${NC}"
echo -e "${BLUE}════════════════════════════════════════════════════════${NC}"
echo ""

# Keep script running
wait
