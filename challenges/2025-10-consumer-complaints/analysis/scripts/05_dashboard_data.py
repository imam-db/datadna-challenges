"""Collects what the dashboard reads into analysis/outputs/dashboard.json: totals only (ADR 0004, ADR 0011).

Reads the outputs of 01 to 04 and the findings report, checks that the numbers quoted in the findings are the
computed ones, and refuses to write complaint numbers or the invented company names.
"""
import json
import re
from pathlib import Path

from common import OUT

TEXT = Path("analysis/findings.md").read_text(encoding="utf-8")
FOOTER = "Real data: CFPB Consumer Complaint Database, DataDNA October 2025 challenge."


def read(name):
    return json.loads((OUT / name).read_text(encoding="utf-8"))


def section(name):
    return re.search(rf"^## {re.escape(name)}\n(.*?)(?=^## |\Z)", TEXT, re.S | re.M).group(1)


def clean(s):
    return re.sub(r"[*`]", "", re.sub(r"\[([^\]]+)\]\([^)]+\)", r"\1", s)).strip()


def md_list(name):
    return [{"title": m.group(1).strip(), "text": clean(m.group(2))} for m in re.finditer(r"^\d+\. \*\*(.+?)\*\*\s*(.+)$", section(name), re.M)]


def md_bullets(name):
    return [{"title": m.group(1).strip().rstrip("."), "text": clean(m.group(2))} for m in re.finditer(r"^- \*\*(.+?)\*\*\s*(.+)$", section(name), re.M)]


def span(ci):
    return f"{ci[0]} to {ci[1]}"


fraud, late, volume, source = (read(f"{n}.json") for n in ("fraud", "late", "volume", "source"))
rise, ans, rel, ben, order = fraud["rise"], fraud["answers"], volume["relief"], volume["benefit"], volume["order"]
st = {(s["kind"], s["state"]): s for s in fraud["states"]}
issue = {x["issue"]: x for x in rel["issues"]}
fees, low = issue["Fees or interest"]["money"], issue["Problem caused by your funds being low"]["money"]
prod = {x["product"].split(",")[0]: x for x in late["products"]}
pa, mi, sc, co = st["account", "PA"], st["account", "MI"], st["account", "SC"], st["card", "CO"]
peak, first, usual = late["peak_week"], late["first_alarm"], late["usual"]

# Numbers quoted in the findings, as computed. A changed result fails here instead of leaving a stale sentence.
quoted = [
    f"**{rise['all']['before']} → {rise['all']['now']} a month**", f"{rise['all']['times']} times as many (95% CI {span(rise['all']['ci'])})", f"All other complaints rose {rise['other']['times']} times", f"now {fraud['share_now']['pct']}% of everything",
    f"({ans['account']['money']['pct']}% of account cases and {ans['card']['money']['pct']}% of card cases)", f"in {ans['card']['fixed']['pct']}% of the card cases but in only {ans['account']['fixed']['pct']}% of the account cases",
    f"{pa['pct']}% come from Pennsylvania, {mi['pct']}% from Michigan and {sc['pct']}% from South Carolina", f"send {pa['other_pct']}%, {mi['other_pct']}% and {sc['other_pct']}% of", f"{pa['times']}, {mi['times']} and {sc['times']} times over", f"Colorado ({co['times']} times)",
    f"**{late['peak_month']['pct']}%** (95% CI {span(late['peak_month']['ci'])})", f"{usual['k']} of {usual['n']:,} answers were late ({usual['pct']}%)", f"it was {first['pct']}%, four weeks later {peak['pct']}%", f"reached {late['waves']['second']['pct']}%", f"{late['total']['k']:,} answers were late; at the old level it would have been about {late['total']['at_usual']}",
    f"({prod['Credit reporting']['first']['pct']}% and {prod['Debt collection']['first']['pct']}%)", f"in the second ({prod['Checking or savings account']['second']['pct']}%)", f"({prod['Mortgage']['first']['pct']}%), so whatever", f"in {late['alarm_weeks']} of the {late['weeks_since']} weeks",
    f"**{fees['pct']}%** (95% CI {span(fees['ci'])}) | {rel['all']['pct']}% over all", f"{fees['pct']}% of complaints about card fees or interest and {low['pct']}% of those about low funds", f"from {rel['low_before']['pct']}% in 2017–18 to {rel['low_after']['pct']}% since 2021",
    f"had {ben['before_per_month']} complaints a month before March 2020, and {ben['peak']} from October 2020 to March 2021, {ben['peak_share']['pct']}% of everything; {ben['california']['pct']}% came from California",
    f"brought {order['peak']} complaints instead of the usual {order['usual']}, and three weeks brought about {order['extra']} extra", f"{order['days']} days from 11 July 2023",
    f"same {source['match']['wait']} days", f"timely answers ({source['match']['timely']}%)", f"({source['mean_days']['Yes']} and {source['mean_days']['No']} days)",
]
missing = [s for s in quoted if s not in TEXT]
assert not missing, f"findings.md does not quote the computed numbers: {missing}"
assert first["week"] == "2021-05-24" and peak["week"] == "2021-06-21" and order["peak_day"] == "2023-07-12" and len(late["early_alarms"]) == 3
assert late["peak_month"]["month"] == "2021-06" and st["account", "CA"]["times"] < 0.5 and source["company_count"] == 1081
months = {m["month"]: m for m in fraud["monthly"]}
assert months["2021-11"]["card"] > 2 * months["2021-10"]["card"] and months["2022-03"]["account"] > 5 * months["2022-02"]["account"]

data = {
    "meta": {"period": "May 2017 to August 2023", "footer": FOOTER},
    "short": md_list("In short"), "findings": md_list("Top findings"),
    "recommendations_short": md_list("Recommendations in short"), "recommendations": md_list("Recommendations"),
    "method": md_bullets("Method notes"), "caveats": md_bullets("What the data cannot show"),
    "fraud": fraud, "late": late, "volume": volume, "source": source,
}
text = json.dumps(data, ensure_ascii=False)
assert not re.search(r"COMP-\d|complaint_id|Complaint ID", text), "complaint numbers and invented companies must not be published"
assert [len(data[k]) for k in ("short", "findings", "recommendations_short", "recommendations")] == [5] * 4
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["method"]) == 6 and len(data["caveats"]) == 6
(OUT / "dashboard.json").write_text(text, encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(quoted)} quoted numbers checked")
