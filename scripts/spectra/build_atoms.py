"""Writes src/physics/atoms.js: published atomic rates for the gas model, in a compact form. python scripts/spectra/build_atoms.py <data folder>
Photoionisation: Verner et al. 1996. Recombination: Badnell (radiative and dielectronic fits). Charge exchange with hydrogen: Kingdon & Ferland 1996,
as kept up to date in Cloudy. Collision strengths and transition probabilities: the PyNeb compilation. Star light: Castelli & Kurucz 2003."""
import json, re, sys
import numpy as np
D = sys.argv[1]; A = D + "/atomic/"
EL = {"he": (2, 2), "c": (6, 5), "n": (7, 5), "o": (8, 6), "ne": (10, 6), "s": (16, 6)}  # number, highest charge kept
ROM = ["i", "ii", "iii", "iv", "v", "vi"]
E = np.concatenate([np.geomspace(13.598, 24.587, 23)[:-1], np.geomspace(24.587, 54.418, 29)[:-1], np.geomspace(54.418, 700, 37)])
MID = np.sqrt(E[1:] * E[:-1]); sig = lambda v, n=4: [float(f"{x:.{n}g}") for x in np.ravel(v)]

photo = {}
for l in open(A + "photo.dat"):
    v = l.split()
    if len(v) == 11: photo[int(v[0]), int(v[1])] = list(map(float, v[2:]))
def cross(Z, N, e):  # Mb, averaged over a bin so that the edges are right
    th, _, e0, s0, ya, P, yw, y0, y1 = photo[Z, N]; x = e / e0 - y0; y = np.sqrt(x * x + y1 * y1)
    return np.where(e >= th * 0.99999, s0 * ((x - 1) ** 2 + yw * yw) * y ** (0.5 * P - 5.5) * (1 + np.sqrt(y / ya)) ** -P, 0)
def binned(Z, N): return [np.mean(cross(Z, N, np.geomspace(a, b, 21))) for a, b in zip(E, E[1:])]

rows = lambda f: [l.split() for l in open(A + f) if re.match(r"\s*\d+\s+\d+\s+\d+\s+\d+\s", l)]
rr, dr, half = {}, {}, {}
for r in rows("rr_K"):
    if r[2] == "1": rr[int(r[0]), int(r[1])] = list(map(float, r[4:]))
for r in rows("dr_K"):
    if r[2] == "1":
        k = int(r[0]), int(r[1]); v = list(map(float, r[4:]))
        if k in half: dr[k] = [half[k], v]
        else: half[k] = v
def rec(Z, N, T):  # from an ion with N electrons
    a, b, t0, t1, *c = rr[Z, N]
    if c: b = b + c[0] * np.exp(-c[1] / T)
    s = np.sqrt(T / t0); v = a / (s * (1 + s) ** (1 - b) * (1 + np.sqrt(T / t1)) ** (1 + b))
    if (Z, N) in dr: v = v + T ** -1.5 * sum(c * np.exp(-e / T) for c, e in zip(*dr[Z, N]))
    return v
ct = lambda f: [list(map(float, l.split())) for l in open(A + f) if len(l.split()) > 3]
cti, ctr = ct("ctiondata.dat"), ct("ctrecombdata.dat")
LT = np.array([3.3, 3.5, 3.7, 3.85, 4, 4.15, 4.3, 4.5, 4.7])

def atom(tag, atomf, collf, nmax=5):
    lev = []
    for l in open(A + tag + "_levels.dat"):
        p = [x.strip() for x in l.split("|")]
        if len(p) > 3 and p[2] and p[3]:
            m = re.match(r"[\d.]+", p[3]); lev.append((2 * eval(p[2].strip("?")) + 1, float(m[0])))
    a = [list(map(float, l.split())) for l in open(A + f"{tag}_atom_{atomf}.dat") if re.match(r"\s*\d", l) and "/s" not in l]
    raw = open(A + f"{tag}_coll_{collf}.dat").read(); unit = re.search(r"T_UNIT\s+(\S+)", raw)[1]; c, t = {}, None
    for l in raw.splitlines():
        if not re.match(r"\s*\d", l): continue
        v = l.split(); i, j = int(v[0]), int(v[1]); x = np.array(list(map(float, v[2:])))
        if i == 0: t = x if "log" in unit else np.log10(x * (1e4 if "1000" in unit else 1))
        else: c[i, j] = np.interp(LT, t, x)
    n = min(nmax, len(a), max(j for _, j in c)); out = {"g": [int(g) for g, _ in lev[:n]], "e": [e for _, e in lev[:n]], "a": [], "c": []}
    for j in range(2, n + 1):
        for i in range(1, j): out["a"].append(float(f"{a[j-1][i-1]:.4g}")); out["c"].append(sig(c.get((i, j), LT * 0), 3))
    return out
ATOMS = {"o_i": ("WFD96", "BK95"), "o_ii": ("Z82-WFD96", "Kal09"), "o_iii": ("FFT04-SZ00", "SSB14"), "o_iv": ("GMZ98", "BP92"), "n_ii": ("FFT04", "T11"), "n_iii": ("GMZ98", "BP92"),
         "s_ii": ("RGJ19", "TZ10"), "s_iii": ("FFTI06", "TG99"), "s_iv": ("JKD86-DHKD82", "DHKD82"), "ne_ii": ("Bal06", "GMB01"), "ne_iii": ("FFT04", "McLB00"), "ne_iv": ("FFT04", "G81"), "ne_v": ("GMZ97-U-BD93", "LB94"),
         "c_ii": ("GMZ98", "BP92"), "c_iii": ("G83-NS78-WFD96", "Bal85"), "c_iv": ("WFD96", "AK04")}
out = {"E": sig(E, 6), "LT": LT.tolist(), "h": sig(binned(1, 1)), "el": {}, "atoms": {}, "stars": {}}
for k, (Z, top) in EL.items():
    st = []
    for q in range(top):  # charge q -> q+1
        N = Z - q; i = (Z - 1) * 4 + q
        st.append({"th": photo[Z, N][0], "x": sig(binned(Z, N)), "rec": sig(rec(Z, N - 1, 10 ** LT)), "ci": cti[i] if q < 4 and cti[i][0] else 0, "cr": ctr[i] if q < 4 and ctr[i][0] else 0})
    out["el"][k] = st
for k, (a, c) in ATOMS.items(): out["atoms"][k] = atom(k, a, c)
hb = [l.split() for l in open(A + "he_ii_trc_SH95-caseB.dat")]
from astropy.io import fits
for T in (30000, 33000, 35000, 37000, 40000, 43000, 45000, 47000, 50000):
    d = fits.open(f"{D}/ck04/ckp00_{T}.fits")[1].data; l = np.array(d["WAVELENGTH"], float)
    for g in ("g40", "g45", "g50"):
        f = np.array(d[g], float)
        if np.trapz(f, l) > 0.5 * 5.67e-5 * T ** 4: break
    e = 12398.42 / l[::-1]; n = (f * l)[::-1] * 12398.42 / e ** 2; cum = np.concatenate([[0], np.cumsum(0.5 * (n[1:] + n[:-1]) * np.diff(e))]); s = np.diff(np.interp(E, e, cum)); out["stars"][T] = sig(s / s.sum())
s = json.dumps(out, separators=(",", ":"))
open("src/physics/atoms.js", "w", encoding="utf8", newline="\n").write("// Written by scripts/spectra/build_atoms.py from published tables; the sources are named there.\nexport const ATOMIC = " + s + ";\n")
print(len(s) // 1000, "kB", {k: (v["g"], len(v["a"])) for k, v in out["atoms"].items()}); print("alpha O2+->O+ at 1e4:", out["el"]["o"][1]["rec"][4], "H at 13.6:", out["h"][0], "O at 13.6", out["el"]["o"][0]["x"][:2], "ct O", out["el"]["o"][0]["ci"], out["el"]["o"][0]["cr"])
print({T: round(sum(v[22:]), 3) for T, v in out["stars"].items()})
