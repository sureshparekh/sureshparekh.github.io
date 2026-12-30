import { AGE_BINS } from "../physics/spectral-model.js";
import { build, flux, gasFromLines } from "../physics/pipeline.js";
import { AGES } from "./unmix.js";

// Kauffmann et al. (2003), Kewley et al. (2001), and the Seyfert/LINER line of Cid Fernandes et al. (2010)
const KA = x => 0.61 / (x - 0.05) + 1.3, KE = x => 0.61 / (x - 0.47) + 1.19, CF = x => 1.01 * x + 0.48;
const kind = ([x, y]) => (x < 0.05 && y < KA(x) ? "Young stars" : x < 0.47 && y < KE(x) ? "Composite" : y > CF(x) ? "Seyfert" : "LINER");
const ages = (g, w) => { const b = AGE_BINS.map(() => 0); g.T.forEach((t, j) => { b[t.bin] += w[j]; }); const s = b.reduce((a, x) => a + x, 0) || 1; return b.map(x => x / s); };
/** Averages weighted by light at 5500 A: mean log age, and the logarithm of the mean metal content. */
const means = (g, w) => { let s = 0, a = 0, z = 0; g.T.forEach((t, j) => { s += w[j]; a += w[j] * t.logAge; z += w[j] * 10 ** t.mh; }); return [a / s, Math.log10(z / s)]; };
const asModel = P => ({ lines: { all: [P.narrow, P.out] }, faint: [] });
/** Equivalent width of Halpha, all its gas included, over the continuum beside it. */
const width = (g, total, ha) => { let s = 0, n = 0; for (let i = 0; i < g.n; i++) if (g.lam[i] > 6380 && g.lam[i] < 6420) { s += total[i]; n++; } return ha / (s / n); };

function bpt(points) {
  const X = x => 40 + (x + 1.9) / 2.6 * 250, Y = y => 190 - (y + 1.1) / 2.5 * 180, line = (f, a, b) => { let d = ""; for (let x = a; x <= b; x += 0.02) { const y = f(x); if (y < -1.1) break; if (y < 1.4) d += `${d ? "L" : "M"}${X(x).toFixed(1)} ${Y(y).toFixed(1)}`; } return d; };
  return `<svg viewBox="0 0 300 222" role="img" aria-label="BPT diagram"><g fill="none" stroke="#fff"><path d="${line(KE, -1.9, 0.44)}" stroke-opacity=".5"/><path d="${line(KA, -1.9, 0)}" stroke-opacity=".5" stroke-dasharray="4 4"/><path d="${line(CF, -0.18, 0.7)}" stroke-opacity=".5"/><path d="M40 10V190H290" stroke-opacity=".2"/></g><g fill="#a3aaba" font-size="10.5"><text x="70" y="140">Young stars</text><text x="196" y="24">Seyfert</text><text x="256" y="122">LINER</text><text x="222" y="184" font-size="9.5">Composite</text><text x="165" y="214" text-anchor="middle">log [N II]/Hα</text><text transform="translate(14 100) rotate(-90)" text-anchor="middle">log [O III]/Hβ</text>${[-1, 0].map(v => `<text x="${X(v)}" y="202" text-anchor="middle">${v}</text>`).join("")}${[-1, 0, 1].map(v => `<text x="34" y="${Y(v) + 3}" text-anchor="end">${v}</text>`).join("")}</g>${points.map(([p, ring]) => (p ? `<circle cx="${X(Math.max(-1.9, p[0]))}" cy="${Y(Math.max(-1.1, p[1]))}" r="${ring ? 9 : 5}" fill="${ring ? "none" : "#35b07a"}" stroke="#fff" stroke-width="${ring ? 1.6 : 1}"/>` : "")).join("")}</svg>`;
}

/** What the fit found, next to the true values the example was made from. */
export function results(el, g, M, T, target, done, idle) {
  if (!done.stars || !idle) { if (!done.stars) el.innerHTML = ""; return; }
  const a = ages(g, M.P.w), t = ages(g, T.w), P = M.P, tm = asModel(T), G = gasFromLines(M), tr = (n, v, w, u) => `<tr><td>${n}</td><td>${v}</td><td>${w}</td><td>${u}</td></tr>`, none = "not measured", [ma, mz] = means(g, P.w), [ta, tz] = means(g, T.w), gas = done.lines && target.gas && flux(M, "hb") > 0;
  const ratio = m => { const f = k => flux(m, k); return f("ha") > 0 && f("hb") > 0 && f("o3") > 0 && f("n2") > 0 ? [Math.log10(f("n2") / f("ha")), Math.log10(f("o3") / f("hb"))] : null; }, at = gas && ratio(M), B = build(g, M), s2 = m => (flux(m, "s2b") > 0 ? flux(m, "s2a") / flux(m, "s2b") : 0);
  el.innerHTML = `<div class="glass"><h2>Stars</h2>${AGE_BINS.map(([n], i) => `<div class="um-bar"><span>${n}</span><div><i style="width:${a[i] * 100}%;background:${AGES[i]}"></i><u style="left:${t[i] * 100}%"></u></div><b>${Math.round(a[i] * 100)}%</b></div>`).join("")}<small>Share of starlight at 5500 Å. White mark: true value.</small>
      <table><tr><th></th><th>Fit</th><th>True</th><th></th></tr>${tr("Mean log age", ma.toFixed(2), ta.toFixed(2), "yr")}${tr("Metallicity [M/H]", mz.toFixed(2), tz.toFixed(2), "")}${tr("Velocity v★", Math.round(P.v), Math.round(T.v), "km/s")}${tr("Dispersion σ★", Math.round(P.sig), T.sig, "km/s")}${tr("Dust A<sub>V</sub>", P.av.toFixed(2), T.av.toFixed(2), "mag")}</table></div>
    <div class="glass"><h2>Gas</h2>${gas ? `<table><tr><th></th><th>Fit</th><th>True</th><th></th></tr>${tr("Hα / Hβ", (flux(M, "ha") / flux(M, "hb")).toFixed(2), (flux(tm, "ha") / flux(tm, "hb")).toFixed(2), "")}${tr("Dust A<sub>V</sub>", G.av.toFixed(2), T.gasAv.toFixed(2), "mag")}${tr("Temperature T<sub>e</sub>", G.known ? Math.round(G.te).toLocaleString("en") : none, T.te.toLocaleString("en"), "K")}${tr("[S II] 6716 / 6731", s2(M) ? s2(M).toFixed(2) : none, s2(tm).toFixed(2), "")}${tr("Density n<sub>e</sub>", s2(M) ? Math.round(G.ne) : none, target.out ? "two clouds" : target.gas.ne, "cm⁻³")}${tr("[O III] / Hβ", (flux(M, "o3") / flux(M, "hb")).toFixed(2), (flux(tm, "o3") / flux(tm, "hb")).toFixed(2), "")}${tr("Hα width EW", width(g, B.total, flux(M, "ha")).toFixed(1), "", "Å")}</table><small>Lines measured as observed; dust is corrected before temperature and density.</small>` : `<p>${!done.lines ? "Fit the emission lines to see." : target.gas ? "Fit Hα and Hβ too, to see." : "No emission lines in this spectrum."}</p>`}</div>
    <div class="glass"><h2>What lights the gas</h2>${at ? `<p class="um-kind">${kind(at)}</p>` + bpt([[ratio(tm), true], [at, false]]) + "<small>Green: fit. White ring: true value.</small>" : `<p>${!done.lines ? "Fit the emission lines to see." : target.gas ? "Fit Hα and Hβ too, to see." : "No emission lines in this spectrum."}</p>`}</div>`;
}
