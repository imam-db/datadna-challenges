"""What made the number of complaints grow, the two outside events in it, and where customers get money back."""
import numpy as np
import pandas as pd

from common import LAST_MONTH, load, months, r, share, write

f = load()
CREDIT = "Credit reporting, credit repair services, or other personal consumer reports"
f["group"] = np.select(
    [f["fraud"].notna(), f["sub_product"].eq("Government benefit card"), f["product"].eq(CREDIT), f["product"].str.startswith("Money transfer"), f["product"].eq("Mortgage"), f["product"].str.startswith("Checking"), f["product"].str.startswith("Credit card")],
    ["In their name", "Benefit cards", "Credit reports", "Money transfers", "Mortgages", "Bank accounts", "Credit cards"], "Other")
y = f.groupby(["group", "year"]).size().unstack()
growth = [{"group": k, "y2018": int(v[2018]), "y2022": int(v[2022])} for k, v in y.iterrows()]
growth.sort(key=lambda g: g["y2018"] - g["y2022"])
total = {k: int((f["year"] == k).sum()) for k in range(2018, 2023)}

ms = months("2017-05", LAST_MONTH)
volume = f.groupby("month").size().reindex(ms)
card = f[f["group"].eq("Benefit cards")]
cm = card.groupby("month").size().reindex(ms, fill_value=0)
wave = f[f["month"].between("2020-10", "2021-03")]
in_wave = wave["group"].eq("Benefit cards")
benefit = {
    "monthly": [{"month": k, "n": int(cm[k]), "all": int(volume[k])} for k in ms], "peak": int(in_wave.sum()), "peak_share": share(in_wave),
    "california": share(wave[in_wave]["state"].eq("CA")), "california_other": share(wave[~in_wave]["state"].eq("CA")),
    "before_per_month": r(cm[:"2020-02"].mean()), "peak_per_month": r(in_wave.sum() / 6),
}

day = f.groupby("date_submitted").size().reindex(pd.date_range("2023-06-13", "2023-07-31"), fill_value=0)
usual = day[:"2023-07-10"].mean()
after = day["2023-07-11":]
order = {"daily": [{"day": str(k.date()), "n": int(v)} for k, v in day.items()], "usual": r(usual), "peak": int(after.max()), "peak_day": str(after.idxmax().date()), "extra": round(after.sum() - usual * len(after)), "days": len(after)}

d = f[f["closed"] & (f["month"] <= "2023-05")]
g = [{"issue": k, "money": share(q["money"]), "fixed": share(q["fixed"])} for k, q in d.groupby("issue") if len(q) >= 1000]
g.sort(key=lambda x: -x["money"]["pct"])
FEES = ["Overdrafts and overdraft fees", "Non-sufficient funds and associated fees"]
low = d[d["issue"].eq("Problem caused by your funds being low")]
relief = {
    "issues": g, "all": share(d["money"]), "years": [{"year": int(k), **share(q["money"])} for k, q in d.groupby("year")], "low_funds": [{"year": int(k), **share(q["money"])} for k, q in low.groupby("year")],
    "low_before": share(low[low["year"] <= 2018]["money"]), "low_after": share(low[low["year"] >= 2021]["money"]), "low_fees": share(low["sub_issue"].isin(FEES)),
}
write("volume.json", {"growth": growth, "total": total, "benefit": benefit, "order": order, "relief": relief})
print(growth, total, {k: v for k, v in benefit.items() if k != "monthly"}, {k: v for k, v in order.items() if k != "daily"}, *g, relief["all"], relief["years"], relief["low_funds"], relief["low_before"], relief["low_after"], relief["low_fees"], sep="\n")
