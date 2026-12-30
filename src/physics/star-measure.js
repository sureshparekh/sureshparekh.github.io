// What is read off a star's spectrum: colour, the strength of its lines, and what spin and a coarser spectrograph do to it.
const C = 299792.458, SB = 5.670374e-5;
// Bessell (1990) B and V bands, every 100 Angstrom from 3600 and 4700, for counted photons
const B = [0, 0.03, 0.134, 0.567, 0.92, 0.978, 1, 0.978, 0.935, 0.853, 0.74, 0.64, 0.536, 0.424, 0.325, 0.235, 0.15, 0.095, 0.043, 0.009, 0], V = [0, 0.03, 0.163, 0.458, 0.78, 0.967, 1, 0.973, 0.898, 0.792, 0.684, 0.574, 0.461, 0.359, 0.27, 0.197, 0.135, 0.081, 0.045, 0.025, 0.017, 0.013, 0.009, 0], SUN = 0.653; // B-V of the Sun, Ramirez et al. 2012
const through = (S, f, band, l0) => { let s = 0; for (let i = 0; i < S.n; i++) { const q = (S.lam[i] - l0) / 100, k = Math.floor(q); if (k < 0 || k >= band.length - 1) continue; s += f[i] * S.lam[i] ** 2 * (band[k] + (band[k + 1] - band[k]) * (q - k)); } return s; };
export const ratioBV = (S, f) => -2.5 * Math.log10(through(S, f, B, 3600) / through(S, f, V, 4700));
/** B-V, with the Sun's own spectrum setting the zero point. */
export const colourBV = (S, f, sun) => ratioBV(S, f) - ratioBV(S, sun) + SUN;
/** Light of a glowing body per Angstrom, for a total of 1. */
export const glow = (l, T) => { const x = 1.438777e8 / (l * T); return Math.PI * 1.191043e-5 * 1e32 / l ** 5 / (Math.exp(x) - 1) / (SB * T ** 4); };
const level = (S, f, a, b) => { const v = []; for (let i = Math.ceil(S.index(a)); i <= S.index(b); i++) v.push(f[i]); return v.reduce((x, y) => x + y, 0) / v.length; };
export const BANDS = { Ha: [6522, 6604, 6480, 6510, 6620, 6650], Hb: [4821, 4901, 4790, 4815, 4910, 4935], Mgb: [5160.1, 5192.6, 5117.7, 5142.7, 5191.4, 5206.4], Na: [5880, 5906, 5862, 5876, 5910, 5924] };
/** Equivalent width [Angstrom] between straight sides. */
export function width(S, f, k) { const [a, b, l0, l1, r0, r1] = BANDS[k], L = level(S, f, l0, l1), R = level(S, f, r0, r1), ml = (l0 + l1) / 2, mr = (r0 + r1) / 2; let w = 0; for (let i = Math.ceil(S.index(a)); i <= S.index(b); i++) { const l = S.lam[i]; w += (1 - f[i] / (L + (R - L) * (l - ml) / (mr - ml))) * l * 100 / C; } return w; }
export const jump = (S, f) => level(S, f, 4000, 4080) / level(S, f, 3600, 3680);
/** The spectrum of a star spinning at v sin i [km/s], seen at resolving power R. The library itself has R of about 2,500. */
export function blur(S, f, v, R) {
  const dv = 100, sg = Math.sqrt(Math.max(0, (C / R / 2.3548) ** 2 - (C / 2500 / 2.3548) ** 2)), h = Math.ceil((v + 3.5 * sg) / dv) + 1; if (sg < 15 && v < 15) return f;
  const K = new Float64Array(2 * h + 1), M = 41, e = 0.6; for (let m = 0; m < M; m++) { const u = v < 1 ? 0 : -1 + 2 * (m + 0.5) / M, r = 1 - u * u, w = v < 1 ? 1 : 2 * (1 - e) * Math.sqrt(r) + Math.PI / 2 * e * r; if (sg < 15) { const q = u * v / dv + h, k = Math.floor(q); K[k] += w * (1 - q + k); K[k + 1] += w * (q - k); } else for (let j = -h; j <= h; j++) K[j + h] += w * Math.exp(-0.5 * ((j * dv - u * v) / sg) ** 2); }
  let t = 0; for (const k of K) t += k; const o = new Float64Array(S.n); for (let i = 0; i < S.n; i++) { let a = 0; for (let j = -h; j <= h; j++) a += K[j + h] * f[Math.min(S.n - 1, Math.max(0, i - j))]; o[i] = a / t; } return o;
}
/** Divides out the broad shape: the highest light within 1.5 percent of each wavelength, smoothed. */
export function flat(S, f) { const r = 45, n = S.n, up = new Float64Array(n), sm = new Float64Array(n); for (let i = 0; i < n; i++) { let m = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) m = Math.max(m, f[j]); up[i] = m; } for (let i = 0; i < n; i++) { let a = 0, k = 0; for (let j = Math.max(0, i - r); j <= Math.min(n - 1, i + r); j++) { a += up[j]; k++; } sm[i] = a / k; } return f.map((v, i) => v / sm[i]); }
