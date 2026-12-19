"""
03 - Content & Catalogue Analysis
===================================
Tujuan:
- Top artists, tracks, genres by plays & revenue
- Algorithmic vs non-algorithmic track performance
- Playlist composition & influence
- Content performance by country, age, device
- Over-indexing analysis (genre × country, genre × device)
"""

import pandas as pd
import numpy as np
import json
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent.parent
# DATA_DIR, OUTPUT_DIR and read_csv come from scope.py: EXCLUDE_FRAUD=1 drops fraud-flagged users.
from scope import DATA_DIR, OUTPUT_DIR, read_csv

# --- Load ---
fls = read_csv(DATA_DIR / "fact_listening_session.csv")
tracks = read_csv(DATA_DIR / "dim_track.csv")
artists = read_csv(DATA_DIR / "dim_artist.csv")
genres = read_csv(DATA_DIR / "dim_genre.csv")
playlists = read_csv(DATA_DIR / "dim_playlist.csv")
bridge = read_csv(DATA_DIR / "bridge_playlist_track.csv")
devices = read_csv(DATA_DIR / "dim_device.csv")
countries = read_csv(DATA_DIR / "dim_country.csv")
users = read_csv(DATA_DIR / "dim_user.csv")

fls["listen_start_ts"] = pd.to_datetime(fls["listen_start_ts"])
genre_map = genres.set_index("genre_id")["genre_name"]
artist_map = artists.set_index("artist_id")["artist_name"]

print("=" * 60)
print("03 - CONTENT & CATALOGUE ANALYSIS")
print("=" * 60)

# ============================================================
# 1. TOP ARTISTS BY PLAYS & REVENUE
# ============================================================
print("\n" + "=" * 60)
print("1. TOP 20 ARTISTS BY PLAYS")
print("=" * 60)

artist_stats = fls.groupby("artist_id").agg(
    plays=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_listeners=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    discovery_sessions=("new_artist_discovered", "sum"),
).reset_index()
artist_stats = artist_stats.merge(artists[["artist_id", "artist_name", "genre_id", "home_country"]], on="artist_id")
artist_stats["genre"] = artist_stats["genre_id"].map(genre_map)
artist_stats["revenue_per_play"] = (artist_stats["total_revenue"] / artist_stats["plays"]).round(6)
artist_stats = artist_stats.sort_values("plays", ascending=False)

print("\n  Rank  Artist                         Plays  Revenue($)  Listeners  Skip%  Genre")
print("  " + "-" * 85)
for i, (_, r) in enumerate(artist_stats.head(20).iterrows(), 1):
    print(f"  {i:>4}  {r['artist_name']:30s}  {r['plays']:>5}  {r['total_revenue']:>10.2f}  "
          f"{r['unique_listeners']:>9}  {r['skip_rate']*100:>5.1f}  {r['genre']}")

# Top by revenue
print("\n  TOP 20 ARTISTS BY REVENUE:")
top_rev = artist_stats.sort_values("total_revenue", ascending=False).head(20)
for i, (_, r) in enumerate(top_rev.iterrows(), 1):
    print(f"  {i:>4}  {r['artist_name']:30s}  ${r['total_revenue']:>8.2f}  plays: {r['plays']:>5}  listeners: {r['unique_listeners']:>4}")

# ============================================================
# 2. TOP TRACKS
# ============================================================
print("\n" + "=" * 60)
print("2. TOP 20 TRACKS BY PLAYS")
print("=" * 60)

track_stats = fls.groupby("track_id").agg(
    plays=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_listeners=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
).reset_index()
track_stats = track_stats.merge(tracks[["track_id", "title", "artist_id", "is_algorithmic_recommendation"]], on="track_id")
track_stats = track_stats.merge(artists[["artist_id", "artist_name"]], on="artist_id")
track_stats = track_stats.sort_values("plays", ascending=False)

print("\n  Rank  Track                          Artist                  Plays  Rev($)  Skip%  Algo?")
print("  " + "-" * 100)
for i, (_, r) in enumerate(track_stats.head(20).iterrows(), 1):
    algo = "✓" if r["is_algorithmic_recommendation"] else " "
    print(f"  {i:>4}  {r['title']:30s}  {r['artist_name']:22s}  {r['plays']:>5}  {r['total_revenue']:>6.2f}  "
          f"{r['skip_rate']*100:>5.1f}  {algo}")

# ============================================================
# 3. GENRE PERFORMANCE
# ============================================================
print("\n" + "=" * 60)
print("3. GENRE PERFORMANCE")
print("=" * 60)

genre_stats = fls.groupby("genre_id").agg(
    plays=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_listeners=("user_id", "nunique"),
    unique_artists=("artist_id", "nunique"),
    unique_tracks=("track_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
).reset_index()
genre_stats["genre"] = genre_stats["genre_id"].map(genre_map)
genre_stats["plays_per_track"] = (genre_stats["plays"] / genre_stats["unique_tracks"]).round(1)
genre_stats["revenue_per_play"] = (genre_stats["total_revenue"] / genre_stats["plays"]).round(6)
genre_stats = genre_stats.sort_values("plays", ascending=False)

print(genre_stats[["genre", "plays", "total_revenue", "unique_listeners", "unique_tracks",
                    "plays_per_track", "avg_duration", "skip_rate", "discovery_rate"]].to_string(index=False))

# ============================================================
# 4. ALGORITHMIC vs NON-ALGORITHMIC
# ============================================================
print("\n" + "=" * 60)
print("4. ALGORITHMIC vs NON-ALGORITHMIC TRACKS")
print("=" * 60)

fls_algo = fls.merge(tracks[["track_id", "is_algorithmic_recommendation"]], on="track_id", how="left")

algo_stats = fls_algo.groupby("is_algorithmic_recommendation").agg(
    plays=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_tracks=("track_id", "nunique"),
    unique_listeners=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
    discovery_rate=("new_artist_discovered", "mean"),
).reset_index()
algo_stats["plays_per_track"] = (algo_stats["plays"] / algo_stats["unique_tracks"]).round(1)
algo_stats["revenue_per_play"] = (algo_stats["total_revenue"] / algo_stats["plays"]).round(6)
algo_stats["label"] = algo_stats["is_algorithmic_recommendation"].map({True: "Algorithmic", False: "Non-Algorithmic"})

print(algo_stats[["label", "plays", "unique_tracks", "plays_per_track", "total_revenue",
                   "revenue_per_play", "avg_duration", "skip_rate", "discovery_rate"]].to_string(index=False))

# Algo performance by tier
print("\n  Algorithmic track performance by tier:")
algo_tier = fls_algo.groupby(["subscription_tier", "is_algorithmic_recommendation"]).agg(
    plays=("session_id", "count"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
).reset_index()
algo_tier["algo_label"] = algo_tier["is_algorithmic_recommendation"].map({True: "Algo", False: "Non-Algo"})
print(algo_tier[["subscription_tier", "algo_label", "plays", "avg_duration", "skip_rate"]].to_string(index=False))

# ============================================================
# 5. PLAYLIST ANALYSIS
# ============================================================
print("\n" + "=" * 60)
print("5. PLAYLIST ANALYSIS")
print("=" * 60)

# Playlist stats from listening sessions
playlist_listen = fls.groupby("playlist_id").agg(
    plays=("session_id", "count"),
    total_revenue=("estimated_revenue_usd", "sum"),
    unique_listeners=("user_id", "nunique"),
    avg_duration=("listen_seconds", "mean"),
    skip_rate=("skipped", "mean"),
).reset_index()
playlist_listen = playlist_listen.merge(
    playlists[["playlist_id", "playlist_title", "is_public", "num_tracks", "creator_user_id"]],
    on="playlist_id", how="left"
)
playlist_listen["plays_per_track"] = (playlist_listen["plays"] / playlist_listen["num_tracks"]).round(1)
playlist_listen = playlist_listen.sort_values("plays", ascending=False)

print("\n  Top 15 playlists by plays:")
print("  Rank  Playlist                       Plays  Listeners  Tracks  Plays/Track  Public  Skip%")
print("  " + "-" * 95)
for i, (_, r) in enumerate(playlist_listen.head(15).iterrows(), 1):
    pub = "✓" if r["is_public"] else " "
    print(f"  {i:>4}  {r['playlist_title']:30s}  {r['plays']:>5}  {r['unique_listeners']:>9}  "
          f"{r['num_tracks']:>6}  {r['plays_per_track']:>11.1f}  {pub:>6}  {r['skip_rate']*100:>5.1f}")

# Public vs private playlist performance
print("\n  Public vs Private playlists:")
pub_priv = playlist_listen.groupby("is_public").agg(
    playlist_count=("playlist_id", "count"),
    total_plays=("plays", "sum"),
    avg_plays=("plays", "mean"),
    avg_listeners=("unique_listeners", "mean"),
    avg_skip_rate=("skip_rate", "mean"),
).reset_index()
pub_priv["label"] = pub_priv["is_public"].map({True: "Public", False: "Private"})
print(pub_priv[["label", "playlist_count", "total_plays", "avg_plays", "avg_listeners", "avg_skip_rate"]].to_string(index=False))

# Playlist genre diversity
print("\n  Playlist genre diversity (via bridge):")
bridge_genre = bridge.merge(tracks[["track_id", "genre_id"]], on="track_id")
playlist_genre_div = bridge_genre.groupby("playlist_id")["genre_id"].nunique().reset_index()
playlist_genre_div.columns = ["playlist_id", "genre_count"]
print(f"    Avg genres per playlist: {playlist_genre_div['genre_count'].mean():.1f}")
print(f"    Median:                  {playlist_genre_div['genre_count'].median():.0f}")
print(f"    Min:                     {playlist_genre_div['genre_count'].min()}")
print(f"    Max:                     {playlist_genre_div['genre_count'].max()}")

# ============================================================
# 6. GENRE × COUNTRY OVER-INDEXING
# ============================================================
print("\n" + "=" * 60)
print("6. GENRE × COUNTRY OVER-INDEXING")
print("=" * 60)

fls["genre_name"] = fls["genre_id"].map(genre_map)
fls_country = fls.merge(countries[["country_code", "country_name"]], on="country_code")

# Global genre share
global_genre = fls["genre_name"].value_counts(normalize=True)

# Per country
country_genre_matrix = {}
print("\n  Notable over/under-indexes (>1.15 or <0.85):")
for country in countries["country_name"].values:
    c_data = fls_country[fls_country["country_name"] == country]
    if len(c_data) == 0:
        continue
    c_genre = c_data["genre_name"].value_counts(normalize=True)
    over_idx = (c_genre / global_genre).dropna()
    country_genre_matrix[country] = over_idx.to_dict()

    notable = over_idx[(over_idx > 1.15) | (over_idx < 0.85)]
    if len(notable) > 0:
        for genre, idx in notable.sort_values(ascending=False).items():
            marker = "▲" if idx > 1.15 else "▼"
            print(f"    {marker} {country:20s} × {genre:15s}  index: {idx:.3f}")

# ============================================================
# 7. GENRE × DEVICE OVER-INDEXING
# ============================================================
print("\n" + "=" * 60)
print("7. GENRE × DEVICE OVER-INDEXING")
print("=" * 60)

fls_dev = fls.merge(devices[["device_id", "device_type"]], on="device_id", how="left",
                     suffixes=("", "_dev"))

print("\n  Notable over/under-indexes (>1.15 or <0.85):")
for device in devices["device_type"].unique():
    d_data = fls_dev[fls_dev["device_type"] == device]
    if len(d_data) == 0:
        continue
    d_genre = d_data["genre_name"].value_counts(normalize=True)
    over_idx = (d_genre / global_genre).dropna()

    notable = over_idx[(over_idx > 1.15) | (over_idx < 0.85)]
    if len(notable) > 0:
        for genre, idx in notable.sort_values(ascending=False).items():
            marker = "▲" if idx > 1.15 else "▼"
            print(f"    {marker} {device:20s} × {genre:15s}  index: {idx:.3f}")

# ============================================================
# 8. CONTENT PERFORMANCE BY AGE
# ============================================================
print("\n" + "=" * 60)
print("8. TOP GENRE BY AGE GROUP")
print("=" * 60)

fls = fls.merge(users[["user_id", "age"]], on="user_id", how="left", suffixes=("", "_u"))
fls["age_group"] = pd.cut(fls["age"], bins=[0, 18, 25, 35, 45, 55, 100],
                           labels=["<18", "18-25", "26-35", "36-45", "46-55", "55+"])

for age_grp in ["<18", "18-25", "26-35", "36-45", "46-55", "55+"]:
    a_data = fls[fls["age_group"] == age_grp]
    a_genre = a_data["genre_name"].value_counts(normalize=True)
    over_idx = (a_genre / global_genre).dropna().sort_values(ascending=False)
    top = over_idx.head(3)
    top_str = ", ".join([f"{g} ({v:.2f})" for g, v in top.items()])
    print(f"  {age_grp:8s}  top over-index: {top_str}")

# ============================================================
# 9. TRACK RELEASE RECENCY vs PERFORMANCE
# ============================================================
print("\n" + "=" * 60)
print("9. TRACK RELEASE RECENCY vs PERFORMANCE")
print("=" * 60)

tracks["release_date"] = pd.to_datetime(tracks["release_date"])
tracks["release_year"] = tracks["release_date"].dt.year

track_year = track_stats.merge(tracks[["track_id", "release_year"]], on="track_id")
year_perf = track_year.groupby("release_year").agg(
    track_count=("track_id", "count"),
    total_plays=("plays", "sum"),
    avg_plays=("plays", "mean"),
    total_revenue=("total_revenue", "sum"),
    avg_skip_rate=("skip_rate", "mean"),
).reset_index()
year_perf = year_perf.sort_values("release_year")

print("\n  Release_Year  Tracks  Total_Plays  Avg_Plays  Revenue($)  Skip%")
print("  " + "-" * 65)
for _, r in year_perf.iterrows():
    print(f"  {r['release_year']:>12.0f}  {r['track_count']:>6}  {r['total_plays']:>11,}  "
          f"{r['avg_plays']:>9.1f}  {r['total_revenue']:>10.2f}  {r['avg_skip_rate']*100:>5.1f}")

# ============================================================
# SAVE OUTPUTS
# ============================================================
print("\n" + "=" * 60)
print("SAVING OUTPUTS")
print("=" * 60)

artist_stats.to_csv(OUTPUT_DIR / "artist_performance.csv", index=False)
print("  ✓ artist_performance.csv")

track_stats.to_csv(OUTPUT_DIR / "track_performance.csv", index=False)
print("  ✓ track_performance.csv")

genre_stats.to_csv(OUTPUT_DIR / "genre_performance.csv", index=False)
print("  ✓ genre_performance.csv")

algo_stats.to_csv(OUTPUT_DIR / "algo_vs_nonalgo.csv", index=False)
print("  ✓ algo_vs_nonalgo.csv")

playlist_listen.to_csv(OUTPUT_DIR / "playlist_performance.csv", index=False)
print("  ✓ playlist_performance.csv")

# Genre × country matrix
with open(OUTPUT_DIR / "genre_country_overindex.json", "w") as f:
    json.dump(country_genre_matrix, f, indent=2)
print("  ✓ genre_country_overindex.json")

year_perf.to_csv(OUTPUT_DIR / "track_release_year_perf.csv", index=False)
print("  ✓ track_release_year_perf.csv")

print("\n✅ Content & Catalogue analysis complete!")
