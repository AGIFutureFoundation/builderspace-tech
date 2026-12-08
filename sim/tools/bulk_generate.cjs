// ForgeSim bulk dataset generator (headless Chromium + the browser sim's __sim API).
// usage: node tools/bulk_generate.cjs --url http://localhost:8123/ --out DIR [--plan run_plan.json] [--per 4] [--robots all|A1,M2] [--hard 0.25] [--shard 100]
// --hard F: share of runs with every stressor at max (fault, co-worker, dynamics, noise, weather, clutter); aim ~20% hard or failing episodes
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const A = Object.fromEntries(process.argv.slice(2).join(' ').split('--').filter(Boolean).map((s) => { const [k, ...v] = s.trim().split(' '); return [k, v.join(' ') || '1']; }));
const url = A.url || 'http://localhost:8123/', out = A.out || 'dataset', per = +(A.per || 0), shardN = +(A.shard || 100);
(async () => {
  fs.mkdirSync(out, { recursive: true });
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
  const p = await b.newPage({ viewport: { width: 640, height: 400 } }); p.on('pageerror', (e) => console.log('PAGEERR ' + e.message));
  await p.goto(url); await p.waitForFunction(() => window.__sim && window.SIM_ROBOTS, null, { timeout: 60000 }); await p.waitForTimeout(3000);
  await p.evaluate(() => { const b = document.querySelector('#btn-play'); b && b.click(); window.__sim.clearData(); });
  const t0 = Date.now(), res = [];
  if (A.plan) { const plan = JSON.parse(fs.readFileSync(A.plan, 'utf8')), hard = +(A.hard || 0); (plan.runs || plan).forEach((r, i) => { if (hard && r.hard == null) r.hard = ((i * 7919) % 100) < hard * 100; }); res.push(['plan', await p.evaluate((pl) => window.__sim.runPlan(pl), plan)]); }
  if (per) { res.push(['batch', await p.evaluate(async ({ per, robots, hard }) => { const codes = robots && robots !== 'all' ? robots.split(',') : window.SIM_ROBOTS.map((r) => r.code); return window.__sim.batch({ robots: codes, per, seed0: 70000, hard }); }, { per, robots: A.robots, hard: +(A.hard || 0) })]); }
  const n = await p.evaluate(() => { const d = window.__sim.data; d.episodes = d.episodes.filter((e) => e.complete !== false && e.policy === 'expert'); return d.episodes.length; });
  const meta = await p.evaluate(() => window.__sim.buildMeta()); meta.generator_cli = 'tools/bulk_generate.cjs'; meta.runs = res;
  fs.writeFileSync(path.join(out, 'meta.json'), JSON.stringify(meta, null, 1));
  let frames = 0;
  for (let s = 0; s * shardN < n; s++) {
    const txt = await p.evaluate(({ a, z }) => window.__sim.data.episodes.slice(a, z).map((e) => window.__sim.episodeJSONL(e)).join(''), { a: s * shardN, z: (s + 1) * shardN });
    frames += txt.split('\n').length - 1; fs.writeFileSync(path.join(out, `frames-${String(s).padStart(4, '0')}.jsonl`), txt);
  }
  // variety summary
  const E = meta.episodes, cnt = (f) => E.reduce((m, e) => { for (const k of [].concat(f(e) ?? 'none')) m[k] = (m[k] || 0) + 1; return m; }, {});
  const summ = { episodes: n, frames, seconds: Math.round((Date.now() - t0) / 1000), success_rate: +(E.filter((e) => e.success).length / Math.max(1, n)).toFixed(3),
    robots: Object.keys(cnt((e) => e.code)).length, skills: cnt((e) => e.skill), worlds: cnt((e) => e.world || e.env), trades: Object.keys(cnt((e) => e.trade)).length,
    hazards: cnt((e) => e.hazards || []), faults: cnt((e) => (e.faults || []).map((f) => f.type)), stops: Object.fromEntries(['protective', 'estop', 'tilt', 'battery'].map((k) => [k, E.filter((e) => e.stops && e.stops[k] > 0).length])),
    with_person: E.filter((e) => e.person).length, aborted: cnt((e) => e.abort || 'no'), dr_spread: Object.fromEntries(Object.keys(E[0] ? E[0].dr_profile : {}).map((k) => { const v = E.map((e) => e.dr_profile[k]); return [k, [Math.min(...v), Math.max(...v)]]; })), hard: E.filter((e) => e.difficulty === 'hard').length, hard_success: +(E.filter((e) => e.difficulty === 'hard' && e.success).length / Math.max(1, E.filter((e) => e.difficulty === 'hard').length)).toFixed(3), signed_off: E.filter((e) => (e.signoffs || []).length >= 2).length, night: E.filter((e) => e.randomization && e.randomization.night).length,
    crew_exposure_avoided_h: +(E.reduce((s, e) => s + ((e.safety && e.safety.crew_exposure_avoided_s) || 0), 0) / 3600).toFixed(1) };
  fs.writeFileSync(path.join(out, 'summary.json'), JSON.stringify(summ, null, 1)); console.log(JSON.stringify(summ));
  await b.close();
})();
