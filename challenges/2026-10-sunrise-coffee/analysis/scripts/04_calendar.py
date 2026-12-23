"""When the stores trade: days of the week, bank holidays, months, and whether staffing follows sales."""
import numpy as np

from common import DAYS, FORMATS, boot_ci, ci_round, load, mean_ci, r, write

t = load()
d, m = t["daily"], t["month"]
d["n"] = 1.0
COLS = ["revenue", "hours", "n"]


def cut(df):
    return {"rows": len(df), "revenue": r(df["revenue"].mean(), 0), "ci": ci_round(mean_ci(df["revenue"]), 0), "hours": r(df["hours"].mean()), "staff": r(df["staff_count"].mean(), 2),
            "per_hour": r(df["revenue"].sum() / df["hours"].sum(), 1)}


def ratio_ci(df, flag):
    """Average revenue on flagged days ÷ other days, resampling stores."""
    x = df.assign(a=df["revenue"].where(flag, 0), an=df["n"].where(flag, 0), b=df["revenue"].where(~flag, 0), bn=df["n"].where(~flag, 0))
    f = lambda s: (s["a"] / s["an"]) / (s["b"] / s["bn"])  # noqa: E731
    return r(f(x[["a", "an", "b", "bn"]].sum()), 3), ci_round(boot_ci(x, "store_id", ["a", "an", "b", "bn"], f), 3)


# Bank holidays are kept out of the day-of-week averages: most fall on a Monday.
plain = d[~d["is_uk_bank_holiday"]]
week = [{"day": day, **cut(plain[plain["day_of_week"].eq(day)])} for day in DAYS]
weekend = {"weekday": cut(plain[~plain["is_weekend"]]), "weekend": cut(plain[plain["is_weekend"]])}
weekend["ratio"], weekend["ratio_ci"] = ratio_ci(plain, plain["is_weekend"])
x = plain.assign(a=plain["hours"].where(plain["is_weekend"], 0), an=plain["n"].where(plain["is_weekend"], 0), b=plain["hours"].where(~plain["is_weekend"], 0), bn=plain["n"].where(~plain["is_weekend"], 0))
f = lambda s: (s["a"] / s["an"]) / (s["b"] / s["bn"])  # noqa: E731
weekend["hours_ratio"], weekend["hours_ratio_ci"] = r(f(x[["a", "an", "b", "bn"]].sum()), 3), ci_round(boot_ci(x, "store_id", ["a", "an", "b", "bn"], f), 3)

# One row a store-day only: does the weekend gap depend on the repeated store-days?
once = plain.sort_values("daily_sale_id").drop_duplicates(["store_id", "date_id"])
once_ratio = r(once.loc[once["is_weekend"], "revenue"].mean() / once.loc[~once["is_weekend"], "revenue"].mean(), 3)

# A bank holiday against the same day of the week without one, in the same format.
bank = []
for fmt in FORMATS:
    g = d[d["store_format"].eq(fmt)]
    base = g[~g["is_uk_bank_holiday"]].groupby("day_of_week")["revenue"].mean()
    h = g[g["is_uk_bank_holiday"]]
    rel = h["revenue"] / h["day_of_week"].map(base)
    bank.append({"format": fmt, "rows": len(h), "revenue": r(h["revenue"].mean(), 0), "usual": r(h["day_of_week"].map(base).mean(), 0), "ratio": r(rel.mean(), 3), "ci": ci_round(mean_ci(rel), 3), "hours": r(h["hours"].mean())})
weekend_format = [{"format": fmt, "weekday": r(g.loc[~g["is_weekend"], "revenue"].mean(), 0), "weekend": r(g.loc[g["is_weekend"], "revenue"].mean(), 0), "rows": len(g)}
                  for fmt, g in ((f2, plain[plain["store_format"].eq(f2)]) for f2 in FORMATS)]
for w in weekend_format:
    w["ratio"] = r(w["weekend"] / w["weekday"], 3)
types = [{"type": k.replace("-", " "), **cut(g)} for k, g in d.groupby("uk_trading_calendar")]

# Months: estate totals, and what month-to-month noise in the 60 stores alone would give.
mon = m.groupby("month_id")[["revenue", "profit"]].sum()
months = [{"month": k, "revenue": r(v["revenue"], 0), "profit": r(v["profit"], 0)} for k, v in mon.iterrows()]
noise = {c: float(np.sqrt((m[c] - m.groupby("store_id")[c].transform("mean")).pow(2).sum() / (1440 - 60) * 60)) for c in ("revenue", "profit")}
a, b = mon["profit"].to_numpy()[:12], mon["profit"].to_numpy()[12:]
season = {
    "repeat_r_profit": r(np.corrcoef(a, b)[0, 1], 2), "repeat_r_revenue": r(np.corrcoef(mon["revenue"].to_numpy()[:12], mon["revenue"].to_numpy()[12:])[0, 1], 2),
    "sd_profit": r(mon["profit"].std(), 0), "noise_profit": r(noise["profit"], 0), "sd_revenue": r(mon["revenue"].std(), 0), "noise_revenue": r(noise["revenue"], 0),
    "mean_profit": r(mon["profit"].mean(), 0), "mean_revenue": r(mon["revenue"].mean(), 0),
    "best": mon["profit"].idxmax(), "worst": mon["profit"].idxmin(), "best_profit": r(mon["profit"].max(), 0), "worst_profit": r(mon["profit"].min(), 0),
    "band": [r(mon["profit"].mean() - 1.96 * noise["profit"], 0), r(mon["profit"].mean() + 1.96 * noise["profit"], 0)],
}
season["outside"] = int(((mon["profit"] < season["band"][0]) | (mon["profit"] > season["band"][1])).sum())
quarter = [{"quarter": f"{y} Q{q}", "revenue": r(g["revenue"].sum(), 0), "profit": r(g["profit"].sum(), 0)}
           for (y, q), g in m.assign(q=(m["month_id"].str[5:].astype(int) - 1) // 3 + 1).groupby(["year", "q"])]

# Hours that would match weekday sales per hour at the weekend and on bank holidays.
wd, we = weekend["weekday"], weekend["weekend"]
hours = {"weekday_per_hour": wd["per_hour"], "weekend_per_hour": we["per_hour"], "weekend_hours_at_weekday_rate": r(we["revenue"] / wd["per_hour"]), "weekend_hours": we["hours"],
         "cut_pct": r((1 - we["revenue"] / wd["per_hour"] / we["hours"]) * 100, 0), "r_day": r(np.corrcoef(d["revenue"], d["hours"])[0, 1], 2)}
staffing_year = m["staffing"].sum() / 2
share = (2 * we["hours"]) / (5 * wd["hours"] + 2 * we["hours"])
x = plain.assign(a=plain["revenue"].where(plain["is_weekend"], 0), an=plain["hours"].where(plain["is_weekend"], 0), b=plain["revenue"].where(~plain["is_weekend"], 0), bn=plain["hours"].where(~plain["is_weekend"], 0))
cut_ci = boot_ci(x, "store_id", ["a", "an", "b", "bn"], lambda s: 1 - (s["a"] / s["an"]) / (s["b"] / s["bn"]))
hours["saving_half_ci"] = ci_round([staffing_year * share * c / 2 for c in cut_ci], 0)
hours["weekend_wages_year"] = r(staffing_year * share, 0)
hours["saving_half_year"] = r(staffing_year * share * hours["cut_pct"] / 100 / 2, 0)
assert hours["saving_half_ci"][0] < hours["saving_half_year"] < hours["saving_half_ci"][1], hours

out = {"week": week, "weekend": weekend, "once_ratio": once_ratio, "weekend_format": weekend_format, "bank": bank, "types": types, "months": months, "quarters": quarter, "season": season, "hours": hours,
       "sample": {"rows": len(d), "store_days": int(d.groupby(["store_id", "date_id"]).ngroups), "repeats": int(d.duplicated(["store_id", "date_id"]).sum()), "possible": 60 * 730}}
write("calendar.json", out)
for k, v in out.items():
    if k != "months":
        print(k, v)
