"""Terminals: is any terminal slower than chance alone would make it? Rankings, repeat test, replay of an allocation."""
import numpy as np

from common import CATEGORIES, SEED, corr_ci, diff_ci, load, mean_ci, r, shuffle_test, write

d = load()
m = d["m"]
y = m["hours"].to_numpy()
sd, mean = y.std(ddof=1), y.mean()
names = sorted(m["terminal"].unique())
code = m["terminal"].map({n: i for i, n in enumerate(names)}).to_numpy()
n = np.bincount(code)
averages = lambda v: np.bincount(code, weights=v) / n  # noqa: E731
avg = averages(y)

# ---- the ranking, and the same ranking with the durations shuffled across movements ----
rng = np.random.default_rng(SEED)
fakes = np.array([averages(rng.permutation(y)) for _ in range(5000)])
gap, fake_gap = avg.max() - avg.min(), fakes.max(axis=1) - fakes.min(axis=1)
test = shuffle_test(y, m["terminal"], 5000)
half = 1.96 * sd / np.sqrt(n)
outside = [names[i] for i in np.where(np.abs(avg - mean) > half)[0]]

first, second = m["fiscal_year"] <= 2022, m["fiscal_year"] >= 2023
a1 = m[first].groupby("terminal")["hours"].mean().reindex(names)
a2 = m[second].groupby("terminal")["hours"].mean().reindex(names)
rep_r, rep_ci = corr_ci(a1, a2)

rows = []
for i, t in enumerate(names):
    g = m[code == i]
    rows.append({"terminal": t, "hub": g["hub"].iloc[0], "movements": len(g), "containers": int(g["containers"].sum()), "hours": r(avg[i]), "ci": r(mean_ci(g["hours"])),
                 "low": r(mean - half[i]), "high": r(mean + half[i]), "first": r(a1[t]), "second": r(a2[t])})
rows.sort(key=lambda x: -x["hours"])

# ---- replay: send the work to the ten terminals that were fastest in 2021-22, then see 2023-24 ----
fast, slow = list(a1.sort_values().index[:10]), list(a1.sort_values().index[-10:])
late = m[second]
gain, gain_ci = diff_ci(late.loc[late["terminal"].isin(fast), "hours"], late.loc[~late["terminal"].isin(fast), "hours"])
sg, sg_ci = diff_ci(late.loc[late["terminal"].isin(slow), "hours"], late.loc[~late["terminal"].isin(slow), "hours"])
early = m[first]
promised, _ = diff_ci(early.loc[early["terminal"].isin(fast), "hours"], early.loc[~early["terminal"].isin(fast), "hours"])
back_fast = len(set(fast) & set(a2.sort_values().index[:10]))

# ---- how big a real difference would have shown? 80% power, 5% two-sided, one terminal against the rest ----
detect = (1.96 + 0.84) * sd * np.sqrt(1 / 300 + 1 / 14_700)

# ---- does work pile up? movements per terminal, and duration against movements ----
fake_n = rng.multinomial(len(m), [1 / 50] * 50, 5000)
busy_p = float((((fake_n - 300) ** 2 / 300).sum(axis=1) >= ((n - 300) ** 2 / 300).sum()).mean())
load_r, load_ci = corr_ci(n, avg)
cont_r, cont_ci = corr_ci(m["containers"], m["hours"])

# ---- vessel category at a terminal: 200 pairs ----
pairs = []
for (t, c), g in m.groupby(["terminal", "category"]):
    pairs.append((t, c, len(g), g["hours"].mean(), abs(g["hours"].mean() - mean) > 1.96 * sd / np.sqrt(len(g))))
pair_test = shuffle_test(y, m["terminal"] + "|" + m["category"], 2000)
top = max(pairs, key=lambda p: p[3])

print(f"mean {mean:.1f} h, sd {sd:.1f}, median {np.median(y):.1f}, min {y.min():.2f}, max {y.max():.1f}")
print(f"gap {gap:.1f}, shuffled median {np.median(fake_gap):.1f}, as big in {(fake_gap >= gap).mean():.3f}; anova p {test['p']:.3f}; outside {outside} (expected 2.5)")
print(f"repeat r {rep_r:.2f} {rep_ci}; replay promised {promised:.1f} got {gain:.1f} {gain_ci}; slowest ten later {sg:.1f} {sg_ci}; still in the top ten {back_fast}")
print(f"detectable {detect:.1f} h; busy p {busy_p:.2f}; load r {load_r:.2f} {load_ci}; containers r {cont_r:.3f} {cont_ci}")
print(f"pairs {len(pairs)} outside {sum(p[4] for p in pairs)} expected {len(pairs) * .05:.0f} p {pair_test['p']:.2f}, top {top}")

assert 40 <= fake_gap.min() and (fake_gap >= 140).sum() < 5
write("terminals.json", {
    "overall": {"movements": len(m), "mean": r(mean), "sd": r(sd), "median": r(np.median(y)), "ci": r(mean_ci(y)), "target": r(mean * 0.15), "containers": int(m["containers"].sum())},
    "gap": {"hours": r(gap), "shuffled": r(np.median(fake_gap)), "as_big": r((fake_gap >= gap).mean() * 100), "p": r(test["p"], 3), "slowest": rows[0]["terminal"], "fastest": rows[-1]["terminal"],
            "slowest_hours": rows[0]["hours"], "fastest_hours": rows[-1]["hours"]},
    # How often each gap came up in the shuffles, in steps of 5 hours: percent of 5,000.
    "gaps": [{"from": int(b), "pct": r(c / len(fake_gap) * 100, 2)} for b, c in zip(np.arange(40, 140, 5), np.histogram(fake_gap, bins=np.arange(40, 141, 5))[0])],
    "terminals": rows, "outside": outside,
    # Sorted averages of 24 shuffles, for the "find the real one" panels.
    "shuffled": [r(sorted(f), 0) for f in fakes[:24]],
    "repeat": {"r": r(rep_r, 2), "ci": r(rep_ci, 2)},
    "replay": {"fast": fast, "promised": r(promised), "hours": r(gain), "ci": r(gain_ci), "slow_hours": r(sg), "slow_ci": r(sg_ci), "still": back_fast},
    "detect": {"hours": r(detect), "pct": r(detect / mean * 100)},
    "busy": {"p": r(busy_p, 2), "min": int(n.min()), "max": int(n.max()), "r": r(load_r, 2), "ci": r(load_ci, 2), "containers_r": r(cont_r, 2), "containers_ci": r(cont_ci, 2)},
    "pairs": {"count": len(pairs), "outside": int(sum(p[4] for p in pairs)), "expected": r(len(pairs) * 0.05), "p": r(pair_test["p"], 2)},
})
assert CATEGORIES == sorted(m["category"].unique())
