// A compact LTE stellar atmosphere: grey temperature structure, one opacity ratio per wavelength,
// Saha-Boltzmann level populations, Voigt metal lines and Stark-broadened hydrogen.
// Written for teaching: line patterns and trends are right, absolute strengths are approximate.
import { ELEMENTS, LINES, HLINES, BANDS } from "./species.js";
import { planck } from "./continuum.js";

const KB = 1.380649e-16, EV = 5040, C = 2.99792458e10;
const JOHN_BF = [152.519, 49.534, -118.858, 92.536, -34.194, 4.982];
const JOHN_FF = [
  [2483.346, 285.827, -2054.291, 2827.776, -1341.537, 208.952], [-3449.889, -1158.382, 8746.523, -11485.632, 5303.609, -812.939],
  [2200.04, 2427.719, -13651.105, 16755.524, -7510.494, 1132.738], [-696.271, -1841.4, 8624.97, -10051.53, 4400.067, -655.02],
  [88.283, 444.517, -1863.864, 2095.288, -901.788, 132.985],
];

const saha = (T, Pe, chi, u0, u1) => Math.pow(10, -0.1761 - Math.log10(Pe) + Math.log10(u1 / u0) + 2.5 * Math.log10(T) - EV * chi / T);
export function ionFractions(el, T, Pe) {
  const E = ELEMENTS[el], n = [1];
  for (let i = 0; i < E.chi.length; i++) n.push(n[i] * saha(T, Pe, E.chi[i], E.U[i], E.U[i + 1]));
  const s = n.reduce((a, b) => a + b, 0);
  return n.map(x => x / s);
}

function contOpacity(lam, T, Pe, fH) { // cm^2 per hydrogen nucleus
  const m = lam * 1e-4, neutral = fH[0];
  let k = 0;
  const stim = 1 - Math.exp(-1.4388e4 / (m * T));
  if (m < 1.6419) {
    const x = 1 / m - 1 / 1.6419;
    let s = 0;
    JOHN_BF.forEach((c, i) => { s += c * Math.pow(x, i / 2); });
    k += 0.75 * Math.pow(T, -2.5) * Math.exp(1.4388e4 / (1.6419 * T)) * stim * 1e-18 * m ** 3 * Math.pow(x, 1.5) * s * Pe * neutral * Math.min(1, (m / 0.2) ** 2);
  }
  const mf = Math.max(m, 0.3645);
  let ff = 0;
  JOHN_FF.forEach(([a, b, c, d, e, f], i) => { ff += Math.pow(EV / T, (i + 3) / 2) * (mf * mf * a + b + c / mf + d / mf ** 2 + e / mf ** 3 + f / mf ** 4); });
  k += Math.max(0, ff) * 1e-29 * Math.pow(m / mf, 2) * Pe * neutral;
  for (let n = 1; n <= 7; n++) {
    const edge = 911.76 * n * n;
    if (lam < edge) k += 7.91e-18 * n * (lam / edge) ** 3 * n * n * Math.pow(10, -EV * 13.598 * (1 - 1 / (n * n)) / T) * neutral * stim;
  }
  const ne = Pe / (KB * T);
  k += 3.7e8 * ne * fH[1] * Math.pow(T, -0.5) * Math.pow(lam * 1e-8 / C, 3) * stim; // free-free
  k += 6.65e-25 * Math.max(fH[1], 1e-4);
  return k;
}

/** Electron and gas pressure at the photosphere, by iterating P = g tau / kappa. */
export function photosphere(Teff, logg, z = 1) {
  const g = Math.pow(10, logg), T = Teff;
  let Pe = 10, Pg = 1e4, fH;
  for (let i = 0; i < 60; i++) {
    fH = ionFractions("H", T, Pe);
    const metals = z * (1.05e-4 * (1 - ionFractions("Fe", T, Pe)[0]) + 4e-6 * (1 - ionFractions("Na", T, Pe)[0]));
    const x = fH[1] + metals + (T > 15000 ? 0.085 * (1 - ionFractions("He", T, Pe)[0]) : 0);
    const kap = (contOpacity(5000, T, Pe, fH) + 1e-30) / (1.4 * 1.6726e-24);
    Pg = Math.min(1e7, 0.66 * g / kap);
    const pe = Pg * x / (1.085 + x);
    Pe = Math.sqrt(Pe * Math.max(pe, 1e-4));
  }
  return { T, Pe, Pg, fH, ne: Pe / (KB * T) };
}

const NT = 18, TAU = Array.from({ length: NT }, (_, i) => Math.pow(10, -4 + 5.3 * i / (NT - 1)));
const E3 = x => (x > 60 ? 0 : Math.exp(-x) / (x + 2 + 0.7 * x / (x + 1)));

/**
 * Flux at each wavelength of `lam` (rising, Angstrom) in erg/s/cm^2/A.
 * opts: { Teff, logg, mh, abund: {el: dex}, off: Set of species, vmic }
 */
export function synthesize(lam, opts) {
  const { Teff, logg, mh = 0, abund = {}, off = new Set(), vmic = 2 } = opts;
  const z = Math.pow(10, mh), P = photosphere(Teff, logg, z), T = Teff * 0.94, n = lam.length;
  const { Pe, Pg, ne } = P, fH = ionFractions("H", T, Pe);
  const kc = new Float64Array(n), kl = new Float64Array(n);
  // the continuum is smooth between edges: compute it on a sparse grid
  const step = Math.max(1, Math.floor(n / 1500));
  let a = contOpacity(lam[0], Teff, Pe, P.fH);
  for (let i = 0; i < n; i += step) {
    const j = Math.min(n - 1, i + step), b = contOpacity(lam[j], Teff, Pe, P.fH);
    const edge = Math.abs(Math.log(b / a)) > 0.12;
    for (let k = i; k < j; k++) kc[k] = edge ? contOpacity(lam[k], Teff, Pe, P.fH) : a + (b - a) * (k - i) / (j - i);
    a = b; kc[j] = b;
  }
  const idx = l => { let lo = 0, hi = n; while (lo < hi) { const m = (lo + hi) >> 1; if (lam[m] < l) lo = m + 1; else hi = m; } return lo; };
  const frac = {};
  for (const ln of LINES) {
    if (off.has(ln.el) || ln.lam < lam[0] - 30 || ln.lam > lam[n - 1] + 30) continue;
    const E = ELEMENTS[ln.el], fr = frac[ln.el] || (frac[ln.el] = ionFractions(ln.el, T, Pe));
    const ab = Math.pow(10, E.a - 12 + (ln.el === "He" ? 0 : mh) + (abund[ln.el] || 0));
    const low = ab * fr[ln.ion] / E.U[ln.ion] * Math.pow(10, ln.gf - EV * ln.e / T);
    const dl = ln.lam / 3e5 * Math.hypot(vmic, 9.1 / Math.sqrt(30) * Math.sqrt(T / 5000));
    const tot = 8.853e-13 * low * (ln.lam * 1e-8) ** 2 * 1e8 * (1 - Math.exp(-1.4388e8 / (ln.lam * T))); // cm^2 A
    const i0 = idx(ln.lam), kref = kc[Math.min(n - 1, i0)];
    const peak = tot / (1.7725 * dl);
    if (peak < 0.003 * kref) continue;
    const gam = 2e8 + 1.6e8 * Pg / 1e5 * (ln.el === "He" ? 4 : 1) + (ln.el === "He" ? ne * 3e-6 : 0);
    const av = gam * (ln.lam * 1e-8) ** 2 / C * 1e8 / (4 * Math.PI) / dl;
    const reach = Math.min(60, Math.max(4 * dl, dl * Math.sqrt(peak * av / (1.77 * 0.003 * kref))));
    for (let i = idx(ln.lam - reach); i < n && lam[i] < ln.lam + reach; i++) {
      const u = (lam[i] - ln.lam) / dl, u2 = u * u, ex = u2 < 40 ? Math.exp(-u2) : 0;
      kl[i] += peak * (ex + av / 1.7725 * (1 - ex) / (u2 + 0.3));
    }
  }
  if (!off.has("H")) {
    const F0 = 1.25e-9 * Math.pow(ne, 2 / 3);
    const nmax = Math.min(20, Math.pow(10, (23.26 - Math.log10(ne)) / 7.5)); // Inglis-Teller: higher lines merge
    for (const h of HLINES) {
      if (h.u > nmax + 1) continue;
      const pop = fH[0] * h.n * h.n * Math.pow(10, -EV * 13.598 * (1 - 1 / (h.n * h.n)) / T);
      const tot = 8.853e-13 * h.f * pop * (h.lam * 1e-8) ** 2 * 1e8 * (1 - Math.exp(-1.4388e8 / (h.lam * T)));
      const al = (h.u === h.n + 1 ? 0.02 : 0.0042 * h.u * h.u) * F0 * (h.lam / 4861) ** 2;
      const dd = h.lam / 3e5 * 12.9 * Math.sqrt(T / 1e4), w = Math.hypot(al, dd), norm = tot / (2.6426 * w);
      const reach = Math.min(h.n === 1 ? 1500 : 200, w * Math.pow(norm / (0.002 * kc[Math.min(n - 1, idx(h.lam))] + 1e-40), 0.4));
      for (let i = idx(h.lam - reach); i < n && lam[i] < h.lam + reach; i++) kl[i] += norm / (1 + Math.pow(Math.abs(lam[i] - h.lam) / w, 2.5));
    }
  }
  for (const [name, b] of Object.entries(BANDS)) {
    if (off.has(name)) continue;
    const s = 5.5 * Math.pow(z, name === "TiO" ? 0.8 : 0.9) * Math.pow(10, abund[name] || 0) / (1 + Math.exp((Teff - b.T0) / b.w)) * (name === "CN" ? 1 + 0.35 * (4.5 - logg) : 1);
    if (s < 0.01) continue;
    for (const [l0, w, tail] of b.heads) {
      const len = Math.abs(tail), sg = Math.sign(tail);
      for (let i = idx(tail > 0 ? l0 - 3 : l0 - 3 * len); i < n; i++) {
        const d = (lam[i] - l0) * sg;
        if (sg > 0 && d > 3 * len) break;
        if (sg < 0 && lam[i] > l0 + 3) break;
        if (d < 0) { kl[i] += s * w * kc[i] * Math.exp(-d * d); continue; }
        const rot = 0.72 + 0.28 * Math.cos(2 * Math.PI * Math.sqrt(d) * 2.3); // unresolved rotational structure
        kl[i] += s * w * kc[i] * Math.exp(-d / len) * rot;
      }
    }
  }
  // reference opacity: harmonic mean of the continuum, weighted by the Planck slope
  let num = 0, den = 0;
  for (let i = 0; i < 90; i++) {
    const l = 1.4388e8 / Teff / (0.8 + 12 * i / 89), x = 1.4388e8 / (l * Teff), wt = x ** 4 * Math.exp(-x) / (1 - Math.exp(-x)) ** 2;
    num += wt; den += wt / contOpacity(l, Teff, Pe, P.fH);
  }
  const kR = num / den, flux = new Float64Array(n), cont = new Float64Array(n);
  const Ts = TAU.map((_, j) => Teff * Math.pow(0.75 * (Math.sqrt((j ? TAU[j - 1] : 0) * TAU[j]) + 0.667), 0.25));
  const Tdeep = Teff * Math.pow(0.75 * (1.6 * TAU[NT - 1] + 0.667), 0.25);
  const Bt = Ts.concat(Tdeep).map(t => { const o = new Float64Array(n); for (let i = 0; i < n; i += 1) o[i] = i % 8 ? 0 : planck(lam[i], t); for (let i = 0; i < n; i++) if (i % 8) { const p = i - i % 8, q = Math.min(p + 8, n - 1); if (q % 8) o[i] = planck(lam[i], t); else o[i] = o[p] + (o[q] - o[p]) * (i - p) / 8; } return o; });
  const solve = (i, r) => { let s = 0, e0 = 0.5; for (let j = 0; j < NT; j++) { const e1 = E3(r * TAU[j]); s += Bt[j][i] * (e0 - e1); e0 = e1; } return 2 * Math.PI * (s + Bt[NT][i] * e0); };
  for (let i = 0; i < n; i++) {
    flux[i] = solve(i, (kc[i] + kl[i]) / kR);
    cont[i] = i % 8 ? 0 : solve(i, kc[i] / kR);
  }
  for (let i = 0; i < n; i++) if (i % 8) { const p = i - i % 8, q = p + 8; cont[i] = q < n ? cont[p] + (cont[q] - cont[p]) * (i - p) / 8 : solve(i, kc[i] / kR); }
  return { flux, cont, phot: P };
}

/** Convolve a log-spaced spectrum (pixel size dv km/s) with a Gaussian and, optionally, stellar rotation. */
export function broaden(f, dv, sigma, vsini = 0) {
  const kern = [];
  const half = Math.ceil((4 * sigma + vsini) / dv);
  if (half < 1) return Float64Array.from(f);
  const G = Array.from({ length: 2 * half + 1 }, (_, i) => Math.exp(-0.5 * (((i - half) * dv) / Math.max(sigma, dv * 0.3)) ** 2));
  const rot = vsini > dv * 0.7 ? Array.from({ length: 2 * half + 1 }, (_, i) => { const x = (i - half) * dv / vsini; return Math.abs(x) < 1 ? 2 * 0.4 * Math.sqrt(1 - x * x) + 0.5 * Math.PI * 0.6 * (1 - x * x) : 0; }) : null;
  for (let i = 0; i <= 2 * half; i++) {
    if (!rot) { kern.push(G[i]); continue; }
    let s = 0;
    for (let j = 0; j <= 2 * half; j++) { const k = i - j + half; if (k >= 0 && k <= 2 * half) s += rot[j] * G[k]; }
    kern.push(s);
  }
  const t = kern.reduce((a, b) => a + b, 0), n = f.length, out = new Float64Array(n);
  for (let i = 0; i < n; i++) { let s = 0; for (let k = -half; k <= half; k++) s += f[Math.min(n - 1, Math.max(0, i + k))] * kern[k + half]; out[i] = s / t; }
  return out;
}
