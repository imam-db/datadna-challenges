"""Causes: which factor goes with longer movements? Every group against the rest, then everything together."""
import numpy as np
import pandas as pd

from common import AGES, CATEGORIES, SEED, diff_ci, load, mean_ci, r, shuffle_test, write

m = load()["m"]
y = m["hours"].to_numpy()
m["size"] = pd.qcut(m["containers"], 4, labels=["Fewest containers", "Second quarter", "Third quarter", "Most containers"]).astype(str)
m["weekday"] = np.where(m["date"].dt.dayofweek >= 5, "Weekend", "Weekday")
FACTORS = {
    "Vessel category": ("category", CATEGORIES), "Vessel age": ("age_group", AGES), "Shift": ("shift", ["Day", "Night"]),
    "Regional hub": ("hub", ["AMER", "APAC", "EMEA", "LATAM"]), "Containers moved": ("size", ["Fewest containers", "Second quarter", "Third quarter", "Most containers"]),
    "Day of the week": ("weekday", ["Weekday", "Weekend"]),
}
groups, tests = [], []
for factor, (col, order) in FACTORS.items():
    assert set(order) == set(m[col].unique()), (factor, m[col].unique())
    t = shuffle_test(y, m[col], 5000)
    tests.append({"factor": factor, "groups": t["groups"], "share": r(t["share"], 2), "p": r(t["p"], 3)})
    for g in order:
        a, b = m.loc[m[col] == g, "hours"], m.loc[m[col] != g, "hours"]
        d, ci = diff_ci(a, b)
        groups.append({"factor": factor, "group": g, "movements": len(a), "hours": r(a.mean()), "ci": r(mean_ci(a)), "median": r(a.median()), "diff": r(d), "diff_ci": r(ci)})
for factor, col in (("Terminal", "terminal"), ("Month", "month_id"), ("Vessel", "vessel_key")):
    t = shuffle_test(y, m[col], 2000)
    tests.append({"factor": factor, "groups": t["groups"], "share": r(t["share"], 2), "p": r(t["p"], 3)})
smallest = min(t["p"] for t in tests)
k = len(tests)
any_p = 1 - (1 - smallest) ** k  # chance that the smallest of k independent tests is this small

# ---- all factors together, judged on movements the model has not seen (10 folds) ----
X = pd.get_dummies(m[["terminal", "category", "age_group", "shift", "size", "weekday", "month_id"]], drop_first=True).to_numpy(float)
X = np.column_stack([np.ones(len(X)), X])
fold = np.random.default_rng(SEED).permutation(len(m)) % 10
pred, base = np.empty(len(m)), np.empty(len(m))
for f in range(10):
    tr, te = fold != f, fold == f
    pred[te] = X[te] @ np.linalg.lstsq(X[tr], y[tr], rcond=None)[0]
    base[te] = y[tr].mean()
err, err0 = np.abs(y - pred).mean(), np.abs(y - base).mean()
r2 = 1 - ((y - pred) ** 2).sum() / ((y - base) ** 2).sum()

# ---- the shape: flat from 0 to 1,000 hours, although the dictionary says normal ----
hist = np.histogram(y, bins=np.arange(0, 1001, 50))[0]
expected = len(y) / 20
chi2 = ((hist - expected) ** 2 / expected).sum()
fake = np.random.default_rng(SEED).multinomial(len(y), [1 / 20] * 20, 5000)
flat_p = float((((fake - expected) ** 2 / expected).sum(axis=1) >= chi2).mean())

for t in tests:
    print(t)
for g in groups:
    print(g["factor"], g["group"], g["hours"], g["diff"], g["diff_ci"])
print(f"smallest p {smallest} of {k}: by chance {any_p:.2f}; model error {err:.1f} h against {err0:.1f}, r2 {r2 * 100:.2f}%; flat p {flat_p:.2f} bins {hist.min()}..{hist.max()}")
night = next(g for g in groups if g["group"] == "Night")
write("causes.json", {
    "groups": groups, "tests": tests, "smallest": {"p": smallest, "tests": k, "chance": r(any_p * 100, 0), "factor": min(tests, key=lambda t: t["p"])["factor"]},
    "model": {"error": r(err), "baseline": r(err0), "r2": r(r2 * 100, 2), "columns": X.shape[1] - 1},
    "night": {"hours": night["diff"], "ci": night["diff_ci"]},
    "shape": {"bins": [{"from": i * 50, "movements": int(c)} for i, c in enumerate(hist)], "expected": r(expected), "p": r(flat_p, 2), "under_24": int((y < 24).sum()), "over_30_days": int((y > 720).sum())},
})
