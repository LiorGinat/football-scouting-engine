import os
import pandas as pd
import requests
from difflib import get_close_matches

CSV_PATH = "Data/players_2024_2025.csv"
OUT_DIR = "frontend/public/logos"
os.makedirs(OUT_DIR, exist_ok=True)

# Public ESPN API endpoints for Europe's top 5 leagues
LEAGUES = [
    "eng.1",  # Premier League
    "esp.1",  # La Liga
    "ita.1",  # Serie A
    "ger.1",  # Bundesliga
    "fra.1",  # Ligue 1
]

# Build a dictionary of {club_name_lowercase: logo_url} from ESPN
espn_logos = {}
for league in LEAGUES:
    url = f"https://site.api.espn.com/apis/site/v2/sports/soccer/{league}/teams"
    res = requests.get(url, timeout=10).json()
    for entry in res["sports"][0]["leagues"][0]["teams"]:
        team = entry["team"]
        logo_url = team["logos"][0]["href"]
        espn_logos[team["displayName"].lower()] = logo_url
        espn_logos[team["name"].lower()] = logo_url
        espn_logos[team["shortDisplayName"].lower()] = logo_url

df = pd.read_csv(CSV_PATH)
squads = sorted(df["Squad"].dropna().unique())
espn_names = list(espn_logos.keys())

missing = []

for squad in squads:
    out_path = os.path.join(OUT_DIR, f"{squad}.png")
    key = squad.lower()

    # Exact match first, then close match
    match = key if key in espn_logos else None
    if not match:
        close = get_close_matches(key, espn_names, n=1, cutoff=0.6)
        if close:
            match = close[0]

    if match:
        img_data = requests.get(espn_logos[match], timeout=10).content
        with open(out_path, "wb") as f:
            f.write(img_data)
        print(f"[OK] {squad} -> {match}")
    else:
        missing.append(squad)
        print(f"[MISSING] {squad}")

print("\nDone! Missing clubs:", missing)