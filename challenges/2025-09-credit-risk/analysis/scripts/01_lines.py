"""Where default jumps: loan size against income, grade, purpose and home."""
from common import GRADES, load, profiles, share, write

f = load()
bands = [(0, 5), (6, 10), (11, 15), (16, 20), (21, 25), (26, 30), (31, 35), (36, 40), (41, 100)]
pct = (f["share"] * 100).round().astype(int)
by_share = []
for lo, hi in bands:
    m = pct.between(lo, hi)
    by_share.append({"band": f"{lo}–{hi}%" if hi < 100 else f"Over {lo - 1}%", "rent": share(f.loc[m & f["rents"], "default"]), "other": share(f.loc[m & ~f["rents"], "default"])})
over = pct.gt(30)
weak, good = f[f["low_grade"]], f[~f["low_grade"]]
purposes = []
for p, g in weak.groupby("purpose"):
    purposes.append({"purpose": p, **{h.lower(): share(g.loc[g["home"].eq(h), "default"]) for h in ("RENT", "MORTGAGE", "OWN")}})
purposes.sort(key=lambda p: -p["mortgage"]["pct"])
low = profiles(f)["low_income"]
write("lines.json", {
    "all": share(f["default"]), "by_share": by_share,
    "rent_over": share(f.loc[f["rents"] & over, "default"]), "rent_26_30": share(f.loc[f["rents"] & pct.between(26, 30), "default"]),
    "rent_26_30_good": share(f.loc[f["rents"] & pct.between(26, 30) & ~f["low_grade"], "default"]), "other_over": share(f.loc[~f["rents"] & over, "default"]),
    "grades": [{"grade": g, **share(f.loc[f["grade"].eq(g), "default"])} for g in GRADES],
    "good_grades": share(good["default"]), "weak_grades": share(weak["default"]), "purposes": purposes,
    "homes": [{"home": h, **share(good.loc[good["home"].eq(h) & good["income"].ge(20_000), "default"])} for h in ("RENT", "MORTGAGE", "OWN")],
    "low_income": share(f.loc[low, "default"]),
})
