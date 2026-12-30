// Ionised gas from textbook physics (Osterbrock & Ferland 2006): hydrogen recombination lines and the
// nebular continuum (free-free, free-bound with its edges, two-photon), per unit Hbeta.
const HNU_K = 1.4388e8; // hc/k, Angstrom K
export const alphaB = T => 2.59e-13 * Math.pow(T / 1e4, -0.833 - 0.034 * Math.log(T / 1e4));
export const alphaHb = T => 3.03e-14 * Math.pow(T / 1e4, -0.874 - 0.058 * Math.log(T / 1e4));
/** Case B, 100 per cm3 (Storey & Hummer 1995): 3.04 at 5,000 K, 2.863 at 10,000 K, 2.747 at 20,000 K. */
export const HA_HB = T => { const x = Math.log10(Math.min(3e4, Math.max(3e3, T)) / 1e4); return 2.863 - 0.4867 * x + 0.3366 * x * x; };
export const BALMER = [
  ["ha", 6562.8, "Hα", null], ["hb", 4861.33, "Hβ", 1], ["hg", 4340.47, "Hγ", 0.468], ["hd", 4101.74, "Hδ", 0.259],
  ["he", 3970.07, "Hε", 0.159], ["h8", 3889.05, "H8", 0.105], ["h9", 3835.39, "H9", 0.073], ["h10", 3797.9, "H10", 0.053],
];

/** L_lambda (per Angstrom) of the nebular continuum for L(Hbeta) = 1. */
export function nebularContinuum(lam, T = 1e4, ne = 100) {
  const nu = 2.99792458e18 / lam, x = HNU_K / (lam * T);
  const ry = 157807 / T;
  const gff = Math.max(1, 1.15 + 0.12 * Math.log10(lam / 3000) + 0.1 * Math.log10(T / 1e4));
  let g = 6.84e-38 / Math.sqrt(T) * Math.exp(-x) * gff * 1.09;
  let bf = 0;
  for (let n = 2; n <= 40; n++) {
    if (lam > 911.76 * n * n / 1.00028) continue;
    const gbf = n === 2 ? 0.88 : n === 3 ? 0.94 : 1;
    bf += gbf * Math.exp(ry / (n * n) - x) / (n * n * n);
  }
  g += 6.84e-38 / Math.sqrt(T) * 2 * ry * bf * 1.08;
  const y = 1215.67 / lam;
  if (y < 1) {
    const w = y * (1 - y), A = 202 * (w * (1 - Math.pow(4 * w, 0.8)) + 0.88 * Math.pow(w, 1.53) * Math.pow(4 * w, 0.8));
    const a2s = 0.838e-13 * Math.pow(T / 1e4, -0.728);
    g += a2s * 6.626e-27 * nu * A / (8.2249 * 2.466e15) / (1 + ne * 5.31e-4 / 8.2249);
  }
  return g * nu / lam / (alphaHb(T) * 4.0865e-12);
}

/** Luminosity of Hbeta per ionising photon (case B, erg). */
export const hbPerPhoton = T => alphaHb(T) / alphaB(T) * 4.0865e-12;
export const o3Ratio = (T, ne) => 7.9 * Math.exp(3.29e4 / T) / (1 + 4.5e-4 * ne / Math.sqrt(T)); // (4959+5007)/4363
export const s2Ratio = ne => 0.4315 * (2107 + ne) / (627.1 + ne);                              // 6716/6731
export const neFromS2 = r => { const R = Math.min(1.43, Math.max(0.45, r)); return Math.max(1, (627.1 * R - 0.4315 * 2107) / (0.4315 - R)); };
export function teFromO3(r, ne = 100) { let lo = 5000, hi = 30000; for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2; if (o3Ratio(m, ne) > r) lo = m; else hi = m; } return lo; }
