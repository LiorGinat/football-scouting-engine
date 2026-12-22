$Root = "C:\Users\liorg\Desktop\football-scouting-engine"

# 1. Start DB and Redis in Docker
Set-Location $Root
Write-Host "Starting db and redis via Docker Compose..." -ForegroundColor Cyan
docker compose up -d db redis

# 2. Start Backend (FastAPI) in a new PowerShell window
Write-Host "Starting Backend on http://127.0.0.1:18080 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-ExecutionPolicy -Scope Process -ExecutionPolicy RemoteSigned; Set-Location '$Root'; & '.\venv\Scripts\Activate.ps1'; Set-Location '$Root\backend'; uvicorn main:app --reload --host 127.0.0.1 --port 18080"
)

# 3. Start Frontend (Vite) in a new PowerShell window
Write-Host "Starting Frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList @(
    "-NoExit",
    "-Command",
    "Set-Location '$Root\frontend'; npm run dev"
)

Write-Host "All services launched!" -ForegroundColor Green
Write-Host "Backend docs: http://127.0.0.1:18080/docs"
Write-Host "Frontend app: http://localhost:5173"