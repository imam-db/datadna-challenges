"""Shared loading for the November 2026 health system analysis. Run scripts from challenges/2026-11-health-systems/."""
import json
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path("data/data")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)

PHASES = ["Pre-Pandemic", "Acute Pandemic", "Recovery", "Post-Pandemic"]
UK = "United Kingdom"
NORDIC_DE = ["Sweden", "Norway", "Denmark", "Finland", "Germany"]


def read(name):
    return pd.read_csv(DATA / f"{name}.csv", encoding="utf-8-sig")


def load():
    """Facts joined to date, country and region. Every metric is averaged over rows, never summed."""
    country, date, system = read("dim_country"), read("dim_date"), read("dim_health_system")
    perf, work = read("fact_health_performance"), read("fact_workforce")
    for col in ("is_eu_member", "is_oecd_member"):
        country[col] = country[col].astype(str).str.upper().eq("TRUE")
    date["is_acute_pandemic"] = date["is_acute_pandemic"].astype(str).str.upper().eq("TRUE")

    assert len(country) == 32 and len(date) == 28 and len(system) == 212, (len(country), len(date), len(system))
    assert len(perf) == 212 * 28 and len(work) == 212 * 7, (len(perf), len(work))
    assert int(country["is_eu_member"].sum()) == 10
    assert not country.loc[country["country_name"].eq(UK), "is_eu_member"].any()
    # The fact rows' country always matches the region's own country (the brief's inactive relationship).
    for fact in (perf, work):
        m = fact.merge(system[["system_id", "country_id"]], on="system_id", suffixes=("", "_sys"))
        assert (m["country_id"] == m["country_id_sys"]).all()
    assert perf.isna().sum().sum() == 0 and work.isna().sum().sum() == 0

    cols = ["country_id", "country_name", "iso3", "who_region", "income_group", "is_eu_member", "healthcare_model"]
    perf = perf.merge(date, on="date_id").merge(country[cols], on="country_id").merge(system[["system_id", "system_code"]], on="system_id")
    work = work.merge(country[cols], on="country_id").merge(system[["system_id", "system_code"]], on="system_id")
    return {"country": country, "date": date, "system": system, "perf": perf, "work": work}


def uk(df):
    return df[df["country_name"].eq(UK)]


def eu(df):
    return df[df["is_eu_member"]]


def other_high_income(df):
    return df[df["income_group"].eq("High income") & df["country_name"].ne(UK)]


def slope(series):
    """Least-squares slope of a yearly series (index = year), in units a year."""
    s = series.dropna()
    return float(np.polyfit(s.index.astype(float), s.values.astype(float), 1)[0])


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2, default=float, ensure_ascii=False), encoding="utf-8")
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
