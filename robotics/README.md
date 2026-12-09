# robotics.builderspace.tech

Public site for BuilderSpace Robotics: eight static pages (home, robots, modules, software, simulator, workforce, roadmap, contact).

- Edit text and robot data in `build.py`, then run `python3 build.py` to regenerate the HTML.
- Styles in `site.css`, behaviour (robot filters, contact form) in `site.js`. No build tools or dependencies.
- Robot data: `data/catalog.json` (60 models, public fields only), exported from the project's planning data with `python3 tools/export_catalog.py <project-files-dir>`.
- Images: `img/*.jpg` are simulation renders; `img/cad/*.jpg` are concept-CAD renders of the BX models; `img/forgesim.jpg` is a ForgeSim screenshot.
- The Simulator page links to ForgeSim at builderspace.tech/sim/ (PR #2).
- The contact address comes from `SITE_CONTACT_EMAIL` at build time; the default is a placeholder.
- Keep internal costs, margins and funding figures off this site.

## Hosting on the subdomain

This folder is self-contained so it can be the root of its own GitHub Pages repo:
it already has `CNAME` (robotics.builderspace.tech), `.nojekyll`, `404.html`, `sitemap.xml` and `robots.txt`.
Until then it is served at builderspace.tech/robotics/.

DNS: add `CNAME robotics -> agifuturefoundation.github.io` at the builderspace.tech DNS host.

## Robot pages

build.py also writes one page per catalog robot (`robot-<id>.html`, 60 in all) with what it does, who it helps,
stage and target year, related robots and a pilot link that preselects the robot on the contact form.

## Moving to its own repository

This folder is self-contained. To serve robotics.builderspace.tech, copy it to the root of a new repository
(for example `robotics-builderspace-tech`), then in that repo's Settings > Pages choose "GitHub Actions" as the source.
`.github/workflows/pages.yml` builds the site and deploys only the public files (no build scripts or data).
Set the repository variable `SITE_CONTACT_EMAIL` for the real contact address.
GitHub Pages from a private repository needs a paid GitHub plan (Pro, Team or Enterprise); the published site itself is always public.
Then add the DNS record: CNAME `robotics` -> `agifuturefoundation.github.io`.

## VR/AR training coverage

Each robot page has a "Train and test in VR and AR" section. `tools/export_sim.py /mnt/project-files` reads the
ForgeSim app files (robots.js, tasks.json, jointtest.json) into `data/sim.json`; robots with a twin link to
`https://builderspace.tech/sim/?robot=<CODE>` and show their task count, others say their twin is in progress.
Re-run it and build.py when the simulator adds twins.
