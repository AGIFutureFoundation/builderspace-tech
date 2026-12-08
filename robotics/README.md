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
