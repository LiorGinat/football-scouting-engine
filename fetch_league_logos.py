import os
import requests

OUT_DIR = "frontend/public/logos/leagues"
os.makedirs(OUT_DIR, exist_ok=True)

# Direct ESPN CDN URLs for league logos (dark-background friendly where available)
LEAGUES = {
    "eng Premier League": "https://a.espncdn.com/i/leaguelogos/soccer/500/23.png",
    "es La Liga": "https://a.espncdn.com/i/leaguelogos/soccer/500/15.png",
    "it Serie A": "https://a.espncdn.com/i/leaguelogos/soccer/500/12.png",
    "de Bundesliga": "https://a.espncdn.com/i/leaguelogos/soccer/500/10.png",
    "fr Ligue 1": "https://a.espncdn.com/i/leaguelogos/soccer/500/9.png",
}

for comp_name, logo_url in LEAGUES.items():
  try:
    res = requests.get(logo_url, timeout=10)
    res.raise_for_status()
    out_path = os.path.join(OUT_DIR, f"{comp_name}.png")
    with open(out_path, "wb") as f:
      f.write(res.content)
    print(f"[OK] {comp_name}")
  except Exception as e:
    print(f"[ERR] {comp_name}: {e}")