const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://127.0.0.1:18080"
).replace(/\/+$/, "");

export async function searchPlayers(query, limit = 10) {
  const url = `${API_BASE_URL}/api/players/search?q=${encodeURIComponent(
    query
  )}&limit=${limit}`;
  const response = await fetch(url);

  if (!response.ok) {
    throw new Error(`Search request failed (HTTP ${response.status})`);
  }

  return response.json();
}

export async function getLeagues() {
  const response = await fetch(`${API_BASE_URL}/leagues`);

  if (!response.ok) {
    throw new Error(`League request failed (HTTP ${response.status})`);
  }

  return response.json();
}

export async function getSimilarPlayers(
  playerId,
  { limit, maxAge, position, league, min90s }
) {
  const params = new URLSearchParams();
  params.set("limit", limit);

  if (maxAge !== null && maxAge !== undefined) {
    params.set("max_age", maxAge);
  }

  if (position) {
    params.set("position", position);
  }

  if (league) {
    params.set("league", league);
  }

  if (min90s !== null && min90s !== undefined && min90s !== "") {
    params.set("min_90s", min90s);
  }

  const response = await fetch(
    `${API_BASE_URL}/api/players/${playerId}/similar?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(`Similarity request failed (HTTP ${response.status})`);
  }

  return response.json();
}

export async function comparePlayers(playerAId, playerBId) {
  const params = new URLSearchParams({
    player_a_id: String(playerAId),
    player_b_id: String(playerBId),
  });
  const response = await fetch(`${API_BASE_URL}/compare?${params.toString()}`);

  if (!response.ok) {
    throw new Error(`Compare request failed (HTTP ${response.status})`);
  }

  return response.json();
}

export async function fetchPlayerProfile(playerIdOrName) {
  const response = await fetch(
    `${API_BASE_URL}/player/${encodeURIComponent(playerIdOrName)}`
  );

  if (!response.ok) {
    throw new Error(`Player profile request failed (HTTP ${response.status})`);
  }

  return response.json();
}

export async function fetchScatterData({
  x,
  y,
  position,
  league,
  min_90s,
}) {
  const params = new URLSearchParams({ x, y });

  if (position) {
    params.set("position", position);
  }

  if (league) {
    params.set("league", league);
  }

  if (min_90s !== null && min_90s !== undefined && min_90s !== "") {
    params.set("min_90s", min_90s);
  }

  const response = await fetch(
    `${API_BASE_URL}/scatter?${params.toString()}`
  );

  if (!response.ok) {
    throw new Error(`Scatter plot request failed (HTTP ${response.status})`);
  }

  return response.json();
}
