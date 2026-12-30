// The published star spectra (public/data/stars*): light at the surface per unit wavelength, for a star's total light of 1.
const C = 299792.458;
export async function loadStars() {
  const base = `${import.meta.env.BASE_URL}data/stars`, meta = await fetch(`${base}.json`).then(r => r.json()), files = [], { n, l0, dv, mh } = meta, lam = Float64Array.from({ length: n }, (_, i) => l0 * Math.exp(i * dv / C)), cache = new Map();
  const set = z => files[z] ||= fetch(`${base}-${z}.bin`).then(r => r.arrayBuffer()).then(b => ({ b, T: [...new Set(meta.grid[z].map(g => g[0]))].map(T => ({ T, g: meta.grid[z].map(([t, g], i) => [t, g, i]).filter(x => x[0] === T) })) }));
  const row = (s, z, i) => { const k = z * 1000 + i; if (!cache.has(k)) { const u = new Uint16Array(s.b, i * n * 2, n), [lo, hi] = meta.rows[z][i], q = (hi - lo) / 65535 * Math.LN10; cache.set(k, Float64Array.from(u, v => v * q + lo * Math.LN10)); if (cache.size > 160) cache.delete(cache.keys().next().value); } return cache.get(k); };
  const mix = (a, b, f) => (f < 1e-6 ? a : a.map((v, i) => v * (1 - f) + b[i] * f));
  const gravity = (s, z, R, g) => { const L = R.g; let j = 0; while (j < L.length - 2 && L[j + 1][1] < g) j++; const a = L[j], b = L[Math.min(j + 1, L.length - 1)], f = a === b ? 0 : Math.min(1, Math.max(0, (g - a[1]) / (b[1] - a[1]))); return mix(row(s, z, a[2]), row(s, z, b[2]), f); };
  const one = (s, z, T, g) => { const R = s.T; let j = 0; while (j < R.length - 2 && R[j + 1].T <= T) j++; const f = Math.min(1, Math.max(0, Math.log(T / R[j].T) / Math.log(R[j + 1].T / R[j].T))); return mix(gravity(s, z, R[j], g), gravity(s, z, R[j + 1], g), f); };
  /** The spectrum of a star; its logarithm is read off between the nearest published ones. */
  async function star(T, g, m) { let j = 0; while (j < mh.length - 2 && mh[j + 1] <= m) j++; const f = Math.min(1, Math.max(0, (m - mh[j]) / (mh[j + 1] - mh[j]))), a = await set(j), A = one(a, j, T, g); return (f < 1e-6 ? A : mix(A, one(await set(j + 1), j + 1, T, g), f)).map(Math.exp); }
  /** Lowest and highest gravity published near this temperature. */
  const range = T => { const G = meta.grid[2], t = [...new Set(G.map(g => g[0]))].reduce((a, b) => (Math.abs(b - T) < Math.abs(a - T) ? b : a)), g = G.filter(x => x[0] === t).map(x => x[1]); return [Math.min(...g), Math.max(...g)]; };
  return { lam, n, mh, star, range, index: l => Math.log(l / l0) * C / dv };
}
