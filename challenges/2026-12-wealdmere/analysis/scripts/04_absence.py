"""Area 4: sickness absence. Writes analysis/outputs/absence.json.

Rate = working days lost / available working days. Each table is filtered by its own site and shift columns.
"""
import pandas as pd

from common import load, r, write

t = load()
hc, ab = t["hc"], t["abs"].merge(t["loc"][["location_id", "site_type", "site_name"]], on="location_id")
ab["month_end_date"] = ab["start_date"] + pd.offsets.MonthEnd(0)
ab["quarter"] = ab["start_date"].dt.quarter
hc["quarter"] = hc["month_end_date"].dt.quarter

company = ab["working_days_lost"].sum() / hc["available_working_days"].sum() * 100
print(f"company absence rate {company:.2f}%")


def rate(by_abs, by_hc=None):
    lost = ab.groupby(by_abs)["working_days_lost"].sum()
    avail = hc.groupby(by_hc or by_abs)["available_working_days"].sum()
    out = pd.DataFrame({"days_lost": lost, "days_available": avail})
    out["rate_pct"] = out["days_lost"] / out["days_available"] * 100
    return out


by_type = rate("site_type")
by_shift = rate("shift")
by_type_shift = rate(["site_type", "shift"])
by_quarter = rate("quarter")
by_year_q = rate([ab["start_date"].dt.year.rename("year"), "quarter"], [hc["month_end_date"].dt.year.rename("year"), "quarter"])
print(by_type.round(2), by_shift.round(2), by_type_shift.round(2), by_quarter.round(2), by_year_q["rate_pct"].unstack().round(2), sep="\n")

# Reasons and long-term spells.
reasons = ab.groupby("absence_reason").agg(spells=("absence_id", "size"), days_lost=("working_days_lost", "sum")).sort_values("days_lost", ascending=False)
reasons["share_pct"] = reasons["days_lost"] / reasons["days_lost"].sum() * 100
long_share = ab.loc[ab["is_long_term"], "working_days_lost"].sum() / ab["working_days_lost"].sum() * 100
print(reasons.round(1), f"\nlong-term spells: {ab['is_long_term'].mean() * 100:.1f}% of spells, {long_share:.1f}% of days lost")
# Reasons by quarter, to see what drives the seasonal peak.
rq = ab.pivot_table(index="absence_reason", columns="quarter", values="working_days_lost", aggfunc="sum").fillna(0)
print((rq / hc.groupby("quarter")["available_working_days"].sum() * 100).round(2))
# Distribution centre night shift against day shift, by reason.
dc = ab[ab["site_type"].eq("Distribution Centre")].pivot_table(index="absence_reason", columns="shift", values="working_days_lost", aggfunc="sum").fillna(0)
dc_avail = hc[hc["site_type"].eq("Distribution Centre")].groupby("shift")["available_working_days"].sum()
print((dc / dc_avail * 100).round(2))
# Before and after the reset in stores (a check, not asked by the brief).
per = t["periods"]
ab["period"] = ab["month_end_date"].map(per)
st = rate(["site_type", "period"])
print(st["rate_pct"].unstack().round(2))

# Per site, for the dashboard's site table.
lost_site = ab.groupby("location_id")["working_days_lost"].sum()
avail_site = hc.groupby("location_id")["available_working_days"].sum()
site = (lost_site / avail_site * 100).rename("rate_pct").to_frame().join(t["loc"].set_index("location_id")[["site_name", "site_type"]])
print(site.sort_values("rate_pct").iloc[[0, -1]])


def rows(df, keys):
    out = []
    for k, v in df.iterrows():
        k = k if isinstance(k, tuple) else (k,)
        out.append({**{n: (int(x) if isinstance(x, (int,)) or hasattr(x, "item") and not isinstance(x, str) else x) for n, x in zip(keys, k)},
                    "days_lost": r(v["days_lost"]), "days_available": r(v["days_available"]), "rate_pct": r(v["rate_pct"], 2)})
    return out


write("absence.json", {
    "company_rate_pct": r(company, 2),
    "by_site_type": rows(by_type, ["site_type"]), "by_shift": rows(by_shift, ["shift"]), "by_site_type_shift": rows(by_type_shift, ["site_type", "shift"]),
    "by_quarter": rows(by_quarter, ["quarter"]), "by_year_quarter": rows(by_year_q.dropna(), ["year", "quarter"]),
    "by_store_period": rows(st.dropna(), ["site_type", "period"]),
    "reasons": [{"reason": k, "spells": int(v.spells), "days_lost": r(v.days_lost), "share_pct": r(v.share_pct)} for k, v in reasons.iterrows()],
    "long_term_share_of_days_pct": r(long_share), "long_term_share_of_spells_pct": r(ab["is_long_term"].mean() * 100),
    "by_site": [{"site": v.site_name, "site_type": v.site_type, "rate_pct": r(v.rate_pct, 2)} for v in site.sort_values("rate_pct", ascending=False).itertuples()],
})
