"""Turn the simulation levels into the site's data: python export.py OUTBASE disk zoom1 zoom2 ... [--stars N --gas N]

Every place in the galaxy is taken from the finest level that covers it. Gas cells become particles that carry their share of
mass, line light and X-rays; ionisation comes from the young clusters and from the nucleus, traced outwards through the gas.
"""
import argparse, gzip, json
from pathlib import Path
import numpy as np

a = argparse.ArgumentParser(); a.add_argument("out"); a.add_argument("levels", nargs="+"); a.add_argument("--stars", type=int, default=3_000_000); a.add_argument("--gas", type=int, default=900_000); a = a.parse_args()
rng = np.random.default_rng(7); NH, PC3, MYR, KEL = 28.9, 2.938e55, 1 / 0.9778, 121.1 * .6
ALPHA, EHA = 2.59e-13, 3.56e-25                            # case B at 10^4 K
QAGN, HALF, RIM = 2e54, np.radians(27), .45                # ionising photons per second, cone half angle, share of a box that is used
OH0, GRAD = 8.85, .045


class Level:
    def __init__(s, path):
        p = Path(path); s.m = json.loads((p / "meta.json").read_text()); s.n, s.nz, s.box, s.t = (s.m[k] for k in ("n", "nz", "box", "t")); s.dx = s.box / s.n; s.shape = (s.nz, s.n, s.n)
        s.A, s.B, s.S, s.V = (np.load(p / f"{k}.npy", mmap_mode="r") for k in "ABSV"); s.half = np.array([RIM * s.box] * 2 + [min(RIM * s.box, .49 * s.nz * s.dx)])
    def inside(s, p): return np.all(np.abs(p) < s.half, axis=-1)
    def cell(s, p): i = np.floor(p / s.dx).astype(int) + [s.n // 2, s.n // 2, s.nz // 2]; return i[..., 0] + s.n * (i[..., 1] + s.n * i[..., 2])
    def state(s, i):                                       # density, temperature, velocity, wind fraction
        A, B = np.array(s.A[i], "f8"), np.array(s.B[i], "f8"); r = A[:, 0]; v = A[:, 1:] / r[:, None]; return r, np.maximum((B[:, 0] / r - .5 * (v ** 2).sum(1)) / 1.5, .04) * KEL, v, np.clip(B[:, 1] / r, 0, 1)


L = [Level(p) for p in a.levels]; AX = np.array(L[0].m["axis"]); T0 = np.cross(AX, [0, 1, 0]); T0 /= np.linalg.norm(T0); T1 = np.cross(AX, T0)
floor_T = lambda r, dx: 1.5 * 4.30091e-3 * r * 16 * dx * dx / (np.pi * 5 / 3) / 1.5 * KEL        # the pressure floor is not real heat


# Gas lit by the nucleus sits in clouds smaller than the cells: <n^2> / <n>^2 by cell size, 1 where the clouds are resolved
clump = lambda dx: float(np.clip(30 * (dx / 5) ** .5, 1, 60))


def finest(p):
    k = np.full(p.shape[:-1], -1)
    for i, l in enumerate(L): k[l.inside(p)] = i
    return k


# the nucleus, traced outwards: fraction of the gas it keeps ionised
NR, NT, NP = 220, 90, 128; re = np.geomspace(.03, 1.1e4, NR + 1); rc = np.sqrt(re[1:] * re[:-1]); mu = np.linspace(-1, 1, 2 * NT + 1); mc = .5 * (mu[1:] + mu[:-1]); pc = (np.arange(NP) + .5) / NP * 2 * np.pi
dirs = mc[:, None, None] * AX + np.sqrt(1 - mc ** 2)[:, None, None] * (np.cos(pc)[None, :, None] * T0 + np.sin(pc)[None, :, None] * T1)
cone = 1 / (1 + np.exp((np.arccos(np.abs(mc)) - HALF) / np.radians(1.5))); Q = np.repeat((QAGN / (4 * np.pi) * np.maximum(cone, 1e-4))[:, None], NP, 1); lit = np.zeros((NR, 2 * NT, NP), "f4"); qr = np.zeros(lit.shape)
for k in range(NR):
    p = dirs * rc[k]; f = finest(p); n = np.zeros(f.shape); T = np.full(f.shape, 1e4); C = np.ones(f.shape)
    for i, l in enumerate(L):
        q = f == i
        if q.any(): r, t, _, _ = l.state(l.cell(p[q])); n[q] = r * NH; T[q] = t; C[q] = np.where(t < 1e5, clump(l.dx), 1)
    need = (re[k + 1] ** 3 - re[k] ** 3) / 3 * PC3 * ALPHA * C * n * n * np.where(T > 1e5, (T / 1e4) ** -.8, 1) + 1e-30; qr[k] = Q; lit[k] = np.minimum(Q / need, 1); Q = np.maximum(Q - need, 0)
print(f"ionising light escaping the galaxy inside the cones: {Q[np.abs(mc) > np.cos(HALF)].mean() / (QAGN / 4 / np.pi):.2f}", flush=True)


def nuclear(p, n):
    r = np.linalg.norm(p, axis=1); k = np.clip(np.searchsorted(re, r) - 1, 0, NR - 1); c = p @ AX / np.maximum(r, 1e-9); i = np.clip(((c + 1) * NT).astype(int), 0, 2 * NT - 1)
    j = (np.arctan2(p @ T1, p @ T0) / (2 * np.pi) % 1 * NP).astype(int) % NP; return lit[k, i, j], np.log10(np.maximum(qr[k, i, j] / (np.maximum(r, .03) ** 2 * 9.52e36 * n * 3e10), 1e-7))


def xray(n, T):                                             # erg/s/cm^3 in 0.3-8 keV
    kT = T / 1.16e7; return n * n * (1.7e-27 * np.sqrt(T) * np.maximum(np.exp(-.3 / kT) - np.exp(-8 / kT), 0) + 4e-23 * np.exp(-((np.log10(T) - 6.7) / .45) ** 2)) * (T > 5e5)


G = {k: [] for k in ("p", "v", "M", "Z", "Ha", "U", "cls", "n", "T", "X", "h")}
def put(**d):
    for k, v in d.items(): G[k].append(np.asarray(v, "f4"))
metal = lambda p: OH0 - 8.69 - GRAD * np.linalg.norm(p[:, :2], axis=1) / 1000
share = np.array([.44, .2, .14, .12, .1, .1, .1, .1])[:len(L)]; share /= share.sum(); inner = lambda i: L[i + 1] if i + 1 < len(L) else None
qion = lambda age: 10 ** np.where((age := np.asarray(age, "f8")) < 3, 46.6, 46.6 - 4.2 * np.log10(np.maximum(age, 3) / 3))

sums = np.zeros(4)
for i, l in enumerate(L):
    # H II regions: around each young cluster, as large as its Stromgren sphere
    S, V = np.array(l.S), np.array(l.V); age = (l.t / MYR - V[:, 3]); y = (V[:, 3] > -9e4) & (age < 10) & l.inside(S[:, :3]); c = inner(i)
    if c: y &= ~c.inside(S[:, :3])
    s, v, ag = S[y], V[y], age[y]; hq = np.zeros(0)
    if len(s):
        r, _, _, _ = l.state(l.cell(s[:, :3])); n = np.clip(r * NH, 1, 1e4); q = qion(ag) * s[:, 3]; keep = q > 3e47; s, v, n, q = (x[keep] for x in (s, v, n, q)); R = np.clip((3 * q / (4 * np.pi * ALPHA * n * n * PC3)) ** (1 / 3), .02 * l.dx, 180); m = int(np.clip(a.gas * .16 * share[i] / share[0] / max(len(s), 1), 2, 40))
        o = rng.normal(size=(len(s), m, 3)); o *= (R[:, None] * rng.random((len(s), m)) ** .4 / np.linalg.norm(o, axis=2))[..., None]; p = (s[:, None, :3] + o).reshape(-1, 3); rep = lambda x: np.repeat(x, m, 0); hq = 1.37e-12 * .7 * rep(q) / m
        put(p=p, v=rep(v[:, :3]) + rng.normal(0, 8, p.shape), M=rep(4 / 3 * np.pi * R ** 3 * n / NH) / m, Z=metal(p) + .03 * rng.normal(size=len(p)), Ha=hq, U=np.full(len(p), -3.), cls=np.zeros(len(p)), n=rep(n), T=np.full(len(p), 8500.), X=np.zeros(len(p)), h=rep(R) * .45)
    # gas cells, drawn in proportion to a mix of mass, nuclear line light, X-rays and wind
    keys, W = [], []; vol = l.dx ** 3
    ax = (np.arange(l.n) + .5 - l.n / 2) * l.dx; X2 = np.stack(np.meshgrid(ax, ax), -1).reshape(-1, 2); step = max(1, 2 ** 21 // l.n ** 2)
    def slab(z0):
        idx = np.arange(z0 * l.n ** 2, min(z0 + step, l.nz) * l.n ** 2); p = np.c_[np.tile(X2, (len(idx) // len(X2), 1)), (idx // l.n ** 2 + .5 - l.nz / 2) * l.dx]; k = l.inside(p)
        if c: k &= ~c.inside(p)
        idx, p = idx[k], p[k]
        if not len(idx): return None
        r, T, v, w = l.state(idx); n = r * NH; T = np.where((T < 3 * floor_T(r, l.dx)) & (n > 1), np.clip(8000 / (1 + (n / 1.2) ** 1.25), 15, None), T); C = np.where(T < 1e5, clump(l.dx), 1); f, U = nuclear(p, n * C); f = f * (T < 3e5)
        ha = EHA * C * n * n * vol * PC3 * f; x = xray(n, T) * vol * PC3; dig = np.where((T < 3e4) & (f < .5), n ** 1.4 * vol, 0); return idx, p, r, T, v, w, f, U, ha, x, dig
    tot = np.zeros(5); zs = range(0, l.nz, step)
    for z in zs:
        d = slab(z)
        if d: tot += [d[2].sum() * vol, d[8].sum(), d[9].sum(), (d[2] * np.minimum(d[5] * 3, 1) * vol).sum(), d[10].sum()]
    N = a.gas * share[i] * (.82 if len(s) else 1); wt = np.array([.42, .26, .14, .18]) * (tot[:4] > 0); wt /= wt.sum()
    if i == 0: digscale = .12 * 1.37e-12 * (qion(np.array([1.]))[0] * 2e7 / 3) / tot[4]
    for z in zs:
        d = slab(z)
        if not d: continue
        idx, p, r, T, v, w, f, U, ha, x, dig = d; E = N * (wt[0] * r * vol / tot[0] + wt[1] * ha / max(tot[1], 1e-9) + wt[2] * x / max(tot[2], 1e-9) + wt[3] * r * np.minimum(w * 3, 1) * vol / max(tot[3], 1e-9))
        k = np.floor(E + rng.random(len(E))).astype(int); q = np.repeat(np.flatnonzero(k), k[k > 0]); e = np.maximum(E[q], 1e-12); P = p[q] + (rng.random((len(q), 3)) - .5) * l.dx * 1.3
        g = ha[q] / e; dg = dig[q] / e * digscale
        put(p=P, v=v[q], M=r[q] * vol / e, Z=metal(P), Ha=np.maximum(g + dg, 1e20), U=U[q], cls=np.where(g > dg, 1, 2), n=r[q] * NH * np.where((f[q] > .5) & (T[q] < 1e5), clump(l.dx), 1), T=np.where(f[q] > .5, np.maximum(T[q], 1.3e4), T[q]), X=x[q] / e, h=np.full(len(q), l.dx * .8))
    sums += [tot[0], tot[1], tot[2], hq.sum()]; print(f"{l.m['level']}: gas {tot[0]:.2e} Msun, nuclear Ha {tot[1]:.2e}, X-ray {tot[2]:.2e}, H II Ha {hq.sum():.2e} erg/s", flush=True)
G = {k: np.concatenate(v) for k, v in G.items()}; print("total gas, nuclear Ha, X-ray, H II Ha:", " ".join(f"{x:.2e}" for x in sums))

ST = {k: [] for k in ("p", "v", "M", "age", "Z", "h")}; ns = np.array([1, .08, .025, .025, .025, .025])[:len(L)]        # every star of the main run, and the refined ones near the nucleus
def share(l, S): t = np.clip((np.linalg.norm(S[:, :3], axis=1) / (l.box / 2) - .45) / .2, 0, 1); return 1 - t * t * (3 - 2 * t)  # refined boxes lose stars through their edges: hand over gradually, where both runs are complete
for i, l in enumerate(L):
    S, V = np.array(l.S), np.array(l.V); c = inner(i); k = (rng.random(len(S)) < share(l, S)) & (S[:, 3] > 0) if i else np.linalg.norm(S[:, :3], axis=1) < 13500
    if c: k &= rng.random(len(S)) >= share(c, S)
    S, V = S[k], V[k]; tb = V[:, 3]; new = tb > -9e4; bul = tb < -9e5; age = np.maximum(l.t / MYR - tb, .2); w = np.ones(len(S)); w[new & (age < 60)] = 3
    E = np.minimum(w * a.stars * ns[i] / w.sum(), 1); E = np.minimum(E * a.stars * ns[i] / E.sum(), 1); q = rng.random(len(S)) < E; S, V, new, bul, age, E = (x[q] for x in (S, V, new, bul, age, E)); R = np.linalg.norm(S[:, :2], axis=1) / 1000; n = len(S)
    old = np.clip(rng.normal(7500 - 280 * R, 1800), 800, 11500); age = np.where(new, age, np.where(bul, np.clip(rng.normal(10500, 900, n), 7000, 12500), old)); oh = OH0 - 8.69 - GRAD * R
    Z = np.where(new, oh + rng.normal(0, .05, n), np.where(bul, np.clip(rng.normal(.12, .12, n), -.6, .4), oh - .035 * old / 1000 + rng.normal(0, .12, n))); h = np.where(new & (age < 60), .35, .9) * l.dx
    for k_, x in dict(p=S[:, :3], v=V[:, :3], M=S[:, 3] / E, age=age, Z=Z, h=h).items(): ST[k_].append(x.astype("f4"))
ST = {k: np.concatenate(v) for k, v in ST.items()}
# globular clusters: far older than this run, so added as a model with the numbers, masses and sizes seen around galaxies like this one
NGC = 150; f = rng.random(NGC); rg = 2200 * np.sqrt(f) / (1.06 - np.sqrt(f)); d_gc = rng.normal(size=(NGC, 3)); d_gc /= np.linalg.norm(d_gc, axis=1)[:, None]; rg = np.clip(rg, 500, 13000); poor = rng.random(NGC) < .68; d_gc[~poor, 2] *= .4
mg = 10 ** np.clip(rng.normal(5.2, .45, NGC), 4, 6.5)
menc = lambda r: 175. ** 2 * r ** 3 / (4.30091e-3 * (r * r + 3500 ** 2)) + 1.1e10 * r ** 2 / (r + 450) ** 2 + 4.5e10 * (1 - (1 + r / 2800) * np.exp(-r / 2800)); vg = rng.normal(size=(NGC, 3)) * np.sqrt(4.30091e-3 * menc(rg) / rg / 2.6)[:, None]
feh = np.where(poor, rng.normal(-1.5, .25, NGC), rng.normal(-.5, .2, NGC))
from scipy.spatial import cKDTree
o = ST["age"] > 60; r = np.linalg.norm(ST["p"][o], axis=1); u = ST["p"][o] / (r[:, None] + 1e-9) * np.log(1 + r / .5)[:, None]; dn = cKDTree(ST["p"][o]).query(ST["p"][o], k=17, workers=-1)[0][:, -1]; ST["h"][o] = np.clip(dn * .55, .01, 600)

# dust: A_V per kpc in nested boxes, 8-bit logarithmic
vols, blob = [], []
for i, l in enumerate(L):
    f = 2; nz = l.nz // f if i else l.nz // 4; c = l.A.shape[0]; z0 = (l.nz - nz * f) // 2; R = np.array(l.A[z0 * l.n ** 2:(z0 + nz * f) * l.n ** 2, 0]).reshape(nz * f, l.n, l.n); Tm = None
    e = np.array(l.B[z0 * l.n ** 2:(z0 + nz * f) * l.n ** 2, 0]).reshape(R.shape) / R; k = R * np.where((e > 3e4) & (R * NH < 1), .02, 1); k = k.reshape(nz, f, l.n // f, f, l.n // f, f).mean((1, 3, 5)); ax = (np.arange(l.n // f) + .5 - l.n / f / 2) * l.dx * f
    k *= 67 * 10 ** (OH0 - 8.69 - GRAD * np.hypot(ax[None, :], ax[:, None]) / 1000); q = np.clip((np.log10(k + 1e-9) + 2) / 10 * 255, 0, 255).astype("u1"); vols.append(dict(size=[l.n // f, l.n // f, nz], half=[l.box / 2000, l.box / 2000, nz * f * l.dx / 2000])); blob.append(q.tobytes()); print("dust", vols[-1], "max A_V/kpc", f"{k.max():.2e}")


# Files: shuffled particles in parts, so any first share of them is a fair picture. Compact enough to go straight to the graphics card.
def write(out):
    vmax, nd = dict(stars=800., gas=3000.), {}
    for nm, D, c0, c1 in (("stars", ST, dict(logAge=np.log10(ST["age"] * 1e6), logZ=ST["Z"], logM=np.log10(ST["M"])), None),
                          ("gas", G, dict(logM=np.log10(np.maximum(G["M"], 1e-9)), logZ=G["Z"], logHa=np.log10(np.maximum(G["Ha"], 1e26)), logU=np.clip(G["U"], -6, 1)), dict(cls=G["cls"], logN=np.log10(np.maximum(G["n"], 1e-5)), logT=np.log10(G["T"]), logX=np.log10(np.maximum(G["X"], 1e26))))):
        n = len(D["p"]); o = rng.permutation(n); pos = np.c_[D["p"] / 1000, np.log10(D["h"] / 1000)][o].astype("<f2"); u = np.clip(D["v"] / vmax[nm], -1, 1); u = np.sign(u) * np.sqrt(np.abs(u)) * 127; vel = np.zeros((n, 4), "i1"); vel[:, :3] = np.clip(np.floor(u + rng.random(u.shape)), -127, 127)[o]; q, R = [], {}
        for c in (c0, c1):
            if c is None: continue
            a_ = np.zeros((n, 4), "u1")
            for j, (k, x) in enumerate(c.items()):
                lo, hi = (0., 2.) if k == "cls" else (float(np.min(x)), float(np.max(x))); e = (x - lo) / (hi - lo) * 255; a_[:, j] = np.clip(np.round(e) if k == "cls" else np.floor(e + rng.random(n)), 0, 255); R[k] = [lo, hi]
            q.append(a_[o])
        nd[nm] = dict(n=n, arr=[pos, vel, *q], ranges=R)
    P = 9; share = dict(stars=np.r_[0, np.linspace(.1, 1, P)], gas=np.r_[0, np.linspace(.24, 1, P)]); parts = []
    for k in range(P):
        buf = b""; e = dict(blocks={})
        for nm, d in nd.items():
            i, j = (int(d["n"] * share[nm][x]) for x in (k, k + 1)); e["blocks"][nm] = dict(start=i, count=j - i, offset=len(buf)); buf += b"".join(x[i:j].tobytes() for x in d["arr"])
        if k == 0:
            for v, b in zip(vols, blob): v["offset"] = len(buf); buf += b
        z = gzip.compress(buf, 9, mtime=0); f = f"{Path(out).name}-{k}.bin"; (Path(out).parent / f).write_bytes(z); e.update(file=f, size=len(z)); parts.append(e)
    meta = dict(version=3, units=dict(pos="kpc", vel="km/s", age="log yr", Z="log Z/Zsun", M="log Msun", L="log erg/s"),
                agn=dict(axis=AX.tolist(), halfOpening=27., Mbh=1e8, logL5100=43.6, logLHaBroad=42.257, fwhmBroad=3600),
                sim=dict(cells=[int(np.prod(l.shape)) for l in L], stars=int(nd["stars"]["n"]), dx_pc=[l.dx for l in L], box_kpc=[l.box / 1000 for l in L], Myr=L[0].t / MYR),
                clusters=dict(model=True, feh=np.round(feh, 2).tolist(), vel=np.round(vg, 1).tolist(), pos=np.round(d_gc * rg[:, None] / 1000, 3).tolist(), logM=np.round(np.log10(mg), 2).tolist()),
                dust=vols, count={k: v["n"] for k, v in nd.items()}, vmax=vmax, ranges={k: v["ranges"] for k, v in nd.items()}, parts=parts)
    Path(out + ".json").write_text(json.dumps(meta)); print(meta["count"], "MB per part:", [round(e["size"] / 1e6, 1) for e in parts], "total", round(sum(e["size"] for e in parts) / 1e6, 1))


write(a.out)
