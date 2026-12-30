"""Writes src/physics/dust-index.js: Draine's (2003) refractive indices of silicate and graphite, and the Milky Way extinction curve of
Weingartner & Draine (2001), R_V = 3.1. python scripts/spectra/build_dust.py <data folder>"""
import json, re, sys
import numpy as np
D = sys.argv[1] + "/dust/"; L = np.concatenate([np.geomspace(0.0912, 0.17, 14)[:-1], np.geomspace(0.17, 0.28, 24)[:-1], np.geomspace(0.28, 1.2, 34)[:-1], np.geomspace(1.2, 30, 34)[:-1], np.geomspace(30, 1000, 48)])
def index(f):
    v = np.array([list(map(float, l.split())) for l in open(D + f) if re.match(r"\s*[\d.]+E[+-]\d+\s+\S+\s+\S+\s+\S+\s+\S+\s*$", l)]); v = v[np.argsort(v[:, 0])]
    return [[float(f"{x:.4g}") for x in np.interp(np.log(L), np.log(v[:, 0]), c)] for c in (1 + v[:, 3], v[:, 4])]
k = []
for l in open(D + "kext_albedo_WD_MW_3.1_60_D03.all"):
    p = l.split()
    try:
        if len(p) >= 6: k.append((float(p[0]), float(p[3])))
    except ValueError: pass
k = np.array(sorted(k)); k = k[k[:, 0] > 0]; mw = np.exp(np.interp(np.log(L), np.log(k[:, 0]), np.log(k[:, 1]))); v = np.exp(np.interp(np.log(0.55), np.log(k[:, 0]), np.log(k[:, 1])))
out = {"L": [float(f"{x:.5g}") for x in L], "sil": index("callindex.out_silD03"), "par": index("callindex.out_CpaD03_0.10"), "per": index("callindex.out_CpeD03_0.10"), "mw": [float(f"{x:.4g}") for x in mw / v]}
open("src/physics/dust-index.js", "w", encoding="utf8", newline="\n").write("// Written by scripts/spectra/build_dust.py from Draine's published tables. L in micrometres; [n, k] of each material.\nexport const INDEX = " + json.dumps(out, separators=(",", ":")) + ";\n")
i = np.argmin(abs(L - .55)); print(len(L), "sil at .55", out["sil"][0][i], out["sil"][1][i], "perp", out["per"][0][i], out["per"][1][i], "mw 2175:", np.interp(.2175, L, out["mw"]), "K", np.interp(2.2, L, out["mw"]))
