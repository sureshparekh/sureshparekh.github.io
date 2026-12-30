// Integral-field spectrographs: field and pixel [arcsec], sharpness (full width at half maximum, arcsec), resolving power near H alpha, reach [Angstrom], and a redshift that suits them.
export const IFU = {
  muse: { name: "MUSE", tel: "VLT, 8.2 m", field: [60, 60], px: 0.2, see: 0.8, R: l => 1770 + (l - 4800) / 4500 * 1820, reach: [[4800, 9300]], z: 0.0129 },
  manga: { name: "MaNGA", tel: "Sloan, 2.5 m", field: [32, 32], hex: 1, px: 0.5, see: 2.5, R: () => 2000, reach: [[3600, 10300]], z: 0.026 },
  sami: { name: "SAMI", tel: "AAT, 3.9 m", field: [15, 15], round: 1, px: 0.5, see: 2.06, R: l => (l < 6000 ? 1808 : 4304), reach: [[3750, 5750], [6300, 7400]], z: 0.045 },
  califa: { name: "CALIFA", tel: "Calar Alto, 3.5 m", field: [74, 64], hex: 1, px: 1, see: 2.5, R: () => 850, reach: [[3745, 7500]], z: 0.013 },
  nirspec: { name: "NIRSpec", tel: "James Webb, 6.5 m", field: [3, 3], px: 0.1, see: 0.12, R: () => 2700, reach: [[9700, 52700]], z: 1.6 },
};
/** Is this rest wavelength [Angstrom] seen at redshift z? */
export const sees = (I, l, z) => I.reach.some(([a, b]) => l * (1 + z) >= a && l * (1 + z) <= b);
