"""3D simulation of a Seyfert galaxy on the graphics card: gas, live stars, cooling, star formation, supernovae, black hole wind.

python run.py spin  OUT                     coarse 3D run that lets the disk settle and grow arms
python run.py disk  OUT --from spin     the same galaxy on the full grid, with the nucleus switched on at the end
python run.py zoom1 OUT --from disk     nested boxes around the nucleus, each started from the level above
                    ... zoom2, zoom3, zoom4
Options: --grid N (cells along the box), --stars N, --time Myr, --img DIR (pictures while running)
Units inside: pc, km/s, Msun; time pc/(km/s) = 0.9778 Myr.
"""
import argparse, json, time
from pathlib import Path
import numpy as np
from ocl import Device, Buf, Local

MYR = 1 / 0.9778; G = 4.30091e-3
AXIS = (np.sin(np.radians(35)), np.cos(np.radians(35)))
V0, RC, MBUL, ABUL, MNSC, RNSC, MBH = 175., 3500., 1.1e10, 450., 3e7, 3.5, 1e8
MSTAR, RSTAR, MGAS, RGAS, RCUT = 4.5e10, 2800., 1.05e10, 4300., 10500.
# box pc, grid, z cells, Myr, star formation threshold cm^-3, new star mass, wind Msun per time unit, wind speed, when wind starts (fraction)
LEVELS = dict(
    spin=dict(box=24000., n=256, nz=64, T=260., nsf=4., eff=.02, ms=8000., wind=0., tw=1.),
    disk=dict(box=24000., n=512, nz=128, T=50., nsf=12., eff=.03, ms=1500., wind=7e5, tw=.88),
    zoom1=dict(box=2400., n=256, nz=256, T=2.5, nsf=300., eff=.03, ms=300., wind=6e5, tw=0.),
    zoom2=dict(box=300., n=256, nz=256, T=.35, nsf=2e4, eff=.03, ms=60., wind=5e5, tw=0.),
    zoom3=dict(box=37.5, n=256, nz=256, T=.03, nsf=3e6, eff=.03, ms=20., wind=4e5, tw=0.),
    zoom4=dict(box=5., n=256, nz=256, T=.003, nsf=1e12, eff=0., ms=20., wind=3e5, tw=0.))


def m_enc(r):
    return V0 ** 2 * r ** 3 / (G * (r * r + RC * RC)) + MBUL * r ** 2 / (r + ABUL) ** 2 + MNSC * r ** 3 / (r * r + RNSC ** 2) ** 1.5 + MBH


class Sim:
    def __init__(s, lv, n=None, cap=6_000_000):
        s.lv = lv; s.L = LEVELS[lv]; s.NX = n or s.L["n"]; s.NZ = s.NX * s.L["nz"] // s.L["n"]; s.dx = s.L["box"] / s.NX; s.cap = cap
        d = s.d = Device(); src = "".join((Path(__file__).parent / f).read_text() for f in ("hydro.cl", "physics.cl"))
        f = lambda v: f"{float(v):.8e}f"
        d.build(src, NX=s.NX, NY=s.NX, NZ=s.NZ, DX=f(s.dx), V0=f(V0), RC=f(RC), MBUL=f(MBUL), ABUL=f(ABUL), MNSC=f(MNSC), RNSC=f(RNSC), MBH=f(MBH), EBH=f(1.5 * s.dx), AX=f(AXIS[0]), AZ=f(AXIS[1]), VCAP=f(3000 if s.dx > .1 else 9000))
        N = s.N = s.NX * s.NX * s.NZ; s.c = (s.NX // 2, s.NX // 2, s.NZ // 2); s.NC = N // 8; s.shape = (s.NX, s.NX, s.NZ)
        s.A, s.A1 = Buf(d, N, "f4", 4), Buf(d, N, "f4", 4); s.B, s.B1 = Buf(d, N, "f4", 2), Buf(d, N, "f4", 2)
        s.F, s.F1 = Buf(d, N, "f4", 2), Buf(d, N, "f4", 2); s.K = Buf(d, N, "f4")
        s.M, s.O, s.P = Buf(d, s.NC, "f4"), Buf(d, s.NC, "f4"), Buf(d, s.NC, "f4"); s.G = Buf(d, s.NC, "f4", 4)
        s.S, s.V, s.cnt, s.sp = Buf(d, cap, "f4", 4), Buf(d, cap, "f4", 4), Buf(d, 1, "i4"), Buf(d, N // 256, "f4")
        d.run("fill0", s.NC, s.O); d.run("green", s.shape, s.F); s.fft(1.); d.run("keepreal", N, s.F, s.K); s.ns = 0; s.t = 0.; s.step = 0; s.par = None
        print(f"{d.name}: {lv}, {s.NX}x{s.NX}x{s.NZ} cells of {s.dx:.4g} pc", flush=True)

    def fft(s, sg):
        for ax in range(3):
            n, p = s.shape[ax], 1
            while n > 1:
                R = 8 if n % 8 == 0 and n != 16 else 4 if n % 4 == 0 else 2; o = [s.shape[k] for k in range(3) if k != ax]
                s.d.run("fft", (s.shape[ax] // R, *o), s.F, s.F1, R, p, float(sg), ax); s.F, s.F1 = s.F1, s.F; p *= R; n //= R

    def gravity(s, cut=(0., 0.)):
        d = s.d; d.run("fill0", s.NC, s.M)
        if s.ns: d.run("starmass", s.ns, s.S, s.V, s.M)
        d.run("load", s.shape, s.A, s.M, s.F, float(cut[0]), float(cut[1])); s.fft(1.); d.run("convolve", s.N, s.F, s.K); s.fft(-1.)
        d.run("potential", s.c, s.F, s.O, s.P); d.run("gradient", s.c, s.P, s.G)

    def put_stars(s, S, V):
        s.ns = len(S); s.d.write(s.S, S); s.d.write(s.V, V); s.d.write(s.cnt, np.array([s.ns], "i4"))

    def advance(s, T, img=None, snap_at=None, snap_box=0, every=None, gevery=4):
        d, L = s.d, s.L; t0 = time.time(); end = s.t + T; start = s.t; nxt = s.t; snap = None; nmax = 0
        s.gravity(); s.d.finish()
        while s.t < end - 1e-9 * end:
            d.run("speed", s.N, s.A, s.B, s.sp, Local(1024), local=256)
            vmax = float(np.max(d.read(s.sp)))
            if not np.isfinite(vmax): raise RuntimeError(f"unstable at step {s.step}")
            dt = min(.45 * s.dx / vmax, .3 * MYR, end - s.t); k = dt / s.dx
            for ax in ((0, 1, 2) if s.step % 2 == 0 else (2, 1, 0)):
                d.run("sweep", s.shape, s.A, s.B, s.A1, s.B1, float(k), ax); s.A, s.A1, s.B, s.B1 = s.A1, s.A, s.B1, s.B
            if s.step % gevery == 0: s.gravity()
            d.run("pull", s.shape, s.A, s.B, s.G, float(dt))
            if s.ns: d.run("stars", s.ns, s.S, s.V, s.G, float(dt))
            f = (s.t - start) / T; w = L["wind"] / MYR if f >= L["tw"] else 0.   # table gives Msun per Myr
            rinj = 3.5 * s.dx; ball = 4 / 3 * np.pi * rinj ** 3 * .1; now = s.t / MYR
            d.run("chem", s.shape, s.A, s.B, s.S, s.V, s.cnt, float(dt), float(now), s.step, float(L["nsf"]), float(L["eff"]), float(L["ms"]), float(w / ball), 1500., float(rinj), float(2.2 * s.dx if w else 0.), s.cap)
            s.ns = min(int(d.read(s.cnt)[0]), s.cap)
            if s.ns: d.run("feedback", s.ns, s.S, s.V, s.A, s.B, float(dt / MYR), float(now), 1.)
            if s.par: d.run("border", s.shape, s.A, s.B, *s.par, float(f))
            s.t += dt; s.step += 1; nmax = max(nmax, vmax)
            if snap_at is not None and snap is None and s.t >= end - snap_at: snap = s.crop(snap_box)
            if every and s.t >= nxt:
                nxt += every; m = d.read(s.A)[:, 0].copy(); el = time.time() - t0
                print(f"t={s.t / MYR:9.4f} Myr step {s.step} dt={dt / MYR:.2e} vmax={vmax:.0f} gas={m.sum() * s.dx ** 3:.3e} nmax={m.max() * 28.9:.1e} stars={s.ns} {el:.0f}s", flush=True); del m
                if img: s.picture(img)
        return snap

    def crop(s, box):
        """Gas in the cells that cover the next zoom, and the stars near it."""
        c = min(int(np.ceil(box / s.dx / 2)) + 4, s.NX // 2, s.NZ // 2); z0 = s.NZ // 2 - c; i = s.NX // 2; q = slice(i - c, i + c); out = []
        for b in (s.A, s.B): a = s.d.read(b, 2 * c * s.NX ** 2, z0 * s.NX ** 2).reshape(2 * c, s.NX, s.NX, -1); out.append(a[:, q, q].copy())
        S = s.d.read(s.S, s.ns); k = np.all(np.abs(S[:, :3]) < .55 * box, axis=1); return dict(A=out[0], B=out[1], S=S[k], V=s.d.read(s.V, s.ns)[k])

    def picture(s, folder):
        import matplotlib; matplotlib.use("Agg"); import matplotlib.pyplot as plt
        Path(folder).mkdir(parents=True, exist_ok=True); out = Buf(s.d, s.NX * max(s.NX, s.NZ), "f4", 4); ims = []
        for ax, h in ((2, s.NX), (1, s.NZ)):
            s.d.run("project", (s.NX, h), s.A, s.B, out, ax); ims.append(s.d.read(out, s.NX * h).reshape(h, s.NX, 4))
        out.free(); a = ims[0][..., 0]; hi = np.percentile(a, 99.9); r = s.NZ / s.NX
        st = s.d.read(s.S, s.ns); vb = s.d.read(s.V, s.ns)[:, 3]; h = s.L["box"] / 2; ok = vb > -9e5; H = np.histogram2d(st[ok, 1], st[ok, 0], 400, [[-h, h]] * 2, weights=st[ok, 3])[0] if ok.any() else np.ones((9, 9))
        fig, ax = plt.subplots(2, 3, figsize=(18, 6 + 6 * r), height_ratios=[1, max(r, .25)], facecolor="k")
        ax[0, 0].imshow(np.log10(a + 1e-9), origin="lower", cmap="magma", vmin=np.log10(hi) - 3.2, vmax=np.log10(hi)); ax[0, 1].imshow(np.log10(H + 1), origin="lower", cmap="bone", vmin=np.log10(H.max() + 1) - 2.6)
        T = ims[0][..., 1] / ims[0][..., 0]; ax[0, 2].imshow(np.log10(T), origin="lower", cmap="inferno"); b = ims[1]
        ax[1, 0].imshow(np.log10(b[..., 0] + 1e-9), origin="lower", cmap="magma", vmin=np.log10(hi) - 4.5, vmax=np.log10(hi)); ax[1, 1].imshow(np.log10(b[..., 2] + 1e-9), origin="lower", cmap="Blues_r", vmin=np.log10(b[..., 2].max() + 1e-9) - 4); ax[1, 2].imshow(np.log10(b[..., 1] / b[..., 0]), origin="lower", cmap="inferno")
        for q in ax.flat: q.axis("off")
        fig.subplots_adjust(0, 0, 1, 1, .01, .01); fig.savefig(Path(folder) / f"{s.lv}_{s.step:06d}.png", dpi=55); plt.close(fig)



def disk_galaxy(s, nstar, nbul, rng):
    """Stars and gas in equilibrium: positions first, then speeds from the measured gravity."""
    n = s.NX; ax = (np.arange(n) + .5 - n / 2) * s.dx; az = (np.arange(s.NZ) + .5 - s.NZ / 2) * s.dx
    R2 = ax[None, :] ** 2 + ax[:, None] ** 2; R = np.sqrt(R2)
    sig = MGAS / (2 * np.pi * RGAS ** 2) * np.exp(-R / RGAS) * .5 * (1 - np.tanh((R - RCUT + 1500) / 1300)) * (1 - .7 * np.exp(-(R / 900) ** 2))
    ph = np.arctan2(ax[:, None], ax[None, :]); noise = sum(rng.normal(0, .5) * np.cos(m * ph + rng.uniform(0, 7) + k * np.log(R + 500)) for m in (2, 3, 4, 5) for k in (4, 7)); sig = sig * np.exp(.12 * noise)
    hz = 160 * (1 + (R / 9000) ** 2); A = np.zeros((s.NZ, n, n, 4), "f4"); B = np.zeros((s.NZ, n, n, 2), "f4"); cs2 = 115. ** 2
    for k, z in enumerate(az):
        r2 = R2 + z * z; hot = 4e-5 * (1 + r2 / RC ** 2) ** (-V0 ** 2 / (2 * cs2)); cold = sig / (2 * hz) / np.cosh(np.minimum(np.abs(z) / hz, 40)) ** 2
        A[k, ..., 0] = hot + cold; B[k, ..., 0] = 1.5 * (hot * cs2 + cold * 80)
        A[k, ..., 1] = cold / (hot + cold)
    frac = A[..., 1].copy(); A[..., 1] = 0; s.d.write(s.A, A.reshape(-1, 4))
    q = rng.gamma(2, RSTAR, 3 * nstar); q = q[q < 14000][:nstar]; p = rng.uniform(0, 2 * np.pi, nstar); hs = 260.
    S = np.zeros((nstar + nbul, 4), "f4"); V = np.zeros_like(S); S[:nstar, 0], S[:nstar, 1] = q * np.cos(p), q * np.sin(p); S[:nstar, 2] = hs * np.arctanh(rng.uniform(-.995, .995, nstar)); S[:nstar, 3] = MSTAR / nstar
    s.put_stars(S[:nstar], V[:nstar]); s.gravity(); Gx = s.d.read(s.G).reshape(s.NZ // 2, n // 2, n // 2, 4)[s.NZ // 4]
    cx = (np.arange(n // 2) + .5 - n / 4) * 2 * s.dx; Rc = np.hypot(cx[None, :], cx[:, None]); ar = -(Gx[..., 0] * cx[None, :] + Gx[..., 1] * cx[:, None]) / Rc
    e = np.linspace(0, 12000, 100); r = .5 * (e[1:] + e[:-1]); c = np.bincount(np.digitize(Rc.ravel(), e), minlength=101)[1:100]; w = np.bincount(np.digitize(Rc.ravel(), e), ar.ravel(), 101)[1:100] / np.maximum(c, 1)
    w = np.interp(r, r[c > 0], w[c > 0]); vc = np.sqrt(np.maximum(w * r + G * m_enc(r) / r, 1)); om = vc / r; kap = np.sqrt(np.maximum(r * np.gradient(om ** 2, r) + 4 * om ** 2, om ** 2))
    vg = np.interp(R, r, vc)
    for k in range(s.NZ):
        A[k, ..., 1] = -A[k, ..., 0] * frac[k] * vg * ax[:, None] / R; A[k, ..., 2] = A[k, ..., 0] * frac[k] * vg * ax[None, :] / R; B[k, ..., 0] += .5 * (A[k, ..., 1] ** 2 + A[k, ..., 2] ** 2) / A[k, ..., 0]
    s.d.write(s.A, A.reshape(-1, 4)); s.d.write(s.B, B.reshape(-1, 2))
    v, k, o = (np.interp(q, r, a) for a in (vc, kap, om)); sg = MSTAR / (2 * np.pi * RSTAR ** 2) * np.exp(-q / RSTAR); sr = np.clip(1.08 * 3.36 * G * sg / k, 10, .3 * v)
    vp = np.sqrt(np.maximum(v ** 2 + sr ** 2 * (1 - k ** 2 / (4 * o ** 2) - 2 * q / RSTAR), .3 * v ** 2)) + rng.normal(0, 1, nstar) * sr * k / (2 * o); vr = rng.normal(0, sr)
    V[:nstar, 0], V[:nstar, 1] = vr * np.cos(p) - vp * np.sin(p), vr * np.sin(p) + vp * np.cos(p); V[:nstar, 2] = rng.normal(0, np.sqrt(np.pi * G * (sg + 6) * hs)); V[:nstar, 3] = -1e5
    # bulge: tracers of the fixed bulge potential, random speeds from the Jeans equation
    u = np.sqrt(rng.uniform(0, .93, nbul)); rb = ABUL * u / (1 - u); g = np.geomspace(1, 3e4, 400); rho = 1 / (g * (g + ABUL) ** 3); f = rho * G * m_enc(g) / g ** 2
    I = np.r_[np.cumsum((.5 * (f[1:] + f[:-1]) * np.diff(g))[::-1])[::-1], 0] / rho; sb = np.sqrt(np.interp(rb, g, I)); D = rng.normal(size=(nbul, 3)); D /= np.linalg.norm(D, axis=1)[:, None]
    S[nstar:, :3] = D * rb[:, None]; S[nstar:, 3] = MBUL / nbul; V[nstar:, :3] = rng.normal(size=(nbul, 3)) * sb[:, None]; V[nstar:, 3] = -1e6; s.put_stars(S, V)


def descend(s, path):
    """Start a zoom (or a finer grid) from the level above: gas resampled, stars split, gravity of everything outside kept."""
    p = Path(path); z = lambda k: np.load(p / f"{k}.npy", mmap_mode="r"); m = json.loads((p / "meta.json").read_text()); d = s.d; same = m["box"] == s.L["box"]; h = s.L["box"] / 2; ratio = m["box"] / m["n"] / s.dx
    keys = ("",) if same else ("0", "1"); out = []
    for k in keys:
        A = z("A" + k); q = (m["n"], m["n"], m["nz"]) if same else (A.shape[2], A.shape[1], A.shape[0]); N = int(np.prod(q)); pa, pb = Buf(d, N, "f4", 4), Buf(d, N, "f4", 2)
        d.write(pa, A); d.write(pb, z("B" + k)); a, b = (s.A, s.B) if k == keys[0] else (Buf(d, s.N, "f4", 4), Buf(d, s.N, "f4", 2))
        d.run("resample", s.shape, pa, pb, a, b, float(ratio), *q, .1 if same else .35); d.finish(); out.append((a, b)); pa.free(); pb.free()
    S, V = np.array(z("S" + keys[0])), np.array(z("V" + keys[0])); s.t = m["t"] - (0 if same else s.L["T"] * MYR); rng = np.random.default_rng(3)
    if not same:
        a0, b0 = Buf(d, s.N, "f4", 4), Buf(d, s.N, "f4", 2); d.write(a0, d.read(s.A)); d.write(b0, d.read(s.B)); s.par = (a0, b0, *out[1])
        P = Buf(d, z("P").size, "f4"); d.write(P, z("P")); d.run("outer", s.c, P, s.O, float(ratio), m["n"] // 2, m["n"] // 2, m["nz"] // 2); d.finish(); P.free()
        S, V = (a[np.all(np.abs(S[:, :3]) < 1.05 * h, axis=1)] for a in (S, V)); k = int(np.clip(700_000 // max(len(S), 1), 1, 60))
        S, V = np.repeat(S, k, 0), np.repeat(V, k, 0); S[:, 3] /= k; S[:, :3] += rng.normal(0, .6 * m["box"] / m["n"], (len(S), 3)); V[:, :3] += rng.normal(0, 4, (len(S), 3))
    s.put_stars(S.astype("f4"), V.astype("f4"))


if __name__ == "__main__":
    a = argparse.ArgumentParser(); a.add_argument("level", choices=LEVELS); a.add_argument("out"); a.add_argument("--from", dest="src"); a.add_argument("--grid", type=int)
    a.add_argument("--stars", type=int, default=2_000_000); a.add_argument("--time", type=float); a.add_argument("--img"); a = a.parse_args(); names = list(LEVELS)
    if a.time: LEVELS[a.level]["T"] = a.time
    s = Sim(a.level, a.grid, int(a.stars * 1.4) + 2_000_000); L = s.L
    if a.src: descend(s, a.src)
    else: disk_galaxy(s, a.stars, a.stars // 4, np.random.default_rng(20261230))
    i = names.index(a.level); child = LEVELS[names[i + 1]] if 0 < i < len(names) - 1 else None
    snap = s.advance(L["T"] * MYR, a.img, child and child["T"] * MYR, child and child["box"], L["T"] * MYR / 12)
    out = Path(a.out); out.mkdir(parents=True, exist_ok=True); save = lambda k, v: np.save(out / f"{k}.npy", v)
    save("A", s.d.read(s.A)); save("B", s.d.read(s.B)); save("S", s.d.read(s.S, s.ns)); save("V", s.d.read(s.V, s.ns))
    if child:                                             # state of the next box at its start and end, and the pull of all that lies outside it
        for k, v in snap.items(): save(k + "0", v)
        for k, v in s.crop(child["box"]).items(): save(k + "1", v)
        h = child["box"] / 2; s.gravity((h, h)); save("P", s.d.read(s.P))
    (out / "meta.json").write_text(json.dumps(dict(level=a.level, n=s.NX, nz=s.NZ, box=L["box"], t=s.t, axis=[AXIS[0], 0, AXIS[1]], mbh=MBH, stars=a.stars))); print("saved", a.out, flush=True)
