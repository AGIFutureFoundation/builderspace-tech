#!/usr/bin/env python3
"""ForgeSim bridge: browser datasets <-> NumPy <-> MuJoCo physics.

  python3 forgesim_bridge.py info    forgesim_dataset_20ep.zip
  python3 forgesim_bridge.py npz     forgesim_dataset_20ep.zip out.npz        # flat arrays for any trainer
  python3 forgesim_bridge.py replay  forgesim_dataset_20ep.zip --mjcf a1_forge.xml   # physics check of recorded moves
  python3 forgesim_bridge.py collect --mjcf a1_forge.xml --episodes 50 --out mj.npz # expert episodes in real MuJoCo physics
  python3 forgesim_bridge.py train   out.npz --out bc_policy.json               # same 64x64 MLP as the browser (NumPy only)

Frames: the browser is Y-up (three.js); MuJoCo is Z-up. to_mj((x, y, z)) = (x, -z, y).
Actions are joint-position deltas per 20 Hz control step, for the joints listed in meta.json.
"""
import argparse, io, json, os, sys, zipfile
import numpy as np

DT = 0.05


def to_mj(p):
    p = np.asarray(p, float)
    return np.stack([p[..., 0], -p[..., 2], p[..., 1]], -1)


# ------------------------------------------------------------------ dataset IO
def load(path):
    """Returns (meta, episodes); each episode is a list of frame dicts."""
    if zipfile.is_zipfile(path):
        z = zipfile.ZipFile(path)
        meta = json.loads(z.read('meta.json'))
        names = sorted(n for n in z.namelist() if n.startswith('episodes/') and n.endswith('.jsonl'))
        eps = [[json.loads(l) for l in z.read(n).decode().splitlines() if l.strip()] for n in names]
    else:  # a directory, or the "Copy JSONL" text (meta line first, then frames)
        if os.path.isdir(path):
            meta = json.load(open(os.path.join(path, 'meta.json')))
            eps = [[json.loads(l) for l in open(os.path.join(path, 'episodes', n)) if l.strip()] for n in sorted(os.listdir(os.path.join(path, 'episodes')))]
        else:
            lines = [l for l in open(path) if l.strip()]
            meta, eps, cur = json.loads(lines[0]), {}, None
            for l in lines[1:]:
                f = json.loads(l); eps.setdefault(f['episode_index'], []).append(f)
            eps = [eps[k] for k in sorted(eps)]
    return meta, eps


def to_arrays(meta, eps):
    cols = {k: [] for k in ('episode', 'frame', 'state', 'ee', 'goal', 'action', 'expert', 'reward', 'done', 'reach')}
    for e in eps:
        for f in e:
            cols['episode'].append(f['episode_index']); cols['frame'].append(f['frame_index'])
            cols['state'].append(f['observation.state']); cols['ee'].append(f['observation.ee_pos']); cols['goal'].append(f['observation.goal_pos'])
            cols['action'].append(f['action']); cols['expert'].append(f['action.expert']); cols['reward'].append(f['next.reward'])
            cols['done'].append(f['next.done']); cols['reach'].append(f['subgoal'] == 'ee')
    return {k: np.asarray(v, np.float32 if k not in ('episode', 'frame', 'done', 'reach') else None) for k, v in cols.items()}


# ------------------------------------------------------------------ MuJoCo side
class MjArm:
    """Position-controlled MuJoCo robot driven with the same action space as the browser (joint deltas at 20 Hz)."""
    def __init__(self, mjcf, joints=None, tcp=None):
        import mujoco
        self.mj = mujoco
        self.m = mujoco.MjModel.from_xml_path(mjcf); self.d = mujoco.MjData(self.m)
        acts = {self.m.joint(self.m.actuator_trnid[a, 0]).name: a for a in range(self.m.nu) if self.m.actuator_trntype[a] == mujoco.mjtTrn.mjTRN_JOINT}
        self.joints = joints or [j for j in acts if 'wheel' not in j and 'finger' not in j]
        self.act = [acts[j] for j in self.joints]
        self.qadr = [self.m.jnt_qposadr[self.m.joint(j).id] for j in self.joints]
        sites = [self.m.site(i).name for i in range(self.m.nsite)]
        self.tcp = tcp or next((s for s in sites if s.endswith('tcp')), sites[-1] if sites else None)
        self.substeps = max(1, int(round(DT / self.m.opt.timestep)))
        self.lo = self.m.actuator_ctrlrange[self.act, 0]; self.hi = self.m.actuator_ctrlrange[self.act, 1]

    def q(self): return self.d.qpos[self.qadr].copy()
    def ee(self): self.mj.mj_forward(self.m, self.d); return self.d.site(self.tcp).xpos.copy()

    def reset(self, q=None):
        self.mj.mj_resetData(self.m, self.d)
        if q is not None: self.d.qpos[self.qadr] = q; self.d.ctrl[self.act] = q
        self.mj.mj_forward(self.m, self.d)

    def step(self, dq):
        tgt = np.clip(self.q() + np.asarray(dq), self.lo, self.hi)
        self.d.ctrl[self.act] = tgt
        for _ in range(self.substeps): self.mj.mj_step(self.m, self.d)
        return self.q(), self.ee()

    def fk(self, q):
        keep = self.d.qpos.copy(); self.d.qpos[self.qadr] = q; p = self.ee(); self.d.qpos[:] = keep; self.mj.mj_forward(self.m, self.d); return p

    def dls(self, goal, max_step=0.07, lam=0.08):
        q0 = self.q(); p0 = self.fk(q0); J = np.zeros((3, len(q0)))
        for i in range(len(q0)):
            q = q0.copy(); q[i] += 2e-3; J[:, i] = (self.fk(q) - p0) / 2e-3
        dq = J.T @ np.linalg.solve(J @ J.T + lam ** 2 * np.eye(3), 0.9 * (goal - p0))
        m = np.abs(dq).max(); return dq * (max_step / m) if m > max_step else dq


def replay(meta, eps, mjcf):
    arm = MjArm(mjcf, joints=meta['episodes'][0]['joints'])
    """Drive MuJoCo position servos along the recorded joint path (state[t+1] as the setpoint) and report how well real
    dynamics follow it. Large errors flag moves the browser's kinematic model allowed but physics does not
    (collisions with the scene, torque limits, gravity sag)."""
    errs, bad = [], 0
    for e in eps:
        arm.reset(np.asarray(e[0]['observation.state'])); worst = 0
        for f0, f1 in zip(e, e[1:]):
            tgt = np.asarray(f1['observation.state']); arm.d.ctrl[arm.act] = tgt
            for _ in range(arm.substeps): arm.mj.mj_step(arm.m, arm.d)
            err = np.abs(arm.q() - tgt).max(); errs.append(err); worst = max(worst, err)
        bad += worst > 0.1
    errs = np.asarray(errs)
    print(f'replayed {len(eps)} episodes / {len(errs)} steps in MuJoCo: tracking error median {np.median(errs):.4f} rad, '
          f'p95 {np.percentile(errs, 95):.4f} rad; {bad} episodes exceed 0.1 rad (check for contact or torque limits)')


def collect(mjcf, episodes, out, seed=0, noise=0.0):
    """Expert reaching episodes in real physics (targets = FK of random reachable configurations)."""
    rng = np.random.default_rng(seed); arm = MjArm(mjcf)
    span = np.clip(arm.hi - arm.lo, 0, 2 * np.pi); mid = (arm.hi + arm.lo) / 2
    X, Y, ok = [], [], 0
    for ep in range(episodes):
        arm.reset(mid + rng.uniform(-0.15, 0.15, len(mid)) * span * 0.3)
        goal = arm.fk(mid + rng.uniform(-0.25, 0.25, len(mid)) * span * 0.6)
        for t in range(160):
            q, ee = arm.q(), arm.ee()
            dq = arm.dls(goal)
            X.append(np.concatenate([q, 4 * (goal - ee), ee])); Y.append(dq)
            arm.step(dq + rng.normal(0, 0.03 * noise, len(dq)))
            if np.linalg.norm(arm.ee() - goal) < 0.02: ok += 1; break
    np.savez(out, X=np.asarray(X, np.float32), Y=np.asarray(Y, np.float32), joints=np.asarray(arm.joints))
    print(f'{episodes} MuJoCo expert episodes, {ok} reached (<2 cm), {len(X)} samples -> {out}')


# ------------------------------------------------------------------ behaviour cloning (NumPy, matches the browser MLP)
def train(npz, out, steps=4000, seed=0):
    rng = np.random.default_rng(seed); z = np.load(npz, allow_pickle=True)
    if 'X' in z: X, Y = z['X'].astype(float), z['Y'].astype(float)
    else:
        r = z['reach']; X = np.concatenate([z['state'], 4 * (z['goal'] - z['ee']), z['ee']], 1)[r]; Y = z['expert'][r]
    mu, sd, ymu, ysd = X.mean(0), X.std(0) + 1e-4, Y.mean(0), Y.std(0) + 1e-4
    Xn, Yn = (X - mu) / sd, (Y - ymu) / ysd
    sizes = [X.shape[1], 64, 64, Y.shape[1]]
    W = [rng.normal(0, np.sqrt(2 / (a + b)), (b, a)) for a, b in zip(sizes, sizes[1:])]; B = [np.zeros(b) for b in sizes[1:]]
    P = W + B; M = [np.zeros_like(p) for p in P]; V = [np.zeros_like(p) for p in P]
    for t in range(1, steps + 1):
        i = rng.integers(0, len(Xn), 64); h = [Xn[i]]
        for l in range(3): z_ = h[-1] @ W[l].T + B[l]; h.append(np.tanh(z_) if l < 2 else z_)
        d = (h[-1] - Yn[i]) / len(i); gW, gB = [None] * 3, [None] * 3
        for l in (2, 1, 0):
            gW[l] = d.T @ h[l]; gB[l] = d.sum(0)
            if l: d = (d @ W[l]) * (1 - h[l] ** 2)
        lr = 3e-3 * (1 - 0.8 * t / steps)
        for k, g in enumerate(gW + gB):
            M[k] = 0.9 * M[k] + 0.1 * g; V[k] = 0.999 * V[k] + 0.001 * g * g
            P[k] -= lr * (M[k] / (1 - 0.9 ** t)) / (np.sqrt(V[k] / (1 - 0.999 ** t)) + 1e-8)
        if t % 1000 == 0: print(f'step {t}: mse {np.mean((h[-1] - Yn[i]) ** 2):.4f}')
    json.dump({'arch': 'mlp-tanh', 'sizes': sizes, 'W': [w.ravel().tolist() for w in W], 'b': [b.tolist() for b in B],
               'mu': mu.tolist(), 'sd': sd.tolist(), 'ymu': ymu.tolist(), 'ysd': ysd.tolist()}, open(out, 'w'))
    print('saved', out)


def main():
    ap = argparse.ArgumentParser(); ap.add_argument('cmd'); ap.add_argument('src', nargs='?'); ap.add_argument('dst', nargs='?')
    ap.add_argument('--mjcf'); ap.add_argument('--episodes', type=int, default=50); ap.add_argument('--out', default='out.npz'); ap.add_argument('--noise', type=float, default=0.0)
    a = ap.parse_args()
    if a.cmd == 'collect': return collect(a.mjcf, a.episodes, a.out, noise=a.noise)
    if a.cmd == 'train': return train(a.src, a.dst or a.out.replace('.npz', '.json'))
    meta, eps = load(a.src)
    if a.cmd == 'info':
        E = meta['episodes']; print(f"{len(E)} episodes, {sum(len(e) for e in eps)} frames, success {sum(e['success'] for e in E)}/{len(E)}")
        for e in E[:10]: print(f"  #{e['index']} {e['code']} {e['skill']} {e['task']} steps={e['steps']} success={e['success']}")
    elif a.cmd == 'npz': np.savez(a.dst or a.out, **to_arrays(meta, eps)); print('wrote', a.dst or a.out)
    elif a.cmd == 'replay': replay(meta, eps, a.mjcf)


if __name__ == '__main__':
    main()
