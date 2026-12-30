// Loader for the stellar population library (public/data/spectra.*).
export async function loadSpectra(base) {
  const [meta, buf] = await Promise.all([fetch(`${base}.json`).then(r => r.json()), fetch(`${base}.bin`).then(r => r.arrayBuffer())]);
  return decodeSpectra(meta, buf);
}

export function decodeSpectra(meta, buf) {
  const { n, rows, logAge, mh, dv, l0, logQ } = meta, lam = Float64Array.from({ length: n }, (_, i) => l0 * Math.exp(i * dv / 299792.458));
  const cache = new Map();
  /** L_lambda [erg/s/A] per solar mass formed, for age index a and metallicity index z. */
  const row = (a, z) => {
    const k = z * logAge.length + a;
    if (!cache.has(k)) {
      const u = new Uint16Array(buf, k * n * 2, n), [lo, hi] = rows[k], s = (hi - lo) / 65535 * Math.LN10, o = new Float64Array(n);
      for (let i = 0; i < n; i++) o[i] = Math.exp(u[i] * s + lo * Math.LN10);
      cache.set(k, o);
    }
    return cache.get(k);
  };
  return { meta, lam, n, dv, logAge, mh, row, logQ: (a, z) => logQ[z * logAge.length + a] };
}
