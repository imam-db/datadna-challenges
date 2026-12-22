"""Shared loading for the October 2026 Sunrise Coffee analysis. Run scripts from challenges/2026-10-sunrise-coffee/."""
import json
import math
from pathlib import Path

import numpy as np
import pandas as pd

DATA = Path("data/data")
OUT = Path("analysis/outputs")
OUT.mkdir(parents=True, exist_ok=True)

FORMATS = ["High-Street", "Transport-Hub"]  # the brief also names Retail-Park; the data has none
STREAMS = {"espresso": "Espresso drinks", "filter": "Filter coffee", "food": "Food", "beans": "Retail beans"}
DAYS = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"]
STATUS = ["Highly-Profitable", "Profitable", "Break-Even", "Loss-Making", "Structural-Loss"]


def read(name):
    return pd.read_csv(DATA / f"{name}.csv", encoding="utf-8-sig")


def status(margin):
    """The data dictionary's rule: >20%, 8–20%, −2–8%, −15–−2%, below −15%."""
    return np.select([margin > 0.20, margin >= 0.08, margin >= -0.02, margin >= -0.15], STATUS[:4], STATUS[4])


def load():
    store, product, date = read("dim_store"), read("dim_product"), read("dim_date")
    daily, month = read("fact_daily_sales"), read("fact_store_monthly_profitability")
    assert (len(store), len(product), len(date), len(daily), len(month)) == (60, 40, 730, 10_000, 1_440)
    assert sorted(store["store_format"].unique()) == FORMATS

    month = month.rename(columns={
        "total_monthly_revenue_gbp": "revenue", "total_monthly_cogs_gbp": "cogs", "monthly_rent_gbp": "rent",
        "monthly_staffing_cost_gbp": "staffing", "loyalty_redemption_cost_gbp": "redemption", "net_profit_gbp": "profit",
        "loyalty_member_spend_gbp": "member_spend",
    })
    # The dictionary's identities hold in every row.
    assert (month["revenue"] - month["cogs"] - month["rent"] - month["staffing"] - month["redemption"] - month["profit"]).abs().max() < 0.01
    assert (month["profit"] / month["revenue"] - month["net_profit_margin_pct"]).abs().max() < 0.001
    assert month.groupby("store_id").size().eq(24).all()
    month["year"] = month["month_id"].str[:4].astype(int)
    month["status"] = status(month["profit"] / month["revenue"])
    cols = ["store_id", "store_name", "store_format", "location_type", "city", "region", "store_status", "opening_year", "loyalty_adoption_rate"]
    month = month.merge(store[cols], on="store_id")

    daily = daily.rename(columns={
        "total_revenue_gbp": "revenue", "total_transactions": "transactions", "loyalty_redemption_cost_gbp": "redemption",
        "daily_gross_profit_gbp": "gross_profit", "total_staff_hours": "hours", "espresso_revenue_gbp": "espresso",
        "filter_revenue_gbp": "filter", "food_revenue_gbp": "food", "retail_beans_revenue_gbp": "beans",
    })
    assert (daily[list(STREAMS)].sum(axis=1) - daily["revenue"]).abs().max() < 0.01
    daily = daily.merge(date, on="date_id").merge(store[cols], on="store_id").merge(product[["product_id", "product_category"]], on="product_id")
    assert len(daily) == 10_000 and len(month) == 1_440
    return {"store": store, "product": product, "date": date, "daily": daily, "month": month}


def write(name, obj):
    (OUT / name).write_text(json.dumps(obj, indent=2, default=float, ensure_ascii=False), encoding="utf-8")
    print(f"wrote {OUT / name}")


def r(x, n=1):
    return None if pd.isna(x) else round(float(x), n)


# ---- 95% confidence intervals ----
# On synthetic data an interval describes the scenario's month-to-month noise, not real-world uncertainty.
T = {1: 12.706, 11: 2.201, 23: 2.069, 58: 2.002}


def mean_ci(x):
    x = np.asarray(x, float)
    half = T.get(len(x) - 1, 1.96) * x.std(ddof=1) / math.sqrt(len(x))
    return [x.mean() - half, x.mean() + half]


def slope_ci(x, y):
    """Least-squares slope of y on x with its 95% interval, and Pearson's r with a Fisher interval."""
    x, y = np.asarray(x, float), np.asarray(y, float)
    b, a = np.polyfit(x, y, 1)
    n = len(x)
    se = math.sqrt(((y - a - b * x) ** 2).sum() / (n - 2) / ((x - x.mean()) ** 2).sum())
    t = T.get(n - 2, 2.074 if n == 24 else 1.96)
    rv = float(np.corrcoef(x, y)[0, 1])
    z, sz = math.atanh(rv), 1 / math.sqrt(n - 3)
    return {"slope": b, "intercept": a, "ci": [b - t * se, b + t * se], "r": rv, "r_ci": [math.tanh(z - 1.96 * sz), math.tanh(z + 1.96 * sz)]}


def boot_ci(df, unit, cols, stat, reps=2000, seed=2026):
    """95% percentile interval of stat(sums of cols), resampling whole units (all rows sharing `unit`)."""
    sums = df.groupby(unit)[cols].sum().to_numpy(float)
    pick = np.random.default_rng(seed).integers(0, len(sums), (reps, len(sums)))
    vals = [stat(dict(zip(cols, sums[p].sum(axis=0)))) for p in pick]
    return [float(v) for v in np.percentile(vals, [2.5, 97.5])]


def ci_round(ci, n=1):
    return [round(float(ci[0]), n), round(float(ci[1]), n)]
