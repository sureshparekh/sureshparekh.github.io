// Real telescopes: their mirrors as published, the outline of the light they catch, and the image of a star that follows from it.
// Lengths in metres. D: outer diameter; hole: diameter of the shadow in the middle; f1: focal length of the main mirror; F: of the whole telescope;
// d2: second mirror; arms: [x, y, angle, width] of each support arm in front of the mirror, or null where no published shape was found.
const cross = (w, a = 0, x = 0) => [0, 90, 180, 270].map(t => [x * Math.cos((t + a) * Math.PI / 180), x * Math.sin((t + a) * Math.PI / 180), t + a, w]), six = (w, a) => [0, 1, 2, 3, 4, 5].map(i => [0, 0, a + 60 * i, w]);
const vlt = () => { const r = 0.4045 / Math.cos(39.5 * Math.PI / 180) / Math.SQRT2, R = 4.2197, to = (s, x, y) => [s * r, s * r, Math.atan2(y - s * r, x - s * r) * 180 / Math.PI, 0.04]; return [to(-1, -R, 0), to(-1, 0, -R), to(1, R, 0), to(1, 0, R)]; };
export const TELESCOPES = {
  hubble: { name: "Hubble", group: "space", D: 2.4, hole: 0.792, f1: 5.52, F: 57.6, d2: 0.305, gap2: 4.905, arms: cross(0.0264), pads: [[0, 1.0705], [-0.9066, -0.5538], [0.9127, -0.5477]], reach: [0.115, 1.7], where: "Orbit around Earth", since: "1990", tube: 1 },
  jwst: { name: "James Webb", group: "space", D: 6.603, hex: { side: 1.32 / Math.sqrt(3), gap: 0.007, rings: 2, skip: 0, turn: 30 }, count: 18, f1: 7.94, F: 131.4, d2: 0.738, gap2: 7.169, area: 25.4, arms: [[0, 0, 90, 0.119], [0, 0, -61, 0.119], [0, 0, -119, 0.119]], reach: [0.6, 28], where: "1.5 million km from Earth", since: "2022", gold: 1, shield: 1 },
  keck: { name: "Keck", D: 10.949, hex: { side: 0.9, gap: 0.003, rings: 3, skip: 0, turn: 0 }, count: 36, hole: 2.6, f1: 17.487, F: 149.58, d2: 1.31, area: 76, arms: six(0.026, 30), where: "Maunakea, Hawaii", alt: 4145, since: "1990" },
  gtc: { name: "GTC", D: 11.3, hex: { side: 0.936, gap: 0.003, rings: 3, skip: 0, turn: 0 }, count: 36, f1: 16.5, F: 169.9, d2: 1.18, area: 73, arms: null, where: "La Palma, Spain", alt: 2267, since: "2007", side: 3.2, equal: 10.4 },
  vlt: { name: "VLT", D: 8.12, hole: 1.116, f1: 14.4, F: 120, d2: 1.116, arms: vlt(), where: "Paranal, Chile", alt: 2635, since: "1998", side: 2.5, sites: "four of them" },
  gemini: { name: "Gemini", D: 8, hole: 1.2, f1: 14.4, F: 128.12, d2: 1.023, arms: cross(0.01, 45), where: "Hawaii and Chile", alt: "4,213 and 2,722", since: "1999" },
  subaru: { name: "Subaru", D: 8.2, hole: 2.44, f1: 15, F: 100, d2: 1.33, arms: [[0.659, 0, 51.75, 0.184], [0.659, 0, -51.75, 0.184], [-0.659, 0, 231.75, 0.184], [-0.659, 0, 128.25, 0.184]], where: "Maunakea, Hawaii", alt: 4139, since: "1998" },
  magellan: { name: "Magellan", D: 6.5, hole: 1.885, f1: 8.128, F: 71.526, d2: 1.35, concave: 1, arms: [[0.34, 0, 45, 0.019], [0.34, 0, -45, 0.019], [-0.34, 0, 225, 0.038], [-0.34, 0, 135, 0.038]], where: "Las Campanas, Chile", since: "2000", side: 2 },
  soar: { name: "SOAR", D: 4.1, hole: 0.935, f1: 6.91, F: 68.175, d2: 0.615, arms: null, where: "Cerro Pachón, Chile", alt: 2738, since: "2004", side: 1.4 },
  lbt: { name: "LBT", D: 8.408, pair: 14.4, hole: 0.911, f1: 9.6, F: 126, d2: 0.911, concave: 1, arms: null, area: 111, where: "Mount Graham, Arizona", alt: 3192, since: "2005" },
  rubin: { name: "Rubin", D: 8.36, hole: 5.116, f1: 9.918, F: 10.31, d2: 3.42, area: 35, arms: null, where: "Cerro Pachón, Chile", alt: 2647, since: "2025", three: 1 },
  hale: { name: "Hale", D: 5.08, hole: 1.86, f1: 16.76, F: 81.3, d2: 1.04, arms: cross(0.048), where: "Palomar, California", alt: 1713, since: "1949" },
  sloan: { name: "Sloan", D: 2.5, hole: 1.29, f1: 5.63, F: 12.5, d2: 1.08, arms: null, where: "Apache Point, New Mexico", alt: 2800, since: "1998" },
  elt: { name: "ELT", group: "next", D: 39.146, hex: { side: 0.725, gap: 0.004, rings: 17, skip: 4, turn: 30, trim: 19.38 }, count: 798, f1: 34.5, F: 684.02, d2: 4.25, area: 978, arms: six(0.4, 30), where: "Cerro Armazones, Chile", alt: 3046, since: "planned for 2029", side: 9, relay: 1 },
  tmt: { name: "TMT", group: "next", D: 30, hex: { side: 0.72, gap: 0.0025, rings: 13, skip: 1, turn: 30, round: 14.7 }, count: 492, hole: 3.636, f1: 30, F: 450, d2: 3.1, area: 655, arms: six(0.22, 30), where: "Maunakea preferred", alt: 4050, since: "not being built yet", side: 3.5 },
  gmt: { name: "GMT", group: "next", D: 25.448, seven: 1, count: 7, f1: 18, F: 202.7, d2: 3.2, concave: 1, area: 368, arms: [0, 120, 240].flatMap(a => [9.83, 170.17].map(b => [-2.386 * Math.sin(a * Math.PI / 180), 2.386 * Math.cos(a * Math.PI / 180), a + b, 0.13])), where: "Las Campanas, Chile", alt: 2516, since: "planned for the 2030s" },
};
const R3 = Math.sqrt(3), rot = (x, y, a) => { const c = Math.cos(a * Math.PI / 180), s = Math.sin(a * Math.PI / 180); return [x * c - y * s, x * s + y * c]; };
/** Centres of the hexagons of a segmented mirror. turn is the direction of the nearest neighbour. */
export function segments(t) {
  const { side, gap, rings, skip, turn, trim, round } = t.hex, p = side * R3 + gap, out = [];
  for (let q = -rings; q <= rings; q++) for (let r = Math.max(-rings, -q - rings); r <= Math.min(rings, -q + rings); r++) { const k = Math.max(Math.abs(q), Math.abs(r), Math.abs(q + r)); if (k <= skip) continue; const [x, y] = rot(p * (q + r / 2), p * r * R3 / 2, turn); if (trim && [30, 90, 150].some(a => Math.abs(x * Math.cos(a * Math.PI / 180) + y * Math.sin(a * Math.PI / 180)) > trim)) continue; if (round && Math.hypot(x, y) > round) continue; out.push([x, y]); }
  return out;
}
/** Round mirrors of the telescope: [x, y, outer radius, radius of the hole]. */
export const discs = t => (t.seven ? [[0, 0, 4.15, 1.7475], ...[0, 1, 2, 3, 4, 5].map(i => [...rot(8.655, 0, 60 * i), 4.175, 0])] : t.pair ? [-1, 1].map(s => [s * t.pair / 2, 0, t.D / 2, t.hole / 2]) : [[0, 0, t.D / 2, t.hole / 2]]);
export const span = t => (t.pair ? t.pair + t.D : t.D);

/** Share of light let through on an n x n grid that covers w metres. */
export function pupil(t, n, w) {
  const SS = 4, m = n * SS, a = new Uint8Array(m * m), u = w / m, C = i => (i + 0.5) * u - w / 2, paint = (x0, x1, y0, y1, inside, v) => { const I = x => Math.min(m, Math.max(0, Math.round((x + w / 2) / u))); for (let j = I(y0); j < I(y1); j++) for (let i = I(x0); i < I(x1); i++) if (inside(C(i), C(j))) a[j * m + i] = v; };
  if (t.hex) { const { side: s, gap, turn } = t.hex, h = s * R3 / 2 + gap / 2, dir = [0, 60, 120].map(q => rot(1, 0, turn + q)); for (const [x, y] of segments(t)) paint(x - s, x + s, y - s, y + s, (X, Y) => dir.every(d => Math.abs((X - x) * d[0] + (Y - y) * d[1]) <= h), 1); if (t.hole) paint(-t.hole / 2, t.hole / 2, -t.hole / 2, t.hole / 2, (X, Y) => X * X + Y * Y < t.hole ** 2 / 4, 0); }
  else for (const [x, y, R, r] of discs(t)) paint(x - R, x + R, y - R, y + R, (X, Y) => { const q = (X - x) ** 2 + (Y - y) ** 2; return q <= R * R && q >= r * r; }, 1);
  const L = t.seven ? 4.2 : t.D / 2 + 0.2; for (const [x, y, ang, width] of t.arms || []) { const [dx, dy] = rot(1, 0, ang); paint(-L, L, -L, L, (X, Y) => { const p = (X - x) * dx + (Y - y) * dy; return p > 0 && Math.abs((Y - y) * dx - (X - x) * dy) < width / 2 && (!t.seven || X * X + Y * Y < 17.3); }, 0); } for (const [x, y] of t.pads || []) paint(x - 0.078, x + 0.078, y - 0.078, y + 0.078, (X, Y) => (X - x) ** 2 + (Y - y) ** 2 < 0.078 ** 2, 0);
  const p = new Float64Array(n * n); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) if (a[j * m + i]) p[Math.floor(j / SS) * n + Math.floor(i / SS)] += 1 / (SS * SS); return p;
}
function fft(re, im, n, off, step) { for (let i = 1, j = 0; i < n; i++) { let b = n >> 1; for (; j & b; b >>= 1) j ^= b; j ^= b; if (i < j) { const p = off + i * step, q = off + j * step, a = re[p], c = im[p]; re[p] = re[q]; im[p] = im[q]; re[q] = a; im[q] = c; } } for (let l = 2; l <= n; l <<= 1) { const h = l >> 1; for (let k = 0; k < h; k++) { const c = Math.cos(-2 * Math.PI * k / l), s = Math.sin(-2 * Math.PI * k / l); for (let i = k; i < n; i += l) { const p = off + i * step, q = p + h * step, a = re[q] * c - im[q] * s, b = re[q] * s + im[q] * c; re[q] = re[p] - a; im[q] = im[p] - b; re[p] += a; im[p] += b; } } } }
const N = 512;
/** Image of a star without air: light per (wavelength / D)^2, for a star of total light 1. Steps are 1 / over of wavelength / D. */
export function starImage(t) {
  const D = span(t), over = 5, w = D * over, inner = Math.ceil(N / over / 2) * 2, sub = pupil(t, inner, inner * w / N), re = new Float64Array(N * N), im = new Float64Array(N * N); let sum = 0;
  for (let j = 0; j < inner; j++) for (let i = 0; i < inner; i++) { const v = sub[j * inner + i]; re[(j + (N - inner) / 2) * N + i + (N - inner) / 2] = v; sum += v; }
  for (let j = 0; j < N; j++) fft(re, im, N, j * N, 1); for (let i = 0; i < N; i++) fft(re, im, N, i, N); const out = new Float64Array(N * N), k = over * over / (N * N * sum); for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const q = ((j + N / 2) % N) * N + (i + N / 2) % N; out[j * N + i] = (re[q] ** 2 + im[q] ** 2) * k; }
  const levels = [{ n: N, a: out }]; while (levels.at(-1).n > 16) { const { n, a } = levels.at(-1), m = n / 2, b = new Float64Array(m * m); for (let j = 0; j < m; j++) for (let i = 0; i < m; i++) b[j * m + i] = (a[2 * j * n + 2 * i] + a[2 * j * n + 2 * i + 1] + a[(2 * j + 1) * n + 2 * i] + a[(2 * j + 1) * n + 2 * i + 1]) / 4; levels.push({ n: m, a: b }); }
  const area = sum * (w / N) ** 2; /** at (x, y) in wavelength / D, averaged over a pixel of size px */ const at = (x, y, px = 0) => { let l = 0; while (l < levels.length - 1 && 2 ** (l + 1) <= px * over) l++; const { n, a } = levels[l], s = N / n, u = (x * over + N / 2 + 0.5) / s - 0.5, v = (y * over + N / 2 + 0.5) / s - 0.5, i = Math.floor(u), j = Math.floor(v); if (i < 0 || j < 0 || i >= n - 1 || j >= n - 1) return 0; const f = u - i, g = v - j; return (a[j * n + i] * (1 - f) + a[j * n + i + 1] * f) * (1 - g) + (a[(j + 1) * n + i] * (1 - f) + a[(j + 1) * n + i + 1] * f) * g; };
  const mean = r => { let s = 0; const m = Math.max(16, Math.min(180, Math.round(r * 24))); for (let i = 0; i < m; i++) s += at(r * Math.cos((i + 0.5) * 2 * Math.PI / m), r * Math.sin((i + 0.5) * 2 * Math.PI / m)); return s / m; }, top = at(0, 0); let lo = 0, hi = 1.5; for (let i = 0; i < 30; i++) { const m = (lo + hi) / 2; if (mean(m) > top / 2) lo = m; else hi = m; }
  return { at, mean, top, fwhm: 2 * lo, area, D };
}
const BETA = 4.765, WID = 2 * Math.sqrt(2 ** (1 / BETA) - 1);
/** A star blurred by the air, of the given width [arcsec]: light per square arcsecond. */
export const blurred = (r, fwhm) => { const a = fwhm / WID; return (BETA - 1) / (Math.PI * a * a) * (1 + (r / a) ** 2) ** -BETA; };
/** Seeing is quoted at 5000 A and shrinks slowly towards the infrared. */
export const seeingAt = (s, um) => s * (um / 0.5) ** -0.2;
/** Share of the light adaptive optics puts back in the sharp core, for an error left in the wavefront of nm (Marechal). */
export const strehl = (nm, um) => Math.exp(-((2 * Math.PI * nm / (um * 1000)) ** 2));
export const ARCSEC = 206264.806;
