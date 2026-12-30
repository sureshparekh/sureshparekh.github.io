// Kept for src/physics/light.js. It also rewrites public/data/spectra.*, which now come from build_library.py: do not run it without a copy of those.
// Builds public/data/spectra.{bin,json}: spectra of simple stellar populations, made with the site's own
// atmosphere model (src/physics/atmosphere.js) and the analytic stellar evolution below.
// node scripts/spectra/build_spectra.mjs
import { writeFileSync } from "node:fs";
import { synthesize } from "../../src/physics/atmosphere.js";

const DV = 50, L0 = 1200, L1 = 9800, N = Math.floor(Math.log(L1 / L0) / (DV / 299792.458)) + 1;
const SUB = 8, FINE = new Float64Array(N * SUB);
for (let i = 0; i < FINE.length; i++) FINE[i] = L0 * Math.exp((i - (SUB - 1) / 2) * DV / SUB / 299792.458);
const LAM = Float64Array.from({ length: N }, (_, i) => L0 * Math.exp(i * DV / 299792.458));
const LOGAGE = [6, 6.3, 6.5, 6.7, 6.85, 7, 7.3, 7.6, 7.9, 8.2, 8.5, 8.75, 9, 9.25, 9.5, 9.75, 10, 10.12];
const MH = [-1.6, -0.7, 0, 0.3];
const LSUN = 3.828e33, SB = 5.670374e-5;

// --- stars -------------------------------------------------------------
const lzams = m => (m < 0.43 ? 0.23 * m ** 2.3 : m < 2 ? m ** 4 : m < 20 ? 1.4 * m ** 3.5 : 1.4 * 20 ** 0.9 * m ** 2.6);
const rzams = m => (m < 1 ? m ** 0.85 : m < 20 ? m ** 0.6 : 20 ** 0.05 * m ** 0.55);
const logTz = (m, z) => Math.log10(5772 * (lzams(m) / rzams(m) ** 2) ** 0.25) - 0.045 * z * (m < 8 ? 1 : 0.4);
const tms = (m, z) => Math.max(2.6e6, 1.0e10 * m / lzams(m) * (m > 10 ? 1.35 : 1) * (1 + 0.12 * z) + 1.5e6 );
const imf = m => (m < 0.5 ? 2 * m ** -1.3 : m ** -2.3); // Kroupa
function turnoff(t, z) { let a = 0.6, b = 120; if (tms(b, z) > t) return 120; for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (tms(m, z) > t) a = m; else b = m; } return a; }
function population(logAge, z) { // -> [{logT, logg, L, n}] per solar mass formed
  const t = 10 ** logAge, out = [], mto = turnoff(t, z);
  let norm = 0; for (let i = 0; i < 4000; i++) { const m = 0.1 * 1200 ** ((i + 0.5) / 4000); norm += imf(m) * m * m * Math.log(1200) / 4000; }
  const push = (logT, L, m, n) => out.push({ logT, logg: 4.438 + Math.log10(m) + 4 * (logT - 3.7613) - Math.log10(L), L, n: n / norm });
  const K = 160;
  for (let i = 0; i < K; i++) {
    const m = 0.1 * (mto / 0.1) ** ((i + 0.5) / K), dn = imf(m) * m * Math.log(mto / 0.1) / K, f = Math.min(1, t / tms(m, z));
    push(logTz(m, z) + (m > 1.1 ? 0.03 * f - 0.17 * f ** 4 : 0.02 * f - 0.03 * f ** 6), lzams(m) * (m < 0.7 ? 1 : 1 + 0.4 * f + 1.0 * f ** 4), m, dn);
  }
  if (mto >= 120) return out;
  // stars leaving the main sequence per year, times the length of each later phase
  const dm = 1e-3 * mto, rate = imf(mto) * dm / Math.abs(tms(mto - dm / 2, z) - tms(mto + dm / 2, z)), LT = lzams(mto) * 2.4;
  const giantT = L => 3.735 - 0.022 * Math.log10(L) - 0.0135 * Math.log10(L) ** 2 - 0.055 * z - (z > 0 ? 0.02 * z : 0) + 0.035 * Math.log10(Math.max(mto, 0.8));
  if (mto < 2.2) {
    const T0 = logTz(mto, z) - 0.05;
    for (let i = 0; i < 10; i++) push(T0 + (giantT(LT * 1.5) - T0) * (i + 0.5) / 10, LT * (1 + 0.05 * i), mto, rate * 1.1e9 * mto ** -3 / 10);
    for (let i = 0; i < 24; i++) { const L = LT * 1.5 * (2300 / (LT * 1.5)) ** ((i + 0.5) / 24); push(giantT(L), L, mto, rate * 7.5e8 * (L / 10) ** -0.92 * Math.log(2300 / (LT * 1.5)) / 24); }
    for (let i = 0; i < 6; i++) push(z < -1 ? 3.78 + 0.05 * i : 3.69 - 0.03 * z + 0.004 * i, 52, 0.8, rate * 1.0e8 / 6);
    for (let i = 0; i < 8; i++) { const L = 80 * 40 ** (i / 7); push(giantT(L) - 0.005, L, 0.8, rate * 1.6e7 * (L / 100) ** -0.6 / 2.5); }
  } else if (mto < 9) {
    const tHe = 0.17 * tms(mto, z), LH = LT * 0.9 + 40;
    for (let i = 0; i < 6; i++) push(3.70 - 0.02 * z - 0.03 * Math.log10(LH / 100) + (mto > 4 && i > 3 ? 0.12 * (i - 3) : 0), LH, mto, rate * tHe / 6);
    for (let i = 0; i < 6; i++) { const L = Math.max(600, LH) * 8 ** (i / 5); push(giantT(L) - 0.01, L, mto, rate * 2.2e6 / 6); }
  } else {
    const tHe = 0.1 * tms(mto, z);
    for (let i = 0; i < 6; i++) push(i < 3 && mto < 25 ? 3.60 - 0.02 * z + 0.01 * i : (mto > 25 ? 4.35 + 0.05 * i : 3.95 + 0.12 * (i - 3)), LT * 1.1, mto * 0.9, rate * tHe / 6);
    if (mto > 25) push(4.75, LT, mto * 0.5, rate * 0.4 * tHe);
  }
  return out;
}

// --- spectra -----------------------------------------------------------
const cache = new Map();
function star(logT, logg, z) {
  const lt = Math.round(Math.min(4.72, Math.max(3.46, logT)) / 0.02) * 0.02, g = Math.round(Math.min(5, Math.max(-0.5, logg)) * 2) / 2;
  const key = `${lt.toFixed(2)}|${g}|${z}`;
  if (cache.has(key)) return cache.get(key);
  const Teff = 10 ** lt, { flux } = synthesize(FINE, { Teff, logg: Math.max(g, lt > 4.3 ? 3.5 : lt > 4 ? 2 : -0.5), mh: z });
  const o = new Float64Array(N); // per unit luminosity: L_lambda / L
  for (let i = 0; i < N; i++) { let s = 0; for (let k = 0; k < SUB; k++) s += flux[i * SUB + k]; o[i] = s / SUB / (SB * Teff ** 4); }
  // ionising photons per erg: Planck below 912 A, thinned by the Lyman edge in cooler stars
  let q = 0, e = 0;
  for (let l = 60; l < 912; l += 2) { const b = 1.191e27 / l ** 5 / Math.expm1(1.4388e8 / (l * Teff)); q += b * l / 1.98645e-8 * 2; }
  e = SB * Teff ** 4 / Math.PI;
  const r = { o, q: q / e * Math.min(1, (Teff / 41000) ** 5) };
  cache.set(key, r); return r;
}
const blob = [], meta = { version: 2, logAge: LOGAGE, mh: MH, n: N, dv: DV, l0: L0, rows: [], logQ: [], light: { logAge: LOGAGE, rgb: [], v: [], nir: [], uv: [] },
  source: "Synthetic stellar populations by Suresh Parekh's site: LTE model atmospheres, analytic evolution, Kroupa IMF" };
const mean = (f, a, b) => { let s = 0, n = 0; for (let i = 0; i < N; i++) if (LAM[i] >= a && LAM[i] <= b) { s += f[i]; n++; } return s / n; };
const NIR = [21900, 16500, 12500]; // K, H, J: stars are close to black bodies there
const planckL = (l, T) => Math.PI * 1.191e27 / l ** 5 / Math.expm1(1.4388e8 / (l * T)) / (SB * T ** 4) * 1e0;
const t0 = Date.now();
for (const z of MH) for (const la of LOGAGE) {
  const f = new Float64Array(N), ir = [0, 0, 0]; let Q = 0;
  for (const s of population(la, z)) { const { o, q } = star(s.logT, s.logg, z), w = s.n * s.L * LSUN; Q += w * q; NIR.forEach((l, k) => { ir[k] += w * planckL(l, 10 ** s.logT); }); for (let i = 0; i < N; i++) f[i] += w * o[i]; }
  let lo = Infinity, hi = -Infinity; const lg = f.map(v => { const x = Math.log10(Math.max(v, 1e20)); if (x < lo) lo = x; if (x > hi) hi = x; return x; });
  const u = new Uint16Array(N); for (let i = 0; i < N; i++) u[i] = Math.round((lg[i] - lo) / (hi - lo) * 65535);
  blob.push(Buffer.from(u.buffer)); meta.rows.push([+lo.toFixed(6), +hi.toFixed(6)]); meta.logQ.push(+Math.log10(Math.max(Q, 1e30)).toFixed(3));
  if (z === 0) {
    const v = mean(f, 5050, 5950), b = mean(f, 3950, 4900);
    meta.light.rgb.push([[5900, 6900], [5000, 5900], [4000, 5000]].map(r => +(mean(f, ...r) / 1e32).toPrecision(5))); meta.light.nir.push(ir.map(x => +(x / 1e32).toPrecision(5))); meta.light.uv.push([[2600, 3000], [1900, 2300], [1400, 1700]].map(r => +(mean(f, ...r) / 1e32).toPrecision(5))); meta.light.v.push(+(mean(f, 5400, 5600) / 1e32).toPrecision(5));
    const fnu = (a, c) => mean(f, a, c);
    console.log(la.toFixed(2), "M/L_V", (4.83 && 1 / (v / 1e32 * 1e32 / 4.63e29)).toFixed(3), "B-V", (-2.5 * Math.log10(b / v) + 0.60).toFixed(2), "D4000", (mean(f, 4000, 4100) * 1.05 / mean(f, 3850, 3950)).toFixed(2), "logQ", meta.logQ.at(-1));
  }
}
writeFileSync(new URL("../../public/data/spectra.bin", import.meta.url), Buffer.concat(blob));
writeFileSync(new URL("../../public/data/spectra.json", import.meta.url), JSON.stringify(meta));
console.log(cache.size, "atmospheres,", (Buffer.concat(blob).length / 1e6).toFixed(2), "MB,", (Date.now() - t0) / 1000, "s");
writeFileSync(new URL("../../src/physics/light.js", import.meta.url), `// Written by scripts/spectra/build_spectra.mjs: light per solar mass formed, by age, solar metallicity [1e32 erg/s/A].
export const LIGHT = ${JSON.stringify(meta.light)};

const at = (tab, a) => { const L = LIGHT.logAge; if (a <= L[0]) return tab[0]; for (let i = 1; i < L.length; i++) if (a <= L[i]) return tab[i - 1] * Math.pow(tab[i] / tab[i - 1], (a - L[i - 1]) / (L[i] - L[i - 1])); return tab.at(-1); };
export const lightV = logAge => at(LIGHT.v, logAge);
`);
