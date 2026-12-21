"""Area 5: is the gender pay gap a fairness issue or a structure issue? Writes analysis/outputs/pay.json.

One snapshot (30 April 2026, month-end headcount only), base hourly pay without shift premiums or bonus,
so this is not the statutory calculation. Gap = (male median - female median) / male median.
"""
import pandas as pd

from common import SNAPSHOT, load, r, write

t = load()
hc = t["hc"]
snap = hc[hc["month_end_date"].eq(SNAPSHOT) & hc["headcount_flag"]].merge(t["grade"][["grade_id", "grade_code", "level_name"]], on="grade_id")
print("colleagues at snapshot:", len(snap), snap["gender"].value_counts().to_dict())


def gap(d):
    m, f = d.loc[d["gender"].eq("Male"), "hourly_rate"].median(), d.loc[d["gender"].eq("Female"), "hourly_rate"].median()
    return m, f, (m - f) / m * 100


m, f, g = gap(snap)
mean_m, mean_f = snap.groupby("gender")["hourly_rate"].mean()[["Male", "Female"]]
mean_gap = (mean_m - mean_f) / mean_m * 100
print(f"median male {m:.2f}, female {f:.2f}, gap {g:.1f}%; mean gap {mean_gap:.1f}%")

grades = []
for code, d in snap.groupby("grade_code"):
    gm, gf, gg = gap(d)
    n = d["gender"].value_counts()
    grades.append({"grade": code, "level": d["level_name"].iloc[0], "colleagues": int(len(d)), "women": int(n.get("Female", 0)), "men": int(n.get("Male", 0)),
                   "women_pct": r(n.get("Female", 0) / len(d) * 100), "median_male": r(gm, 2), "median_female": r(gf, 2), "gap_pct": r(gg)})
    print(grades[-1])

# Gender mix by site type and shift.
mix = snap.groupby(["site_type", "shift", "gender"]).size().unstack(fill_value=0)
mix["women_pct"] = mix["Female"] / mix.sum(axis=1) * 100
med = snap.groupby(["site_type", "shift"])["hourly_rate"].median()
print(mix.round(1), med, sep="\n")

# Pay quartiles (by hourly rate at the snapshot): share of women in each.
snap = snap.sort_values("hourly_rate").reset_index(drop=True)
snap["quartile"] = pd.qcut(snap.index, 4, labels=["Lower", "Lower middle", "Upper middle", "Upper"])
quart = snap.groupby("quartile", observed=True)["gender"].apply(lambda s: s.eq("Female").mean() * 100)
print(quart.round(1))

# Structure check: the gap if each grade kept its own pay but had the company's gender mix.
# Reweight women's grade distribution to match men's; compare medians via a weighted median.
def wmedian(values, weights):
    o = values.argsort()
    v, w = values.values[o], weights.values[o]
    c = w.cumsum()
    return float(v[(c >= c[-1] / 2).argmax()])


men = snap[snap["gender"].eq("Male")]
women = snap[snap["gender"].eq("Female")].copy()
men_share = men["grade_code"].value_counts(normalize=True)
women_share = women["grade_code"].value_counts(normalize=True)
women["w"] = women["grade_code"].map(men_share / women_share).fillna(0)
f_adj = wmedian(women["hourly_rate"], women["w"])
adj_gap = (m - f_adj) / m * 100
print(f"gap with women in men's grade mix: {adj_gap:.1f}%")
# Night shift premium is excluded from hourly_rate; how many on nights by gender.
nights = snap[snap["shift"].eq("Night")]["gender"].value_counts().to_dict()

write("pay.json", {
    "snapshot": SNAPSHOT.strftime("%Y-%m-%d"), "colleagues": int(len(snap)), "women_pct": r(snap["gender"].eq("Female").mean() * 100),
    "median_male": r(m, 2), "median_female": r(f, 2), "median_gap_pct": r(g), "mean_gap_pct": r(mean_gap),
    "by_grade": grades,
    "by_site_type_shift": [{"site_type": k[0], "shift": k[1], "women": int(v["Female"]), "men": int(v["Male"]), "women_pct": r(v["women_pct"]),
                            "median_hourly": r(med.loc[k], 2)} for k, v in mix.iterrows()],
    "quartiles_women_pct": {k: r(v) for k, v in quart.items()},
    "gap_with_equal_grade_mix_pct": r(adj_gap), "night_shift_by_gender": nights,
})
