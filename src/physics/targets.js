// The example spectra. Each is computed with the site's own model from properties typical of its kind, so the right answer is known.
import { emptyModel, tIndex, gasLinesOf, hbFromStars, render } from "./spectral-model.js";

/** stars: [log age, [M/H], share of light at 5500 A]. gas.ew: Hbeta flux relative to the continuum (A); without it, the young stars set it. */
export const TARGETS = [
  { id: "globular", name: "Globular cluster", sub: "old, metal-poor", stars: [[10.12, -1.6, 1]], av: 0.3, v: -35, sig: 8, note: "One burst of stars, born together 13 billion years ago with little more than hydrogen and helium, so the metal lines are faint." },
  { id: "elliptical", name: "Elliptical galaxy", sub: "old, metal-rich", stars: [[10, 0.3, 0.7], [9.75, 0, 0.3]], av: 0.05, v: 20, sig: 240, note: "Old, metal-rich stars moving fast in every direction. The motion smears the Mg b and Na D lines wide." },
  { id: "spiral", name: "Spiral galaxy", sub: "steady star formation", stars: [[6.5, 0, 0.07], [7.6, 0, 0.13], [8.75, 0, 0.27], [9.5, 0, 0.28], [10, 0, 0.25]], av: 0.5, v: 0, sig: 95, gas: { sig: 45, o3hb: -0.45, n2ha: -0.42, s2ha: -0.5, o2hb: 0.3, av: 1.1, ne: 60, te: 7500 }, note: "Every generation at once. Young stars light the gas, older ones carry most of the mass." },
  { id: "dwarf", name: "Starburst dwarf", sub: "young, metal-poor", stars: [[6.5, -0.7, 0.6], [6.85, -0.7, 0.15], [8.5, -0.7, 0.25]], av: 0.1, v: 10, sig: 35, gas: { sig: 35, o3hb: 0.78, n2ha: -1.55, s2ha: -1.05, o1ha: -1.8, o2hb: 0.15, av: 0.2, ne: 150, te: 13000 }, note: "So many hot stars that the gas itself glows as a continuum, with a step up at 3646 Å. The faint [O III] 4363 line gives its temperature." },
  { id: "seyfert2", name: "Seyfert 2", sub: "hidden black hole", stars: [[7.6, 0, 0.08], [9, 0, 0.2], [10, 0.3, 0.72]], av: 0.4, v: 0, sig: 160, gas: { ew: 9, sig: 150, o3hb: 1.05, n2ha: 0.02, s2ha: -0.25, o1ha: -0.85, o2hb: 0.45, he2hb: 0.25, av: 0.9, ne: 400, te: 13500 }, note: "Dust hides the nucleus from us, but its hard light still ionises the gas: strong [O III], [N II] and He II." },
  { id: "seyfert1", name: "Seyfert 1", sub: "open view of the nucleus", stars: [[9.25, 0, 0.12], [10, 0.3, 0.33]], av: 0.2, v: 0, sig: 170, gas: { ew: 6, sig: 160, o3hb: 1.05, n2ha: -0.1, s2ha: -0.4, o1ha: -1, o2hb: 0.3, he2hb: 0.2, av: 0.4, ne: 500, te: 13500 }, broad: { hb: 60, sig: 1900, v: 60 }, agn: { f: 0.55, slope: -1.6 }, note: "The accretion disk's blue light and lines thousands of km/s wide, from gas orbiting close to the black hole." },
  { id: "outflow", name: "AGN outflow", sub: "gas driven out", stars: [[8.5, 0, 0.15], [9.5, 0, 0.35], [10, 0, 0.5]], av: 0.5, v: 0, sig: 170, gas: { ew: 8, sig: 130, o3hb: 1, n2ha: 0, s2ha: -0.3, o1ha: -0.9, o2hb: 0.4, he2hb: 0.2, av: 1, ne: 300, te: 13500 }, out: { ew: 7, sig: 480, v: -420, o3hb: 1.05, n2ha: 0.15, s2ha: -0.45, o1ha: -0.8, o2hb: 0.2, he2hb: 0.2, av: 0.7, ne: 900, te: 14000 }, note: "One Gaussian cannot follow the [O III] profile. The blue wing is gas coming towards us at hundreds of km/s; dust hides the far side." },
];
export const TARGET = Object.fromEntries(TARGETS.map(t => [t.id, t]));

export function truthOf(g, T) {
  const P = emptyModel(g); Object.assign(P, { av: T.av, v: T.v, sig: T.sig });
  const k5 = Math.pow(10, 0.4 * T.av); // shares are of the light we see, after dust
  for (const [a, z, f] of T.stars) P.w[tIndex(g, a, z)] += f * k5;
  const fill = (part, q) => { const kb = Math.pow(10, 0.4 * (q.av || 0) * 1.164); Object.assign(P[part], { v: q.v || 0, sig: q.sig }); P[part].F = gasLinesOf({ ...q, hb: q.ew ? q.ew * kb : hbFromStars(g, P.w) }); };
  if (T.gas) { fill("narrow", T.gas); P.gasAv = T.gas.av; P.te = T.gas.te; }
  if (T.out) fill("out", T.out);
  if (T.broad) { const { hb, sig, v } = T.broad; P.broad = { v, sig, F: { hb, ha: hb * 3.1, hg: hb * 0.45, hd: hb * 0.24 } }; }
  if (T.agn) P.agn = { ...T.agn };
  if (T.na) P.na = { ...T.na };
  return P;
}

/** One noisy observation. snr is per pixel in the continuum at 5500 A; the noise is photon noise plus a small constant part. */
export function observe(g, P, snr, seed = 1) {
  const { total } = render(g, P), obs = new Float64Array(g.n), err = new Float64Array(g.n); let s = seed >>> 0;
  const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  for (let i = 0; i < g.n; i++) { err[i] = Math.sqrt((0.85 * Math.max(0, total[i]) + 0.15) / (snr * snr)); obs[i] = total[i] + err[i] * Math.sqrt(-2 * Math.log(rnd() + 1e-12)) * Math.cos(2 * Math.PI * rnd()); }
  return { obs, err };
}
