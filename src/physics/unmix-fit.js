// The fit: non-negative least squares for every amplitude, inside a Levenberg-Marquardt search over speeds, widths and dust
// (the "variable projection" scheme used by full-spectrum fitting codes such as pPXF).
import { LINES, O3_PAIR, BROAD, broaden, addSpecies, sodium, nebula, powerLaw, emptyModel, copyModel } from "./spectral-model.js";
import { kMW } from "./dust.js";
import { HA_HB, teFromO3 } from "./nebular.js";

/** Non-negative least squares from the normal equations (Bro & de Jong 1997). start: indices to begin with. */
export function nnls(G, b, start = []) {
  const n = b.length, x = new Float64Array(n), P = new Set(start), tol = 1e-9 * Math.max(...b.map(Math.abs), 1e-30);
  const solve = idx => { // Cholesky, with a whisper of damping against identical columns
    const m = idx.length, L = new Float64Array(m * m), y = new Float64Array(m);
    for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) { let s = G[idx[i] * n + idx[j]] + (i === j ? 1e-9 : 0); for (let k = 0; k < j; k++) s -= L[i * m + k] * L[j * m + k]; L[i * m + j] = i === j ? Math.sqrt(Math.max(s, 1e-12)) : s / L[j * m + j]; }
    for (let i = 0; i < m; i++) { let s = b[idx[i]]; for (let k = 0; k < i; k++) s -= L[i * m + k] * y[k]; y[i] = s / L[i * m + i]; }
    for (let i = m - 1; i >= 0; i--) { let s = y[i]; for (let k = i + 1; k < m; k++) s -= L[k * m + i] * y[k]; y[i] = s / L[i * m + i]; }
    return y;
  };
  const settle = () => {
    for (let it = 0; it < 3 * n; it++) {
      const idx = [...P]; if (!idx.length) return; const z = solve(idx); let a = 1;
      idx.forEach((j, k) => { if (z[k] <= 0) a = Math.min(a, x[j] / Math.max(x[j] - z[k], 1e-300)); });
      idx.forEach((j, k) => { x[j] += a * (z[k] - x[j]); });
      if (a >= 1) return;
      idx.forEach((j, k) => { if (z[k] <= 0 && x[j] <= 1e-12) { x[j] = 0; P.delete(j); } });
    }
  };
  if (P.size) { for (const j of P) x[j] = 1e-6; settle(); }
  for (let it = 0; it < 3 * n; it++) {
    let best = -1, bw = tol;
    for (let j = 0; j < n; j++) { if (P.has(j)) continue; let w = b[j]; for (const k of P) w -= G[j * n + k] * x[k]; if (w > bw) { bw = w; best = j; } }
    if (best < 0) break;
    P.add(best); settle(); if (x[best] === 0 && !P.has(best)) break;
  }
  return { x, active: [...P] };
}

/** Parameters searched, by component: [part, key, start, low, high, step]. */
const FREE = {
  stars: [["", "v", 0, -500, 500, 4], ["", "sig", 120, 5, 450, 4], ["", "av", 0.3, 0, 4, 0.02]],
  narrow: [["narrow", "v", 0, -500, 500, 3], ["narrow", "sig", 90, 15, 380, 3]],
  out: [["out", "v", -200, -1500, 1500, 10], ["out", "sig", 400, 200, 1400, 10]],
  broad: [["broad", "v", 0, -1500, 1500, 20], ["broad", "sig", 1800, 700, 5000, 30]],
  agn: [["agn", "slope", -1.4, -2.6, 0.5, 0.05]],
  na: [["na", "v", 0, -700, 700, 8], ["na", "cf", 0.3, 0, 1, 0.02], ["na", "tau", 2, 0.1, 12, 0.1], ["na", "b", 100, 20, 400, 6]],
};

export function setup(g, obs, err, use, from) {
  const free = Object.keys(FREE).filter(k => use[k]).flatMap(k => FREE[k]), P = from ? copyModel(from) : emptyModel(g);
  if (!from) for (const [p, k, v] of Object.values(FREE).flat()) (p ? P[p] : P)[k] = v;
  if (!use.na) P.na.cf = 0;
  P.nebOn = !!use.neb;
  const wt = err.map(e => 1 / e), y = obs.map((o, i) => o * wt[i]);
  const S = { g, obs, err, use, free, P, wt, y, cache: {}, active: [], cols: [] };
  S.theta = free.map(([p, k]) => (p ? P[p] : P)[k]);
  return S;
}

/** Best amplitudes for one set of speeds, widths and dust. Returns the residuals and the finished model. */
function solve(S, theta) {
  const { g, use, wt, y, free } = S, n = g.n, P = copyModel(S.P); free.forEach(([p, k], i) => { (p ? P[p] : P)[k] = theta[i]; });
  const key = [P.v, P.sig, P.av, P.na.v, P.na.cf, P.na.tau, P.na.b].join(), na = sodium(g, P.na), nt = use.stars ? g.T.length : 0; let st = S.cache[key];
  if (!st) { // the stars: only rebuilt when they change
    const dust = g.k.map((k, i) => Math.pow(10, -0.4 * P.av * k) * na[i] * wt[i]), A = g.T.slice(0, nt).map(t => { const c = broaden(g, t.t, P.v, P.sig); for (let i = 0; i < n; i++) c[i] *= dust[i]; return c; }), G = new Float64Array(nt * nt), b = new Float64Array(nt);
    for (let i = 0; i < nt; i++) { for (let j = 0; j <= i; j++) { let s = 0; const p = A[i], q = A[j]; for (let k = 0; k < n; k++) s += p[k] * q[k]; G[i * nt + j] = G[j * nt + i] = s; } let s = 0; for (let k = 0; k < n; k++) s += A[i][k] * y[k]; b[i] = s; }
    st = { A, G, b }; const ks = Object.keys(S.cache); if (ks.length > 24) delete S.cache[ks[0]]; S.cache[key] = st;
  }
  const cols = st.A.map((c, j) => ({ c, a: 0, b: n, set: x => { P.w[j] = x; } }));
  P.w.fill(0); P.agn.f = 0; for (const part of ["narrow", "out", "broad"]) P[part].F = {};
  const N = use.neb ? nebula(g, P.te, P.gasAv) : null;
  for (const part of ["narrow", "out", "broad"]) if (use[part]) for (const id of part === "broad" ? BROAD : LINES.map(l => l[0])) {
    const c = new Float64Array(n); let [a, b] = addSpecies(g, c, id, 1, P[part].v, P[part].sig);
    if (id === "hb" && N && part !== "broad") { for (let i = 0; i < n; i++) c[i] += N[i] * na[i]; a = 0; b = n; }
    for (let i = a; i < b; i++) c[i] *= wt[i];
    cols.push({ c, a, b, set: x => { if (x > 0) P[part].F[id] = x; } });
  }
  if (use.agn) { const c = powerLaw(g, P.agn.slope); for (let i = 0; i < n; i++) c[i] *= wt[i] * na[i]; cols.push({ c, a: 0, b: n, set: x => { P.agn.f = x; } }); }
  const m = cols.length, G = new Float64Array(m * m), b = new Float64Array(m), sc = new Float64Array(m);
  for (let i = 0; i < m; i++) for (let j = 0; j <= i; j++) {
    let s = 0; if (i < nt) s = st.G[i * nt + j]; else { const p = cols[i], q = cols[j], a = Math.max(p.a, q.a), e = Math.min(p.b, q.b); for (let k = a; k < e; k++) s += p.c[k] * q.c[k]; } G[i * m + j] = G[j * m + i] = s;
  }
  for (let i = 0; i < m; i++) { if (i < nt) b[i] = st.b[i]; else { let s = 0; for (let k = cols[i].a; k < cols[i].b; k++) s += cols[i].c[k] * y[k]; b[i] = s; } sc[i] = 1 / Math.sqrt(G[i * m + i] || 1); }
  for (let i = 0; i < m; i++) { b[i] *= sc[i]; for (let j = 0; j < m; j++) G[i * m + j] *= sc[i] * sc[j]; }
  const { x, active } = nnls(G, b, S.active.filter(j => j < m)), r = y.slice(); S.lastActive = active; let chi = 0;
  const amp = {}; for (const j of active) { const v = x[j] * sc[j], { c, a, b: e } = cols[j]; cols[j].set(v); for (let k = a; k < e; k++) r[k] -= v * c[k]; }
  for (let k = 0; k < n; k++) chi += r[k] * r[k];
  // formal error of each line flux, from its own column: enough to say whether a line is detected
  cols.forEach((q, j) => { if (j >= nt) amp[j - nt] = sc[j]; });
  return { P, r, chi, active, nAmp: active.length, amp };
}

/** The gas dust and temperature that shape the nebular continuum follow the lines just measured. */
function follow(S, P, sig) {
  const F = P.narrow.F, big = (F.hb || 0) > 5 * sig.hb && (F.ha || 0) > 5 * sig.ha;
  if (big) { S.P.gasAv = Math.min(6, Math.max(0, 2.5 * Math.log10(F.ha / F.hb / HA_HB(S.P.te)) / (kMW(4861.33) - kMW(6562.8)))); const e = id => Math.pow(10, 0.4 * S.P.gasAv * kMW(LINES.find(l => l[0] === id)[1])); if ((F.o3a || 0) > 5 * sig.o3a) S.P.te = Math.min(2e4, Math.max(6000, teFromO3(F.o3 * (1 + O3_PAIR) * e("o3") / (F.o3a * e("o3a"))))); }
}

export function* fit(S, maxIter = 24) {
  const { free, use, g } = S, k = free.length; let lam = 1e-2, cur = solve(S, S.theta), still = 0; S.active = cur.active;
  const clip = th => th.map((v, i) => Math.min(free[i][4], Math.max(free[i][3], v)));
  const sigOf = c => { const o = {}; let j = 0; for (const part of ["narrow", "out", "broad"]) if (use[part]) for (const id of part === "broad" ? BROAD : LINES.map(l => l[0])) { if (part === "narrow") o[id] = c.amp[j]; j++; } return o; };
  let H = null;
  for (let it = 0; it < maxIter; it++) {
    if (use.neb && use.narrow) { follow(S, cur.P, sigOf(cur)); cur = solve(S, S.theta); S.active = cur.active; }
    yield { it, P: cur.P, chi: cur.chi };
    if (!k) break;
    const J = free.map((f, i) => { const h = S.theta[i] + f[5] > f[4] ? -f[5] : f[5], th = S.theta.slice(); th[i] += h; const q = solve(S, th).r; return q.map((v, j) => (v - cur.r[j]) / h); });
    H = new Float64Array(k * k); const gr = new Float64Array(k);
    for (let i = 0; i < k; i++) { for (let j = 0; j <= i; j++) { let s = 0; for (let q = 0; q < g.n; q++) s += J[i][q] * J[j][q]; H[i * k + j] = H[j * k + i] = s; } let s = 0; for (let q = 0; q < g.n; q++) s += J[i][q] * cur.r[q]; gr[i] = -s; }
    let ok = false;
    for (let t = 0; t < 7 && !ok; t++) {
      const M = H.slice(); for (let i = 0; i < k; i++) M[i * k + i] = H[i * k + i] * (1 + lam) + 1e-9;
      const d = gauss(M, gr, k), th = clip(S.theta.map((v, i) => v + d[i])), nx = solve(S, th);
      if (nx.chi < cur.chi) { still = cur.chi - nx.chi < 0.05 ? still + 1 : 0; S.theta = th; cur = nx; S.active = nx.active; lam = Math.max(1e-6, lam / 6); ok = true; } else lam *= 6;
    }
    if (!ok || still > 1) break;
  }
  const cov = k && H ? invert(H, k) : null, e = {};
  free.forEach(([p, q], i) => { e[p ? `${p}.${q}` : q] = cov ? Math.sqrt(Math.max(0, cov[i * k + i])) : 0; });
  const np = k + cur.nAmp;
  return { P: cur.P, chi: cur.chi, dof: g.n - np, red: cur.chi / (g.n - np), bic: cur.chi + np * Math.log(g.n), e, sig: sigOf(cur) };
}

export function gauss(M, b, n) {
  const A = Float64Array.from(M), x = Float64Array.from(b);
  for (let c = 0; c < n; c++) {
    let p = c; for (let r = c + 1; r < n; r++) if (Math.abs(A[r * n + c]) > Math.abs(A[p * n + c])) p = r;
    if (p !== c) { for (let k = 0; k < n; k++) [A[c * n + k], A[p * n + k]] = [A[p * n + k], A[c * n + k]]; [x[c], x[p]] = [x[p], x[c]]; }
    const d = A[c * n + c] || 1e-12; for (let r = c + 1; r < n; r++) { const f = A[r * n + c] / d; for (let k = c; k < n; k++) A[r * n + k] -= f * A[c * n + k]; x[r] -= f * x[c]; }
  }
  for (let c = n - 1; c >= 0; c--) { for (let k = c + 1; k < n; k++) x[c] -= A[c * n + k] * x[k]; x[c] /= A[c * n + c] || 1e-12; }
  return x;
}
function invert(H, n) { const o = new Float64Array(n * n); for (let i = 0; i < n; i++) { const e = new Float64Array(n); e[i] = 1; const c = gauss(H, e, n); for (let j = 0; j < n; j++) o[j * n + i] = c[j]; } return o; }
