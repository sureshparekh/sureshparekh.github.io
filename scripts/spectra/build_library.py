"""Builds the site's star light from published models. First run read_stars.py, then: python scripts/spectra/build_library.py <data folder> [stars|ages|all]
Star spectra: BOSZ 2024 (Meszaros et al. 2024) below 15,000 K, NLTE-OBGRID (Hubeny; Lanz & Hubeny 2003, 2007) above. Ionising light: Castelli & Kurucz 2003.
Stellar evolution: MIST v1.2, rotating (Choi et al. 2016; Dotter 2016). Masses at birth: Kroupa (2001), 0.1 to 100 solar masses."""
import json, sys
import numpy as np
D, what = sys.argv[1], (sys.argv + ["all"])[2]
S = np.load(f"{D}/stars.npz"); K, LAM, LAM2 = S["key"], S["lam"], S["lam2"]; C = 299792.458
MH = [-1.5, -1.0, -0.5, 0.0, 0.25]; HOT = {-1.5: -1.0, -1.0: -1.0, -0.5: -0.301, 0.0: 0.0, 0.25: 0.301}
LOGAGE = [6, 6.3, 6.5, 6.7, 6.85, 7, 7.3, 7.6, 7.9, 8.2, 8.5, 8.75, 9, 9.25, 9.5, 9.75, 10, 10.1]

def rows(z):  # Teff -> [(log g, index in the archive)]
    r = {}
    for i, (s, m, T, g) in enumerate(K):
        if (s == 0 and abs(m - z) < .01 and T < 15000) or (s == 1 and abs(m - HOT[z]) < .01): r.setdefault(int(T), []).append((g, i))
    # both hot-star sets hold 30,000 K; the one for O stars comes last in the list and is the one kept
    return {T: sorted({g: i for g, i in v}.items()) for T, v in sorted(r.items())}
def pack(a, meta):
    lg = np.log10(np.maximum(a, 1e-30)); lo, hi = lg.min(), lg.max(); meta.append([round(float(lo), 6), round(float(hi), 6)]); return np.round((lg - lo) / (hi - lo) * 65535).astype("<u2").tobytes()

def stars():
    out = {"n": len(LAM2), "l0": 3300, "dv": 100, "mh": [-1.5, -0.5, 0, 0.25], "grid": [], "rows": []}; size = 0
    for k, z in enumerate(out["mh"]):
        R, blob, g, m = rows(float(z)), b"", [], []
        for T, v in R.items():
            for lg, i in v: g.append([T, lg]); blob += pack(S["star"][i], m)
        out["grid"].append(g); out["rows"].append(m); open(f"public/data/stars-{k}.bin", "wb").write(blob); size += len(blob)
    json.dump(out, open("public/data/stars.json", "w"), separators=(",", ":")); print("stars", [len(g) for g in out["grid"]], round(size / 1e6, 2), "MB")

SB, LSUN = 5.670374e-5, 3.828e33
planck = lambda l, T: 1.19104e27 * np.pi / l ** 5 / np.expm1(np.minimum(1.4388e8 / (l * T), 600)) / (SB * T ** 4)
def ionising(z):  # photons per erg of light, by temperature and gravity
    from astropy.io import fits
    n = {-1.5: "m15", -1.0: "m10", -0.5: "m05", 0.0: "p00", 0.25: "p02"}[z]; T = [12000, 15000, 18000, 20000, 22000, 25000, 27000, 30000, 33000, 35000, 37000, 40000, 43000, 45000, 47000, 50000]; tab = []
    for t in T:
        d = fits.open(f"{D}/ck04/ck{n}_{t}.fits")[1].data; l = np.array(d["WAVELENGTH"], float); i = l <= 911.8; r = []
        for g in range(0, 55, 5):
            f = np.array(d[f"g{g:02d}"], float); r.append(np.log10(max(1e-40, np.trapz(f[i] * l[i], l[i]) / 1.98645e-8 / (SB * t ** 4))) if np.trapz(f, l) > .5 * SB * t ** 4 else np.nan)
        ok = ~np.isnan(r); tab.append(np.interp(np.arange(0, 5.5, .5), np.arange(0, 5.5, .5)[ok], np.array(r)[ok]))
    T, tab = np.log10(T), np.array(tab); x = np.linspace(20, 911.75, 900)
    def q(lt, g):
        if lt >= T[-1]: return np.trapz(planck(x, 10 ** lt) * x, x) / 1.98645e-8
        if lt < T[0]: return 0
        j = min(len(T) - 2, np.searchsorted(T, lt, side="right") - 1); f = (lt - T[j]) / (T[j + 1] - T[j]); v = [np.interp(g, np.arange(0, 5.5, .5), tab[a]) for a in (j, j + 1)]; return 10 ** (v[0] * (1 - f) + v[1] * f)
    return q
def spectrum(z):  # light per unit wavelength for one unit of total light, and the same at K, H and J
    R = rows(z); T = np.array(list(R)); lT = np.log10(T); F = np.log(np.maximum(S["ssp"], 1e-30)); N = np.log(np.maximum(S["nir"], 1e-30)); memo = {}
    def row(t, g):
        v = R[t]; gs = [a for a, _ in v]; j = min(max(np.searchsorted(gs, g) - 1, 0), max(len(gs) - 2, 0)); a, b = v[j], v[min(j + 1, len(v) - 1)]; f = 0 if a[0] == b[0] else min(1, max(0, (g - a[0]) / (b[0] - a[0]))); return [X[a[1]] * (1 - f) + X[b[1]] * f for X in (F, N)]
    def get(lt, g):
        k = (round(lt / .004), round(g / .1))
        if k in memo: return memo[k]
        lt, g = k[0] * .004, k[1] * .1; c = min(max(lt, lT[0]), lT[-1]); j = min(len(T) - 2, np.searchsorted(lT, c, side="right") - 1); f = (c - lT[j]) / (lT[j + 1] - lT[j]); a, b = row(T[j], g), row(T[j + 1], g); o, n = [np.exp(p * (1 - f) + q * f) for p, q in zip(a, b)]
        if lt > lT[-1]: w = np.array([21900., 16500., 12500.]); o = o * planck(LAM, 10 ** lt) / planck(LAM, T[-1]); n = n * planck(w, 10 ** lt) / planck(w, T[-1])
        memo[k] = o, n; return memo[k]
    return get

def isochrones(z):
    name = f"{'m' if z < 0 else 'p'}{abs(z):.2f}"; import glob; p = glob.glob(f"{D}/mist/**/*feh_{name}_afe_p0.0_vvcrit0.4_basic.iso", recursive=True)[0]; col, out = None, {}
    for l in open(p):
        if l.startswith("#"):
            if "log10_isochrone_age_yr" in l: col = l[1:].split()
            continue
        v = l.split()
        if len(v) > 5: out.setdefault(round(float(v[col.index("log10_isochrone_age_yr")]), 2), []).append([float(v[col.index(c)]) for c in ("initial_mass", "log_L", "log_Teff", "log_g", "phase")])
    return {a: np.array(v) for a, v in out.items()}
imf = lambda m: np.where(m < 0.5, 2 * m ** -1.3, m ** -2.3); mm = np.geomspace(0.1, 100, 20000); NORM = np.trapz(imf(mm) * mm, mm)

def one(z):  # all ages of one metallicity, with the drawn isochrones for solar metals
    iso, get, ion = isochrones(z), spectrum(z), ionising(z); out, tr = [], []
    if z == 0:
        for a in np.arange(6, 10.16, .05):
            v = iso[min(iso, key=lambda k: abs(k - a))]; v = v[v[:, 4] < 6]; keep = [0]
            for i in range(1, len(v)):
                if np.hypot((v[i, 2] - v[keep[-1], 2]) * 12, v[i, 1] - v[keep[-1], 1]) > .09: keep.append(i)
            tr.append((round(float(a), 2), [[round(float(x), 3) for x in (v[i, 2], v[i, 1], v[i, 3])] for i in keep]))
    for a in LOGAGE:
        v = iso[min(iso, key=lambda k: abs(k - a))]; m = v[:, 0]; e = np.concatenate([[m[0]], (m[1:] + m[:-1]) / 2, [m[-1]]]); w = imf(m) * np.diff(e) / NORM * (m <= 100); f, ir, Q = np.zeros(len(LAM)), np.zeros(3), 0
        for (mi, L, T, g, ph), x in zip(v, w):
            if x <= 0: continue
            l = x * 10 ** L * LSUN; o, n = get(T, g); f += l * o; ir += l * n; Q += l * ion(T, g)
        out.append((f, ir, Q))
    return out, tr

def ages():
    from concurrent.futures import ProcessPoolExecutor
    mean = lambda f, a, b: float(np.mean(f[(LAM >= a) & (LAM <= b)])); sig = lambda v: [float(f"{x / 1e32:.5g}") for x in v]
    blob, meta = b"", {"version": 3, "logAge": LOGAGE, "mh": MH, "n": len(LAM), "dv": 50, "l0": 1200, "rows": [], "logQ": [], "source": "BOSZ 2024, NLTE-OBGRID, Castelli & Kurucz 2003, MIST v1.2, Kroupa 2001"}
    light = {"logAge": LOGAGE, "rgb": [], "v": [], "nir": [], "uv": []}; tracks = {"logAge": [], "mh": [0], "iso": []}
    with ProcessPoolExecutor(5) as ex: made = list(ex.map(one, MH))
    for z, (rows_, tr) in zip(MH, made):
        for a, v in tr: tracks["logAge"].append(a); tracks["iso"].append(v)
        for a, (f, ir, Q) in zip(LOGAGE, rows_):
            blob += pack(f, meta["rows"]); meta["logQ"].append(round(float(np.log10(max(Q, 1e30))), 3))
            if z == 0:
                light["rgb"].append(sig([mean(f, 5900, 6900), mean(f, 5000, 5900), mean(f, 4000, 5000)])); light["nir"].append(sig(ir)); light["uv"].append(sig([mean(f, 2600, 3000), mean(f, 1900, 2300), mean(f, 1400, 1700)])); light["v"].append(sig([mean(f, 5400, 5600)])[0])
            if z in (0, -1.5): print(z, a, "M/L_V %.3f" % (5.16e29 / mean(f, 5050, 5950)), "D4000n %.2f" % (np.mean((f * LAM ** 2)[(LAM > 4000) & (LAM < 4100)]) / np.mean((f * LAM ** 2)[(LAM > 3850) & (LAM < 3950)])), "logQ", meta["logQ"][-1])
    meta["light"] = light; open("public/data/spectra.bin", "wb").write(blob); json.dump(meta, open("public/data/spectra.json", "w"), separators=(",", ":")); json.dump(tracks, open("public/data/tracks.json", "w"), separators=(",", ":"))
    s = open("src/physics/light.js", encoding="utf8").read(); i = s.index("\n\n"); open("src/physics/light.js", "w", encoding="utf8", newline="\n").write("// Written by scripts/spectra/build_library.py: light per solar mass formed, by age, solar metallicity [1e32 erg/s/A].\nexport const LIGHT = " + json.dumps(light, separators=(",", ":")) + ";" + s[i:]); print(round(len(blob) / 1e6, 2), "MB")
if __name__ == "__main__":
    if what in ("stars", "all"): stars()
    if what in ("ages", "all"): ages()
