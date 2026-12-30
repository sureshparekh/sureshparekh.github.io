// A thin disk around a spinning black hole (Novikov & Thorne 1973; Page & Thorne 1974). Lengths in GM/c^2, spin a from -1 to 1.
export const isco = a => { const z1 = 1 + Math.cbrt(1 - a * a) * (Math.cbrt(1 + a) + Math.cbrt(1 - a)), z2 = Math.sqrt(3 * a * a + z1 * z1); return 3 + z2 - Math.sign(a || 1) * Math.sqrt((3 - z1) * (3 + z1 + 2 * z2)); };
export const horizon = a => 1 + Math.sqrt(1 - a * a);
/** Share of the infalling mass that becomes light. */
export const efficiency = a => { const r = isco(a), s = r ** -1.5; return 1 - (1 - 2 / r + a * s) / Math.sqrt(1 - 3 / r + 2 * a * s); };
/** Light leaving each face of the disk, in units of Mdot c^6 / (4 pi G^2 M^2). */
export function flux(r, a) {
  const x = Math.sqrt(r), x0 = Math.sqrt(isco(a)); if (x <= x0) return 0; const t = Math.acos(a) / 3, R = [2 * Math.cos(t - Math.PI / 3), 2 * Math.cos(t + Math.PI / 3), -2 * Math.cos(t)];
  let s = x - x0 - 1.5 * a * Math.log(x / x0); for (let i = 0; i < 3; i++) { const u = R[i], v = R[(i + 1) % 3], w = R[(i + 2) % 3]; if (Math.abs(u) > 1e-6) s -= 3 * (u - a) ** 2 / (u * (u - v) * (u - w)) * Math.log((x - u) / (x0 - u)); }
  return Math.max(0, 1.5 / (x * x * (x ** 3 - 3 * x + 2 * a)) * s / r);
}
const c = 2.99792458e10, Gc = 6.6743e-8, SUN = 1.98841e33, SB = 5.670374e-5, h = 6.62607e-27, kB = 1.380649e-16;
export const radiusCm = M => Gc * M * SUN / c ** 2;
/** Surface temperature [K] for mass M [suns] and brightness lam as a share of the Eddington limit. */
export const temperature = (r, a, M, lam) => { const mdot = lam * 1.2571e38 * M / (efficiency(a) * c * c); return (mdot * c ** 6 / (4 * Math.PI * (Gc * M * SUN) ** 2) * flux(r, a) / SB) ** 0.25; };
/** nu L_nu [erg/s] of both faces, each ring a black body. */
export function spectrum(nus, a, M, lam) { const r0 = isco(a), Rg = radiusCm(M), n = 160, k = Math.log(3000 / r0) / n, T = Array.from({ length: n }, (_, i) => temperature(r0 * Math.exp((i + 0.5) * k), a, M, lam)); return nus.map(nu => { let s = 0; for (let i = 0; i < n; i++) { const r = r0 * Math.exp((i + 0.5) * k), x = h * nu / (kB * T[i]); if (x < 60) s += 4 * Math.PI * Math.PI * (r * Rg) ** 2 * k * 2 * h * nu ** 3 / c ** 2 / Math.expm1(x); } return s * nu; }); }
