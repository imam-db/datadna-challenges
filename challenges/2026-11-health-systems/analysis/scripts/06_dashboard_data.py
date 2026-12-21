"""Collects what the dashboard reads into analysis/outputs/dashboard.json: aggregates only (ADR 0004).

Reads the outputs of 01 to 05 and 07 and the findings report (top findings, recommendations, method notes, caveats),
checks that the numbers agree, and refuses to write row identifiers.
"""
import json
import re
from pathlib import Path

from common import OUT, load

FINDINGS = Path("analysis/findings.md")
IDS = ("perf_id", "workforce_id", "system_id", "country_id", "date_id")


def read(name):
    return json.loads((OUT / name).read_text(encoding="utf-8"))


def section(name):
    text = FINDINGS.read_text(encoding="utf-8")
    return re.search(rf"^## {re.escape(name)}\n(.*?)(?=^## |\Z)", text, re.S | re.M).group(1)


def clean(s):
    return re.sub(r"[*`]", "", s).strip()


def md_list(name):
    """Numbered items of a section: {'title': bold lead, 'text': the rest}."""
    return [{"title": m.group(1).strip(), "text": clean(m.group(2))} for m in re.finditer(r"^\d+\. \*\*(.+?)\*\*\s*(.+)$", section(name), re.M)]


def md_bullets(name):
    """Bulleted items of a section with a bold lead."""
    return [{"title": m.group(1).strip().rstrip("."), "text": clean(m.group(2))} for m in re.finditer(r"^- \*\*(.+?)\*\*\s*(.+)$", section(name), re.M)]


shock, elect, spend, work, dis, ctry = (read(f) for f in ("shock.json", "electives.json", "spending.json", "workforce.json", "disease.json", "countries.json"))
phase = {x["phase"]: x for x in shock["by_phase"]}
t = load()
regions = (t["system"].merge(t["country"], on="country_id").groupby(["country_name", "income_group", "who_region", "is_eu_member"]).size()
           .reset_index(name="regions").sort_values(["regions", "country_name"], ascending=[False, True]))
uk24 = next(x for x in elect["uk_eu_by_year"] if x["year"] == 2024)

data = {
    "meta": {"period": "2018 to 2024, by quarter", "countries": 32, "regions": 212, "footer": "Synthetic data, DataDNA November 2026 challenge."},
    "countries": [{"country": x.country_name, "income_group": x.income_group, "who_region": x.who_region, "eu": bool(x.is_eu_member), "regions": int(x.regions)} for x in regions.itertuples()],
    "kpis": {
        "icu_pre": phase["Pre-Pandemic"]["icu_occupancy_pct"], "icu_acute": phase["Acute Pandemic"]["icu_occupancy_pct"],
        "ed_pre": phase["Pre-Pandemic"]["ed_4hr_pct"], "ed_recovery": phase["Recovery"]["ed_4hr_pct"], "ed_post": phase["Post-Pandemic"]["ed_4hr_pct"],
        "elective_ratio": elect["ratio_2021_2019"], "uk_vs_2019_2024": uk24["uk_vs_2019"], "uk_to_eu_2024": uk24["uk_to_eu"],
        "spend_ratio": spend["uk_to_eu"], "vacancy_ratio": work["uk_eu_vacancy"]["ratio"],
        "burnout_peak_year": work["burnout_peak"]["year"], "burnout_peak": work["burnout_peak"]["burnout"],
    },
    "short": md_list("In short"),
    "findings": md_list("Top findings"),
    "recommendations_short": md_list("Recommendations in short"),
    "recommendations": md_list("Recommendations for the board"),
    "method": md_bullets("Method notes"),
    "caveats": md_bullets("What the data cannot show"),
    "shock": shock,
    "electives": elect,
    "spending": spend,
    "workforce": work,
    "disease": dis,
    "by_country": ctry,
}

text = json.dumps(data, ensure_ascii=False)
for key in IDS:
    assert f'"{key}"' not in text, f"identifier {key} must not be published"
assert len(data["short"]) == len(data["findings"]) and len(data["recommendations_short"]) == len(data["recommendations"]), "one short line per item"
assert all(len(x["text"]) < 260 for x in data["short"] + data["recommendations_short"]), "short means short"
assert len(data["findings"]) == 5 and len(data["recommendations"]) == 5, (len(data["findings"]), len(data["recommendations"]))
assert len(data["method"]) >= 6 and len(data["caveats"]) >= 3
assert [c["country"] for c in ctry["countries"]] == sorted(c["country"] for c in data["countries"])
assert sum(c["regions"] for c in data["countries"]) == 212 and len(data["countries"]) == 32
assert len(work["points"]) == 1484 and len(shock["quarters"]) == 28 and len(elect["by_country"]) == 32
(OUT / "dashboard.json").write_text(text, encoding="utf-8")
print(f"wrote {OUT / 'dashboard.json'}: {len(text) // 1024} KB, {len(data['findings'])} findings, {len(data['recommendations'])} recommendations")
