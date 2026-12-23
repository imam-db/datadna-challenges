"""Collects what the dashboard reads into analysis/outputs/dashboard.json: totals only (ADR 0004).

Reads the outputs of 01 to 04 and the findings report, checks that the numbers quoted in the findings are the
computed ones, and refuses to write client numbers.
"""
import json
import re
from pathlib import Path

from common import OUT

TEXT = Path("analysis/findings.md").read_text(encoding="utf-8")
FOOTER = "Synthetic data, DataDNA September 2025 challenge."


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


def million(x):
    return f"${x / 1e6:.1f} million"


lines, rules, price, fair, cols = (read(f"{n}.json") for n in ("lines", "rules", "price", "fairness", "columns"))
nar, blu = rules["narrow"], rules["blunt"]
pro = {p["id"]: p for p in rules["profiles"]}
gr = {g["grade"]: g for g in price["grades"]}
band = {b["band"]: b for b in lines["by_share"]}
home = {h["name"]: h for h in fair["homes"]}
past = {p["grade"]: p for p in fair["past"]}
own = next(h for h in lines["homes"] if h["home"] == "OWN")
same = next(m for m in rules["model"] if m["top"] == nar["refused_pct"])
country = [g["pct"] for g in cols["groups"] if g["column"] == "Country"]

# Numbers quoted in the findings, as computed. A changed result fails here instead of leaving a stale sentence.
quoted = [
    f"**{nar['refused']:,}** ({nar['refused_pct']}%) | {blu['refused']:,} ({blu['refused_pct']}%)", f"**{nar['avoided_pct']}%** | {blu['avoided_pct']}%", f"**{nar['good_refused']}** | {blu['good_refused']:,}",
    f"{nar['left']['pct']}% (95% CI {span(nar['left']['ci'])}) | {blu['left']['pct']}% (95% CI {span(blu['left']['ci'])})", f"{rules['bad']:,} of {rules['total']:,} loans default: {lines['all']['pct']}% (95% CI {span(lines['all']['ci'])})",
    f"All {nar['avoided']:,} loans in them defaulted", f"({pro['rent_share']['loans']:,} loans)", f"({pro['low_income']['loans']})", f"({pro['short_job']['loans']:,})", f"({pro['refinance']['loans']})", f"({pro['medical']['loans']})", f"({pro['improve']['loans']})",
    f"{million(nar['amount_avoided'])} of the {million(rules['amount_bad'])}", f"The price is {blu['good_pct']}% of all borrowers who repaid", f"refuse {home['Own outright']['pct']}% of the good borrowers who own their home outright, although only {home['Own outright']['default']['pct']}% of outright owners",
    f"from {band['26–30%']['rent']['pct']}% for loans of 26 to 30% of income to 100%", f"from {band['26–30%']['other']['pct']}% to {band['31–35%']['other']['pct']}%", f"from {gr['C']['before']['pct']}% to {gr['D']['before']['pct']}%", f"none of the {own['n']:,} outright owners",
    f"grade D would need {gr['D']['need_before']}% interest for a year to break even, and it pays {gr['D']['rate']}%", f"it would need {gr['D']['need_after']}%", f"({gr['E']['rate_after']}% against {gr['E']['need_after']}%, {gr['F']['rate_after']}% against {gr['F']['need_after']}%)",
    f"({fair['past_all']['yes']['pct']}% against {fair['past_all']['no']['pct']}%)", f"In grade D, {past['D']['yes']['pct']}% default with one and {past['D']['no']['pct']}% without", f"{gr['G']['before']['k']} of {gr['G']['before']['n']} G loans failed",
    f"The first three do most of the work: {sum(p['new'] for p in rules['profiles'][:3]):,} of the {nar['refused']:,} loans", f"Default is {min(country)}% to {max(country)}% in all three countries",
    f"riskiest {same['top']}%, the same number of loans as the profiles, avoids {same['avoided_pct']}% of defaults and refuses {same['good_refused']} good borrowers", f"still need {gr['D']['need_before_40']}% before the profiles, and {gr['D']['need_after_40']}% after them",
    f"{cols['missing_rate']:,} loans have no interest rate and {cols['missing_job']} no time in the job", f"{cols['repeats']} loans repeat",
]
missing = [s for s in quoted if s not in TEXT]
assert not missing, f"findings.md does not quote the computed numbers: {missing}"
assert all(p["loans"] == p["defaults"] for p in pro.values()) and nar["avoided"] == nar["refused"] and own["k"] == 0 and fair["past_ab"] == 0
assert lines["rent_over"]["n"] == lines["rent_over"]["k"] == pro["rent_share"]["loans"] and (cols["odd_age"], cols["odd_job"]) == (6, 2)
assert all(g["rate_after"] > g["need_after"] for g in price["grades"][:3])
assert round(sum(pro[k]["new"] for k in ("rent_share", "low_income")) / nar["refused"], 1) == 0.6, "six in ten are too large for the income"

data = {
    "meta": {"loans": rules["total"], "footer": FOOTER},
    "short": md_list("In short"), "findings": md_list("Top findings"),
    "recommendations_short": md_list("Recommendations in short"), "recommendations": md_list("Recommendations"),
    "method": md_bullets("Method notes"), "caveats": md_bullets("What the data cannot show"),
    "lines": lines, "rules": rules, "price": price, "fairness": fair, "columns": cols,
}
text = json.dumps(data, ensure_ascii=False)
assert not re.search(r"CUST_|client_ID", text), "client numbers must not be published"
assert [len(data[k]) for k in ("short", "findings", "recommendations_short", "recommendations")] == [5] * 4
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["method"]) == 6 and len(data["caveats"]) == 6
(OUT / "dashboard.json").write_text(text, encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(quoted)} quoted numbers checked")
