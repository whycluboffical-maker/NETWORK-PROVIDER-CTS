#!/bin/bash

# Start all three services for the Provider Network Optimization system
# Run from /Users/andrew/network directory

GREEN='\033[0;32m'
BLUE='\033[0;34m'
NC='\033[0m'

echo ""
echo "🚀 PROVIDER NETWORK OPTIMIZATION SYSTEM"
echo "========================================"
echo ""
echo "Open 3 terminals and run:"
echo ""
echo -e "${BLUE}Terminal 1 - Backend (NestJS):${NC}"
echo "  npm run start:dev"
echo ""
echo -e "${BLUE}Terminal 2 - ML Service (FastAPI):${NC}"
echo "  cd /Users/andrew/network/ml-service"
echo "  source venv/bin/activate"
echo "  python3 main.py"
echo ""
echo -e "${BLUE}Terminal 3 - Frontend (React):${NC}"
echo "  cd /Users/andrew/network/frontend && npm run dev"
echo ""
echo "========================================"
echo -e "${GREEN}Access: http://localhost:5173${NC}"
echo ""
