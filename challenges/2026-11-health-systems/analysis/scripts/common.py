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
