"""Collects what the dashboard reads into analysis/outputs/dashboard.json: totals only (ADR 0004, ADR 0011).

Reads the outputs of 01 to 03 and the findings report, checks that the numbers quoted in the findings are the
computed ones, and refuses to write anything that identifies an animal or a place.
"""
import json
import re
from pathlib import Path

from common import OUT

TEXT = Path("analysis/findings.md").read_text(encoding="utf-8")
IDS = ("animal_id", "kennel_id", "animal_name", "crossing", "latitude", "longitude", "geopoint", "zip")
FOOTER = "Real data: City of Long Beach Animal Care Services, DataDNA December 2025 challenge."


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


def span(ci):
    return f"{ci[0]} to {ci[1]}"


cats, dogs, space = (read(f) for f in ("cats.json", "dogs.json", "space.json"))
at = lambda rows, y: next(x for x in rows if x["year"] == y)
a, q, dog, cat = cats["adults"], space["quality"], space["stay"]["dog"], space["stay"]["cat"]
kit, season, gain, fall = {x["year"]: x for x in cats["kittens"]}, cats["season"], cats["gain"], dogs["fall"]
cond = {c["condition"]: c for c in a["condition"]}
in_care = {str(y): round(sum(c["dog"] for c in space["care"] if c["month"].startswith(str(y))) / sum(c["month"].startswith(str(y)) for c in space["care"])) for y in range(2018, 2026)}
raw19, raw25, adj19, adj25 = at(a["raw"], 2019), at(a["raw"], 2025), at(a["adjusted"], 2019), at(a["adjusted"], 2025)
sick19, sick25, beh = at(a["sick"], 2019), at(a["sick"], 2025), dogs["behaviour"][-1]

# Numbers quoted in the findings, as computed. A changed result fails here instead of leaving a stale sentence.
quoted = [
    f"**{cats['before']['pct']}% → {cats['after']['pct']}%**", f"(95% CI {span(cats['before']['ci'])})", f"({span(cats['after']['ci'])})", f"fell from {kit[2017]['underage']} in 2017 to {kit[2025]['underage']} in 2025",
    f"{kit[2017]['underage']} of their euthanasias in 2017 and {kit[2018]['underage']} in 2018, then {kit[2019]['underage']}, {kit[2020]['underage']} and never more than {max(kit[y]['underage'] for y in range(2021, 2026))}", f"({kit[2020]['pct']}%)",
    f"**{season['late']['pct']}%** (95% CI {span(season['late']['ci'])})", f"{season['spring']['pct']}% for March to June", f"{cats['weeks'][0]['late']['pct']}% of the time", f"against {cats['weeks'][0]['spring']['pct']}% from March",
    f"about {gain['per_year']} more a year would leave alive (95% CI {span(gain['ci'])}), out of {gain['late_kittens_per_year']:.0f}", f"{cats['deaths']['groups']['Under 8 weeks']} of {cats['deaths']['total']:,}",
    f"**{raw19['pct']}% → {raw25['pct']}%**", f"like for like {adj19['pct']}% → {adj25['pct']}%", f"from {sick19['pct']}% to {sick25['pct']}%", f"{raw19['pct'] - raw25['pct']:.1f} points worse than 2019",
    f"the drop from {at(a['adjusted'], 2024)['pct']}% in 2024",
    f"{cond['Normal']['early']['pct']}% to {cond['Normal']['recent']['pct']}%", f"{cond['Ill or injured']['early']['pct']}% to {cond['Ill or injured']['recent']['pct']}%", f"({cond['Severely ill or injured']['early']['pct']}% and {cond['Severely ill or injured']['recent']['pct']}%)",
    f"**{dogs['early']['pct']}% → {dogs['recent']['pct']}%**", f"a fall of {-fall['raw']} points (95% CI {-fall['raw_ci'][1]} to {-fall['raw_ci'][0]})", f"the fall is {-fall['same_mix']} points ({-fall['same_mix_ci'][1]} to {-fall['same_mix_ci'][0]})",
    f"from {dogs['ways']['adopted'][0]['pct']}% of lost dogs in 2017 to {dogs['ways']['adopted'][-1]['pct']}% in 2025, so {dogs['live'][-1]['pct']}%", f"half of dogs left within {dog['median']:.0f} days", f"{dog['over60_pct']}% stayed 60 days or more and took {dog['over60_days']}%",
    f"For cats it is {cat['over60_pct']}% and {cat['over60_days']}%", f"{dogs['speed']['mean']} days on average", f"leave alive {dogs['speed']['other_mean']}", f"{in_care['2025']} dogs in care in 2025, against {in_care['2019']} in 2019",
    f"{beh['behaviour']} of {beh['n']} dogs put down in 2025", f"{dogs['speed']['within_1']}% do so within a day and {dogs['speed']['within_3']}% within three", f"about {dogs['per_100']['ten_points_per_year']:.0f} dogs a year", f"frees {dogs['per_100']['kennel_days'] / 100:.0f} days a dog",
    "{DISPOSAL} collected bodies, {MISSING} missing animals and {DUPLICATE} double entries".format(**q["not_outcomes"]), f"{q['rows']:,} stays of {q['animals']:,} animals. {q['used']:,} count here: {q['in_care']} have no outcome yet, {sum(q['not_outcomes'].values())} are not",
    f"This file gives {q['adoptions']['2018']} and {q['adoptions']['2022']:,}", f"{q['fixed_home_early']}% of neutered lost dogs went home and in 2023–25 {q['fixed_home_recent']}%", f"{q['wild_live']}% of {q['wild']:,} wild animals",
]
missing = [s for s in quoted if s not in TEXT]
assert not missing, f"findings.md does not quote the computed numbers: {missing}"
assert [x["year"] for x in cats["season_year"] if x["spring"]["pct"] - x["late"]["pct"] < 3] == [2022]
assert adj25["ci"][1] < at(a["adjusted"], 2024)["ci"][0], "the 2025 drop is larger than luck"
prime = sum(x["share"] for x in dog["ages"] if x["age"] in ("1 to 2 years", "3 to 7 years"))
assert 45 < prime < 50, prime

data = {
    "meta": {"period": "January 2017 to 26 November 2025", "footer": FOOTER},
    "short": md_list("In short"), "findings": md_list("Top findings"),
    "recommendations_short": md_list("Recommendations in short"), "recommendations": md_list("Recommendations"),
    "method": md_bullets("Method notes"), "caveats": md_bullets("What the data cannot show"),
    "cats": cats, "dogs": dogs, "space": {**space, "in_care": in_care},
    "city": [{"year": 2018, "city": 687, "file": q["adoptions"]["2018"]}, {"year": 2022, "city": 1968, "file": q["adoptions"]["2022"]}],
}
text = json.dumps(data, ensure_ascii=False)
for key in IDS:
    assert f'"{key}"' not in text, f"{key} must not be published"
assert not re.search(r"\bA\d{6}\b|CA 9\d{4}", text), "an animal number or address must not be published"
assert [len(data[k]) for k in ("short", "findings", "recommendations_short", "recommendations")] == [5] * 4
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["method"]) == 6 and len(data["caveats"]) == 6
(OUT / "dashboard.json").write_text(text, encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(quoted)} quoted numbers checked; dogs in care {in_care}")
