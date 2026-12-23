"""Shared loading for the December 2025 animal shelter analysis. Run scripts from challenges/2025-12-animal-shelter/."""
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path("data/shelter.csv")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)

SEED = 2025
YEARS = list(range(2017, 2026))
RECENT = [2023, 2024, 2025]
DEAD = ["EUTHANASIA", "DIED"]
# Not an outcome of care: a body collected, a lost record, an animal entered twice. The file counts all three as alive.
NOT_OUTCOMES = ["DISPOSAL", "MISSING", "DUPLICATE"]
AGES = ["Unknown", "Under 8 weeks", "2 to 5 months", "6 to 11 months", "1 to 2 years", "3 to 7 years", "8 years and over"]


def load_all():
    f = pd.read_csv(DATA, encoding="utf-8-sig", low_memory=False)
    assert f.shape == (52_343, 29) and f["Kennel ID"].is_unique
    f.columns = [c.lower().replace(" ", "_") for c in f]
    for c in ("dob", "intake_date", "outcome_date"):
        f[c] = pd.to_datetime(f[c], errors="coerce")
    f["days"] = (f["outcome_date"] - f["intake_date"]).dt.days
    f["age_days"] = (f["intake_date"] - f["dob"]).dt.days
    f["age"] = pd.cut(f["age_days"].where(f["age_days"] >= 0).fillna(-1), [-2, -1, 55, 182, 364, 1094, 2919, 1e6], labels=AGES).astype(str)
    c = f["intake_condition"].str.replace(r"\s+", " ", regex=True)
    f["condition"] = np.select(
        [c.eq("NORMAL"), c.eq("UNDER AGE/WEIGHT"), c.str.contains("SEVERE") & c.str.contains("ILL|INJURED"), c.str.contains("ILL|INJURED")],
        ["Normal", "Underage", "Severely ill or injured", "Ill or injured"], "Other")
    f["found"] = np.select([f["intake_subtype"].eq("FIELD"), f["intake_subtype"].eq("OTC")], ["Field officer", "Counter"], "Other")
    f["year"] = f["outcome_date"].dt.year
    return f


def load():
    """Animals with an outcome of care from 2017 on; `live` is false for euthanasia and death in care."""
    f = load_all()
    k = f[f["outcome_type"].notna() & f["outcome_date"].notna() & ~f["outcome_type"].isin(NOT_OUTCOMES) & (f["intake_date"].dt.year >= 2017)].copy()
    assert k["year"].isin(YEARS).all()
    k["year"] = k["year"].astype(int)
    k["live"] = ~k["outcome_type"].isin(DEAD)
    return k


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2, default=float, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {OUT / name}")


def share(x):
    """A share in % with its 95% Wilson interval."""
    n, k, z = len(x), int(np.sum(x)), 1.96
    p, d = k / n, 1 + z * z / n
    mid, half = (p + z * z / (2 * n)) / d, z * math.sqrt(p * (1 - p) / n + z * z / (4 * n * n)) / d
    return {"n": n, "k": k, "pct": r(p * 100), "ci": [r((mid - half) * 100), r((mid + half) * 100)]}


def by_year(d, y):
    return [{"year": int(k), **share(g[y].to_numpy())} for k, g in d.groupby("year")]


def like_for_like(d, y, cells, reps=1000, seed=SEED):
    """Yearly rate if every year had received the same mix of animals: each cell's rate, weighted by its share over all years.

    A cell with no animals in a year takes that year's rate for its first column. 95% interval by resampling animals.
    """
    code, names = pd.factorize(pd.MultiIndex.from_frame(d[cells]))
    top = pd.factorize(pd.Series([n[0] for n in names]))[0]
    year = d["year"].to_numpy() - YEARS[0]
    v, K, Y = d[y].to_numpy(float), len(names), len(YEARS)
    w = np.bincount(code, minlength=K) / len(d)
    T = np.eye(top.max() + 1)[top]

    def rate(ix):
        cell = year[ix] * K + code[ix]
        n = np.bincount(cell, minlength=K * Y).reshape(Y, K).astype(float)
        s = np.bincount(cell, weights=v[ix], minlength=K * Y).reshape(Y, K)
        fallback = (s @ T) @ T.T / np.maximum((n @ T) @ T.T, 1)
        return (np.where(n > 0, s / np.maximum(n, 1), fallback) * w).sum(axis=1) * 100

    rng = np.random.default_rng(seed)
    real = rate(np.arange(len(d)))
    boot = np.array([rate(rng.integers(0, len(d), len(d))) for _ in range(reps)])
    lo, hi = np.percentile(boot, [2.5, 97.5], axis=0)
    return [{"year": yr, "pct": r(real[i]), "ci": [r(lo[i]), r(hi[i])]} for i, yr in enumerate(YEARS)]


def r(x, n=1):
    return round(float(x), n)
