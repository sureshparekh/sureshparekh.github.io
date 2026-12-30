// The cloud in the story: the gas model of Glow, for a star of 41,000 K, seen from outside in its true colours.
import { cloud, starLight, abundances } from "../physics/photo.js";
import { HA_HB } from "../physics/nebular.js";
import { rgbOf, gamma } from "../physics/colour.js";
import { fbm } from "../physics/noise.js";

export function nebula() {
  const R = cloud({ sed: starLight(41000), U: 10 ** -2.5, n: 100, ab: abundances(1), step: 0.24 }), ha = HA_HB(R.T), N = 110, IN = 0.22, PAD = 1.35, tint = l => rgbOf(x => Math.exp(-0.5 * ((x - l) / 6) ** 2)), T = { hb: [tint(486.1), 1], ha: [tint(656.3), ha], o3: [tint(500.7), 1.335], n2: [tint(658.3), 1.33], s2: [tint(672.4), 1] };
  const shell = Array.from({ length: N }, (_, i) => { const d = ((i + 0.5) / N - IN) / (1 - IN) * R.depth, v = [0, 0, 0]; if (d < 0) return v; const q = R.zones.reduce((a, z) => (Math.abs(z.x - d) < Math.abs(a.x - d) ? z : a)); for (const k in T) T[k][0].forEach((t, m) => { v[m] += t * T[k][1] * q.em[k === "ha" ? "hb" : k]; }); return v; });
  const disc = Array.from({ length: N + 1 }, (_, j) => { const p = j / N, s = [0, 0, 0]; for (let i = 0; i < N; i++) { const a = i / N, b = (i + 1) / N; if (b <= p) continue; const w = Math.sqrt(b * b - p * p) - Math.sqrt(Math.max(0, a * a - p * p)); shell[i].forEach((v, m) => { s[m] += v * w; }); } return s; }), peak = Math.max(...disc.flat());
  const n = 560, image = document.createElement("canvas"); image.width = image.height = n; const c = image.getContext("2d"), I = c.createImageData(n, n);
  // light only: where there is no glow, the sky shows through
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) { const u = ((x + 0.5) / n * 2 - 1) * PAD, v = ((y + 0.5) / n * 2 - 1) * PAD, r = Math.hypot(u, v) * (0.76 + 0.62 * fbm(u * 1.5 + 9, v * 1.5 + 4)), o = 4 * (y * n + x); if (r >= 1) continue; const f = r * N, i = Math.floor(f), g = f - i, w1 = fbm(u * 1.9 + 5, v * 1.9 + 3), lump = (0.12 + 3.4 * fbm(u * 2.6 + 2 + w1 * 2.4, v * 2.6 + 7 - w1 * 2.1) ** 2.6) * Math.min(1, (1 - r) * 5), e = disc[i].map((a, m) => a + (disc[i + 1][m] - a) * g), lo = Math.min(0, ...e); const g3 = e.map(a => gamma((a - lo) / peak * lump * 0.62)), top = Math.max(1, ...g3); g3.forEach((a, m) => { I.data[o + m] = 255 * a / top; }); I.data[o + 3] = top; }
  c.putImageData(I, 0, 0); return { image, pad: PAD, lines: [["[O II]", 372.7, R.L.o2a + R.L.o2b], ["Hγ", 434, 0.468], ["Hβ", 486.1, 1], ["", 495.9, R.L.o3b], ["[O III]", 500.7, R.L.o3], ["Hα", 656.3, ha], ["", 658.3, R.L.n2], ["", 672.4, R.L.s2a + R.L.s2b]] };
}
