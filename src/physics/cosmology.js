// Flat expanding Universe with the parameters of Planck 2018 (radiation included).
export const H0 = 67.66, OM = 0.3111, OR = 9.1e-5, OL = 1 - OM - OR, C = 299792.458, GYR = 977.792 / H0; // Hubble time in Gyr
const E = z => Math.sqrt(OR * (1 + z) ** 4 + OM * (1 + z) ** 3 + OL);
const sum = (f, a, b, n = 400) => { const h = (b - a) / n; let s = f(a) + f(b); for (let i = 1; i < n; i++) s += (i % 2 ? 4 : 2) * f(a + i * h); return s * h / 3; };
/** Age of the Universe at redshift z, in Gyr. */
export const age = z => GYR * sum(u => { const a = u * u; return a ? 2 * u / (a * E(1 / a - 1)) : 0; }, 0, Math.sqrt(1 / (1 + z)));
export const comoving = z => (z > 0 ? C / H0 * sum(x => Math.exp(x) / E(Math.exp(x) - 1), 0, Math.log(1 + z)) : 0); // Mpc
export const lumDist = z => comoving(z) * (1 + z);
/** Size on the sky: kpc in one arcsecond. */
export const kpcPerArcsec = z => comoving(z) / (1 + z) * 1000 / 206264.8;
