from pathlib import Path
import os
import numpy as np
import pandas as pd
import psycopg2
from pgvector.psycopg2 import register_vector
from sklearn.preprocessing import StandardScaler


DB_CONFIG = {
    "host": "localhost",
    "port": 5432,
    "dbname": "scouting_db",
    "user": "scout_user",
    "password": "scout_password",
}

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

COUNT_COLUMNS = [
    "90s",
    "Gls",
    "Ast",
    "xG",
    "xAG",
    "xA",
    "KP",
    "SCA",
    "PrgP",
    "PrgC",
    "PrgR",
    "PPA",
    "Att Pen",
    "Succ",
    "Sh",
    "SoT",
    "Cmp",
    "Att",
    "Tkl",
    "Int",
    "Clr",
    "Blocks_stats_defense",
    "Recov",
    "Won",
    "Lost_stats_misc",
]

PERCENTAGE_COLUMNS = {"sot_pct", "cmp_pct", "aerial_won_pct"}


def load_active_players(filepath: str, min_90s: float = 5.0) -> pd.DataFrame:
    df = pd.read_csv(filepath).copy()
    df["Primary_Pos"] = (
        df["Pos"].fillna("").str.split(",").str[0].str.strip()
    )
    df = df[df["Primary_Pos"] != "GK"].copy()

    for column in COUNT_COLUMNS:
        df[column] = pd.to_numeric(df[column], errors="coerce").fillna(0.0)
    df["Age"] = pd.to_numeric(df["Age"], errors="coerce")

    df = df.sort_values("90s", ascending=False, kind="mergesort")
    aggregation = {
        "Pos": "first",
        "Squad": "first",
        "Comp": "first",
        "Age": "max",
        **{column: "sum" for column in COUNT_COLUMNS},
    }
    grouped = df.groupby(
        ["Player", "Born", "Primary_Pos"],
        as_index=False,
        dropna=False,
    ).agg(aggregation)
    return grouped[grouped["90s"] >= min_90s].copy()


def build_player_features(players: pd.DataFrame) -> pd.DataFrame:
    features = players.copy()
    features["position"] = features["Pos"]
    features["primary_pos"] = features["Primary_Pos"]
    features["total_90s"] = features["90s"]
    safe_90s = features["90s"].replace(0, np.nan)

    per_90_sources = {
        "gls_p90": "Gls",
        "xg_p90": "xG",
        "sh_p90": "Sh",
        "ast_p90": "Ast",
        "xag_p90": "xAG",
        "xa_p90": "xA",
        "kp_p90": "KP",
        "sca_p90": "SCA",
        "prgp_p90": "PrgP",
        "prgc_p90": "PrgC",
        "prgr_p90": "PrgR",
        "ppa_p90": "PPA",
        "att_pen_p90": "Att Pen",
        "succ_to_p90": "Succ",
        "tkl_p90": "Tkl",
        "int_p90": "Int",
        "clr_p90": "Clr",
        "blocks_p90": "Blocks_stats_defense",
        "recov_p90": "Recov",
    }
    for feature, source in per_90_sources.items():
        features[feature] = features[source] / safe_90s

    features["sot_pct"] = np.where(
        features["Sh"] > 0,
        features["SoT"] / features["Sh"] * 100,
        np.nan,
    )
    features["cmp_pct"] = np.where(
        features["Att"] > 0,
        features["Cmp"] / features["Att"] * 100,
        np.nan,
    )
    aerial_attempts = features["Won"] + features["Lost_stats_misc"]
    features["aerial_won_pct"] = np.where(
        aerial_attempts > 0,
        features["Won"] / aerial_attempts * 100,
        np.nan,
    )

    x_df = features[EMBED_FEATURES].copy()
    for column in EMBED_FEATURES:
        position_medians = x_df.groupby(features["Primary_Pos"])[
            column
        ].transform("median")
        x_df[column] = x_df[column].fillna(position_medians)

    if x_df.isna().any().any():
        missing_features = x_df.columns[x_df.isna().any()].tolist()
        raise ValueError(
            "Cannot impute missing embedding features by primary position: "
            + ", ".join(missing_features)
        )

    scaled_features = StandardScaler().fit_transform(x_df)
    features["embedding"] = [row.tolist() for row in scaled_features]
    return features


def save_to_postgres(players: pd.DataFrame) -> None:
    database_url = os.getenv("DATABASE_URL")
    if database_url:
        print("Connecting to DATABASE_URL (cloud database)...")
        conn = psycopg2.connect(database_url)
    else:
        print("Connecting to local DB_CONFIG...")
        conn = psycopg2.connect(**DB_CONFIG)

    try:
        cur = conn.cursor()
        cur.execute("CREATE EXTENSION IF NOT EXISTS vector;")
        conn.commit()
        register_vector(conn)

        stat_columns = ",\n".join(
            f"{column} REAL"
            f"{'' if column in PERCENTAGE_COLUMNS else ' NOT NULL'}"
            for column in EMBED_FEATURES
        )
        cur.execute("DROP TABLE IF EXISTS players;")
        cur.execute(
            f"""
            CREATE TABLE players (
                id SERIAL PRIMARY KEY,
                player_name TEXT NOT NULL,
                position TEXT NOT NULL,
                primary_pos TEXT NOT NULL,
                squad TEXT NOT NULL,
                comp TEXT NOT NULL,
                age INT,
                total_90s REAL NOT NULL,
                {stat_columns},
                embedding vector(22) NOT NULL
            );
            """
        )

        insert_columns = [
            "player_name",
            "position",
            "primary_pos",
            "squad",
            "comp",
            "age",
            "total_90s",
            *EMBED_FEATURES,
            "embedding",
        ]
        placeholders = ", ".join(["%s"] * len(insert_columns))
        insert_query = (
            f"INSERT INTO players ({', '.join(insert_columns)}) "
            f"VALUES ({placeholders});"
        )

        for _, row in players.iterrows():
            age = None if pd.isna(row["Age"]) else int(row["Age"])
            stat_values = [
                None if pd.isna(row[column]) else float(row[column])
                for column in EMBED_FEATURES
            ]
            values = [
                row["Player"],
                row["position"],
                row["primary_pos"],
                row["Squad"],
                row["Comp"],
                age,
                float(row["total_90s"]),
                *stat_values,
                np.asarray(row["embedding"], dtype=np.float32),
            ]
            cur.execute(insert_query, values)

        cur.execute(
            """
            CREATE INDEX players_embedding_idx
            ON players USING hnsw (embedding vector_cosine_ops);
            """
        )
        conn.commit()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()

    print(
        f"Success! Loaded {len(players)} active 24/25 players with "
        f"{len(EMBED_FEATURES)}-dimensional vectors into PostgreSQL."
    )


if __name__ == "__main__":
    csv_path = (
        Path(__file__).resolve().parent.parent
        / "data"
        / "players_2024_2025.csv"
    )
    print("Loading active 24/25 players...")
    player_data = load_active_players(str(csv_path), min_90s=5.0)

    print("Engineering player features...")
    player_data = build_player_features(player_data)

    print("Saving to PostgreSQL + pgvector...")
    save_to_postgres(player_data)