"""Collects what the dashboard reads into analysis/outputs/dashboard.json: aggregates only (ADR 0004).

Reads the outputs of 01 to 04 and the findings report (top findings, recommendations, method notes, caveats),
checks that the numbers quoted in the findings are the computed ones, and refuses to write row identifiers.
"""
import json
import re
from pathlib import Path

from common import OUT

FINDINGS = Path("analysis/findings.md")
IDS = ("terminal_id", "vessel_id", "vessel_key", "movement_id", "date_id")
TEXT = FINDINGS.read_text(encoding="utf-8")


def read(name):
    return json.loads((OUT / name).read_text(encoding="utf-8"))


def section(name):
    return re.search(rf"^## {re.escape(name)}\n(.*?)(?=^## |\Z)", TEXT, re.S | re.M).group(1)


def clean(s):
    return re.sub(r"[*`]", "", s).strip()


def md_list(name):
    return [{"title": m.group(1).strip(), "text": clean(m.group(2))} for m in re.finditer(r"^\d+\. \*\*(.+?)\*\*\s*(.+)$", section(name), re.M)]


def md_bullets(name):
    return [{"title": m.group(1).strip().rstrip("."), "text": clean(m.group(2))} for m in re.finditer(r"^- \*\*(.+?)\*\*\s*(.+)$", section(name), re.M)]


def num(x, d=1):
    return f"{'−' if x < 0 else ''}{abs(x):,.{d}f}"


def span(ci, d=1):
    return f"{num(ci[0], d)} to {num(ci[1], d)}"


terminals, causes, suez, quality = (read(f) for f in ("terminals.json", "causes.json", "suez.json", "quality.json"))

# Numbers quoted in the findings, as computed. A changed result fails here instead of leaving a stale sentence.
o, g, rp, dt, busy, pr = (terminals[k] for k in ("overall", "gap", "replay", "detect", "busy", "repeat"))
passenger = next(x for x in causes["groups"] if x["group"] == "Passenger")
win, years = suez["windows"], suez["years"]
quoted = [
    f"{num(o['mean'])} hours** (95% CI {span(o['ci'])})", f"{num(o['target'])} hours less", f"{num(g['hours'])} hours** apart", f"gives {num(g['shuffled'])} hours", f"in {g['as_big']:.0f}% of 5,000 shuffles",
    f"+{num(rp['hours'])} hours** (95% CI {span(rp['ci'])})", f"{num(abs(rp['promised']))} hours faster", f"{num(causes['model']['error'])} hours**", f"misses by {num(causes['model']['baseline'])} hours",
    f"**{win['blockage']['movements']}** | {num(win['blockage']['expected'])} expected", f"{win['blockage']['low']:.0f} to {win['blockage']['high']:.0f} by chance",
    f"+{suez['growth']['pct']:.0f}%** (95% CI {span(suez['growth']['ci'], 0)})", f"{g['slowest']} is the slowest terminal at {num(g['slowest_hours'])} hours and {g['fastest']} the fastest at {num(g['fastest_hours'])}",
    f"{num(dt['hours'])} hours ({dt['pct']:.0f}%) slower", f"r = {num(pr['r'], 2)}, 95% CI {span(pr['ci'], 2)}", f"(p = {causes['smallest']['p']:.3f})", f"that low {causes['smallest']['chance']:.0f}% of the time",
    f"{num(abs(causes['night']['hours']))} hours shorter than day ones (95% CI {span(causes['night']['ci'])})", f"{num(passenger['diff'])} hours longer than the rest ({span(passenger['diff_ci'])})", f"{passenger['diff'] / o['mean'] * 100:.0f}% of the average",
    f"{win['after']['movements']} against {num(win['after']['expected'])}", f"({win['after']['low']:.0f} to {win['after']['high']:.0f})", f"change by {suez['detect']['movements_pct']:.0f}%", f"by {suez['detect']['hours']:.0f} hours over the five weeks",
    "from {:,} in 2021 to {:,}, {:,} and {:,} in 2024".format(*(q["movements"] for q in years)), f"from {num(years[0]['hours'])} to {num(years[-1]['hours'])} hours",
    f"{causes['shape']['under_24']:,} movements took under a day and {causes['shape']['over_30_days']:,} more than 30 days", f"1.96 × {num(o['sd'])}", f"(p from {suez['week_band']['p_low']:.2f} to {suez['week_band']['p_high']:.2f})",
    f"from {busy['min']} to {busy['max']}, no more unequal than chance (p = {busy['p']:.2f})", f"r = {num(busy['r'], 2)}, 95% CI {span(busy['ci'], 2)}", f"in {quality['other_vessel_id']} rows", f"{quality['polar']} of the 50 lie",
    f"as many containers ({quality['passenger_containers']:.0f}) as container ships ({quality['container_containers']:.0f})", f"{quality['built_before_1950']} of 1,000 were built before 1950, the oldest in {quality['oldest']}, and {quality['before_built']} movements",
    f"{quality['rows']:,} rows share {quality['distinct_ids']:,} movement numbers",
]
missing = [q for q in quoted if q not in TEXT]
assert not missing, f"findings.md does not quote the computed numbers: {missing}"
assert terminals["replay"]["still"] == 1 and sorted(terminals["outside"]) == ["John Park", "Peter Griffin"]
clear = [x["group"] for x in causes["groups"] if x["diff_ci"][0] > 0 or x["diff_ci"][1] < 0]
assert clear == ["Passenger"] and len(causes["groups"]) == 21 and len(causes["tests"]) == 9
assert all(h["diff_ci"][0] < 0 < h["diff_ci"][1] for h in suez["hubs"])
assert len(suez["outside_movements"]) == 1 and quality["other_category"] == 0 and quality["shifts_per_day"] == 1
assert {w[5:7] for w in suez["week_band"]["outside"]} == {"01", "06", "07", "09", "11"}

# How many groups fall outside their 95% range of chance, against the one in 20 that luck puts there.
outside = [
    {"set": "Groups of ships, shifts, hubs, sizes and days", "count": 21, "outside": len(clear), "expected": 1.05},
    {"set": "Terminals", "count": 50, "outside": len(terminals["outside"]), "expected": 2.5},
    {"set": "Months", "count": 48, "outside": len(suez["outside_hours"]), "expected": 2.4},
    {"set": "Ship category at a terminal", "count": 200, "outside": terminals["pairs"]["outside"], "expected": 10},
    {"set": "Regional hub in a month", "count": 192, "outside": suez["cells"]["outside"], "expected": 9.6},
]
data = {
    "meta": {"period": "January 2021 to December 2024", "footer": "Synthetic data, DataDNA April 2026 challenge."},
    "short": md_list("In short"), "findings": md_list("Top findings"),
    "recommendations_short": md_list("Recommendations in short"), "recommendations": md_list("Recommendations"),
    "method": md_bullets("Method notes"), "caveats": md_bullets("What the data cannot show"),
    "terminals": terminals, "causes": causes, "suez": suez, "quality": quality, "outside": outside,
}
text = json.dumps(data, ensure_ascii=False)
for key in IDS:
    assert f'"{key}"' not in text, f"identifier {key} must not be published"
assert [len(data[k]) for k in ("short", "findings", "recommendations_short", "recommendations")] == [5] * 4
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["method"]) == 7 and len(data["caveats"]) == 7
(OUT / "dashboard.json").write_text(text, encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(quoted)} quoted numbers checked")
