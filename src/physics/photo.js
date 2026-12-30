// A cloud of gas lit from one side: how far each kind of ion reaches, how hot the gas gets, and which lines it gives off.
// Balance of ionisation and of heating in thin layers, one after another, with published atomic rates (atoms.js). Recombinations
// straight to the ground state are taken as absorbed again on the spot. There is no dust.
import { ATOMIC } from "./atoms.js";
import { alphaB, alphaHb } from "./nebular.js";

const EV = 1.60218e-12, K = 1.380649e-16, LC = 2.99792458e10, HB = 4.0865e-12, { E, LT, el: EL, atoms: AT } = ATOMIC, NB = E.length - 1, MID = Array.from({ length: NB }, (_, i) => Math.sqrt(E[i] * E[i + 1])), IONS = ["i", "ii", "iii", "iv", "v", "vi"];
const at = (tab, u) => tab[u.i] + (tab[u.i + 1] - tab[u.i]) * u.f, place = T => { const x = Math.min(LT.at(-1) - 1e-6, Math.max(LT[0], Math.log10(T))); let i = 0; while (x >= LT[i + 1]) i++; return { i, f: (x - LT[i]) / (LT[i + 1] - LT[i]) }; };
const exchange = (p, T, boost) => { if (!p) return 0; const t = Math.min(p[5], Math.max(p[4], T)) / 1e4, k = Math.max(0, 1e-9 * p[0] * t ** p[1] * (1 + p[2] * Math.exp(p[3] * t))); return boost ? k * Math.exp(-p[6] / t) : k; };

/** Metals per hydrogen atom for Z in units of the Sun: Asplund et al. 2009, with nitrogen and carbon rising faster (Nicholls et al. 2017). */
export function abundances(z) {
  const o = 4.9e-4 * z, x = Math.log10(o); return { he: 0.09 + 0.01 * z, o, n: o * (10 ** -1.732 + 10 ** (x + 2.19)), c: o * (10 ** -0.8 + 10 ** (x + 2.72)), ne: o * 0.174, s: o * 0.0269 };
}
/** Share of the ionising photons in each energy bin. */
export function starLight(T) { const k = Object.keys(ATOMIC.stars).map(Number), i = Math.max(0, Math.min(k.length - 2, k.findLastIndex(t => t <= T))), f = Math.min(1, Math.max(0, (T - k[i]) / (k[i + 1] - k[i]))); return ATOMIC.stars[k[i]].map((v, j) => v * (1 - f) + ATOMIC.stars[k[i + 1]][j] * f); }
export function powerLaw(a) { const s = MID.map((_, i) => (E[i] ** a - E[i + 1] ** a) / -a), t = s.reduce((x, y) => x + y, 0); return s.map(v => v / t); } // light per unit frequency falls as E^a
export function blackBody(T) { const s = MID.map((e, i) => e * e / Math.expm1(e / (8.61733e-5 * T)) * (E[i + 1] - E[i])), t = s.reduce((x, y) => x + y, 0); return s.map(v => v / t); }

/** Level populations of one ion, then the light of each transition per ion [erg/s]. put(j, i, value) is called for each. */
const M = Array.from({ length: 5 }, () => new Float64Array(6));
export function levels(ion, T, ne, put) {
  const { g, e, a, c } = AT[ion], n = g.length, u = place(T), q0 = 8.629e-6 / Math.sqrt(T) * ne; for (let i = 0; i < n; i++) M[i].fill(0); let k = 0;
  for (let j = 1; j < n; j++) for (let i = 0; i < j; i++, k++) { const q = q0 * at(c[k], u), dn = q / g[j] + a[k], up = q / g[i] * Math.exp(-1.438777 * (e[j] - e[i]) / T); M[i][j] += dn; M[j][j] -= dn; M[j][i] += up; M[i][i] -= up; }
  for (let i = 0; i < n; i++) M[0][i] = 1; M[0][n] = 1; for (let i = 1; i < n; i++) M[i][n] = 0;
  for (let i = 0; i < n; i++) { let p = i; for (let r = i + 1; r < n; r++) if (Math.abs(M[r][i]) > Math.abs(M[p][i])) p = r; if (p !== i) { const t = M[p]; M[p] = M[i]; M[i] = t; } for (let r = 0; r < n; r++) if (r !== i) { const f = M[r][i] / M[i][i]; if (f) for (let s = i; s <= n; s++) M[r][s] -= f * M[i][s]; } }
  let sum = 0; k = 0; for (let j = 1; j < n; j++) { const N = M[j][n] / M[j][j]; for (let i = 0; i < j; i++, k++) { const w = N * a[k] * (e[j] - e[i]) * 1.98645e-16; sum += w; put?.(j, i, w); } } return sum;
}
/** Lines followed through the cloud: key -> ion, upper level, lower level, wavelength in air. */
export const LINES = { o3: ["o_iii", 3, 2, 5006.84], o3b: ["o_iii", 3, 1, 4958.91], o3a: ["o_iii", 4, 3, 4363.21], o2a: ["o_ii", 2, 0, 3726.03], o2b: ["o_ii", 1, 0, 3728.82], o1: ["o_i", 3, 0, 6300.3], o1b: ["o_i", 3, 1, 6363.78], n2: ["n_ii", 3, 2, 6583.45], n2b: ["n_ii", 3, 1, 6548.05], n2a: ["n_ii", 4, 3, 5754.64], s2a: ["s_ii", 2, 0, 6716.44], s2b: ["s_ii", 1, 0, 6730.82], ne3: ["ne_iii", 3, 0, 3868.76], ne3b: ["ne_iii", 3, 1, 3967.47], ne5: ["ne_v", 3, 2, 3425.88], s3: ["s_iii", 3, 2, 9530.6], s3b: ["s_iii", 3, 1, 9068.6], c3: ["c_iii", 2, 0, 1908.73], c4: ["c_iv", 2, 0, 1548.2], c4b: ["c_iv", 1, 0, 1550.77], o3ir: ["o_iii", 1, 0, 883323], o3irb: ["o_iii", 2, 1, 518134],
  c2: ["c_ii", 1, 0, 1576790], n2ir: ["n_ii", 2, 1, 1218000], n2irb: ["n_ii", 1, 0, 2051800], n3ir: ["n_iii", 1, 0, 573394], ne2: ["ne_ii", 1, 0, 128101], ne3ir: ["ne_iii", 1, 0, 155509], ne3irb: ["ne_iii", 2, 1, 360142], ne5ir: ["ne_v", 2, 1, 143217], ne5irb: ["ne_v", 1, 0, 243175], o4: ["o_iv", 1, 0, 258903], o1ir: ["o_i", 1, 0, 631837], s3ir: ["s_iii", 2, 1, 187130], s3irb: ["s_iii", 1, 0, 334810], s4: ["s_iv", 1, 0, 105105], s3a: ["s_iii", 4, 3, 6312.06], ne5b: ["ne_v", 3, 1, 3345.82], s2c: ["s_ii", 4, 0, 4068.6], s2d: ["s_ii", 3, 0, 4076.35] };
const BY = {}; for (const [k, [ion, j, i]] of Object.entries(LINES)) (BY[ion] ||= []).push([k, j, i]);

/** sed: photon shares; U: ionising photons per hydrogen atom at the face; n: hydrogen atoms per cm3; ab: abundances; fixedT holds the gas at one temperature. */
export function cloud({ sed, U, n, ab, fixedT = 0, step = 0.12, max = 260 }) {
  const phi = sed.map(s => s * U * n * LC), names = Object.keys(EL), X = {}, G = {}, H = {}; for (const k of names) { X[k] = new Float64Array(EL[k].length + 1); G[k] = new Float64Array(EL[k].length); }
  let depth = 0, T = fixedT || 9000, h0 = 0.001, ne = n * 1.1; const out = { L: { hb: 0, he2: 0, he1: 0 }, zones: [], cool: { "H and He, recombining": 0, "Free electrons": 0, "H, hit by electrons": 0 }, heat: 0 }; for (const ion in AT) out.cool[ion] = 0; for (const k in LINES) out.L[k] = 0;
  const balance = T => { // ions at temperature T
    const u = place(T), aH = alphaB(T), aHe = 2.73e-13 * (T / 1e4) ** -0.79, aHe2 = 2 * alphaB(T / 4), col = 5.85e-11 * Math.sqrt(T) * Math.exp(-157809 / T) / (1 + Math.sqrt(T / 1e5));
    for (let it = 0; it < 30; it++) {
      const n0 = n * h0, np = n - n0, r1 = G.he[0] / (ne * aHe), r2 = G.he[1] / (ne * aHe2), s = 1 + r1 + r1 * r2; X.he[0] = 1 / s; X.he[1] = r1 / s; X.he[2] = r1 * r2 / s; let e = np + n * ab.he * (X.he[1] + 2 * X.he[2]);
      for (const k of names) if (k !== "he") { const S = EL[k], x = X[k]; let v = 1, t = 1; x[0] = 1; for (let q = 0; q < S.length; q++) { v *= Math.min(1e8, ((S[q].th < 13.59 ? Math.max(G[k][q], 1e-3 * n * U + 1e-9) : G[k][q]) + exchange(S[q].ci, T, true) * np) / (ne * at(S[q].rec, u) + exchange(S[q].cr, T) * n0 + 1e-30)); x[q + 1] = v; t += v; } let z = 0; for (let q = 0; q <= S.length; q++) { x[q] /= t; z += q * x[q]; } e += n * ab[k] * z; }
      const back = ab.he * (0.96 * X.he[1] * aHe + X.he[2] * aHe2), g = Math.min(1, Math.max(1e-7, (aH - back) * ne / (H.G + (aH + col) * ne))), was = h0; h0 = 0.4 * h0 + 0.6 * g; ne = 0.4 * ne + 0.6 * Math.max(e, 1e-4 * n); if (it > 5 && Math.abs(h0 - was) < 2e-4 * h0) break;
    } H.back = ab.he * n * ne * (0.96 * X.he[1] * aHe + X.he[2] * aHe2);
  };
  let bill = 0; // when set, the thickness of the layer whose heating and cooling are noted down
  const net = T => { // heating minus cooling, erg per cm3 and second
    balance(T); const n0 = n * h0, np = n - n0, nHe = n * ab.he, lam = x => { const l = 2 * x / T; return 3.435e-30 * T * l ** 1.97 / (1 + (l / 2.25) ** 0.376) ** 3.72; };
    const heat = n0 * H.h + nHe * (X.he[0] * H.he[0] + X.he[1] * H.he[1]) + H.back * 6.5 * EV; let cool = ne * (np * lam(157807) + nHe * (X.he[1] * lam(285335 / 2) + X.he[2] * 8 * lam(157807 / 1) * 0.25)); cool += 1.42e-27 * 1.3 * Math.sqrt(T) * ne * (np + nHe * (X.he[1] + 4 * X.he[2])) + ne * n0 * (7.5e-19 * Math.exp(-118348 / T) + 1.27e-21 * Math.sqrt(T) * Math.exp(-157809 / T)) / (1 + Math.sqrt(T / 1e5));
    if (bill) { const f = 1.42e-27 * 1.3 * Math.sqrt(T) * ne * (np + nHe * (X.he[1] + 4 * X.he[2])), h = ne * n0 * (7.5e-19 * Math.exp(-118348 / T) + 1.27e-21 * Math.sqrt(T) * Math.exp(-157809 / T)) / (1 + Math.sqrt(T / 1e5)); out.cool["Free electrons"] += f * bill; out.cool["H, hit by electrons"] += h * bill; out.cool["H and He, recombining"] += (cool - f - h) * bill; out.heat += heat * bill; }
    for (const ion in AT) { const [k, r] = ion.split("_"), x = X[k][IONS.indexOf(r)] * ab[k] * n; if (x > 1e-9 * n) { const v = x * levels(ion, T, ne); cool += v; if (bill) out.cool[ion] += v * bill; } } return heat - cool;
  };
  for (let z = 0; z < max; z++) {
    H.G = 0; H.h = 0; H.he = [0, 0]; for (let b = 0; b < NB; b++) { const f = phi[b], s = ATOMIC.h[b] * 1e-18; H.G += f * s; H.h += f * s * (MID[b] - 13.598) * EV; }
    for (const k of names) for (let q = 0; q < G[k].length; q++) { let r = 0, w = 0; const S = EL[k][q]; for (let b = 0; b < NB; b++) { const v = phi[b] * S.x[b] * 1e-18; r += v; if (k === "he") w += v * Math.max(0, MID[b] - S.th) * EV; } G[k][q] = r; if (k === "he") H.he[q] = w; }
    if (fixedT) balance(T); else { let a = Math.max(300, T * 0.7), b = Math.min(6e4, T * 1.35); if (net(a) < 0) a = 300; if (net(b) > 0) b = 6e4; for (let i = 0; i < 24 && b / a > 1.0015; i++) { const m = Math.sqrt(a * b); if (net(m) > 0) a = m; else b = m; } T = Math.sqrt(a * b); balance(T); }
    // a layer thin enough that the light and the ions change little inside it
    const n0 = n * h0; let tot = 0, abso = 0; const kap = MID.map((_, b) => { let k = n0 * ATOMIC.h[b] + n * ab.he * (X.he[0] * EL.he[0].x[b] + X.he[1] * EL.he[1].x[b]); for (const m of names) if (m !== "he") for (let q = 0; q < EL[m].length; q++) k += n * ab[m] * X[m][q] * EL[m][q].x[b]; k *= 1e-18; tot += phi[b]; abso += phi[b] * k; return k; });
    const dx = step * tot / abso; if (!fixedT) { bill = dx; net(T); bill = 0; } const np = n - n0, before = { ...out.L }, add = (k, v) => { out.L[k] += v * dx; }; add("hb", alphaHb(T) * HB * ne * np); add("he2", ne * n * ab.he * X.he[2] * 1.58e-24 * (T / 1e4) ** -1.0); add("he1", ne * n * ab.he * X.he[1] * 1.69e-25 * (T / 1e4) ** -1.065);
    for (const ion in BY) { const [k, r] = ion.split("_"), x = X[k][IONS.indexOf(r)] * ab[k] * n; if (x > 1e-12 * n) levels(ion, T, ne, (j, i, w) => { for (const l of BY[ion]) if (l[1] === j && l[2] === i) add(l[0], w * x); }); }
    const em = k => (out.L[k] - before[k]) / dx; out.zones.push({ x: depth + dx / 2, dx, T, em: { hb: em("hb"), o3: em("o3"), n2: em("n2"), o2: em("o2a") + em("o2b"), s2: em("s2a") + em("s2b"), o1: em("o1") }, h: 1 - h0, ne, X: Object.fromEntries(names.map(k => [k, Array.from(X[k])])) }); depth += dx; for (let b = 0; b < NB; b++) phi[b] *= Math.exp(-kap[b] * dx);
    if (h0 > 0.95 || ne < 0.03 * n) break;
  }
  const w = out.zones.map(z => z.dx * z.ne * z.h), W = w.reduce((a, b) => a + b, 0); out.T = out.zones.reduce((s, z, i) => s + z.T * w[i], 0) / W; out.ne = out.zones.reduce((s, z, i) => s + z.ne * w[i], 0) / W; out.depth = depth; out.hb = out.L.hb; out.ions = Object.fromEntries(names.map(k => [k, X[k].map((_, q) => out.zones.reduce((s, z) => s + z.X[k][q] * z.dx, 0) / depth)])); for (const k in out.L) if (k !== "hb") out.L[k] /= out.L.hb; return out;
}
