# robotics.builderspace.tech

Public site for BuilderSpace Robotics: six static pages (home, robots, platform, workforce, roadmap, contact).

- Edit text and robot data in `build.py`, then run `python3 build.py` to regenerate the HTML.
- Styles in `site.css`, behaviour (robot filters, contact form) in `site.js`. No build tools or dependencies.
- Images in `img/` are simulation renders of each robot.
- The contact address comes from `SITE_CONTACT_EMAIL` at build time; the default is a placeholder.
- Keep internal costs, margins and funding figures off this site.

## Hosting on the subdomain

This folder is self-contained so it can be the root of its own GitHub Pages repo:
it already has `CNAME` (robotics.builderspace.tech), `.nojekyll`, `404.html`, `sitemap.xml` and `robots.txt`.
Until then it is served at builderspace.tech/robotics/.

DNS: add `CNAME robotics -> agifuturefoundation.github.io` at the builderspace.tech DNS host.
