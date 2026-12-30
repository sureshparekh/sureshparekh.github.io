// Fits one emission line, or one blend, with as many Gaussians as asked for. Speeds and widths are searched with
// Levenberg-Marquardt; the strengths, which can never be negative, come from least squares at every step.
import { C, SIG_INST, addSpecies } from "./spectral-model.js";
import { nnls, gauss } from "./unmix-fit.js";

/** Lines that are fitted together. main: the wavelength that carries the handles. */
export const FAMILIES = {
  hb: { label: "Hβ", ids: ["hb"], main: 4861.33, span: [4861.33, 4861.33] },
  o3: { label: "[O III]", ids: ["o3"], main: 5006.84, span: [4958.91, 5006.84] },
  ha: { label: "Hα + [N II]", ids: ["ha", "n2"], main: 6562.8, span: [6548.05, 6583.45] },
  s2: { label: "[S II]", ids: ["s2a", "s2b"], main: 6716.44, span: [6716.44, 6730.82] },
  o2: { label: "[O II]", ids: ["o2b", "o2a"], main: 3728.82, span: [3726.03, 3728.82] },
};
const TIED = { hb: ["hg", "hd"], o3: ["ne3", "o3a", "he2", "he1", "o1"] }; // faint lines borrow the shape of a strong one

export const addComps = (g, out, comps) => { for (const c of comps || []) for (const id in c.F) if (c.F[id] > 0) addSpecies(g, out, id, c.F[id], c.v, c.sig); return out; };

function trial(g, y, wt, ids, th, a, b, base) {
  const n = b - a, cols = [], m0 = th.length / 2; let col;
  // clouds faster than 1200 km/s sit so close to the black hole, and are so dense, that only hydrogen shines there
  for (let k = 0; k < m0; k++) for (const id of ids) { col = new Float64Array(g.n); if (th[2 * k + 1] <= 1200 || id === "ha" || id === "hb") addSpecies(g, col, id, 1, th[2 * k], th[2 * k + 1]); cols.push(col.subarray(a, b)); }
  if (base) cols.push(new Float64Array(n).fill(1), new Float64Array(n).fill(-1)); // a small leftover level, up or down
  const W = cols.map(c => c.map((v, i) => v * wt[a + i])), m = W.length, G = new Float64Array(m * m), B = new Float64Array(m), sc = new Float64Array(m), Y = Float64Array.from({ length: n }, (_, i) => y[a + i] * wt[a + i]);
  for (let i = 0; i < m; i++) { let s = 0; for (let k = 0; k < n; k++) s += W[i][k] * W[i][k]; sc[i] = 1 / Math.sqrt(s || 1); }
  for (let i = 0; i < m; i++) { let s = 0; for (let k = 0; k < n; k++) s += W[i][k] * Y[k]; B[i] = s * sc[i]; for (let j = 0; j <= i; j++) { s = 0; for (let k = 0; k < n; k++) s += W[i][k] * W[j][k]; G[i * m + j] = G[j * m + i] = s * sc[i] * sc[j]; } }
  const { x } = nnls(G, B), r = Y; let chi = 0; for (let i = 0; i < m; i++) if (x[i]) for (let k = 0; k < n; k++) r[k] -= x[i] * sc[i] * W[i][k]; for (let k = 0; k < n; k++) chi += r[k] * r[k];
  return { r, chi, x: x.map((v, i) => v * sc[i]), sc };
}

const LO = [-3000, 12];
function search(T, th0, its, top) {
  const k = th0.length, HI = [3000, top], clip = t => t.map((v, i) => Math.min(HI[i % 2], Math.max(LO[i % 2], v))); let th = clip(th0), cur = T(th), lam = 0.01;
  for (let it = 0; it < its; it++) {
    const J = th.map((v, i) => { const h = i % 2 ? Math.max(2, v * 0.01) : Math.max(2, th[i + 1] * 0.01), t = th.slice(); t[i] += h; const q = T(t).r; return q.map((x, j) => (x - cur.r[j]) / h); }), n = cur.r.length, H = new Float64Array(k * k), gr = new Float64Array(k);
    for (let i = 0; i < k; i++) { let s = 0; for (let q = 0; q < n; q++) s += J[i][q] * cur.r[q]; gr[i] = -s; for (let j = 0; j <= i; j++) { s = 0; for (let q = 0; q < n; q++) s += J[i][q] * J[j][q]; H[i * k + j] = H[j * k + i] = s; } }
    let ok = false, gain = 0; for (let t = 0; t < 6 && !ok; t++) { const M = H.slice(); for (let i = 0; i < k; i++) M[i * k + i] = H[i * k + i] * (1 + lam) + 1e-9; const d = gauss(M, gr, k), nt = clip(th.map((v, i) => v + d[i])), nx = T(nt); if (nx.chi < cur.chi) { gain = cur.chi - nx.chi; th = nt; cur = nx; lam = Math.max(1e-7, lam / 8); ok = true; } else lam *= 8; }
    if (!ok || gain < 0.02) break;
  }
  return { th, cur };
}

/** y: the spectrum with everything but this line taken away. Returns the best fit for every count from 1 to max. */
export function fitFamily(g, y, err, fam, max = 4, hide = []) {
  const { ids, span } = FAMILIES[fam], pad = 7000 / C, a = Math.max(0, g.lam.findIndex(l => l > span[0] * (1 - pad))); let b = g.lam.findIndex(l => l > span[1] * (1 + pad)); if (b < 0) b = g.n;
  const top = ids.includes("ha") || ids.includes("hb") ? 5000 : 1200, wt = err.map((e, i) => (hide.some(l => Math.abs(g.lam[i] / l - 1) < 1300 / C) ? 0 : 1 / e)), T = th => trial(g, y, wt, ids, th, a, b, true), out = []; let prev = null;
  for (let k = 1; k <= max; k++) {
    const starts = prev ? [[-300, 350], [300, 350], [0, 1700], [-60, 180], [80, 90]].map(([dv, s]) => [...prev, prev[0] + dv, s]) : [[0, 60], [0, 200], [0, 900]]; let best = null;
    for (const s of starts) { const q = search(T, s, 5, top); if (!best || q.cur.chi < best.cur.chi) best = q; } best = search(T, best.th, 25, top); prev = best.th;
    const comps = Array.from({ length: k }, (_, i) => ({ v: best.th[2 * i], sig: best.th[2 * i + 1], F: Object.fromEntries(ids.map((id, j) => [id, best.cur.x[i * ids.length + j]])) })).filter(c => ids.some(id => c.F[id] > 0)).sort((p, q) => p.sig - q.sig), np = k * (2 + ids.length) + 1;
    out.push({ n: k, comps, chi: best.cur.chi, red: best.cur.chi / (b - a - np), bic: best.cur.chi + np * Math.log(b - a), err: Object.fromEntries(ids.map((id, j) => [id, best.cur.sc[j]])) });
  }
  // a further Gaussian has to earn its place: a clearly better BIC, each part detected at 3 sigma, and none pushed against a limit
  const real = o => o.comps.length === o.n && o.comps.every(c => ids.some(id => c.F[id] > 3 * o.err[id]) && Math.abs(c.v) < 2900 && c.sig < top * 0.98);
  let pick = 0; out.forEach((o, i) => { if (i && real(o) && o.bic < out[pick].bic - 10) pick = i; });
  return { fits: out, best: pick + 1 };
}

/** The faint lines, with speeds and widths borrowed from Hbeta or [O III]. */
export function fitFaint(g, y, err, lines) {
  const wt = err.map(e => 1 / e), cols = [];
  for (const f in TIED) (lines[f] || []).forEach(c => { for (const id of TIED[f]) { const t = new Float64Array(g.n), [a, b] = addSpecies(g, t, id, 1, c.v, c.sig); cols.push({ id, v: c.v, sig: c.sig, t, a, b }); } });
  const m = cols.length; if (!m) return []; const G = new Float64Array(m * m), B = new Float64Array(m);
  for (let i = 0; i < m; i++) { const p = cols[i]; for (let k = p.a; k < p.b; k++) B[i] += p.t[k] * y[k] * wt[k] ** 2; for (let j = 0; j <= i; j++) { const q = cols[j]; let s = 0; for (let k = Math.max(p.a, q.a); k < Math.min(p.b, q.b); k++) s += p.t[k] * q.t[k] * wt[k] ** 2; G[i * m + j] = G[j * m + i] = s; } }
  const s = cols.map((_, i) => 1 / Math.sqrt(G[i * m + i] || 1)); for (let i = 0; i < m; i++) { B[i] *= s[i]; for (let j = 0; j < m; j++) G[i * m + j] *= s[i] * s[j]; }
  const { x } = nnls(G, B); return cols.map((c, i) => ({ v: c.v, sig: c.sig, F: { [c.id]: x[i] > 3 ? x[i] * s[i] : 0 } })).filter((c, i) => x[i] > 3); // three sigma
}
