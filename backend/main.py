import json
import logging
import math
import os
from typing import Optional
import psycopg2
from psycopg2.extras import RealDictCursor
from pgvector.psycopg2 import register_vector
import redis
from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware

logger = logging.getLogger(__name__)

# 1. Initialize FastAPI application
app = FastAPI(title="Football Scouting & Player Similarity API")

cors_origins = [
    origin.strip()
    for origin in (os.getenv("CORS_ORIGINS") or "*").split(",")
    if origin.strip()
]
app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 2. Database & Redis configuration
DATABASE_URL = os.getenv("DATABASE_URL")
DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "dbname": "scouting_db",
    "user": "scout_user",
    "password": "scout_password",
}

if DATABASE_URL:
    DB_CONFIG = {}

if "REDIS_URL" in os.environ:
    redis_url = os.environ["REDIS_URL"].strip()
    redis_client = (
        redis.Redis.from_url(redis_url, decode_responses=True)
        if redis_url
        else None
    )
else:
    redis_client = redis.Redis(
        host="localhost", port=6379, db=0, decode_responses=True
    )

redis_available = redis_client is not None
redis_warning_logged = False
if "REDIS_URL" in os.environ and not os.environ["REDIS_URL"].strip():
    logger.warning("REDIS_URL is empty; continuing without cache")
    redis_warning_logged = True
CACHE_TTL_SECONDS = 86400  # 24 hours

# Keep this order aligned with etl/pipeline.py; stored vectors follow it.
EMBED_FEATURES = [
    "gls_p90",
    "xg_p90",
    "sh_p90",
    "sot_pct",
    "ast_p90",
    "xag_p90",
    "xa_p90",
    "kp_p90",
    "sca_p90",
    "prgp_p90",
    "prgc_p90",
    "prgr_p90",
    "ppa_p90",
    "att_pen_p90",
    "succ_to_p90",
    "cmp_pct",
    "tkl_p90",
    "int_p90",
    "clr_p90",
    "blocks_p90",
    "recov_p90",
    "aerial_won_pct",
]

RADAR_METRIC_GROUPS = {
    "finishing": ("gls_p90", "xg_p90", "sh_p90", "sot_pct"),
    "creativity": ("ast_p90", "xag_p90", "xa_p90", "kp_p90", "sca_p90"),
    "progression": ("prgp_p90", "prgc_p90", "prgr_p90", "ppa_p90"),
    "possession": ("att_pen_p90", "succ_to_p90", "cmp_pct"),
    "defense": (
        "tkl_p90",
        "int_p90",
        "clr_p90",
        "blocks_p90",
        "recov_p90",
        "aerial_won_pct",
    ),
}

POSITION_WEIGHT_MAPS = {
    "MF": {
        "prgp_p90": 2.0,
        "prgc_p90": 2.0,
        "kp_p90": 2.0,
        "xag_p90": 2.0,
        "xa_p90": 2.0,
        "sca_p90": 2.0,
        "cmp_pct": 2.0,
        "tkl_p90": 2.0,
        "recov_p90": 2.0,
        "ast_p90": 1.0,
        "prgr_p90": 1.0,
        "ppa_p90": 1.0,
        "succ_to_p90": 1.0,
        "int_p90": 1.0,
        "blocks_p90": 1.0,
        "gls_p90": 0.5,
        "xg_p90": 0.5,
        "sh_p90": 0.5,
        "sot_pct": 0.5,
        "att_pen_p90": 0.5,
        "clr_p90": 0.5,
        "aerial_won_pct": 0.5,
    },
    "DF": {
        "tkl_p90": 2.0,
        "int_p90": 2.0,
        "clr_p90": 2.0,
        "blocks_p90": 2.0,
        "aerial_won_pct": 2.0,
        "recov_p90": 2.0,
        "cmp_pct": 1.0,
        "prgp_p90": 1.0,
        "prgc_p90": 1.0,
        "gls_p90": 0.5,
        "xg_p90": 0.5,
        "sh_p90": 0.5,
        "sot_pct": 0.5,
        "ast_p90": 0.5,
        "xag_p90": 0.5,
        "xa_p90": 0.5,
        "kp_p90": 0.5,
        "sca_p90": 0.5,
        "prgr_p90": 0.5,
        "ppa_p90": 0.5,
        "att_pen_p90": 0.5,
        "succ_to_p90": 0.5,
    },
    "FW": {
        "gls_p90": 2.0,
        "xg_p90": 2.0,
        "sh_p90": 2.0,
        "sot_pct": 2.0,
        "att_pen_p90": 2.0,
        "prgr_p90": 2.0,
        "xag_p90": 2.0,
        "succ_to_p90": 2.0,
        "ast_p90": 1.0,
        "xa_p90": 1.0,
        "kp_p90": 1.0,
        "sca_p90": 1.0,
        "ppa_p90": 1.0,
        "prgc_p90": 1.0,
        "cmp_pct": 0.5,
        "prgp_p90": 0.5,
        "tkl_p90": 0.5,
        "int_p90": 0.5,
        "clr_p90": 0.5,
        "blocks_p90": 0.5,
        "recov_p90": 0.5,
        "aerial_won_pct": 0.5,
    },
}


def get_db_connection():
    """Opens a PostgreSQL connection with pgvector support registered."""
    if DATABASE_URL:
        conn = psycopg2.connect(
            DATABASE_URL,
            sslmode=os.getenv("DATABASE_SSLMODE", "require"),
        )
    else:
        conn = psycopg2.connect(**DB_CONFIG)
    register_vector(conn)
    return conn


def warn_redis_unavailable(error=None):
    global redis_available, redis_warning_logged
    redis_available = False
    if not redis_warning_logged:
        detail = f": {error}" if error else ""
        logger.warning("Redis unavailable; continuing without cache%s", detail)
        redis_warning_logged = True


def get_cached_response(cache_key):
    if not redis_available:
        return None

    try:
        return redis_client.get(cache_key)
    except redis.exceptions.RedisError as error:
        warn_redis_unavailable(error)
        return None


def cache_response(cache_key, response):
    if not redis_available:
        return

    try:
        redis_client.setex(
            cache_key,
            CACHE_TTL_SECONDS,
            json.dumps(response, default=float),
        )
    except redis.exceptions.RedisError as error:
        warn_redis_unavailable(error)


def redis_health_check():
    if not redis_available:
        return False

    try:
        return bool(redis_client.ping())
    except redis.exceptions.RedisError as error:
        warn_redis_unavailable(error)
        return False


def primary_position(position):
    return (position or "").split(",")[0].strip().upper()


def position_weights(position):
    position_map = POSITION_WEIGHT_MAPS.get(primary_position(position), {})
    return [position_map.get(feature, 1.0) for feature in EMBED_FEATURES]


def comparison_weights(position_a, position_b):
    weights_a = position_weights(position_a)
    if primary_position(position_a) == primary_position(position_b):
        return weights_a

    weights_b = position_weights(position_b)
    return [
        (weight_a + weight_b) / 2
        for weight_a, weight_b in zip(weights_a, weights_b)
    ]


def compute_position_radar_scores(player, peer_rows):
    position = primary_position(player["position"])
    position_peers = [
        row for row in peer_rows if primary_position(row["position"]) == position
    ]
    scores = {}

    for category, metrics in RADAR_METRIC_GROUPS.items():
        percentiles = []

        for metric in metrics:
            player_value = player.get(metric)
            if player_value is None or not math.isfinite(float(player_value)):
                continue

            peer_values = []
            for peer in position_peers:
                peer_value = peer.get(metric)
                if peer_value is not None and math.isfinite(float(peer_value)):
                    peer_values.append(float(peer_value))

            if peer_values:
                percentile = (
                    sum(value <= float(player_value) for value in peer_values)
                    / len(peer_values)
                    * 100
                )
                percentiles.append(percentile)

        average = sum(percentiles) / len(percentiles) if percentiles else 0
        scores[category] = int(math.floor(average + 0.5))

    return scores


def weighted_cosine_similarity(vec_a, vec_b, weights):
    if hasattr(vec_a, "to_list"):
        vec_a = vec_a.to_list()
    if hasattr(vec_b, "to_list"):
        vec_b = vec_b.to_list()

    if len(vec_a) != len(vec_b) or len(vec_a) != len(weights):
        raise ValueError("Vectors and weights must have the same length.")

    scaled_a = [
        float(value) * math.sqrt(float(weight))
        for value, weight in zip(vec_a, weights)
    ]
    scaled_b = [
        float(value) * math.sqrt(float(weight))
        for value, weight in zip(vec_b, weights)
    ]
    norm_a = math.sqrt(math.fsum(value * value for value in scaled_a))
    norm_b = math.sqrt(math.fsum(value * value for value in scaled_b))
    if norm_a == 0 or norm_b == 0:
        return 0.0

    cosine_similarity = math.fsum(
        value_a * value_b for value_a, value_b in zip(scaled_a, scaled_b)
    ) / (norm_a * norm_b)
    if not math.isfinite(cosine_similarity):
        return 0.0

    return max(0.0, min(100.0, cosine_similarity * 100.0))


# 3. Health check endpoint
@app.get("/health")
def render_health_check():
    return {"status": "ok"}


@app.get("/api/health")
def health_check():
    try:
        conn = get_db_connection()
        cur = conn.cursor()
        cur.execute("SELECT COUNT(*) FROM players;")
        player_count = cur.fetchone()[0]
        cur.close()
        conn.close()

        redis_ok = redis_health_check()
        return {
            "status": "healthy",
            "postgres_players_loaded": player_count,
            "redis_connected": redis_ok,
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))


# 4. Autocomplete search endpoint
@app.get("/api/players/search")
def search_players(
    q: str = Query(..., min_length=2, description="Player name search query"),
    limit: int = Query(10, ge=1, le=50),
):
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    search_pattern = f"%{q}%"
    prefix_pattern = f"{q}%"
    cur.execute(
        """
        SELECT id, player_name, position, primary_pos, squad, comp, age, total_90s
        FROM players
        WHERE player_name ILIKE %s
        ORDER BY CASE WHEN player_name ILIKE %s THEN 0 ELSE 1 END,
                 total_90s DESC
        LIMIT %s;
        """,
        (search_pattern, prefix_pattern, limit),
    )
    results = cur.fetchall()

    cur.close()
    conn.close()
    return {"query": q, "count": len(results), "results": results}


@app.get("/leagues")
def get_leagues():
    conn = get_db_connection()
    cur = conn.cursor()
    try:
        cur.execute(
            """
            SELECT DISTINCT comp
            FROM players
            WHERE comp IS NOT NULL AND comp <> ''
            ORDER BY comp;
            """
        )
        return {"leagues": [row[0] for row in cur.fetchall()]}
    finally:
        cur.close()
        conn.close()


@app.get("/compare")
def compare_players(
    player_a_id: Optional[str] = Query(None),
    player_b_id: Optional[str] = Query(None),
):
    try:
        player_a_id = int(player_a_id)
        player_b_id = int(player_b_id)
    except (TypeError, ValueError):
        raise HTTPException(status_code=404, detail="Invalid player ID")

    if player_a_id < 1 or player_b_id < 1:
        raise HTTPException(status_code=404, detail="Invalid player ID")

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cur.execute(
            """
            SELECT id, player_name, position, primary_pos, squad, comp, age,
                   total_90s, gls_p90, xg_p90, sh_p90, sot_pct, ast_p90,
                   xag_p90, xa_p90, kp_p90, sca_p90, prgp_p90, prgc_p90,
                   prgr_p90, ppa_p90, att_pen_p90, succ_to_p90, cmp_pct,
                   tkl_p90, int_p90, clr_p90, blocks_p90, recov_p90,
                   aerial_won_pct, embedding
            FROM players
            WHERE id IN (%s, %s);
            """,
            (player_a_id, player_b_id),
        )
        players = {row["id"]: dict(row) for row in cur.fetchall()}

        if player_a_id not in players or player_b_id not in players:
            raise HTTPException(status_code=404, detail="Player not found")

        player_a = dict(players[player_a_id])
        player_b = dict(players[player_b_id])
        weights = comparison_weights(
            player_a["position"],
            player_b["position"],
        )
        similarity_pct = weighted_cosine_similarity(
            player_a["embedding"],
            player_b["embedding"],
            weights,
        )

        radar_positions = sorted(
            {
                primary_position(player_a["position"]),
                primary_position(player_b["position"]),
            }
        )
        radar_features = sorted(
            {
                metric
                for metrics in RADAR_METRIC_GROUPS.values()
                for metric in metrics
            }
        )
        radar_columns = ", ".join(
            ["position", *radar_features]
        )
        position_placeholders = ", ".join(["%s"] * len(radar_positions))
        cur.execute(
            f"""
            SELECT {radar_columns}
            FROM players
            WHERE UPPER(TRIM(SPLIT_PART(position, ',', 1)))
                  IN ({position_placeholders});
            """,
            tuple(radar_positions),
        )
        radar_peers = cur.fetchall()
        radar_a = compute_position_radar_scores(player_a, radar_peers)
        radar_b = compute_position_radar_scores(player_b, radar_peers)

        player_a.pop("embedding")
        player_b.pop("embedding")

        return {
            "player_a": player_a,
            "player_b": player_b,
            "similarity_pct": similarity_pct,
            "radar_a": radar_a,
            "radar_b": radar_b,
        }
    finally:
        cur.close()
        conn.close()


@app.get("/player/{player_id_or_name}")
def get_player_profile(player_id_or_name: str):
    metric_columns = ", ".join(EMBED_FEATURES)
    player_filter = (
        ("id = %s", int(player_id_or_name))
        if player_id_or_name.isdigit()
        else ("player_name = %s", player_id_or_name)
    )

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cur.execute(
            f"""
            SELECT id, player_name, squad, comp, position, age, total_90s,
                   {metric_columns}
            FROM players
            WHERE {player_filter[0]};
            """,
            (player_filter[1],),
        )
        player_row = cur.fetchone()

        if not player_row:
            raise HTTPException(status_code=404, detail="Player not found")

        player = dict(player_row)
        position = primary_position(player["position"])
        cur.execute(
            f"""
            SELECT position, {metric_columns}
            FROM players
            WHERE UPPER(TRIM(SPLIT_PART(position, ',', 1))) = %s;
            """,
            (position,),
        )
        position_peers = [dict(row) for row in cur.fetchall()]

        position_avg_metrics = {}
        for metric in EMBED_FEATURES:
            values = [
                float(peer[metric])
                for peer in position_peers
                if peer.get(metric) is not None
                and math.isfinite(float(peer[metric]))
            ]
            position_avg_metrics[metric] = (
                sum(values) / len(values) if values else None
            )

        average_player = {
            "position": player["position"],
            **position_avg_metrics,
        }
        profile = {
            "id": player["id"],
            "name": player["player_name"],
            "squad": player["squad"],
            "league": player["comp"],
            "position": player["position"],
            "primary_position": position,
            "age": player["age"],
            "n90s": player["total_90s"],
        }
        profile.update({metric: player.get(metric) for metric in EMBED_FEATURES})
        profile["radar"] = compute_position_radar_scores(player, position_peers)
        profile["league_avg_radar"] = compute_position_radar_scores(
            average_player, position_peers
        )
        profile["position_avg_metrics"] = position_avg_metrics
        return profile
    finally:
        cur.close()
        conn.close()


# 5. Core vector similarity endpoint with Redis caching
@app.get("/api/players/{player_id}/similar")
def get_similar_players(
    player_id: int,
    limit: int = Query(10, ge=1, le=30),
    max_age: Optional[int] = Query(None, ge=15, le=45),
    position: Optional[str] = Query(None),
    league: Optional[str] = Query(None),
    min_90s: Optional[float] = Query(None, ge=0),
):
    league_filter = (
        league.strip()
        if league and league.strip().lower() != "all"
        else None
    )

    cache_key = (
        f"similar:{player_id}:limit={limit}:age={max_age}:pos={position}:"
        f"league={league_filter or 'all'}:min_90s={min_90s}:"
        "weighted_v1"
    )

    # Step A: Check Redis cache first
    cached_response = get_cached_response(cache_key)
    if cached_response:
        data = json.loads(cached_response)
        data["source"] = "redis_cache"
        return data

    # Step B: Cache miss -> Query PostgreSQL + pgvector
    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)

    # Fetch target player details and embedding vector
    cur.execute(
        """
        SELECT id, player_name, position, primary_pos, squad, comp, age, total_90s,
               gls_p90, xg_p90, sh_p90, sot_pct, ast_p90, xag_p90, xa_p90,
               kp_p90, sca_p90, prgp_p90, prgc_p90, prgr_p90, ppa_p90,
               att_pen_p90, succ_to_p90, cmp_pct, tkl_p90, int_p90, clr_p90,
               blocks_p90, recov_p90, aerial_won_pct, embedding
        FROM players
        WHERE id = %s;
        """,
        (player_id,),
    )
    target_player = cur.fetchone()

    if not target_player:
        cur.close()
        conn.close()
        raise HTTPException(status_code=404, detail="Player not found")

    target_vector = target_player.pop("embedding")
    weights = position_weights(target_player["position"])

    # Build dynamic SQL WHERE filters
    filter_clauses = ["id != %s"]
    query_params = [player_id]

    if max_age is not None:
        filter_clauses.append("age <= %s")
        query_params.append(max_age)

    if position:
        filter_clauses.append("position ILIKE %s")
        query_params.append(f"%{position}%")

    if league_filter:
        filter_clauses.append("comp = %s")
        query_params.append(league_filter)

    if min_90s is not None:
        filter_clauses.append("total_90s >= %s")
        query_params.append(min_90s)

    where_sql = " AND ".join(filter_clauses)

    candidates_query = f"""
        SELECT id, player_name, position, primary_pos, squad, comp, age, total_90s,
               gls_p90, xg_p90, sh_p90, sot_pct, ast_p90, xag_p90, xa_p90,
               kp_p90, sca_p90, prgp_p90, prgc_p90, prgr_p90, ppa_p90,
               att_pen_p90, succ_to_p90, cmp_pct, tkl_p90, int_p90, clr_p90,
               blocks_p90, recov_p90, aerial_won_pct, embedding
        FROM players
        WHERE {where_sql}
    """

    cur.execute(candidates_query, tuple(query_params))
    candidates = cur.fetchall()

    cur.close()
    conn.close()

    similar_players = []
    for candidate in candidates:
        candidate = dict(candidate)
        candidate_vector = candidate.pop("embedding")
        similarity_pct = weighted_cosine_similarity(
            target_vector, candidate_vector, weights
        )
        candidate["similarity_pct"] = round(similarity_pct, 2)
        similar_players.append(candidate)

    similar_players.sort(
        key=lambda candidate: candidate["similarity_pct"],
        reverse=True,
    )
    similar_players = similar_players[:limit]

    response_payload = {
        "source": "postgresql_pgvector",
        "target_player": dict(target_player),
        "filters": {
            "max_age": max_age,
            "position": position,
            "league": league_filter,
            "min_90s": min_90s,
            "limit": limit,
        },
        "similar_players": [dict(row) for row in similar_players],
    }

    # Step C: Store result in Redis for future fast lookups (convert Decimal to float)
    cache_response(cache_key, response_payload)

    return response_payload


@app.get("/scatter")
def get_scatter_data(
    x: str = Query("xg_p90"),
    y: str = Query("gls_p90"),
    position: Optional[str] = Query(None),
    league: Optional[str] = Query(None),
    min_90s: float = Query(0.0, ge=0),
):
    if x not in EMBED_FEATURES:
        raise HTTPException(status_code=400, detail="Invalid X-axis metric")
    if y not in EMBED_FEATURES:
        raise HTTPException(status_code=400, detail="Invalid Y-axis metric")

    position_filter = (
        position.strip().upper()
        if position and position.strip().upper() != "ALL"
        else None
    )
    league_filter = (
        league.strip()
        if league and league.strip().lower() != "all"
        else None
    )
    cache_key = (
        f"scatter:x={x}:y={y}:position={position_filter or 'all'}:"
        f"league={league_filter or 'all'}:min_90s={min_90s}"
    )

    cached_response = get_cached_response(cache_key)
    if cached_response:
        return json.loads(cached_response)

    filter_clauses = [f"{x} IS NOT NULL", f"{y} IS NOT NULL"]
    query_params = []

    if position_filter:
        filter_clauses.append(
            "UPPER(TRIM(SPLIT_PART(position, ',', 1))) = %s"
        )
        query_params.append(position_filter)

    if league_filter:
        filter_clauses.append("comp = %s")
        query_params.append(league_filter)

    if min_90s > 0:
        filter_clauses.append("total_90s >= %s")
        query_params.append(min_90s)

    conn = get_db_connection()
    cur = conn.cursor(cursor_factory=RealDictCursor)
    try:
        cur.execute(
            f"""
            SELECT id, player_name AS name, squad, position, age,
                   total_90s AS n90s, {x} AS x, {y} AS y
            FROM players
            WHERE {" AND ".join(filter_clauses)}
            ORDER BY player_name;
            """,
            tuple(query_params),
        )
        rows = cur.fetchall()
        points = [
            {
                "id": row["id"],
                "name": row["name"],
                "squad": row["squad"],
                "position": row["position"],
                "age": row["age"],
                "n90s": float(row["n90s"]),
                "x": float(row["x"]),
                "y": float(row["y"]),
            }
            for row in rows
        ]
        avg_x = sum(point["x"] for point in points) / len(points) if points else None
        avg_y = sum(point["y"] for point in points) / len(points) if points else None
        response_payload = {
            "x_metric": x,
            "y_metric": y,
            "avg_x": avg_x,
            "avg_y": avg_y,
            "points": points,
        }
        cache_response(cache_key, response_payload)
        return response_payload
    finally:
        cur.close()
        conn.close()