"""Reads the published star spectra (BOSZ 2024 and NLTE-OBGRID, both from MAST, CC BY 4.0) and stores them on the site's
wavelength grids as flux per unit bolometric flux. python scripts/spectra/read_stars.py <data folder>"""
import glob, gzip, os, re, sys
from concurrent.futures import ProcessPoolExecutor
import numpy as np

trap = getattr(np, "trapezoid", None) or np.trapz
C, SB = 299792.458, 5.670374e-5
grid = lambda l0, l1, dv: l0 * np.exp(np.arange(int(np.log(l1 / l0) / (dv / C)) + 1) * dv / C)
SSP, STAR = grid(1200, 9800, 50), grid(3300, 10000, 100)
NIR, UV = [21900, 16500, 12500], [(2600, 3000), (1900, 2300), (1400, 1700)]

def to_air(l):  # Ciddor 1996, for light redder than 2000 A; bluer light keeps its vacuum wavelength, as is usual
    s = (1e4 / l) ** 2
    return np.where(l > 2000, l / (1 + 5.792105e-2 / (238.0185 - s) + 1.67917e-3 / (57.362 - s)), l)

def rebin(l, f, out, dv):  # mean flux in each pixel, so that no light is lost
    e = np.concatenate([out * np.exp(-dv / 2 / C), [out[-1] * np.exp(dv / 2 / C)]])
    cum = np.concatenate([[0], np.cumsum(0.5 * (f[1:] + f[:-1]) * np.diff(l))])
    return np.diff(np.interp(e, l, cum)) / np.diff(e)

def one(job):
    path, wave = job
    if wave is not None:
        f = 4 * np.pi * np.fromstring(gzip.open(path, "rt").read(), sep=" ").reshape(-1, 2)[:, 0]; l = wave
    else:
        from astropy.io import fits
        with fits.open(path) as h: d = h[1].data; l, f = np.array(d.field(0), float), 4 * np.pi * np.array(d.field(1), float)  # both sets give the Eddington flux H
        ok = np.isfinite(l) & np.isfinite(f); l, f = l[ok], f[ok]
    T = int(re.search(r"t(\d{4,5})", os.path.basename(path)).group(1)); F = SB * T ** 4
    bol = trap(f, l) / F
    ion = l < 911.75; q = trap(f[ion] * l[ion], l[ion]) / 1.98645e-8 / F if ion.sum() > 3 else 0
    a = to_air(l); f = f / F
    return bol, l[0], l[-1], q, rebin(a, f, SSP, 50).astype("f4"), rebin(a, f, STAR, 100).astype("f4"), [np.interp(x, a, f) if a[-1] > x else 0 for x in NIR], T

if __name__ == "__main__":
    D = sys.argv[1]; wave = np.loadtxt(f"{D}/stars/bosz/bosz2024_wave_r5000.txt"); jobs, keys = [], []
    for p in sorted(glob.glob(f"{D}/stars/bosz/m*/*.gz")):
        m = re.search(r"_t(\d+)_g([+-][\d.]+)_m([+-][\d.]+)_", p); keys.append((0, float(m[3]), int(m[1]), float(m[2]))); jobs.append((p, wave))
    for p in sorted(glob.glob(f"{D}/stars/obgrid/*.fits")):
        m = re.search(r"z(\d+)t(\d+)g(\d+)v", p); keys.append((1, float(np.log10(int(m[1]) / 10)), int(m[2]), int(m[3]) / 100)); jobs.append((p, None))
    with ProcessPoolExecutor(5) as ex: R = list(ex.map(one, jobs, chunksize=8))
    K = np.array(keys); bol = np.array([r[0] for r in R])
    for s, n in ((0, "BOSZ"), (1, "OBGRID")):
        i = K[:, 0] == s; print(n, i.sum(), "flux / sigma T^4: min %.3f median %.3f max %.3f" % (bol[i].min(), np.median(bol[i]), bol[i].max()), "range", R[np.where(i)[0][0]][1:3])
        w = np.where(i)[0]; bad = w[np.abs(bol[w] / np.median(bol[w]) - 1) > 0.04]; print("  off by more than 4%:", [(tuple(K[j][1:]), round(bol[j], 3)) for j in bad[:12]], len(bad))
    np.savez(f"{D}/stars.npz", key=K, bol=bol, q=np.array([r[3] for r in R]), ssp=np.array([r[4] for r in R]), star=np.array([r[5] for r in R]), nir=np.array([r[6] for r in R]), lam=SSP, lam2=STAR)
