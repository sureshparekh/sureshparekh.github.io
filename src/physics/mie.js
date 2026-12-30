// How a ball of dust blocks light: Mie's exact solution (Bohren & Huffman 1983), for silicate and graphite grains with Draine's (2003) indices.
import { INDEX } from "./dust-index.js";

/** Extinction and scattering efficiency of a sphere of size x = 2 pi a / wavelength and refractive index n + ik. keep, if given, collects the terms of the series. */
export function mie(x, n, k, keep) {
  if (x < 1e-2 && !keep) { const a = n * n - k * k, b = 2 * n * k, d = (a + 2) ** 2 + b * b, re = ((a - 1) * (a + 2) + b * b) / d, im = 3 * b / d, s = 8 / 3 * x ** 4 * (re * re + im * im); return [4 * x * im + s, s]; }
  const N = Math.round(x + 4 * Math.cbrt(x) + 2), yr = x * n, yi = x * k, m = Math.max(N, Math.ceil(Math.hypot(yr, yi))) + 15, dr = new Float64Array(m + 1), di = new Float64Array(m + 1), y2 = yr * yr + yi * yi;
  for (let j = m; j > 0; j--) { const a = j * yr / y2, b = -j * yi / y2, p = dr[j] + a, q = di[j] + b, r = p * p + q * q; dr[j - 1] = a - p / r; di[j - 1] = b + q / r; }
  let p0 = Math.cos(x), p1 = Math.sin(x), c0 = -Math.sin(x), c1 = Math.cos(x), ext = 0, sca = 0; const m2 = n * n + k * k;
  for (let j = 1; j <= N; j++) {
    const f = 2 * j - 1, p = f * p1 / x - p0, c = f * c1 / x - c0, one = (tr, ti) => { const ar = tr + j / x, nr = ar * p - p1, ni = ti * p, er = ar * p - p1 + ti * c, ei = ti * p - (ar * c - c1), d = er * er + ei * ei; return [(nr * er + ni * ei) / d, (ni * er - nr * ei) / d]; };
    const a = one((dr[j] * n + di[j] * k) / m2, (di[j] * n - dr[j] * k) / m2), b = one(dr[j] * n - di[j] * k, dr[j] * k + di[j] * n);
    keep?.push([a, b]); ext += (2 * j + 1) * (a[0] + b[0]); sca += (2 * j + 1) * (a[0] ** 2 + a[1] ** 2 + b[0] ** 2 + b[1] ** 2); p0 = p1; p1 = p; c0 = c1; c1 = c;
  }
  return [2 / x / x * ext, 2 / x / x * sca];
}
export const LAM = INDEX.L, MILKY = INDEX.mw, SIZES = Array.from({ length: 70 }, (_, i) => 0.003 * (1.2 / 0.003) ** (i / 69)); // micrometres
let Q = null;
/** Efficiencies of every size at every wavelength. Graphite counts as one third along its axis and two thirds across. */
export function table() {
  if (Q) return Q; const of = ([n, k]) => SIZES.map(a => LAM.map((l, i) => mie(2 * Math.PI * a / l, n[i], k[i]))), s = of(INDEX.sil), p = of(INDEX.par), t = of(INDEX.per);
  return Q = { sil: s, gra: p.map((r, i) => r.map((q, j) => [0, 1].map(e => (q[e] + 2 * t[i][j][e]) / 3))) };
}
const interp = (y, l) => { let i = 0; while (i < LAM.length - 2 && LAM[i + 1] < l) i++; const f = (l - LAM[i]) / (LAM[i + 1] - LAM[i]); return y[i] + (y[i + 1] - y[i]) * Math.min(1, Math.max(0, f)); };
/** Extinction curve A(l)/A(V) of grains between a0 and a1 with number falling as a^-p; sil is the silicate share of the dust volume. */
export function curve({ a0, a1, p, sil }) {
  const q = table(), one = m => { const C = new Float64Array(LAM.length), S = new Float64Array(LAM.length); let vol = 0; const N = 160, k = Math.log(a1 / a0); for (let i = 0; i < N; i++) { const a = a0 * Math.exp(k * (i + 0.5) / N), u = Math.log(a / SIZES[0]) / Math.log(SIZES[1] / SIZES[0]), j = Math.max(0, Math.min(SIZES.length - 2, Math.floor(u))), f = u - j, w = a ** (1 - p) * a * a; vol += w * a; for (let l = 0; l < LAM.length; l++) { C[l] += w * (m[j][l][0] * (1 - f) + m[j + 1][l][0] * f); S[l] += w * (m[j][l][1] * (1 - f) + m[j + 1][l][1] * f); } } return [C, S].map(x => x.map(v => v / vol)); };
  const [cs, ss] = one(q.sil), [cg, sg] = one(q.gra), C = cs.map((v, i) => sil * v + (1 - sil) * cg[i]), S = ss.map((v, i) => sil * v + (1 - sil) * sg[i]), V = interp(C, 0.55), B = interp(C, 0.44);
  return { k: Array.from(C, v => v / V), rv: V / (B - V), albedo: interp(S, 0.55) / V, at: l => interp(C, l) / V, kappa: V };
}
export const milky = l => interp(MILKY, l);

/** Where a sphere sends the light it scatters: light per solid angle at each cosine (1 is straight on), with a mean of 1; g is the mean cosine. */
export function pattern(x, n, k, cosines) {
  const s = []; mie(Math.max(x, 0.01), n, k, s); const one = mu => { let p0 = 0, p1 = 1, ar = 0, ai = 0, br = 0, bi = 0; s.forEach(([a, b], i) => { const j = i + 1, t = j * mu * p1 - (j + 1) * p0, f = (2 * j + 1) / (j * (j + 1)); ar += f * (a[0] * p1 + b[0] * t); ai += f * (a[1] * p1 + b[1] * t); br += f * (a[0] * t + b[0] * p1); bi += f * (a[1] * t + b[1] * p1); const q = ((2 * j + 1) * mu * p1 - (j + 1) * p0) / j; p0 = p1; p1 = q; }); return ar * ar + ai * ai + br * br + bi * bi; };
  const N = 400 + Math.round(4 * x); let m = 0, g = 0; for (let i = 0; i < N; i++) { const mu = -1 + (i + 0.5) * 2 / N, v = one(mu); m += v; g += v * mu; } return { p: cosines.map(c => one(c) * N / m), g: g / m };
}
export const index = (mat, l) => { const [n, k] = INDEX[mat]; return [interp(n, l), interp(k, l)]; };
