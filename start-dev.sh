#!/bin/bash
# CaterPro ERP - Quick Start Script

set -e
echo "🍽  Starting CaterPro ERP Development Environment"
echo "=================================================="

# Check PostgreSQL
echo "→ Checking PostgreSQL..."
if command -v psql &> /dev/null; then
    psql -U postgres -c '\l' > /dev/null 2>&1 && echo "  ✓ PostgreSQL is running" || echo "  ✗ Start PostgreSQL first"
else
    echo "  ℹ  Using docker-compose for PostgreSQL"
    docker-compose up -d postgres
    echo "  Waiting for PostgreSQL to be ready..."
    sleep 5
fi

# Backend
echo ""
echo "→ Starting Spring Boot backend (port 8080)..."
cd backend
mvn spring-boot:run -q &
BACKEND_PID=$!
echo "  Backend PID: $BACKEND_PID"
cd ..

# Wait for backend
echo "  Waiting for backend to start..."
sleep 15

# Frontend
echo ""
echo "→ Starting React frontend (port 5173)..."
cd frontend
npm install --silent
npm run dev &
FRONTEND_PID=$!
cd ..

echo ""
echo "=================================================="
echo "✅ CaterPro ERP is running!"
echo ""
echo "  Frontend:   http://localhost:5173"
echo "  Backend:    http://localhost:8080"
echo "  Swagger UI: http://localhost:8080/swagger-ui.html"
echo ""
echo "  Login: admin / admin123"
echo ""
echo "Press Ctrl+C to stop all services"
echo "=================================================="

# Wait for Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" INT
wait