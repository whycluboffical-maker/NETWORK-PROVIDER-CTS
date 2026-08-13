#!/bin/bash

echo "Stopping all services..."

echo "Stopping Backend..."
pkill -9 -f "node dist/main" 2>/dev/null

echo "Stopping Frontend..."
pkill -f "vite" 2>/dev/null

echo "Stopping Ollama..."
pkill -f "ollama serve" 2>/dev/null

echo "✓ All services stopped"
