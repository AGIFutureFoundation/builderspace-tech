"""Export which robots have a ForgeSim twin, for the website's robot pages.

    python3 tools/export_sim.py /mnt/project-files   # writes data/sim.json

Public fields only: twin yes/no, number of training tasks, trades covered, world and whether the
joint-load test has run. Re-run after the simulator adds twins, then run build.py.
"""
import csv, json, os, re, sys

ROOT = sys.argv[1] if len(sys.argv) > 1 else "/mnt/project-files"
HERE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
APP = os.path.join(ROOT, "simulator/app")

src = open(os.path.join(APP, "robots.js")).read()
robots = json.loads(re.search(r"window\.SIM_ROBOTS=(\[.*?\]);(?:window\.|\s*$)", src, re.S).group(1))
tasks = json.load(open(os.path.join(APP, "tasks.json")))
jt = json.load(open(os.path.join(APP, "jointtest.json")))

cov = {}
cp = os.path.join(ROOT, "simulator/coverage.csv")
if os.path.exists(cp):
    cov = {r["code"].replace("-", ""): r for r in csv.DictReader(open(cp))}

out = {}
for r in robots:
    code = r["code"].replace("-", "")
    rows = [t for t in tasks if t[3].replace("-", "") == code]
    out[code] = dict(env=r.get("env", ""), tasks=len(rows),
                     trades=sorted({t[1] for t in rows if t[1]}),
                     jointtest=r["code"] in jt,
                     episodes=int(cov.get(code, {}).get("dataset_episodes") or 0))
json.dump(out, open(os.path.join(HERE, "data/sim.json"), "w"), indent=1)
print(len(out), "twins ->", "data/sim.json")
