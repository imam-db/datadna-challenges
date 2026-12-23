"""Shared loading for the March-April 2026 maritime analysis. Run scripts from challenges/2026-04-maritime-terminals/."""
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path("data/data")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)

SEED = 2026
CATEGORIES = ["Cargo", "Container", "Passenger", "Tanker"]
AGES = ["Under 20 years", "20 to 39", "40 to 59", "60 to 79", "80 and older"]


def read(name):
    return pd.read_csv(DATA / f"{name}.csv", encoding="utf-8-sig")


def load():
    terminal, vessel, time, fact = read("dim_terminal"), read("dim_vessel"), read("dim_time"), read("fact_cargo_movements")
    assert (len(terminal), len(vessel), len(time), len(fact)) == (50, 1_000, 1_461, 15_000)
    assert terminal["terminal_name"].is_unique and vessel["vessel_key"].is_unique and time["date_id"].is_unique
    m = (
        fact.merge(vessel[["vessel_key", "build_year"]], on="vessel_key", validate="m:1")
        .merge(terminal[["terminal_id", "terminal_name", "regional_hub"]], on="terminal_id", validate="m:1")
        .merge(time, on="date_id", validate="m:1")
        .rename(columns={"move_duration": "hours", "container_count": "containers", "regional_hub": "hub", "terminal_name": "terminal", "vessel_category": "category"})
    )
    assert len(m) == 15_000 and not m.isna().any().any()
    m["date"] = pd.to_datetime(m["date_id"])
    m["month_id"] = m["date_id"].str[:7]
    m["age"] = m["fiscal_year"] - m["build_year"]
    m["age_group"] = pd.cut(m["age"].clip(lower=0), [-1, 19, 39, 59, 79, 200], labels=AGES).astype(str)
    return {"terminal": terminal, "vessel": vessel, "time": time, "fact": fact, "m": m}


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2, default=float, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {OUT / name}")


def eta2(y, codes, k):
    """Share of the variation in y that lies between the groups."""
    n = np.bincount(codes, minlength=k)
    s = np.bincount(codes, weights=y, minlength=k)
    keep = n > 0
    return float(((s[keep] / n[keep] - y.mean()) ** 2 * n[keep]).sum() / ((y - y.mean()) ** 2).sum())


def shuffle_test(y, group, reps=2000, seed=SEED):
    """How often shuffled durations separate the groups at least as much as the real ones."""
    y = np.asarray(y, float)
    codes, names = pd.factorize(np.asarray(group))
    k, rng = len(names), np.random.default_rng(seed)
    real = eta2(y, codes, k)
    more = sum(eta2(rng.permutation(y), codes, k) >= real for _ in range(reps))
    return {"groups": k, "share": real * 100, "p": (more + 1) / (reps + 1)}


def mean_ci(x):
    x = np.asarray(x, float)
    half = 1.96 * x.std(ddof=1) / math.sqrt(len(x))
    return [x.mean() - half, x.mean() + half]


def diff_ci(a, b):
    """Difference of two means, a less b, with its 95% interval."""
    a, b = np.asarray(a, float), np.asarray(b, float)
    d, half = a.mean() - b.mean(), 1.96 * math.sqrt(a.var(ddof=1) / len(a) + b.var(ddof=1) / len(b))
    return d, [d - half, d + half]


def corr_ci(x, y):
    r = float(np.corrcoef(x, y)[0, 1])
    z, s = math.atanh(r), 1.96 / math.sqrt(len(x) - 3)
    return r, [math.tanh(z - s), math.tanh(z + s)]


def r(x, n=1):
    return [r(v, n) for v in x] if isinstance(x, (list, tuple)) else round(float(x), n)
