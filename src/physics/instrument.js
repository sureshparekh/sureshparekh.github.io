// Counting photons and spreading them by colour: exposure times and slit spectrographs.
const HC = 1.98645e-8, C = 299792.458; // erg Angstrom; km/s
/** Flux per Angstrom of an AB magnitude at wavelength l [Angstrom]. */
export const fromAB = (m, l) => 10 ** (-0.4 * (m + 48.6)) * 2.99792458e18 / (l * l);
/** Electrons per second from flux f [erg/s/cm2/A] in dl [A] with a mirror of diameter D [m]. */
export const electrons = (f, l, dl, D, eff) => f * l / HC * dl * Math.PI / 4 * (D * 100) ** 2 * eff;
/** Share of a point source's light inside a round opening of diameter d, for seeing (full width at half maximum) s. */
export const enclosed = (d, s) => 1 - Math.exp(-Math.LN2 * (d / s) ** 2);

/** A grating spectrograph. n lines per mm, order m, alpha the angle of the light falling in [deg], beam and camera focal length [mm], slit [arcsec], telescope D [m], pixel [mm]. */
export function grating({ n, m, alpha, beam, camera, slit, D, pixel = 0.015, npix = 4096, centre }) {
  const d = 1e7 / n, sa = Math.sin(alpha * Math.PI / 180), beta = l => { const s = m * l / d - sa; return Math.abs(s) < 1 ? Math.asin(s) : NaN; }, b0 = beta(centre);
  const dispersion = d * Math.cos(b0) / (m * camera), half = npix * pixel / 2, at = x => d / m * (sa + Math.sin(b0 + Math.atan(x / camera))); // Angstrom per mm; wavelength at x mm from the middle of the detector
  const w = slit / 206264.8 * D * 1000, R = m * centre * beam / (d * Math.cos(alpha * Math.PI / 180) * w) * 1; // slit seen by the grating: slit * D / beam
  return { beta, b0, dispersion, range: [at(-half), at(half)], at, R, dl: centre / R, pixels: centre / R / (dispersion * pixel), limit: m * n * beam / Math.cos(alpha * Math.PI / 180), ok: Number.isFinite(b0) };
}
export const kms = R => C / R;
const erf = x => { const t = 1 / (1 + 0.3275911 * x); return 1 - (((((1.061405429 * t - 1.453152027) * t) + 1.421413741) * t - 0.284496736) * t + 0.254829592) * t * Math.exp(-x * x); };
/** Share of a star's light that passes a slit (or a round fibre) of width w for seeing s, both in arcsec. */
export const throughSlit = (w, s, round) => (round ? enclosed(w, s) : erf(w / 2 / (s / 2.3548) / Math.SQRT2));
