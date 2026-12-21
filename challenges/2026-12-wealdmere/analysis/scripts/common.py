"""Shared loading for the Wealdmere analysis. Run scripts from the challenge folder (challenges/2026-12-wealdmere)."""
import json
from pathlib import Path

import pandas as pd

DATA = Path("data/data")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)

PRE, POST = "Pre-Reset", "Post-Reset"
SNAPSHOT = pd.Timestamp("2026-04-30")  # pay gap snapshot (one month end, as the brief suggests)
NON_STORE_COMPARISON = ["Distribution Centre", "Contact Centre"]


def read(name, dates=()):
    return pd.read_csv(DATA / f"{name}.csv", encoding="utf-8-sig", parse_dates=list(dates))


def load():
    t = {
        "date": read("dim_date", ["date", "month_end_date"]),
        "loc": read("dim_location", ["opened_date"]),
        "grade": read("dim_grade"),
        "job": read("dim_job"),
        "emp": read("dim_employee", ["hire_date", "termination_date"]),
        "hc": read("fact_headcount_monthly", ["month_end_date"]),
        "rec": read("fact_recruitment", ["opened_date", "filled_date"]),
        "abs": read("fact_absence", ["start_date", "end_date"]),
        "svy": read("fact_engagement_survey", ["wave_close_date"]),
    }
    for k, col in (("hc", "headcount_flag"), ("abs", "is_long_term"), ("abs", "is_open"), ("job", "is_manager")):
        t[k][col] = t[k][col].astype(str).str.upper().eq("TRUE")
    periods = t["date"].drop_duplicates("month_end_date").set_index("month_end_date")["reset_period"]
    hc = t["hc"].merge(t["loc"][["location_id", "site_type", "site_name", "region", "store_format"]], on="location_id")
    hc = hc.merge(t["job"][["job_id", "job_family", "grade_id"]], on="job_id")
    e = t["emp"][["employee_id", "termination_date", "leaver_type", "leaver_reason", "hire_date", "gender", "recruitment_source"]]
    hc = hc.merge(e, on="employee_id")
    # Leaving row: the monthly row for the month that contains termination_date (there is no leaver flag).
    hc["leaving"] = hc["termination_date"].notna() & (hc["month_end_date"] == hc["termination_date"] + pd.offsets.MonthEnd(0))
    hc["vol_leaving"] = hc["leaving"] & hc["leaver_type"].eq("Voluntary")
    hc["period"] = hc["month_end_date"].map(periods)
    t["hc"] = hc
    t["periods"] = periods
    return t


def turnover(df, by):
    """Annualised voluntary turnover: voluntary leaving rows / month-end headcount rows x 12, per group."""
    g = df.groupby(by).agg(leavers=("vol_leaving", "sum"), hc_rows=("headcount_flag", "sum"), months=("month_end_date", "nunique"))
    g["avg_headcount"] = g["hc_rows"] / g["months"]
    g["turnover_pct"] = g["leavers"] / g["hc_rows"] * 12 * 100
    return g


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2, default=float), encoding="utf-8")
    print(f"wrote {OUT / name}")


def r(x, n=1):
    return None if pd.isna(x) else round(float(x), n)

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
