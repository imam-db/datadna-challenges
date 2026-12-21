"""Collects what the dashboard reads into analysis/outputs/dashboard.json: aggregates only (ADR 0004).

Reads the outputs of 01 to 05 and the findings report (top findings and recommendations), checks that the
numbers agree, and refuses to write any colleague, requisition or response identifier.
"""
import json
import re
from pathlib import Path

from common import OUT

FINDINGS = Path("analysis/findings.md")
IDS = ("employee_id", "requisition_id", "response_id", "snapshot_id", "absence_id", "manager_employee_id", "hired_employee_id")


def read(name):
    return json.loads((OUT / name).read_text(encoding="utf-8"))


def md_bullets(section):
    """Bulleted items of a '## <section>' block with a bold lead: {'title', 'text'}, markdown stripped."""
    text = FINDINGS.read_text(encoding="utf-8")
    block = re.search(rf"^## {re.escape(section)}\n(.*?)(?=^## |\Z)", text, re.S | re.M).group(1)
    return [{"title": m.group(1).strip().rstrip("."), "text": re.sub(r"[*`]", "", m.group(2)).strip()}
            for m in re.finditer(r"^- \*\*(.+?)\*\*\s*(.+)$", block, re.M)]


def md_list(section):
    """Numbered items of a '## <section>' block: {'title': bold lead, 'text': the rest}, markdown stripped."""
    text = FINDINGS.read_text(encoding="utf-8")
    block = re.search(rf"^## {re.escape(section)}\n(.*?)(?=^## )", text, re.S | re.M).group(1)
    items = []
    for m in re.finditer(r"^\d+\. \*\*(.+?)\*\*\s*(.+)$", block, re.M):
        items.append({"title": m.group(1).strip(), "text": re.sub(r"[*`]", "", m.group(2)).strip()})
    return items


reset, turn, rec, absn, pay, perf = (read(f) for f in ("reset.json", "turnover.json", "recruitment.json", "absence.json", "pay.json", "performance.json"))

data = {
    "meta": {"period": "January 2024 to September 2026", "footer": "Synthetic data, DataDNA December 2026 challenge."},
    "kpis": {
        "headcount": turn["headcount_sep_2026"],
        "vol_turnover_last12_pct": turn["vol_turnover_last12_pct"],
        "store_pre_pct": reset["by_group"]["Stores"]["Pre-Reset"],
        "store_post_pct": reset["by_group"]["Stores"]["Post-Reset"],
        "comparison_pre_pct": reset["by_group"]["Comparison sites"]["Pre-Reset"],
        "comparison_post_pct": reset["by_group"]["Comparison sites"]["Post-Reset"],
        "did_pp": reset["did_pp"],
        "first_year_share_pct": turn["first_year_share_pct"],
        "absence_rate_pct": absn["company_rate_pct"],
        "pay_gap_pct": pay["median_gap_pct"],
    },
    "short": md_list("In short"),
    "findings": md_list("Top findings"),
    "recommendations_short": md_list("Priorities in short"),
    "recommendations": md_list("Recommendations for the 2027 people plan"),
    "method": md_bullets("Method notes"),
    "caveats": md_bullets("What the data cannot show"),
    "reset": {k: reset[k] for k in ("by_site_type", "by_group", "store_change_pp", "comparison_change_pp", "did_pp", "did_ci", "monthly", "per_store",
                                    "store_reasons", "enps_by_group", "questions", "store_enps_vs_turnover", "store_enps_corr", "site_waves_under_10",
                                    "value", "requisitions_per_month", "store_pre_change_corr")},
    "turnover": {k: turn[k] for k in ("tenure_at_exit", "first_year_share_pct", "voluntary_leavers", "first_year_share_by_site_type", "first_year_by_source",
                                      "first_year_cohort", "first_year_by_source_stores", "by_age_band", "by_site_type_last12",
                                      "by_service_period", "by_age_period", "store_first_year_by_source_period", "headcount_monthly")},
    "recruitment": rec,
    "absence": {k: absn[k] for k in ("company_rate_pct", "by_site_type", "by_shift", "by_site_type_shift", "by_quarter", "by_year_quarter", "reasons",
                                     "long_term_share_of_days_pct", "long_term_share_of_spells_pct", "by_site")},
    "pay": pay,
    "performance": perf,
}

# Checks: the parts agree with each other.
assert 3 <= len(data["findings"]) <= 5, len(data["findings"])
assert len(data["recommendations"]) >= 3
assert len(data["short"]) == len(data["findings"]) and len(data["recommendations_short"]) == len(data["recommendations"]), "one short line per item"
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["reset"]["per_store"]) == 60
assert data["reset"]["value"]["avoided_per_year"] > 0
assert len(data["method"]) >= 6 and len(data["caveats"]) >= 3, (len(data["method"]), len(data["caveats"]))
assert len(data["turnover"]["headcount_monthly"]) == 33
assert data["performance"]["involuntary"]["leavers"] == 385
assert all(x["responses"] >= 10 for x in data["reset"]["store_enps_vs_turnover"]), "survey results under 10 responses"
assert sum(x["leavers"] for x in data["turnover"]["tenure_at_exit"]) == data["turnover"]["voluntary_leavers"]
assert abs(sum(x["share_pct"] for x in data["absence"]["reasons"]) - 100) < 0.5
for f in data["findings"] + data["recommendations"]:
    assert f["text"], f
text = json.dumps(data)
for key in IDS:
    assert f'"{key}"' not in text, f"identifier {key} in dashboard data"
(OUT / "dashboard.json").write_text(json.dumps(data, indent=1), encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(data['findings'])} findings, {len(data['recommendations'])} recommendations")
