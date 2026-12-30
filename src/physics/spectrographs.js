// Real spectrograph settings. D: telescope as the instrument sees it [m]; beam, camera focal length [mm]; n: grating lines per mm; pixel [mm]; slit or fibre [arcsec];
// turn: angle between collimator and camera [deg] for gratings that reflect, "even" for gratings light passes through at equal angles. pub: the published result
// to compare with, as resolving power R or smallest detail dl [Angstrom] at wavelength at, and step [Angstrom per pixel].
export const SPECTROGRAPHS = {
  gmos4: { name: "GMOS R400", tel: "Gemini", D: 7.9, beam: 98, camera: 480, n: 400, turn: 50, pixel: 0.0135, npix: 6144, slit: 0.5, centre: 7640, pub: { R: 1918, step: 0.67 } },
  gmos6: { name: "GMOS B600", tel: "Gemini", D: 7.9, beam: 98, camera: 480, n: 600, turn: 50, pixel: 0.0135, npix: 6144, slit: 0.5, centre: 4610, pub: { R: 1688, step: 0.45 } },
  gmos8: { name: "GMOS R831", tel: "Gemini", D: 7.9, beam: 98, camera: 480, n: 831, turn: 50, pixel: 0.0135, npix: 6144, slit: 0.5, centre: 7570, pub: { R: 4396, step: 0.34 } },
  good4: { name: "Goodman 400", tel: "SOAR", D: 4.1, beam: 75, camera: 377, n: 400, turn: "even", pixel: 0.015, npix: 4096, slit: 0.46, centre: 5500, pub: { R: 1850, step: 1 } },
  good12: { name: "Goodman 1200", tel: "SOAR", D: 4.1, beam: 75, camera: 377, n: 1200, turn: "even", pixel: 0.015, npix: 4096, slit: 0.46, centre: 5500, pub: { R: 5880, step: 0.31 } },
  deimos: { name: "DEIMOS 1200G", tel: "Keck", D: 10.02, beam: 147.1, camera: 381, n: 1200, turn: 44.45, pixel: 0.015, npix: 8192, slit: 0.75, centre: 7800, pub: { dl: [1.1, 1.6], step: 0.33 } },
  lris: { name: "LRIS 600", tel: "Keck", D: 10, beam: 133, camera: 305, n: 600, turn: 44, pixel: 0.015, npix: 4096, slit: 1, centre: 7500, pub: { dl: [4.7, 4.7], step: 0.8 } },
  bino: { name: "Binospec 600", tel: "MMT", D: 6.5, beam: 208, camera: 404, n: 600, turn: 45, pixel: 0.015, npix: 4096, slit: 1, centre: 7240, pub: { R: 3590, step: 0.61 } },
  aao5: { name: "AAOmega 580V", tel: "AAT", D: 3.9, beam: 190, camera: 247, n: 580, turn: "even", pixel: 0.015, npix: 2048, slit: 2.1, centre: 4800, pub: { R: 1300, step: 1 }, fibre: 1 },
  aao3: { name: "AAOmega 385R", tel: "AAT", D: 3.9, beam: 190, camera: 247, n: 385, turn: "even", pixel: 0.015, npix: 2048, slit: 2.1, centre: 7250, pub: { R: 1300, step: 1.6 }, fibre: 1 },
};
/** The angle [deg] at which the light must fall on the grating so that this wavelength goes down the middle of the camera. */
export function mount({ turn, n, m = 1, centre }) { const s = m * centre * n / 1e7, r = Math.PI / 180, f = turn === "even" ? 0 : turn * r / 2, q = s / (2 * Math.cos(f)); return (f + Math.asin(Math.min(1, q))) / r; }
