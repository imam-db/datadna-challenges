"""
Which users an analysis run covers.

By default every user is included and outputs go to analysis/outputs/.
With EXCLUDE_FRAUD=1, rows belonging to fraud-flagged users (dim_user.is_fraud_cluster)
are dropped from every table read through read_csv, and outputs go to
analysis/outputs/non_fraud/. Script 05 (fraud) is not meant to run in that mode.
"""

import os
from pathlib import Path

import pandas as pd

ROOT = Path(__file__).resolve().parent.parent.parent
DATA_DIR = ROOT / "data"
EXCLUDE_FRAUD = os.environ.get("EXCLUDE_FRAUD") == "1"
OUTPUT_DIR = ROOT / "analysis" / "outputs" / ("non_fraud" if EXCLUDE_FRAUD else "")
OUTPUT_DIR.mkdir(parents=True, exist_ok=True)

_flagged = None


def _flagged_ids():
    global _flagged
    if _flagged is None:
        users = pd.read_csv(DATA_DIR / "dim_user.csv")
        _flagged = set(users.loc[users["is_fraud_cluster"].astype(bool), "user_id"])
    return _flagged


def read_csv(path, **kwargs):
    """pd.read_csv, minus fraud-flagged users' rows when EXCLUDE_FRAUD=1."""
    df = pd.read_csv(path, **kwargs)
    if EXCLUDE_FRAUD and "user_id" in df.columns:
        df = df[~df["user_id"].isin(_flagged_ids())].reset_index(drop=True)
    return df


if EXCLUDE_FRAUD:
    print(f"scope: fraud-flagged users excluded, writing to {OUTPUT_DIR}")
