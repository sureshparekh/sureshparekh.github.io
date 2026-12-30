// A galaxy spectrum as a sum of parts: stars of every age, gas and its own continuum, an active nucleus, and cool gas in front.
// The same model makes the example spectra and is what the fit adjusts. Fluxes are relative: 1 is roughly the continuum at 5500 A.
import { kMW } from "./dust.js";
import { nebularContinuum, HA_HB, o3Ratio, s2Ratio, neFromS2, hbPerPhoton } from "./nebular.js";

export const C = 299792.458, SIG_INST = 60; // instrument, km/s: a resolving power of about 2100
export const L0 = 3560, L1 = 7120;
export const NA = [[5889.95, 2], [5895.92, 1]]; // Na I doublet and its relative strengths

/** Fixed pairs: Storey & Zeippen (2000) for [O III] and [N II]; Froese Fischer et al. (2006) for the others. */
export const O3_PAIR = 0.3351;
/** Emission lines: id, wavelength in air, label, and fixed companions [wavelength, share of the main line]. */
export const LINES = [
  ["o2a", 3726.03, "[O II]"], ["o2b", 3728.82, "[O II]"], ["ne3", 3868.76, "[Ne III]", [[3967.47, 0.30189]]], ["hd", 4101.74, "Hδ"], ["hg", 4340.47, "Hγ"],
  ["o3a", 4363.21, "[O III]"], ["he2", 4685.71, "He II"], ["hb", 4861.33, "Hβ"], ["o3", 5006.84, "[O III]", [[4958.91, O3_PAIR]]], ["he1", 5875.62, "He I"],
  ["o1", 6300.3, "[O I]", [[6363.78, 0.31938]]], ["ha", 6562.8, "Hα"], ["n2", 6583.45, "[N II]", [[6548.05, 0.32739]]], ["s2a", 6716.44, "[S II]"], ["s2b", 6730.82, "[S II]"],
];
export const BROAD = ["hd", "hg", "hb", "ha"];
const LINE = Object.fromEntries(LINES.map(l => [l[0], l]));

export const AGE_BINS = [["Young", 8, "under 0.1 Gyr"], ["Middle-aged", 9.7, "0.1 to 5 Gyr"], ["Old", 99, "over 5 Gyr"]];
export const binOf = logAge => AGE_BINS.findIndex(b => logAge < b[1]);

/** Everything that does not change during a fit: wavelengths, templates scaled to 1 at 5500 A, dust curve. */
export function makeGrid(sp) {
  const i0 = sp.lam.findIndex(l => l >= L0), i1 = sp.lam.findIndex(l => l > L1), n = i1 - i0, lam = sp.lam.slice(i0, i1), PADDING = 60;
  const T = [], per = [];
  for (let z = 0; z < sp.mh.length; z++) for (let a = 0; a < sp.logAge.length; a++) {
    const r = sp.row(a, z); let s = 0, c = 0;
    for (let i = 0; i < r.length; i++) if (sp.lam[i] > 5450 && sp.lam[i] < 5550) { s += r[i]; c++; }
    const v5 = s / c, t = new Float64Array(n + 2 * PADDING);
    for (let i = 0; i < t.length; i++) t[i] = r[i0 - PADDING + i] / v5;
    T.push({ a, z, logAge: sp.logAge[a], mh: sp.mh[z], bin: binOf(sp.logAge[a]), t }); per.push({ v5 });
  }
  return { n, lam, dv: sp.dv, T, per, pad: PADDING, k: Float64Array.from(lam, l => kMW(l)), nAge: sp.logAge.length, ages: sp.logAge, mh: sp.mh, neb: new Map() };
}
export const tIndex = (g, logAge, mh) => { const near = (a, v) => a.reduce((b, x, i) => (Math.abs(x - v) < Math.abs(a[b] - v) ? i : b), 0); return near(g.mh, mh) * g.nAge + near(g.ages, logAge); };

/** Shift a template by v and broaden it by sig (km/s), with the instrument added. */
export function broaden(g, t, v, sig, out = new Float64Array(g.n)) {
  const s = Math.hypot(sig, SIG_INST) / g.dv, c = v / g.dv, h = Math.min(g.pad - 2, Math.ceil(4 * s + Math.abs(c))), K = new Float64Array(2 * h + 1); let sum = 0;
  for (let i = -h; i <= h; i++) sum += K[i + h] = Math.exp(-0.5 * ((i - c) / s) ** 2);
  for (let i = 0; i < g.n; i++) { let q = 0; for (let j = -h; j <= h; j++) q += K[j + h] * t[i + g.pad - j]; out[i] = q / sum; }
  return out;
}

/** Add a line of flux F (flux units times Angstrom) to out. Returns the range touched. */
export function addLine(g, out, l0, F, v, sig) {
  const s = Math.hypot(sig, SIG_INST) / C, lc = l0 * Math.exp(v / C), sl = lc * s, h = F / (sl * 2.5066283), step = g.dv / C;
  const at = l => Math.log(l / g.lam[0]) / step, a = Math.max(0, Math.floor(at(lc) - 5 * s / step)), b = Math.min(g.n, Math.ceil(at(lc) + 5 * s / step));
  for (let i = a; i < b; i++) out[i] += h * Math.exp(-0.5 * ((g.lam[i] - lc) / sl) ** 2);
  return [a, b];
}
export function addSpecies(g, out, id, F, v, sig) {
  const [, l, , more] = LINE[id]; let [a, b] = addLine(g, out, l, F, v, sig);
  for (const [l2, r] of more || []) { const [c, d] = addLine(g, out, l2, F * r, v, sig); a = Math.min(a, c); b = Math.max(b, d); }
  return [a, b];
}

/** Light let through by cool sodium gas covering a share cf of the continuum (Rupke et al. 2005). */
export function sodium(g, { cf, tau, v, b }) {
  const T = new Float64Array(g.n).fill(1); if (!(cf > 0)) return T;
  for (let i = 0; i < g.n; i++) {
    if (g.lam[i] < 5820 || g.lam[i] > 5965) continue;
    let t = 0; for (const [l, r] of NA) t += tau * r / 2 * Math.exp(-(((g.lam[i] / (l * Math.exp(v / C)) - 1) * C / Math.hypot(b, SIG_INST * Math.SQRT2)) ** 2));
    T[i] = 1 - cf + cf * Math.exp(-t);
  }
  return T;
}

/** Nebular continuum behind the given dust, per unit of observed Hbeta flux. */
export function nebula(g, te, av) {
  const key = `${Math.round(te / 250)}|${Math.round(av * 50)}`; let N = g.neb.get(key);
  if (!N) { const kb = kMW(4861.33); N = Float64Array.from(g.lam, (l, i) => nebularContinuum(l, te, 100) * Math.pow(10, -0.4 * av * (g.k[i] - kb))); g.neb.set(key, N); }
  return N;
}
export const powerLaw = (g, slope) => Float64Array.from(g.lam, l => Math.pow(l / 5500, slope));

export const emptyModel = g => ({
  w: new Float64Array(g.T.length), av: 0, v: 0, sig: 100,
  narrow: { v: 0, sig: 80, F: {} }, out: { v: -300, sig: 350, F: {} }, broad: { v: 0, sig: 1700, F: {} },
  agn: { f: 0, slope: -1.5 }, na: { cf: 0, tau: 2, v: 0, b: 80 }, gasAv: 0, te: 1e4, nebOn: true,
});
export const copyModel = P => ({ ...P, w: P.w.slice(), narrow: { ...P.narrow, F: { ...P.narrow.F } }, out: { ...P.out, F: { ...P.out.F } }, broad: { ...P.broad, F: { ...P.broad.F } }, agn: { ...P.agn }, na: { ...P.na } });

/** All the parts of the spectrum. Sodium absorption is applied to every continuum, and also returned as what it takes away. */
export function render(g, P) {
  const n = g.n, zero = () => new Float64Array(n), bins = AGE_BINS.map(zero), na = sodium(g, P.na), dust = g.k.map(k => Math.pow(10, -0.4 * P.av * k)), taken = zero();
  AGE_BINS.forEach((_, b) => {
    const sum = new Float64Array(n + 2 * g.pad); let any = false;
    g.T.forEach((t, j) => { if (t.bin === b && P.w[j] > 0) { any = true; const w = P.w[j]; for (let i = 0; i < sum.length; i++) sum[i] += w * t.t[i]; } });
    if (any) { broaden(g, sum, P.v, P.sig, bins[b]); for (let i = 0; i < n; i++) bins[b][i] *= dust[i]; }
  });
  const hb = P.nebOn ? (P.narrow.F.hb || 0) + (P.out.F.hb || 0) : 0, N = nebula(g, P.te, P.gasAv), neb = N.map(x => x * hb), agn = powerLaw(g, P.agn.slope).map(x => x * P.agn.f);
  const lines = {}; for (const k of ["narrow", "out", "broad"]) { lines[k] = zero(); for (const id in P[k].F) if (P[k].F[id] > 0) addSpecies(g, lines[k], id, P[k].F[id], P[k].v, P[k].sig); }
  const total = zero(), cont = zero();
  for (let i = 0; i < n; i++) {
    for (const c of [...bins, neb, agn]) { cont[i] += c[i]; taken[i] += c[i] * (1 - na[i]); c[i] *= na[i]; }
    cont[i] -= taken[i]; total[i] = cont[i] + lines.narrow[i] + lines.out[i] + lines.broad[i];
  }
  return { bins, neb, agn, ...lines, sodium: taken, cont, total };
}

/** Line fluxes, as observed, of gas with a given Hbeta, metallic line ratios, temperature and density behind dust av. */
export function gasLinesOf({ hb, o3hb, n2ha, s2ha = -0.4, o1ha = -1.4, o2hb = 0.45, ne3o3 = 0.09, he2hb = 0, te = 1e4, ne = 100, av = 0 }) {
  const ha = hb * HA_HB(te), o3 = hb * 10 ** o3hb, s2 = ha * 10 ** s2ha, R = s2Ratio(ne), o2 = hb * 10 ** o2hb, r2 = 1.47 / (1 + ne / 700) + 0.35 * (ne / 700) / (1 + ne / 700);
  const F = { hb, ha, hg: 0.468 * hb, hd: 0.259 * hb, o3, o3a: o3 * (1 + O3_PAIR) / o3Ratio(te, ne), ne3: o3 * ne3o3, he1: 0.12 * hb, he2: hb * he2hb, n2: ha * 10 ** n2ha, o1: ha * 10 ** o1ha, s2a: s2 * R / (1 + R), s2b: s2 / (1 + R), o2b: o2 * r2 / (1 + r2), o2a: o2 / (1 + r2) };
  for (const id in F) F[id] *= Math.pow(10, -0.4 * av * kMW(LINE[id][1]));
  return F;
}
/** The inverse of gasLinesOf: Hbeta before dust and the line ratios of observed fluxes F. */
export function gasParams(F, av, te) {
  const e = id => (F[id] || 0) * Math.pow(10, 0.4 * av * kMW(LINE[id][1])), lg = (a, b, d) => (a > 0 && b > 0 ? Math.log10(a / b) : d), hb = e("hb"), ha = hb * HA_HB(te), s2 = e("s2a") + e("s2b"), R = e("s2b") > 0 ? e("s2a") / e("s2b") : 1.3;
  return { hb, o3hb: lg(e("o3"), hb, -2), n2ha: lg(e("n2"), ha, -2), s2ha: lg(s2, ha, -2), o1ha: lg(e("o1"), ha, -3), o2hb: lg(e("o2a") + e("o2b"), hb, -2), ne3o3: e("o3") > 0 ? e("ne3") / e("o3") : 0, he2hb: hb > 0 ? e("he2") / hb : 0, te, av, ne: neFromS2(R), R };
}
/** Ionising photons per second and solar mass formed: flat for 3 Myr, then falling steeply, as in Starburst99 (Leitherer et al. 1999). */
export const logIonising = logAge => 46.6 - 4.2 * Math.max(0, logAge - Math.log10(3e6));
/** Hbeta (before dust) that the young stars in w can power, if no ionising light escapes. */
export const hbFromStars = (g, w) => g.T.reduce((s, t, j) => s + (w[j] > 0 ? w[j] / (g.per[j].v5) * 10 ** logIonising(t.logAge) * hbPerPhoton(1e4) : 0), 0);
