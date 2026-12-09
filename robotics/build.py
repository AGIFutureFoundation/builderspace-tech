"""Builds robotics.builderspace.tech: run `python3 build.py` and it writes the HTML pages next to it.

All page text and data live in this file. Keep internal costs, margins and funding figures OUT of it:
this is the public site.

Contact address: set SITE_CONTACT_EMAIL when building. The default below is a placeholder that
must be confirmed (or the mailbox created) before launch.
"""
import html, json, os

OUT = os.path.dirname(os.path.abspath(__file__))
SITE = "https://robotics.builderspace.tech"
EMAIL = os.environ.get("SITE_CONTACT_EMAIL") or "robotics@builderspace.tech"
BRAND = "BuilderSpace Robotics"

# ---------------------------------------------------------------- robot data (public fields only)
ROBOTS = [
    # id, name, family, plant, stage, target year, image, one-line purpose, longer text
    ("S1", "S1 Swift", "core", "Nebraska", "design", 2028, "s1_swift",
     "4-axis SCARA for fast pick-and-place, kitting and screwdriving.",
     "3 kg payload, 650 mm reach. Runs on its own controller with no GPU, and it is also our factory robot: S1 cells assemble the joint modules every other robot uses."),
    ("A1", "A1 Forge", "core", "Nebraska", "design", 2028, "a1_forge",
     "6-axis collaborative arm for machine tending, inspection and lab work.",
     "5 kg payload, 870 mm reach, Jetson-class onboard compute. A1 is the arm inside T1, W1, G1, Z1 and N1."),
    ("T1", "T1 Tender", "core", "Nebraska", "design", 2028, "t1_tender",
     "CNC machine-tending cell: an A1 on a 3 m rail that loads two to four machines.",
     "Sold as a finished job, not a kit: racks, scanner and rail included, so a shop can run its mills through the night."),
    ("M2", "M2 Rover", "core", "Louisiana", "design", 2028, "m2_rover",
     "Mobile manipulator that moves parts, totes and kits between stations.",
     "A1-class arm on a mobile base with a 50 kg deck. The platform under D2 and F2."),
    ("H3", "H3 Titan", "core", "Louisiana", "design", 2028, "h3_titan",
     "Wheeled dual-arm humanoid for two-handed assembly, packing and research.",
     "Two arms, a lifting torso and teleoperation built in, so it doubles as a data-collection platform for training robot skills."),
    ("W1", "W1 Weld Cell", "trades", "Nebraska", "concept", 2029, "w1_weld_cell",
     "MIG weld cell for repeat parts, built for the welder shortage.", "An A1 arm, fixture table and fume extraction in one cell a welder can program by demonstration."),
    ("L1", "L1 Layout Marker", "trades", "Nebraska", "concept", 2029, "l1_marker",
     "Prints the BIM layout straight onto a slab.", "Walls, sleeves and anchor points marked to the model, so crews stop chalking lines by hand."),
    ("D2", "D2 Overhead Driller", "trades", "Louisiana", "concept", 2029, "d2_driller",
     "Drills ceiling anchors from the model, with dust capture.", "An M2-based lift that finds, marks and drills overhead holes, so nobody works from a ladder with a hammer drill over their head."),
    ("R2", "R2 Rebar Tier", "trades", "Louisiana", "concept", 2029, "r2_rebar",
     "Ties rebar mats on slabs and bridge decks.", "A straddle frame that rides the mat and ties intersections, taking the bent-over hours off ironworkers' backs."),
    ("K1", "K1 Operator Kit", "trades", "Louisiana", "concept", 2029, "k1_excavator",
     "Autonomy and remote-operation retrofit for excavators and skid-steers.", "Bolts into the machines a contractor already owns. Trench mode checks grade by lidar so no one climbs into an unprotected trench to measure."),
    ("F2", "F2 Finisher", "trades", "Louisiana", "concept", 2029, "f2_finisher",
     "Drywall sanding and paint spraying.", "M2-based finisher for the dustiest, most repetitive part of interior work."),
    ("N1", "N1 Stitch Cell", "trades", "Nebraska", "concept", 2029, "n1_stitch",
     "Sewing retrofit for US-made textiles.", "Adds vision and an A1 arm to industrial sewing machines for Berry Amendment and Made-in-USA sewn goods."),
    ("RF1", "RF1 Roof Runner", "danger", "Louisiana", "concept", 2029, "rf1_roofer",
     "Lays and nails shingles on steep roofs while the crew stays on the ground.", "A tracked gantry tied to a ridge anchor by a powered winch tether. Falls are the leading killer in roofing; RF1 takes the person off the slope."),
    ("C3", "C3 Confined-Space Crawler", "danger", "Louisiana", "concept", 2029, "c3_crawler",
     "Cleans, samples and inspects inside tanks and vessels so no one has to enter.", "Fits a 20-inch manway, tethered for power, air and data, with a purged enclosure for hazardous-location work."),
    ("R2-S", "R2-S Deck Stud Welder", "danger", "Louisiana", "concept", 2029, "r2_rebar",
     "Shoots shear studs on composite deck edges.", "R2's frame with a stud gun and feeder, so one machine ties rebar and welds studs where ironworkers walk the edge."),
    ("Z1", "Z1 Cone Arm", "danger", "Nebraska", "concept", 2029, "z1_cone",
     "Truck-mounted arm that places and picks up work-zone cones.", "The driver runs it from the cab, so nobody rides the tail of a truck in live traffic."),
    ("K1-F", "K1-F Forestry Kit", "danger", "Louisiana", "concept", 2030, "k1f_forestry",
     "Remote and assisted operation for feller-bunchers and loaders.", "Logging is among the deadliest jobs in America. The operator works from a truck cab 100 m away, out of the strike zone."),
    ("G1", "G1 Grind Cell", "danger", "Nebraska", "concept", 2030, "g1_grind_cell",
     "Force-controlled grinding of foundry risers and flash.", "Takes fettlers away from the grinder, the dust and the vibration, and runs two shifts."),
]
FAMILY = {"core": "Core line", "trades": "Construction and trades", "danger": "Dangerous jobs"}
STAGE = {"design": "Design + sim", "concept": "Concept + sim"}

# Full public catalog (60 models), exported from planning data by tools/export_catalog.py.
CATALOG = json.load(open(os.path.join(OUT, "data", "catalog.json")))
_copy = {r[0].replace("-", ""): r for r in ROBOTS}
for m in CATALOG:  # hand-written copy wins for the first 18 robots
    r = _copy.get(m["key"].replace("-", ""))
    if r:
        m["short"], m["what"] = r[7], r[8]
GROUPS = [("core", "Core line", "Arms, a machine-tending cell, a mobile manipulator and a dual-arm humanoid. The base of every other robot."),
          ("construction", "Construction and trades", "Layout, drilling, rebar, welding, roofing, finishing, steel erection and equipment autonomy for jobsites and prefab shops."),
          ("infrastructure", "Energy, utilities and infrastructure", "Live-line work, tanks, wind blades, solar, bridges, subsea structures and emergency response."),
          ("industry", "Factories, labs and logistics", "Press brakes, kitting, inspection, coating, recycling, truck unloading and lab automation."),
          ("apparel", "Apparel and textiles", "Cutting, sewing, hemming, folding and bagging for American-made clothing, uniforms and upholstery."),
          ("food", "Food, farm and forestry", "Harvest carts, greenhouse spacing and meat-cutting assist for the people who feed the country.")]
GNAME = {g: n for g, n, _ in GROUPS}
CSTAGE = {"design": "Designed + simulated", "concept-sim": "Concept + simulation", "concept": "Concept"}
N = len(CATALOG)
NHAZ = sum(m["hazard"] for m in CATALOG)

ROADMAP = [
    (2027, [
        ("Hardware", "First prototypes of S1, A1 and T1, then W1 and L1, built from shared BX modules"),
        ("Hardware", "D2 and R2 prototypes; first pilot robots in the field by year end"),
        ("Plants", "Louisiana prototype lab and starter print farm"),
        ("Software", "Robot OS base, US-hosted fleet cloud and ForgeSim training simulator"),
        ("Software", "Fleet app and XR operator app, version 1"),
        ("Safety", "A1 and S1 safety work begins: ISO 10218 / R15.06, ISO 13849 PL d, NRTL listing"),
    ]),
    (2028, [
        ("Hardware", "Design and production validation builds of A1, M2 and H3"),
        ("Hardware", "Production starts: S1 in Q2, A1 and T1 in Q3, then M2 and H3"),
        ("Hardware", "K1 prototypes and trades pilots"),
        ("Plants", "Louisiana plant, phase 1"),
        ("Software", "Robot OS 1.0; robot digital twins in ForgeSim for pilot customers"),
        ("Safety", "ISO 9001 quality system; FCC and R15.08 for M2"),
    ]),
    (2029, [
        ("Hardware", "Trades line launches: W1, L1, D2, R2, then F2"),
        ("Hardware", "Dangerous-jobs robots: RF1, C3 and R2-S, then Z1"),
        ("Plants", "Nebraska plant built; A1 line moves to Nebraska"),
        ("Software", "SDK and skills marketplace; AI agents and XR modules trade by trade"),
        ("Safety", "ISO 17757 for K1, AWS D1.1 for W1, 75% US content for Buy American"),
    ]),
    (2030, [
        ("Hardware", "K1-F forestry kit and G1 grind cell"),
        ("Hardware", "Wave 2: X1 demolition kit, S3 cut station, U1 tool head, P1 spray coater"),
        ("Hardware", "Apparel line: A2 fabric cutting, N2 seam line, F3 fold and bag"),
        ("Plants", "Louisiana plant, phase 2"),
        ("Software", "More trade modules and agents"),
    ]),
    (2031, [
        ("Hardware", "Infrastructure robots: live-line arm, bolt-up bot, pile kit, tank, blade and bridge crawlers"),
        ("Hardware", "Factory, food and logistics cells from the concept catalog, chosen by pilot demand"),
        ("Plants", "Expansion at both plants"),
    ]),
]

PAGES = [("index.html", "Home"), ("robots.html", "Robots"), ("modules.html", "Modules"), ("platform.html", "Software"),
         ("simulator.html", "Simulator"), ("training.html", "Workforce"), ("roadmap.html", "Roadmap"), ("contact.html", "Contact")]
SIM_URL = "https://builderspace.tech/sim/"

e = html.escape


def page(fname, title, desc, body):
    nav = "".join(
        f'<a href="{f}"{" aria-current=\"page\"" if f == fname or (f == "robots.html" and fname.startswith("robot-")) else ""}>{n}</a>' for f, n in PAGES[1:])
    canon = SITE + "/" + ("" if fname == "index.html" else fname)
    full_title = f"{title} | {BRAND}" if fname != "index.html" else f"{BRAND}: American-made robots for hard work"
    return f"""<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(full_title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{canon}">
<meta property="og:title" content="{e(full_title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:type" content="website">
<meta property="og:url" content="{canon}">
<meta property="og:image" content="{SITE}/img/a1_forge.jpg">
<meta name="theme-color" content="#0a2e3e">
<link rel="icon" href="img/mark.svg" type="image/svg+xml">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wght@500;700;800&display=swap" rel="stylesheet">
<link rel="stylesheet" href="site.css">
</head>
<body>
<a class="skip" href="#main">Skip to content</a>
<header class="top"><div class="wrap">
  <a class="logo" href="index.html"><img src="img/mark.svg" alt="" width="30" height="30"><span>BuilderSpace <b>Robotics</b></span></a>
  <nav aria-label="Main">{nav}<a class="btn sm" href="contact.html#pilot">Join the pilot</a></nav>
</div></header>
<main id="main">
{body}
</main>
<footer><div class="wrap foot">
  <div><a class="logo" href="index.html"><img src="img/mark.svg" alt="" width="30" height="30"><span>BuilderSpace <b>Robotics</b></span></a>
  <p>Designed and built in Louisiana and Nebraska. Part of <a href="https://builderspace.tech">BuilderSpace</a>.</p>
  <p><a href="mailto:{EMAIL}">{EMAIL}</a></p></div>
  <div class="fnav">{"".join(f'<a href="{f}">{n}</a>' for f, n in PAGES)}</div>
  <p class="fine">Robots shown are in design and simulation; images are simulation renders or concept CAD. Dates are targets and may change.
  Specifications are preliminary. Nothing on this site is an offer to sell securities.</p>
</div></footer>
<script src="site.js" defer></script>
</body>
</html>
"""


def robot_card(r, big=False):
    rid, name, fam, plant, stage, year, img, short, long = r
    return f"""<article class="robot" data-family="{fam}">
  <div class="ph"><img src="img/{img}.jpg" alt="{e(name)}, simulation render" loading="lazy" width="900" height="675"><span class="tag">{e(FAMILY[fam])}</span></div>
  <div class="rb"><h3><span class="rid">{e(rid)}</span> {e(name.split(' ', 1)[1])}</h3>
  <p>{e(short)}</p>{f'<p class="mut">{e(long)}</p>' if big else ''}
  <dl><div><dt>Built in</dt><dd>{plant}</dd></div><div><dt>Stage</dt><dd>{STAGE[stage]}</dd></div><div><dt>Target</dt><dd>{year}</dd></div></dl></div>
</article>"""


def cat_card(m):
    haz = '<span class="haz">Dangerous job</span>' if m["hazard"] else ""
    plant = f'<div><dt>Built in</dt><dd>{e(m["plant"])}</dd></div>' if m["plant"] else ""
    more = e(m["what"]) if m["what"] != m["short"] else ""
    helps = f'<p class="mut"><b>Helps:</b> {e(m["helps"])}</p>' if m["helps"] and not m["helps"].startswith("General") else ""
    return f"""<article class="robot" data-group="{m['group']}" data-haz="{int(m['hazard'])}" data-q="{e((m['id'] + ' ' + m['name'] + ' ' + m['short'] + ' ' + m['what'] + ' ' + m['helps'] + ' ' + m['sector']).lower())}">
  <div class="ph{' cad' if '/cad/' in m['img'] else ''}"><img src="{m['img']}" alt="{e(m['id'] + ' ' + m['name'])}, {'concept CAD' if '/cad/' in m['img'] else 'simulation render'}" loading="lazy" width="720" height="540"><span class="tag g-{m['group']}">{e(GNAME[m['group']])}</span>{haz}</div>
  <div class="rb"><h3><a class="rlink" href="{rpage(m)}"><span class="rid">{e(m['id'])}</span> {e(m['name'])}</a></h3>
  <p>{e(m['short'])}</p>{f'<details><summary>More</summary><p class="mut">{more}</p>{helps}</details>' if (more or helps) else ''}
  <dl>{plant}<div><dt>Stage</dt><dd>{CSTAGE[m['stage']]}</dd></div><div><dt>Target</dt><dd>{m['target']}{'+' if m['stage'] == 'concept' else ''}</dd></div></dl></div>
</article>"""


def rpage(m):
    return "robot-" + m["key"].lower() + ".html"


# Which robots have a ForgeSim twin, exported from the simulator by tools/export_sim.py.
SIMD = json.load(open(os.path.join(OUT, "data", "sim.json")))


def robot_detail(m):
    same = [x for x in CATALOG if x["group"] == m["group"] and x["key"] != m["key"]]
    i = CATALOG.index(m)
    same.sort(key=lambda x: (x["hazard"] != m["hazard"], abs(CATALOG.index(x) - i)))
    cad = "/cad/" in m["img"]
    haz = '<span class="haz">Dangerous job</span>' if m["hazard"] else ""
    facts = "".join(f"<div><dt>{a}</dt><dd>{e(str(b))}</dd></div>" for a, b in [
        ("Family", GNAME[m["group"]]), ("Sector", m["sector"]), ("Built in", m["plant"] or "To be decided"),
        ("Stage", CSTAGE[m["stage"]]), ("Target", f"{m['target']}{'+' if m['stage'] == 'concept' else ''}")])
    helps = f'<h2>Who it helps</h2><p>{e(m["helps"])}.</p>' if m["helps"] and not m["helps"].startswith("General") else ""
    what = m["what"] if m["what"].endswith((".", "!", "?")) else m["what"] + "."
    tw = SIMD.get(m["key"].replace("-", ""))
    if tw:
        n = tw["tasks"]
        sim = f"""
<section class="band dark"><div class="wrap split">
  <div><h2>Train and test in VR and AR</h2>
  <p>{e(m['id'])} has a digital twin in ForgeSim, our training simulator. Crews practice with the robot before it reaches the site, and every run is recorded as test data.</p>
  <p><a class="btn" href="{SIM_URL}?robot={e(m['key'])}">Open {e(m['id'])} in ForgeSim</a></p></div>
  <ul class="ticks">
    <li><b>VR, AR or desktop.</b> Use a VR headset, an AR view on a phone or tablet, or a laptop browser. Nothing to install.</li>
    <li><b>{n} training task{'s' if n != 1 else ''}</b> from union trade scenarios, with safety stops, sign-offs and a co-worker in the scene.</li>
    <li><b>Crew and trainee modes.</b> The robot holds the dangerous part while the journeyman does the skilled step, and trainees practice the emergency stop.</li>
    <li><b>Data collection.</b> {f"{tw['episodes']} recorded test episodes so far. " if tw.get('episodes') else ''}Each run records joint states, sensors, safety events and headset and hand poses as a dataset that our robot OS uses to test the robot's skills.</li>
    {'<li><b>Joint loads checked</b> in a physics simulation before any parts are printed.</li>' if tw['jointtest'] else ''}
  </ul>
</div></section>"""
    else:
        sim = f"""
<section class="band dark"><div class="wrap split">
  <div><h2>Train and test in VR and AR</h2>
  <p>The ForgeSim twin of {e(m['id'])} is being built now. When it is ready, crews will practice with it in VR, in AR on a phone or tablet, or in a browser, and every run will be recorded as test data.</p>
  <p><a class="btn" href="{SIM_URL}">Try ForgeSim with other robots</a></p></div>
  <ul class="ticks">
    <li><b>VR, AR or desktop</b>, with nothing to install.</li>
    <li><b>Training tasks</b> from union trade scenarios, with safety stops and sign-offs.</li>
    <li><b>Data collection</b> of joint states, sensors, safety events and headset poses to test the robot before it is built.</li>
  </ul>
</div></section>"""
    stage_note = {"design": "This robot is designed and simulated, and prototypes are planned first.",
                  "concept-sim": "This robot is a concept with a simulation model. Pilot customers help us decide what we build next.",
                  "concept": "This robot is an early concept. Pilot demand decides when it moves into design."}[m["stage"]]
    body = f"""
<section class="hero small"><div class="wrap hero-grid">
  <div><p class="kicker"><a href="robots.html">Robots</a> / {e(GNAME[m['group']])}</p>
  <h1><span class="rid big">{e(m['id'])}</span> {e(m['name'])}</h1>
  <p class="lede">{e(m['short'].rstrip('.'))}.</p>
  <p><a class="btn" href="contact.html?robot={e(m['key'])}#pilot">Ask about a pilot</a> <a class="btn ghost" href="robots.html#{m['group']}">See the {e(GNAME[m['group']].lower())}</a></p></div>
  <div class="rhero{' cad' if cad else ''}"><img src="{m['img']}" alt="{e(m['id'] + ' ' + m['name'])}, {'concept CAD' if cad else 'simulation render'}" width="720" height="540">{haz}</div>
</div></section>
<section class="band"><div class="wrap split">
  <div><h2>What it does</h2><p>{e(what)}</p>{helps}
  <h2>How it is built</h2><p>Like every BuilderSpace robot, it is assembled from shared <a href="modules.html">BX modules</a> printed and built in our American plants, and it runs our <a href="platform.html">robot OS and fleet cloud</a>.</p></div>
  <aside class="specs"><h2>At a glance</h2><dl class="facts-dl">{facts}</dl><p class="mut">{stage_note} Dates are targets and may change.</p></aside>
</div></section>{sim}
<section class="band alt"><div class="wrap"><h2>More {e(GNAME[m['group']].lower())}</h2>
  <div class="rgrid">{"".join(cat_card(x) for x in same[:4])}</div></div></section>
<section class="band cta"><div class="wrap"><h2>Put {e(m['id'])} to work on your site</h2>
  <p>Pilot customers shape the robot, train their crews in simulation first and get first production units.</p>
  <p><a class="btn" href="contact.html?robot={e(m['key'])}#pilot">Join the pilot</a></p></div></section>"""
    desc = f"{m['id']} {m['name']}: {m['short'].rstrip('.')}. American-made by {BRAND}."
    return page(rpage(m), f"{m['id']} {m['name']}", desc, body)


HERO_SVG = """<svg class="hero-art" viewBox="0 0 560 460" role="img" aria-labelledby="ha-t">
<title id="ha-t">A six-axis robot arm on a factory floor between the Louisiana and Nebraska plants</title>
<defs>
 <pattern id="grid" width="28" height="28" patternUnits="userSpaceOnUse"><path d="M28 0H0V28" fill="none" stroke="#ffffff" stroke-opacity=".09"/></pattern>
 <linearGradient id="lnk" x1="0" x2="1"><stop offset="0" stop-color="#f4f1ea"/><stop offset="1" stop-color="#c9c4b8"/></linearGradient>
 <linearGradient id="org" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#ff8a4c"/><stop offset="1" stop-color="#d9541a"/></linearGradient>
 <linearGradient id="floor" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#0d3a4d"/><stop offset="1" stop-color="#07222f"/></linearGradient>
</defs>
<rect width="560" height="460" fill="url(#grid)"/>
<path d="M0 360 L560 330 L560 460 L0 460Z" fill="url(#floor)"/>
<g font-family="Archivo,system-ui,sans-serif" font-weight="700" font-size="14">
 <path d="M77 74 C200 10 300 10 393 48" fill="none" stroke="#ffd23f" stroke-dasharray="4 7" stroke-opacity=".7"/>
 <g transform="translate(70 74)"><circle r="7" fill="#ffd23f"/><circle class="ping" r="15" fill="none" stroke="#ffd23f" stroke-opacity=".5"/><text x="-8" y="34" fill="#fff">Nebraska</text></g>
 <g transform="translate(400 50)"><circle r="7" fill="#ffd23f"/><circle class="ping" r="15" fill="none" stroke="#ffd23f" stroke-opacity=".5"/><text x="-30" y="34" fill="#fff">Louisiana</text></g>
</g>
<ellipse cx="250" cy="380" rx="120" ry="20" fill="#000" opacity=".35"/>
<path d="M175 380 h150 l-14 -42 h-122z" fill="#f4f1ea"/><path d="M311 338 l14 42 h-20 l-12 -42z" fill="#bdb7aa"/>
<rect x="205" y="300" width="90" height="40" fill="url(#lnk)"/><rect x="205" y="300" width="90" height="7" fill="#fff" opacity=".7"/>
<g class="arm">
 <circle cx="250" cy="290" r="34" fill="url(#org)"/><circle cx="250" cy="290" r="14" fill="#0a2e3e"/>
 <path d="M232 280 L302 152 L330 167 L262 296Z" fill="url(#lnk)"/><path d="M302 152 L330 167 L326 175 L298 160Z" fill="#fff" opacity=".6"/>
 <circle cx="316" cy="160" r="27" fill="url(#org)"/><circle cx="316" cy="160" r="11" fill="#0a2e3e"/>
 <g class="fore">
  <path d="M310 142 L430 172 L424 198 L304 170Z" fill="url(#lnk)"/>
  <circle cx="430" cy="186" r="20" fill="url(#org)"/><circle cx="430" cy="186" r="8" fill="#0a2e3e"/>
  <rect x="444" y="178" width="22" height="16" fill="#e7e3d9"/>
  <path d="M466 176 h22 v6 h-16 v4 h-6z M466 196 h22 v-6 h-16 v-4 h-6z" fill="#ffd23f"/>
 </g>
</g>
<rect x="440" y="318" width="80" height="22" fill="#e7e3d9"/><rect x="440" y="340" width="80" height="26" fill="#a9a295"/>
<rect x="462" y="300" width="36" height="18" fill="#ffd23f"/>
</svg>"""


def build():
    core = [r for r in ROBOTS if r[2] == "core"]

    # ---------------------------------------------------------------- home
    home = f"""
<section class="hero"><div class="wrap hero-grid">
  <div class="hero-copy">
    <p class="kicker">Made in Louisiana and Nebraska</p>
    <h1>American-made robots for the work that is hardest to staff and most dangerous to do.</h1>
    <p class="lede">We design, print and build robot arms, mobile manipulators and trade robots in the United States, with the operating system, fleet cloud, AI agents and XR training that run them.</p>
    <div class="ctas"><a class="btn" href="robots.html">See the robots</a><a class="btn ghost" href="contact.html#pilot">Become a pilot customer</a></div>
  </div>
  {HERO_SVG}
</div></section>

<section class="band facts"><div class="wrap fgrid">
  <div><b>{N}</b><span>robots designed, from a SCARA arm to an underwater welding ROV</span></div>
  <div><b>2</b><span>US plants: Louisiana for mobile and jobsite robots, Nebraska for arms and cells</span></div>
  <div><b>24</b><span>shared BX modules that every robot is built from</span></div>
  <div><b>~1,000</b><span>trade scenarios our robots are designed and tested against</span></div>
</div></section>

<section class="band"><div class="wrap">
  <h2>One platform, every kind of hard work</h2>
  <p class="sub">Every robot is built from the same BX modules, controllers and software, so a shop that learns one can run them all, and one set of spares keeps a mixed fleet running.</p>
  <div class="cols3">
    {"".join(f'<a class="pillar" href="robots.html#{g}"><h3>{n}</h3><p>{d}</p><span>{sum(1 for m in CATALOG if m["group"] == g)} robots</span></a>' for g, n, d in GROUPS)}
    <a class="pillar haz-p" href="robots.html#hazard"><h3>Dangerous jobs first</h3><p>{NHAZ} of our robots take people out of the most dangerous part of a job: roofs, trenches, live lines, confined spaces, work zones and the jet zone. Crews stay in charge, out of harm's way.</p><span>Dangerous-job robots</span></a>
  </div>
</div></section>

<section class="band alt"><div class="wrap">
  <h2>The core line</h2>
  <p class="sub">Five robots, designed and simulated, with drawings, build plans and simulation models done. First production is planned for 2028.</p>
  <div class="rgrid five">{"".join(robot_card(r) for r in core)}</div>
  <p><a class="more" href="robots.html">All {N} robots</a></p>
</div></section>

<section class="band"><div class="wrap split">
  <div>
    <h2>Why built in America</h2>
    <p class="sub">Robots that work next to people on American jobsites should be designed, built and supported here.</p>
    <ul class="ticks">
      <li><b>US-fabricated electronics.</b> Motor drivers, controllers and battery management from US fabs wherever a part exists, with a target of 75% US content to qualify for Buy American purchasing.</li>
      <li><b>Printed and machined in-house.</b> Covers, brackets and fixtures come off our own print farm; reducers and motors are made in-house, so we control quality and lead time.</li>
      <li><b>US-hosted fleet data.</b> Robot telemetry and training data stay on US infrastructure.</li>
      <li><b>Jobs where the robots work.</b> Two plants, in Louisiana and Nebraska, close to the ports, farms, plants and jobsites that need them.</li>
    </ul>
  </div>
  <div class="plants">
    <div class="plant"><h3>Louisiana</h3><p>Our first plant. Actuator and electronics fabrication, test, and final assembly of M2 Rover, H3 Titan and the jobsite robots, near the Port of New Orleans and Baton Rouge. The prototype lab opens in 2027; phase 1 of the plant follows in 2028.</p></div>
    <div class="plant"><h3>Nebraska</h3><p>Arms and cells: S1, A1, T1 and the robot cells built on them, plus the printed-parts farm and harnesses. Planned for 2029, in a rural county.</p></div>
  </div>
</div></section>

<section class="band dark"><div class="wrap split">
  <div><h2>Trained on the trades</h2>
  <p>Our robots are designed around about a thousand trade scenarios modeled on union craft work, from welding and rebar to roofing and heavy equipment. The same scenarios become the robots' task library, their test suite and the XR training modules crews use to learn to supervise them.</p>
  <p><a class="btn" href="training.html">Workforce and training</a></p></div>
  <div><h2>Software that runs the fleet</h2>
  <p>A robot operating system built on ROS 2, a US-hosted fleet cloud, AI agents that turn a job into robot tasks, and simulation and AR/VR modules for training people and robots before anything moves on site.</p>
  <p><a class="btn ghost" href="platform.html">The software</a></p></div>
</div></section>

<section class="band"><div class="wrap split">
  <div><h2>Built from 24 shared modules</h2>
  <p class="sub">Joints, controllers, batteries, sensors, frames, wheels, tracks and tool ports are standard BX modules. A new robot is mostly a new arrangement, which is how one team can design {N} robots and one plant can build them.</p>
  <p><a class="btn" href="modules.html">The BX modular platform</a></p></div>
  <div><h2>Try them in ForgeSim</h2>
  <p class="sub">Our browser simulator puts the robots to work on real trade tasks in factory, jobsite and field worlds. Train a skill, record a dataset or step into VR, before a robot ships.</p>
  <p><a class="btn ghost dk" href="simulator.html">About ForgeSim</a></p></div>
</div></section>

<section class="band alt"><div class="wrap">
  <h2>Where we are going</h2>
  <div class="tl short">{"".join(f'<div class="yr"><h3>{y}</h3><ul>{"".join(f"<li>{e(t)}</li>" for _, t in items[:3])}</ul></div>' for y, items in ROADMAP[:3])}</div>
  <p><a class="more" href="roadmap.html">Full roadmap</a></p>
</div></section>

<section class="band cta"><div class="wrap">
  <h2>Put a robot to work in 2027</h2>
  <p>We are choosing a small group of pilot sites for the first robots: machine shops, fabricators, contractors, training centers and labs. Tell us about the work.</p>
  <div class="ctas"><a class="btn" href="contact.html#pilot">Apply to pilot</a><a class="btn ghost" href="contact.html#investors">Investor inquiries</a></div>
</div></section>
"""
    write("index.html", page("index.html", "Home",
                             "BuilderSpace Robotics designs and builds robot arms, mobile manipulators and trade robots in Louisiana and Nebraska, with the robot OS, fleet cloud, AI agents and XR training to run them.",
                             home))

    # ---------------------------------------------------------------- robots
    secs = "".join(f"""<section class="band fam{' alt' if k % 2 else ''}" id="{g}" data-group="{g}"><div class="wrap">
  <h2>{n} <small>{sum(1 for m in CATALOG if m['group'] == g)}</small></h2><p class="sub">{d}</p>
  <div class="rgrid">{"".join(cat_card(m) for m in CATALOG if m['group'] == g)}</div></div></section>""" for k, (g, n, d) in enumerate(GROUPS))
    robots = f"""
<section class="hero small"><div class="wrap">
  <p class="kicker">The lineup</p><h1>{N} robots, one family of parts</h1>
  <p class="lede">Five core robots are designed and simulated. Twenty more trade and dangerous-job robots are in concept with simulation models, and the rest are concepts built from the same modules, ready to move up when pilot customers ask for them.</p>
  <div class="filters" role="group" aria-label="Filter robots"><button type="button" aria-pressed="true" data-f="all">All {N}</button>{"".join(f'<button type="button" aria-pressed="false" data-f="{g}">{n}</button>' for g, n, _ in GROUPS)}<button type="button" aria-pressed="false" data-f="hazard">Dangerous jobs</button></div>
  <label class="search"><span>Search by trade, task or model</span><input id="q" type="search" placeholder="welding, roofing, sewing, live line, A1" autocomplete="off"></label>
  <p class="count" id="count" role="status"></p>
</div></section>
{secs}
<section class="band"><div class="wrap split">
  <div><h2>Stages, plainly</h2><ul class="ticks"><li><b>Designed + simulated:</b> drawings, bill of materials, build plan and a matching simulation model.</li><li><b>Concept + simulation:</b> concept design, bill of materials and a simulation model that passes its task tests.</li><li><b>Concept:</b> concept CAD from BX modules and a bill of materials. Built when pilot demand is there.</li></ul></div>
  <div><h2>Simulation-ready</h2><p class="sub">Robots come with URDF and MuJoCo models that match the hardware, and run in <a href="simulator.html">ForgeSim</a>, so integrators and schools can plan cells, train skills and test safety in simulation first.</p></div>
</div></section>
<section class="band cta"><div class="wrap"><h2>Pricing and availability</h2><p>Pilot pricing is set per site. Tell us which robot and which job, and we will send a quote and a pilot plan. Don't see your job? Tell us anyway: most new robots are a new arrangement of modules we already make.</p><div class="ctas"><a class="btn" href="contact.html#pilot">Request a pilot quote</a></div></div></section>
"""
    write("robots.html", page("robots.html", "Robots",
                              f"All {N} BuilderSpace Robotics robots: core arms and mobile robots, construction, infrastructure, factory, apparel and farm robots, with dangerous jobs first.",
                              robots))

    # ---------------------------------------------------------------- modules
    mods = [
        ("Joint cartridges", "Four sizes, from wrists to drive wheels and winches. Each is a sealed motor, gearbox, encoders and brake that swaps in minutes."),
        ("Controllers", "A safety controller on every robot, and an AI controller where the robot needs vision and planning. Same boards, same software."),
        ("Power", "A swappable 48 V lithium iron phosphate battery and a mains power unit, shared by every model."),
        ("Safety and sensing", "A safety I/O and stop node and a stereo depth sensor head, wired with one hybrid power and data cable."),
        ("Structure and motion", "Aluminium spine extrusion, linear axes, wheel pods, track pods and a lift column. Frames bolt up instead of being welded."),
        ("Arms and tools", "Six-axis and SCARA arm kits and a universal tool port that takes grippers, torches, spray heads and the crew's own cordless tools."),
        ("Retrofit kits", "Lever and pedal pods that let excavators, loaders and pile drivers a contractor already owns run remotely or on their own."),
        ("Field modules", "Subsea sealing and thrusters, and magnetic wheel pods for steel hulls, tanks and piles."),
    ]
    modp = f"""
<section class="hero small"><div class="wrap">
  <p class="kicker">BX modular platform</p><h1>24 modules. {N} robots.</h1>
  <p class="lede">We don't design each robot from scratch. Every robot in the line is an arrangement of the same BX modules, which is how we keep quality up, parts in stock and the line made in America.</p>
</div></section>
<section class="band"><div class="wrap">
  <h2>The module families</h2>
  <div class="mgrid">{"".join(f'<div class="mod"><h3>{e(n)}</h3><p>{e(d)}</p></div>' for n, d in mods)}</div>
</div></section>
<section class="band alt"><div class="wrap split">
  <div><h2>What modular means for you</h2><ul class="ticks">
    <li><b>Repairs in minutes.</b> A joint or battery swaps out on site; the old one comes back to us for rebuild.</li>
    <li><b>One set of spares.</b> A mixed fleet of arms, crawlers and cells shares the same parts bin.</li>
    <li><b>Train once.</b> Technicians and operators learn one family of hardware and one software stack.</li>
    <li><b>New robots faster.</b> When a customer brings a new job, most of the robot already exists.</li></ul></div>
  <div><h2>Made in our plants</h2><p class="sub">Joint cartridges, controllers and battery packs are assembled in Louisiana and Nebraska, by our own S1 robots where it makes sense, with electronics from US fabs wherever a part exists.</p>
  <p class="sub">Every model has concept CAD built from these modules. You can see each one on the <a href="robots.html">robots page</a>.</p></div>
</div></section>
<section class="band"><div class="wrap">
  <h2>Some of the robots it builds</h2>
  <div class="rgrid five">{"".join(cat_card(m) for m in CATALOG if m['key'] in ('UW1', 'BG1', 'S4', 'UT1', 'RC2'))}</div>
</div></section>
<section class="band cta"><div class="wrap"><h2>Build on BX</h2><p>Integrators, OEMs and research labs: talk to us about using BX modules in your own machines.</p><div class="ctas"><a class="btn" href="contact.html#partners">Talk to us</a></div></div></section>
"""
    write("modules.html", page("modules.html", "BX modular platform",
                               f"The BX modular platform: 24 shared modules that build all {N} BuilderSpace Robotics robots.", modp))

    # ---------------------------------------------------------------- simulator
    simp = f"""
<section class="hero small"><div class="wrap">
  <p class="kicker">ForgeSim</p><h1>Put a robot to work before it ships</h1>
  <p class="lede">ForgeSim is our robot training simulator. It runs in a web browser, with our robots doing real trade tasks in factory, jobsite and field worlds.</p>
  <div class="ctas"><a class="btn" href="{SIM_URL}">Open ForgeSim</a><a class="btn ghost" href="contact.html#partners">Use it in a class or lab</a></div>
</div></section>
<section class="band shot"><div class="wrap"><a href="{SIM_URL}"><img src="img/forgesim.jpg" alt="ForgeSim running the W1 weld cell on a weld task, with wrist camera, depth and segmentation views" width="1200" height="750"></a></div></section>
<section class="band facts"><div class="wrap fgrid">
  <div><b>{len(SIMD)}</b><span>robots and robot twins to drive</span></div>
  <div><b>{len({v["env"] for v in SIMD.values()})}</b><span>worlds: factory cells, jobsites, roofs, trenches and more</span></div>
  <div><b>{sum(v["tasks"] for v in SIMD.values()):,}</b><span>tasks drawn from our trade scenario library</span></div>
  <div><b>0</b><span>installs: it runs in the browser, with VR on a headset</span></div>
</div></section>
<section class="band"><div class="wrap cols3">
  <div class="pillar plain"><h3>For customers</h3><p>See the robot do your job before you buy it. Lay out a cell, check reach and cycle time, and plan safety zones with the same model the robot will run.</p></div>
  <div class="pillar plain"><h3>For crews and schools</h3><p>Learn to set up, supervise and recover a robot in a browser or in VR. Trade modules follow the way each craft does the work today.</p></div>
  <div class="pillar plain"><h3>For AI teams</h3><p>Randomized scenes, simulated sensors and recorded demonstrations export as datasets, and simple skills can be trained right in the browser.</p></div>
</div></section>
<section class="band alt"><div class="wrap split">
  <div><h2>What's inside</h2><ul class="ticks"><li>Robot models that match our hardware, from the A1 arm to jobsite crawlers</li><li>Expert task planners and in-browser behavior cloning</li><li>Domain randomization for lighting, parts and placement</li><li>Camera, depth and force sensors</li><li>Dataset export of recorded episodes</li><li>WebXR showroom and teleoperation</li></ul></div>
  <div><h2>Same tasks, real robots</h2><p class="sub">Tasks in ForgeSim come from the same scenario library our robots are designed and tested against, and a bridge replays them in MuJoCo, so what works in the simulator carries over to the hardware.</p><p class="sub">Robot twins for pilot customers are planned for 2028.</p></div>
</div></section>
"""
    write("simulator.html", page("simulator.html", "ForgeSim simulator",
                                 "ForgeSim: the BuilderSpace Robotics browser simulator for robot training, crew training in VR and robot datasets.", simp))

    # ---------------------------------------------------------------- platform
    layers = [
        ("Robot OS", "Built on ROS 2 long-term-support releases, with a separate safety microcontroller that can stop the robot whatever the main computer is doing. One OS image for every model.", ["ROS 2 LTS base", "Independent safety controller", "Signed, staged over-the-air updates"]),
        ("Fleet IoT", "Every robot reports health, jobs and alerts to a US-hosted fleet cloud. Managers see uptime and output across sites; service sees a fault before the customer calls.", ["Live fleet map and job status", "Predictive maintenance on joint modules", "Data kept on US infrastructure"]),
        ("AI agents", "Agents turn a work order or a drawing into robot tasks, plan them, and hand them to the robot as standard ROS 2 actions. Skills are fine-tuned from open robot foundation models on our own trade data.", ["Job-to-task planning", "Skills learned from demonstration and simulation", "Every action logged for review"]),
        ("Simulation", "Each robot has a matching simulation model. Cells, programs and safety zones are tested in MuJoCo and Isaac Lab before they run on hardware.", ["URDF and MJCF for every model", "Scenario test suite from the trades library", "Sim-to-real checks before release"]),
        ("AR/VR training", "Browser-first WebXR modules teach operators and apprentices to set up, supervise and recover robots on a headset or a laptop. Teleoperation for H3 runs in XR.", ["Runs in the browser, no install", "Trade-by-trade modules", "XR teleoperation for H3"]),
    ]
    plat = f"""
<section class="hero small"><div class="wrap">
  <p class="kicker">The platform</p><h1>The software that makes every robot easier to deploy</h1>
  <p class="lede">An operating system, a fleet cloud, AI agents, simulation and XR training, built as one stack and shared across the whole line.</p>
</div></section>
<section class="band"><div class="wrap layers">
{"".join(f'<article class="layer"><h2>{e(n)}</h2><div><p>{e(d)}</p><ul class="ticks">{"".join(f"<li>{e(x)}</li>" for x in pts)}</ul></div></article>' for n, d, pts in layers)}
</div></section>
<section class="band alt"><div class="wrap split">
  <div><h2>Open by design</h2><p class="sub">Standard ROS 2 interfaces mean integrators can program our robots with tools they already know. An SDK and skills marketplace are planned for 2029.</p></div>
  <div><h2>For schools and labs</h2><p class="sub">The simulation models and XR modules work without a robot, so classrooms can start training before hardware arrives.</p><p><a class="btn" href="contact.html#partners">Talk to us about training</a></p></div>
</div></section>
"""
    write("platform.html", page("platform.html", "Platform",
                                "Robot OS, fleet IoT, AI agents, simulation and AR/VR training from BuilderSpace Robotics.", plat))

    # ---------------------------------------------------------------- training
    train = """
<section class="hero small"><div class="wrap">
  <p class="kicker">Workforce and union trade training</p><h1>Robots that work with the crew, and training that keeps the crew in charge</h1>
  <p class="lede">We start from the work itself: about a thousand scenarios modeled on union craft work, across more than a hundred trades.</p>
</div></section>
<section class="band"><div class="wrap cols3">
  <div class="pillar plain"><h3>One library, three uses</h3><p>The same trade scenarios define what each robot must do, become the tests every software release has to pass, and become the XR lessons people train on.</p></div>
  <div class="pillar plain"><h3>Supervised by the craft</h3><p>Our robots take on the hazardous and repetitive part of a task. Skilled workers set up, supervise and sign off the work, and move to the higher-value part of the job.</p></div>
  <div class="pillar plain"><h3>Learn on a headset or a laptop</h3><p>Browser-based XR modules teach robot setup, supervision and recovery for each trade, so apprentices practice before they touch a live machine.</p></div>
</div></section>
<section class="band alt"><div class="wrap split">
  <div><h2>What a trade module covers</h2>
  <ul class="ticks"><li>The task, step by step, as the trade does it today</li><li>Where the robot takes over and where the worker stays in control</li><li>Safety zones, stops and lockout for the robot</li><li>Setup, calibration and quality checks</li><li>Recovering from a fault without calling service</li></ul></div>
  <div><h2>First trades</h2><p class="sub">Robotics integration on A1 comes first, then the six trades our first robots serve: welding, layout, concrete and rebar, overhead drilling, drywall finishing and heavy equipment.</p>
  <p class="sub">Training builds on our open simulation and scenario work in the <a href="https://github.com/AGIFutureFoundation">AGI Future Foundation repositories</a>.</p></div>
</div></section>
<section class="band cta"><div class="wrap">
  <h2>Training centers, apprenticeship programs and schools</h2>
  <p>We are looking for union training centers, apprenticeship programs, community colleges and robotics programs to shape and pilot the first trade modules.</p>
  <div class="ctas"><a class="btn" href="contact.html#partners">Partner with us</a></div>
</div></section>
"""
    write("training.html", page("training.html", "Workforce",
                                "Union trade scenarios, XR trade modules and robot supervision training from BuilderSpace Robotics.", train))

    # ---------------------------------------------------------------- roadmap
    rm = "".join(
        f'<div class="yr"><h3>{y}</h3><ul>{"".join(f"<li><span class=\"trk {k.lower()}\">{k}</span>{e(t)}</li>" for k, t in items)}</ul></div>'
        for y, items in ROADMAP)
    road = f"""
<section class="hero small"><div class="wrap">
  <p class="kicker">Roadmap</p><h1>From prototype lab to two plants, 2027 to 2031</h1>
  <p class="lede">Hardware, plants, software and safety certification, year by year. These are targets and will move as pilots teach us.</p>
</div></section>
<section class="band"><div class="wrap">
  <div class="tl">{rm}</div>
</div></section>
<section class="band alt"><div class="wrap split">
  <div><h2>How a robot gets to production</h2><ul class="ticks"><li><b>Design and simulation.</b> Drawings, bill of materials and a matching simulation model.</li><li><b>Engineering prototype.</b> Built in the Louisiana lab and tested against its trade scenarios.</li><li><b>Pilot.</b> Robots in the field at pilot sites, with our engineers on call.</li><li><b>Validation and certification.</b> Safety and quality standards met before sale.</li><li><b>Production.</b> Built in Louisiana or Nebraska.</li></ul></div>
  <div><h2>Safety standards we build to</h2><ul class="ticks"><li>ISO 10218 and ANSI/A3 R15.06 for industrial robots</li><li>ISO 13849 PL d safety functions</li><li>ANSI/A3 R15.08 for mobile robots</li><li>ISO 17757 for autonomous earth-moving machines</li><li>NRTL listing, FCC, and ISO 9001 quality</li></ul></div>
</div></section>
"""
    write("roadmap.html", page("roadmap.html", "Roadmap",
                               "BuilderSpace Robotics roadmap: prototypes in 2027, first production in 2028, the trades line and Nebraska plant in 2029.", road))

    # ---------------------------------------------------------------- contact
    opts = "".join(f'<option data-key="{e(m["key"])}">{e(m["id"] + " " + m["name"])}</option>' for m in CATALOG)
    contact = f"""
<section class="hero small"><div class="wrap">
  <p class="kicker">Contact</p><h1>Tell us about the work</h1>
  <p class="lede">Pilot customers, training partners, suppliers and investors: write to <a href="mailto:{EMAIL}">{EMAIL}</a>, or fill in the form and it writes the email for you.</p>
</div></section>
<section class="band"><div class="wrap split">
  <form id="inq" class="form" data-to="{EMAIL}">
    <label for="f-type">I am interested in</label>
    <select id="f-type" name="type"><option value="Pilot customer">Becoming a pilot customer</option><option value="Training partnership">Training or education partnership</option><option value="Supplier">Supplying parts or services</option><option value="Investor materials">Investor information</option><option value="General">Something else</option></select>
    <label for="f-name">Name</label><input id="f-name" name="name" autocomplete="name" required>
    <label for="f-org">Company or organization</label><input id="f-org" name="org" autocomplete="organization">
    <label for="f-loc">City and state</label><input id="f-loc" name="loc" autocomplete="address-level2">
    <label for="f-robot">Robot of interest</label><select id="f-robot" name="robot"><option>Not sure yet</option>{opts}</select>
    <label for="f-msg">The work you want help with</label><textarea id="f-msg" name="msg" rows="6" required></textarea>
    <button class="btn" type="submit">Write the email</button>
    <p class="mut" id="f-out" role="status">Opens your email app with a message to {EMAIL}. Nothing is sent until you press send there.</p>
  </form>
  <div class="paths">
    <div class="path" id="pilot"><h3>Pilot customers</h3><p>The first robots go to a small group of sites from late 2027. Good fits: CNC shops short of operators, fabricators with repeat welds, contractors doing layout, overhead drilling or rebar, and anyone with a dangerous job they want people out of.</p><a href="mailto:{EMAIL}?subject=Pilot%20customer%20inquiry">Email about a pilot</a></div>
    <div class="path" id="partners"><h3>Training and education</h3><p>Union training centers, apprenticeship programs, colleges and robotics programs that want to shape the trade modules or use our simulation models.</p><a href="mailto:{EMAIL}?subject=Training%20partnership">Email about training</a></div>
    <div class="path" id="investors"><h3>Investors</h3><p>Accredited investors and strategic partners can request our investor materials. This site is not an offer to sell, or a solicitation of an offer to buy, any security.</p><a href="mailto:{EMAIL}?subject=Investor%20materials%20request">Request investor materials</a></div>
  </div>
</div></section>
"""
    write("contact.html", page("contact.html", "Contact",
                               "Become a pilot customer, training partner or supplier, or request investor materials from BuilderSpace Robotics.", contact))

    p404 = page("404.html", "Page not found", "Page not found.",
                '<section class="hero small"><div class="wrap"><h1>That page is not here</h1><p class="lede"><a href="index.html">Back to the home page</a></p></div></section>')
    for a in ("href", "src"):
        p404 = p404.replace(f'{a}="', f'{a}="/').replace(f'{a}="/http', f'{a}="http').replace(f'{a}="/mailto', f'{a}="mailto').replace(f'{a}="/#', f'{a}="#')
    write("404.html", p404)

    for m in CATALOG:
        write(rpage(m), robot_detail(m))

    write("sitemap.xml", '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
          "".join(f"  <url><loc>{SITE}/{'' if f == 'index.html' else f}</loc></url>\n" for f, _ in PAGES)
          + "".join(f"  <url><loc>{SITE}/{rpage(m)}</loc></url>\n" for m in CATALOG) + "</urlset>\n")
    write("robots.txt", f"User-agent: *\nAllow: /\nSitemap: {SITE}/sitemap.xml\n")
    write("CNAME", "robotics.builderspace.tech\n")
    write(".nojekyll", "")
    write("llms.txt", f"# {BRAND}\n\n> American-made robots, designed and built in Louisiana and Nebraska, with a robot OS, fleet cloud, AI agents and XR trade training.\n\n"
          + "".join(f"- [{n}]({SITE}/{'' if f == 'index.html' else f})\n" for f, n in PAGES)
          + "\n## Robots\n" + "".join(f"- [{m['id']} {m['name']}]({SITE}/{rpage(m)}) ({GNAME[m['group']]}{', built in ' + m['plant'] if m['plant'] else ''}, {CSTAGE[m['stage']].lower()}, target {m['target']}): {m['short']}\n" for m in CATALOG)
          + f"\nSimulator: {SIM_URL}\n"
          + f"\nContact: {EMAIL}\n")


def write(name, text):
    with open(os.path.join(OUT, name), "w") as f:
        f.write(text)


if __name__ == "__main__":
    build()
    print("built", len(PAGES), "pages")
