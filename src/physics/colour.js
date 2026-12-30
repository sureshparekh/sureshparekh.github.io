// Real colours of light: Planck's law, and the CIE 1931 colour matching functions (fits of Wyman, Sloan & Shirley 2013).
const g = (l, m, a, b) => Math.exp(-0.5 * ((l - m) / (l < m ? a : b)) ** 2);
const cie = nm => [1.056 * g(nm, 599.8, 37.9, 31) + 0.362 * g(nm, 442, 16, 26.7) - 0.065 * g(nm, 501.1, 20.4, 26.2), 0.821 * g(nm, 568.8, 46.9, 40.5) + 0.286 * g(nm, 530.9, 16.3, 31.1), 1.217 * g(nm, 437, 11.8, 36) + 0.681 * g(nm, 459, 26, 13.8)];
const toRGB = ([x, y, z]) => [3.2406 * x - 1.5372 * y - 0.4986 * z, -0.9689 * x + 1.8758 * y + 0.0415 * z, 0.0557 * x - 0.204 * y + 1.057 * z];
export const gamma = v => 255 * (v <= 0.0031308 ? 12.92 * Math.max(0, v) : 1.055 * Math.min(1, v) ** (1 / 2.4) - 0.055);

/** Blackbody light per unit wavelength, on a relative scale. */
export const planck = (nm, T) => 1e15 / nm ** 5 / (Math.exp(1.438777e7 / (nm * T)) - 1);

/** Linear sRGB of a spectrum f(nm), not yet scaled. */
export function rgbOf(f) { const s = [0, 0, 0]; for (let l = 380; l <= 740; l += 10) { const c = cie(l), v = f(l); for (let i = 0; i < 3; i++) s[i] += c[i] * v; } return toRGB(s); }

/** On-screen colour of one wavelength; colours no screen can show are moved to the nearest that one can. Dark outside 380-740 nm. */
export function lineRGB(nm) {
  let c = toRGB(cie(nm)); const lo = Math.min(...c, 0); c = c.map(v => v - lo); const top = Math.max(...c, 1e-9), edge = Math.min(1, Math.max(0, (nm - 375) / 45), Math.max(0, (745 - nm) / 65));
  return c.map(v => Math.round(gamma(v / top) * edge));
}
export const css = (c, a = 1) => `rgba(${c.map(v => Math.round(v)).join()},${a})`;
let prism = null;
/** Fill a shape with the real colour of each wavelength, strongest at y0 and gone at y1. Ultraviolet and infrared stay grey. */
export function paintLight(ctx, shape, x0, x1, y0, y1, nm0, nm1, strength = 0.85) {
  if (!prism) { prism = document.createElement("canvas"); prism.width = 160; prism.height = 48; } const p = prism.getContext("2d"), G = p.createLinearGradient(0, 0, 160, 0), V = p.createLinearGradient(0, 0, 0, 48);
  for (let i = 0; i <= 40; i++) { const nm = nm0 + (nm1 - nm0) * i / 40; G.addColorStop(i / 40, css(lineRGB(nm).map((v, k) => Math.max(v, [64, 70, 88][k])), 1)); }
  for (let i = 0; i <= 8; i++) V.addColorStop(i / 8, `rgba(0,0,0,${strength * (1 - i / 8) ** 1.15})`);
  p.globalCompositeOperation = "copy"; p.fillStyle = G; p.fillRect(0, 0, 160, 48); p.globalCompositeOperation = "destination-in"; p.fillStyle = V; p.fillRect(0, 0, 160, 48);
  ctx.save(); ctx.clip(shape); ctx.drawImage(prism, 0, 0, 160, 48, x0, y0, x1 - x0, y1 - y0); ctx.restore();
}
/** One soft blue, strongest at the top and gone at the bottom: the light under an observed spectrum. */
export function fade(ctx, y0, y1) { const G = ctx.createLinearGradient(0, y0, 0, y1); G.addColorStop(0, "rgba(126,170,255,.62)"); G.addColorStop(0.55, "rgba(112,150,250,.2)"); G.addColorStop(1, "rgba(100,130,240,0)"); return G; }
