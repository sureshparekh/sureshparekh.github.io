// One grain of dust in starlight: what it takes in, how warm it stays and what it gives back.
import { INDEX } from "./dust-index.js";
import { mie, LAM } from "./mie.js";

const H = 6.62607e-27, C = 2.99792458e10, K = 1.380649e-16, EV = 1.602177e-12;
const planck = (um, T) => { const l = um * 1e-4, x = H * C / (l * K * T); return x > 600 ? 0 : 2 * H * C * C / l ** 5 / Math.expm1(x); }; // per cm of wavelength
/** Starlight near the Sun, energy per volume and per cm of wavelength: Mathis, Mezger & Panagia (1983), as written by Weingartner & Draine (2001). */
export function starlight(um) {
  const e = 1.239842 / um, l = um * 1e-4; if (e > 13.6) return 0; if (e > 11.2) return 3.328e-9 * e ** -4.4172 / l; if (e > 9.26) return 8.463e-13 / e / l; if (e > 5.04) return 2.055e-14 * e ** 0.6678 / l;
  return 4 * Math.PI / C * (1e-14 * planck(um, 7500) + 1.65e-13 * planck(um, 4000) + 4e-13 * planck(um, 3000));
}
const W = LAM.map((l, i) => (LAM[Math.min(i + 1, LAM.length - 1)] - LAM[Math.max(i - 1, 0)]) / 2 * 1e-4), FIELD = LAM.map(starlight), sum = f => { let s = 0; for (let i = 0; i < LAM.length; i++) s += f(i) * W[i]; return s; };
// materials: density [g/cm3], mean mass and number of atoms per formula unit
export const MATERIAL = { sil: { name: "Silicate", rho: 3.5, mass: 172.24 / 7 }, gra: { name: "Graphite", rho: 2.24, mass: 12.011 } };
/** Heat held by the grain at temperature T [erg]: Guhathakurta & Draine (1989). */
export function warmth(mat, atoms, V, T) {
  if (mat === "gra") return (1 - 2 / atoms) * atoms * 4.15e-22 * T ** 3.3 / (1 + 6.51e-3 * T + 1.5e-6 * T * T + 8.3e-7 * T ** 2.3);
  const f = (k, p, a, b) => k * (b ** (p + 1) - a ** (p + 1)) / (p + 1); let s = f(1.4e3, 2, 0, Math.min(T, 50)); if (T > 50) s += f(2.2e4, 1.3, 50, Math.min(T, 150)); if (T > 150) s += f(4.8e5, 0.68, 150, Math.min(T, 500)); if (T > 500) s += 3.41e7 * (T - 500); return (1 - 2 / atoms) * V * s;
}
/** The wavelength of the highest point, between the tabulated ones. */
const top = (v, i) => { if (!i || i === LAM.length - 1) return LAM[i]; const [a, b, c] = [v[i - 1], v[i], v[i + 1]].map(Math.log), x = Math.log(LAM[i]), l = x - Math.log(LAM[i - 1]), r = Math.log(LAM[i + 1]) - x, s = (b - a) / l, t = (c - b) / r; return Math.exp(x + (s * r + t * l) / (l + r) / (2 * (s - t) / (l + r))); };
const solve = (f, a, b) => { for (let i = 0; i < 60; i++) { const m = Math.sqrt(a * b); if (f(m) > 0) b = m; else a = m; } return Math.sqrt(a * b); };
/** Efficiencies [extinction, scattering] of a grain of radius a [um] over all of LAM; graphite counts as one third along its axis and two thirds across. */
export function efficiencies(mat, a) { const at = m => LAM.map((l, i) => mie(2 * Math.PI * a / l, INDEX[m][0][i], INDEX[m][1][i])); if (mat === "sil") return at("sil"); const p = at("par"), t = at("per"); return p.map((q, i) => [(q[0] + 2 * t[i][0]) / 3, (q[1] + 2 * t[i][1]) / 3]); }
/** Everything about one grain of radius a [um] in starlight U times that near the Sun. */
export function grain(mat, a, U) {
  const Q = efficiencies(mat, a), abs = Q.map(q => Math.max(0, q[0] - q[1])), r = a * 1e-4, area = Math.PI * r * r, V = 4 / 3 * Math.PI * r ** 3, m = V * MATERIAL[mat].rho, atoms = m / (MATERIAL[mat].mass * 1.66054e-24);
  const power = U * C * area * sum(i => abs[i] * FIELD[i]), photons = U * C * area * sum(i => abs[i] * FIELD[i] * LAM[i] * 1e-4 / (H * C)), out = T => 4 * Math.PI * area * sum(i => abs[i] * planck(LAM[i], T)), T = solve(t => out(t) - power, 1, 5000), one = power / photons, heat = warmth(mat, atoms, V, T);
  const kick = solve(t => warmth(mat, atoms, V, t) - heat - one, T, 5000), emit = LAM.map((l, i) => 4 * Math.PI * area * abs[i] * planck(l, T) * l * 1e-4 / m), take = LAM.map((l, i) => U * C * area * abs[i] * FIELD[i] * l * 1e-4 / m); let peak = 0; emit.forEach((v, i) => { if (v > emit[peak]) peak = i; });
  return { Q, abs, T, power, every: 1 / photons, photon: one / EV, heat: heat / EV, kick, atoms, mass: m, emit, take, peak: top(emit, peak), cool: heat / power };
}
