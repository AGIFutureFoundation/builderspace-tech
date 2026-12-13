# ForgeSim: browser robot training simulator

Live at `/sim/` on this site. Pick one of our robots and a union-trade task, run it under randomized lighting,
materials, clutter, camera pose, dynamics and sensor noise, record episodes (JSONL, LeRobot-style keys, optional
RGB/depth/segmentation images), train a small imitation policy in the browser, and view the robots in VR (WebXR).

- `index.html`, `app.js` (three.js bundle), `robots.js` (robot list, joints), `models.js` (robot 3D models, GLB as base64), `tasks.json` (1,506 mapped trade scenarios and robot tasks).
- `forgesim_bridge.py`: converts downloaded datasets to NumPy, checks them against MuJoCo physics, collects expert episodes in MuJoCo and trains the same policy offline.
- Open with `#w1`, `#r2`, `#c3` … to start on a given robot.

The browser runs a kinematic model (joint lag, speed limits, latency, noise). Contact physics runs in MuJoCo via the bridge.
Source and asset builder live in the project's simulator folder (`build_assets.py`, `src/main.js`).
