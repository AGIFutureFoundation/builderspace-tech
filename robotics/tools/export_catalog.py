"""Export the public robot catalog for the website from the project's planning data.

    python3 tools/export_catalog.py /mnt/project-files   # writes data/catalog.json

Only public fields leave this script: id, name, sector, plant, stage, target year, what it does and
who it helps. Prices, costs, margins, scores, rivals and patent notes are dropped on purpose.
"""
import json, os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files"
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))

cat = json.load(open(os.path.join(ROOT, "master-plan/catalog.json")))
fleet = json.load(open(os.path.join(ROOT, "us-robot-line/trades/docs/fleet.json")))
cand = {m["id"]: m for m in fleet["candidates"]}
danger_models = {m["id"] for m in fleet["models"]}

# Specialized union-trade robots live in the BX platform script; read their public fields.
special = {}
src = open(os.path.join(ROOT, "modular-platform/bx_platform.py")).read()
for m in re.finditer(r'dict\(id="(\w+)", name="([^"]+)", sector="([^"]+)", plant="(\w+)".*?trade="([^"]+)",\s*what="([^"]+)"', src, re.S):
    special[m.group(1)] = dict(sector=m.group(3), plant=m.group(4), job=m.group(5), what=m.group(6))

SECTOR = {  # planning sector -> website group
    "Core platform": "core",
    "Construction": "construction", "Buildings": "construction",
    "Energy": "infrastructure", "Utilities": "infrastructure", "Bridge maintenance": "infrastructure",
    "Marine and subsea": "infrastructure", "Public safety": "infrastructure",
    "Manufacturing": "industry", "Industrial": "industry", "Logistics": "industry", "Labs": "industry", "Waste": "industry",
    "Apparel": "apparel", "Food": "food", "Agriculture": "food",
}
CORE = {"A1", "S1", "T1", "M2", "H3"}
KNOWN_PLANT = {"K1": "Louisiana", "W1": "Nebraska", "L1": "Nebraska", "R2": "Louisiana", "F2": "Louisiana", "N1": "Nebraska"}
DISPLAY_ID = {"R2S": "R2-S", "K1F": "K1-F"}
RENDERS = {"A1": "a1_forge", "S1": "s1_swift", "T1": "t1_tender", "M2": "m2_rover", "H3": "h3_titan", "W1": "w1_weld_cell",
           "L1": "l1_marker", "D2": "d2_driller", "R2": "r2_rebar", "K1": "k1_excavator", "F2": "f2_finisher", "N1": "n1_stitch",
           "RF1": "rf1_roofer", "C3": "c3_crawler", "Z1": "z1_cone", "K1F": "k1f_forestry", "G1": "g1_grind_cell"}


def clean(t):
    # drop any sentence that carries a price, and money in parentheses
    t = re.sub(r"\s*\([^)]*\$[^)]*\)", "", t or "")
    return " ".join(s for s in re.split(r"(?<=[.!?])\s+", t) if "$" not in s).strip()


def first_sentence(t):
    m = re.match(r"(.+?[.!?])(\s|$)", t)
    return m.group(1) if m else t


out = []
for m in cat:
    i = m["id"]
    c = cand.get(i) or special.get(i) or {}
    sector = c.get("sector") or ("Core platform" if i in CORE else "Construction")
    group = "core" if i in CORE else SECTOR.get(sector, "industry")
    what = clean(c.get("what") or m["purpose"])
    purpose = clean(m["purpose"])
    year = int(m["launch_quarter"][:4])
    fam = m["family"]
    stage = "design" if i in CORE else ("concept-sim" if fam in ("trades", "danger") else "concept")
    out.append(dict(
        id=DISPLAY_ID.get(i, i), key=i, name=m["name"].split(" ", 1)[1], group=group, sector=sector,
        plant=c.get("plant") or KNOWN_PLANT.get(i, ""),
        stage=stage, target=year,
        short=first_sentence(purpose if len(purpose) > 30 else what),
        what=what, helps=clean(c.get("job", "")),
        hazard=bool(i in danger_models or fam == "danger" or (cand.get(i, {}).get("danger", 0) >= 7)),
        img=("img/" + RENDERS[i] + ".jpg") if i in RENDERS else f"img/cad/{i}.jpg",
    ))

os.makedirs(os.path.join(HERE, "data"), exist_ok=True)
json.dump(out, open(os.path.join(HERE, "data/catalog.json"), "w"), indent=1)
print(len(out), "models ->", "data/catalog.json")
