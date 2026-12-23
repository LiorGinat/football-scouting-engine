# Football Scouting Engine

A full-stack football scouting and player similarity platform covering Europe's top 5 leagues (2024–2025 season). Uses vector similarity search across per-90 statistics to surface stylistically similar players.

You can try this project in two ways: directly in the browser via the **Live Demo** below, or by running it **locally** on your machine (see [Getting Started](#getting-started-run-locally)).

**Live Demo:** [football-scouting-engine.vercel.app](https://football-scouting-engine.vercel.app/)

> **Live Demo Note:** The deployed version runs on a free-tier cloud instance. The first request after a period of inactivity may take ~20–40 seconds due to a cold start; subsequent queries are fast.

## Features

- **Similarity Search:** Ranks players by cosine similarity across 22 normalized per-90 statistics using `pgvector` (HNSW index).
- **Filtering:** Filter similar players by max age, position, league, minimum full 90s played, and top-N result limit.
- **Compare Players:** Side-by-side comparison of key performance metrics.
- **Player Profile & Scatter Plot:** Individual statistical breakdowns and interactive league-wide visualizations.
- **UI/UX:** Dark-mode interface with club and league logos, color-coded position badges (`DF` green, `MF` orange, `FW` red), and dual-position support.

## Tech Stack

- **Backend & Data:** Python, FastAPI, pandas, PostgreSQL with `pgvector` (HNSW cosine index)
- **Caching:** Redis
- **Frontend:** React, Vite, Tailwind CSS
- **Assets:** Python scripts using ESPN API/CDN for club and league logos (`fetch_logos.py`, `fetch_league_logos.py`)

## Getting Started (Run Locally)

### Prerequisites

- **Docker Desktop** (for PostgreSQL with `pgvector` and Redis)
- **Python 3.10+** (with a `venv` virtual environment and dependencies installed)
- **Node.js 18+** (for the React + Vite frontend)

### Quick Start (Windows / PowerShell)

Run the startup script from the project root to launch Docker services, the FastAPI backend, and the Vite frontend together (replace `start.ps1` with your script's filename if different):

```powershell
.\start.ps1
```

Once running:
- **Frontend:** `http://localhost:5173`
- **Backend API Docs:** `http://127.0.0.1:18080/docs`

### Manual Start (macOS / Linux or without the script)

1. Start PostgreSQL and Redis:
   ```bash
   docker compose up -d db redis
   ```

2. Start the backend (FastAPI):
   ```bash
   source venv/bin/activate   # Windows: .\venv\Scripts\Activate.ps1
   cd backend
   uvicorn main:app --reload --host 127.0.0.1 --port 18080
   ```

3. Start the frontend (Vite):
   ```bash
   cd frontend
   npm install
   npm run dev
   ```

## Updating Club & League Logos (Optional)

Logo assets are stored under `frontend/public/logos/`. To re-download or update them for a new season:

```bash
python fetch_logos.py
python fetch_league_logos.py
```
