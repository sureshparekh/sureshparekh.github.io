// Milky Way extinction curve, A(lambda)/A(V): Cardelli, Clayton & Mathis (1989) with the O'Donnell (1994) optical terms.
export function kMW(lam, rv = 3.1) {
  const x = 1e4 / lam;
  let a, b;
  if (x < 1.1) { const p = Math.pow(Math.max(x, 0.05), 1.61); a = 0.574 * p; b = -0.527 * p; }
  else if (x < 3.3) {
    const y = x - 1.82, P = c => c.reduceRight((s, v) => s * y + v, 0);
    a = P([1, 0.104, -0.609, 0.701, 1.137, -1.718, -0.827, 1.647, -0.505]);
    b = P([0, 1.952, 2.908, -3.989, -7.985, 11.102, 5.491, -10.805, 3.347]);
  } else if (x < 8) {
    const y = x - 5.9, fa = x > 5.9 ? -0.04473 * y * y - 0.009779 * y ** 3 : 0, fb = x > 5.9 ? 0.213 * y * y + 0.1207 * y ** 3 : 0;
    a = 1.752 - 0.316 * x - 0.104 / ((x - 4.67) ** 2 + 0.341) + fa;
    b = -3.09 + 1.825 * x + 1.206 / ((x - 4.62) ** 2 + 0.263) + fb;
  } else {
    const y = Math.min(x, 10) - 8;
    a = -1.073 - 0.628 * y + 0.137 * y * y - 0.07 * y ** 3;
    b = 13.67 + 4.257 * y - 0.42 * y * y + 0.374 * y ** 3;
  }
  return a + b / rv;
}
