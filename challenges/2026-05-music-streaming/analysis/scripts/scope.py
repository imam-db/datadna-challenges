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

# ---- 95% confidence intervals (docs/specs/2026-12-sparklines-panels-intervals.md) ----
# On synthetic data an interval describes the scenario's sampling noise, not real-world uncertainty.
def fisher_ci(rv, n):
    """95% interval for a Pearson correlation from n pairs (Fisher z)."""
    import numpy as _np
    if n <= 3 or rv is None:
        return None
    z, se = _np.arctanh(rv), 1 / _np.sqrt(n - 3)
    return [float(_np.tanh(z - 1.959964 * se)), float(_np.tanh(z + 1.959964 * se))]


def boot_ci(frames, unit, stat, reps=2000, seed=2026):
    """95% percentile interval of stat(*frames), resampling whole units (all rows sharing `unit`) with replacement,
    each frame on its own. A unit drawn twice gets two labels, so per-unit means and centring still work."""
    import numpy as _np
    frames = list(frames) if isinstance(frames, (list, tuple)) else [frames]
    rng = _np.random.default_rng(seed)
    parts = []
    for f in frames:
        f = f.reset_index(drop=True)
        parts.append((f, [_np.asarray(ix) for ix in f.groupby(unit).indices.values()]))
    vals = []
    for _ in range(reps):
        samples = []
        for f, idx in parts:
            pick = rng.integers(0, len(idx), len(idx))
            rows = _np.concatenate([idx[j] for j in pick])
            s = f.iloc[rows].copy()
            s[unit] = _np.repeat(_np.arange(len(pick)), [len(idx[j]) for j in pick])
            samples.append(s)
        vals.append(stat(*samples))
    lo, hi = _np.percentile(vals, [2.5, 97.5])
    return [float(lo), float(hi)]


def wilson_ci(k, n):
    """95% Wilson interval for a proportion k / n."""
    import math
    if n == 0:
        return None
    z, p = 1.959964, k / n
    centre = (p + z * z / (2 * n)) / (1 + z * z / n)
    half = z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / (1 + z * z / n)
    return [centre - half, centre + half]


def ci_round(ci, n=1):
    return None if ci is None else [round(float(ci[0]), n), round(float(ci[1]), n)]


def check_ci(ci, point, name):
    assert ci is not None and ci[0] <= point <= ci[1], f"{name}: interval {ci} does not contain {point}"
