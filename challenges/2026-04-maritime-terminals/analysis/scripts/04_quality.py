"""Data checks: what is wrong with the tables, and what a bottleneck analysis would need."""
import json

from common import load, r, write

d = load()
f, t, v, m = d["fact"], d["terminal"], d["vessel"], d["m"]
xy = t["port_location"].map(lambda s: json.loads(s)["coordinates"])
key_id = f["vessel_key"].str.split("_").str[1].astype(int)
key_cat = f["vessel_key"].str.split("_").str[0]
other_id = f["vessel_id"] != key_id
q = {
    "rows": len(f), "repeated_ids": int(f["movement_id"].duplicated().sum()), "distinct_ids": int(f["movement_id"].nunique()),
    "routes": int(f["route_geometry"].nunique()), "other_vessel_id": int(other_id.sum()), "other_category": int((key_cat != f["vessel_category"]).sum()),
    "latam": int((t["regional_hub"] == "LATAM").sum()), "polar": int(xy.map(lambda p: abs(p[1]) > 60).sum()),
    "before_built": int((m["age"] < 0).sum()), "built_before_1950": int((v["build_year"] < 1950).sum()), "oldest": int(v["build_year"].min()),
    "passenger": int((f["vessel_category"] == "Passenger").sum()), "passenger_containers": r(f.loc[f["vessel_category"] == "Passenger", "container_count"].mean(), 0),
    "container_containers": r(f.loc[f["vessel_category"] == "Container", "container_count"].mean(), 0),
    "duration_max": r(f["move_duration"].max(), 0), "shifts_per_day": int(d["time"].groupby("date_id")["shift"].nunique().max()), "empty": int((f["container_count"] == 0).sum()),
}
hub_x = t.assign(x=xy.map(lambda p: p[0]), y=xy.map(lambda p: p[1])).groupby("regional_hub")[["x", "y"]].agg(["min", "max"])
print(json.dumps(q, indent=1), hub_x.round(0).to_string(), v["vessel_id"].is_unique, sep="\n")
write("quality.json", q)
