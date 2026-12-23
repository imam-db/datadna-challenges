"""Collects what the dashboard reads into analysis/outputs/dashboard.json: aggregates only (ADR 0004).

Reads the outputs of 01 to 04 and the findings report (top findings, recommendations, method notes, caveats),
checks that the numbers quoted in the findings are the computed ones, and refuses to write row identifiers.
"""
import json
import re
from pathlib import Path

from common import OUT

FINDINGS = Path("analysis/findings.md")
IDS = ("store_id", "product_id", "date_id", "daily_sale_id", "monthly_profit_id")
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


stores, loyalty, mix, cal = (read(f) for f in ("stores.json", "loyalty.json", "mix.json", "calendar.json"))

# Numbers quoted in the findings, as computed. A changed result fails here instead of leaving a stale sentence.
gbp = lambda x: f"£{abs(x):,.0f}"  # noqa: E731
lon, rest, prog, we, site = stores["london_rest"]["london"], stores["london_rest"]["rest"], loyalty["programme"], cal["weekend"], stores["site"]
store = {s["store"]: s for s in stores["stores"]}
food = next(x for x in mix["trend"] if x["stream"] == "Food")
quoted = [
    f"{stores['estate']['margin']}%", gbp(stores["estate"]["revenue"]), gbp(stores["spread"]["revenue"]["sd"]), gbp(stores["spread"]["revenue"]["noise_sd"]),
    f"{lon['margin']}%", f"{rest['margin']}%", gbp(lon["rent"]), gbp(rest["rent"]), gbp(lon["revenue"]), gbp(rest["revenue"]),
    f"{stores['quarters'][0]['margin']}%", f"{stores['quarters'][3]['margin']:.1f}%", f"explain {stores['drivers']['fixed_r2']:.0f}%",
    f"£{prog['cost'] / 1e6:.2f} million", f"{prog['break_even_member_pct']}%", f"{prog['cost_pct_profit']}% of net profit", gbp(prog["need_per_10pt"]),
    f"+{gbp(loyalty['links']['revenue']['per_10pt'])} a month", f"−{gbp(loyalty['links']['revenue']['ci'][0])} to +{gbp(loyalty['links']['revenue']['ci'][1])}",
    f"{(1 - we['ratio']) * 100:.1f}%", f"£{we['weekday']['per_hour']} to £{we['weekend']['per_hour']}", f"{(1 - cal['bank'][0]['ratio']) * 100:.0f}% less",
    f"{we['weekend']['hours']}", gbp(cal["season"]["sd_profit"]), gbp(cal["season"]["noise_profit"]), gbp(cal["season"]["mean_profit"]),
    f"−{abs(food['per_year'])} points a year", gbp(site["contribution"]), f"{site['over_20']} of", f"{stores['labels']['differ']} of 1,440",
    gbp(round(cal["hours"]["saving_half_year"], -3)), gbp(round(stores["staffing_gap"]["saving_year"], -3)), f"{mix['top_seller']['mince_pie_outside']} days",
    gbp(store["South London Corner"]["staffing"]), gbp(store["Manchester Collective"]["staffing"]), gbp(store["Canary Wharf Express"]["rent"]),
    gbp(store["Bristol Station"]["change"]), gbp(store["Belfast Yard"]["change"]),
]
sp = stores["split"]
quoted += [f"staffing accounts for {sp['staffing']}%", f"rent for {sp['rent']}%", f"rewards for {sp['left']}%", gbp(site["profit_sd"]), f"predicts a loss in {site['loss_months_predicted']}% of months"]
act = stores["actions"]
near = lambda x: gbp(round(x, -3))  # noqa: E731
quoted += [gbp(act["limit_profit"]), gbp(act["london_profit"]), gbp(act["london_fixed"]), f"about {near(act['site_year'])} more a year",
           f"about {near(act['review_year'])} a year (95% CI {near(act['review_ci'][0])} to {near(act['review_ci'][1])})",
           f"about {near(cal['hours']['saving_half_year'])} a year (95% CI {near(cal['hours']['saving_half_ci'][0])} to {near(cal['hours']['saving_half_ci'][1])})"]
missing = [q for q in quoted if q not in TEXT]
assert not missing, f"findings.md does not quote the computed numbers: {missing}"
assert stores["review"] == ["South London Corner", "Canary Wharf Express", "Manchester Collective"], stores["review"]
assert set(stores["year_change"]["clear"]) == {"Bristol Station", "Belfast Yard"}
assert max(stores["stores"], key=lambda s: s["staffing"])["store"] == "South London Corner"
london = next(x for x in stores["regions"] if x["region"] == "London")
others = [x for x in stores["regions"] if x["region"] != "London"]
shares = (round(london["loss"] / london["months"] * 100), round(sum(x["loss"] for x in others) / sum(x["months"] for x in others) * 100))
assert f"{shares[0]}% of its store-months are loss-making or worse, against {shares[1]}% elsewhere" in TEXT, shares

data = {
    "meta": {"period": "January 2023 to December 2024", "stores": 60, "footer": "Synthetic data, DataDNA October 2026 challenge."},
    "short": md_list("In short"), "findings": md_list("Top findings"),
    "recommendations_short": md_list("Recommendations in short"), "recommendations": md_list("Recommendations"),
    "method": md_bullets("Method notes"), "caveats": md_bullets("What the data cannot show"),
    "stores": stores, "loyalty": loyalty, "mix": mix, "calendar": cal,
}
text = json.dumps(data, ensure_ascii=False)
for key in IDS:
    assert f'"{key}"' not in text, f"identifier {key} must not be published"
assert [len(data[k]) for k in ("short", "findings", "recommendations_short", "recommendations")] == [5] * 4
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["method"]) >= 6 and len(data["caveats"]) >= 3
assert len(stores["stores"]) == 60 and len(stores["regions"]) == 12 and len(cal["months"]) == 24
(OUT / "dashboard.json").write_text(text, encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(quoted)} quoted numbers checked")
