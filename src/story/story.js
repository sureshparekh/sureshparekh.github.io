// The Explore page's story: one beam of light, from the galaxy to its spectrum. s runs from 0 to 8, one unit per scene:
// 0 galaxy, 1 stars, 2 dust, 3 glowing gas, 4 redshift, 5 spectrograph, 6 unmix, 7 black hole. The first 55% of a unit is the scene, the rest leads to the next.
import { planck, lineRGB, paintLight } from "../physics/colour.js";
import { dim } from "./star.js";
import { drawLines, drawWave, drawNebula, STRETCH } from "./travel.js";
import { drawBench, BOX, DETECTOR } from "./bench.js";
import { PARTS } from "../ui/emblem-data.js";

export const HOLD = 0.55;
const cl = x => Math.min(1, Math.max(0, x)), sm = x => { x = cl(x); return x * x * (3 - 2 * x); }, mix = (a, b, t) => a + (b - a) * t, FONT = '500 12px "Geist", system-ui, sans-serif';
const n = PARTS[0][2].length, TOTAL = Array.from({ length: n }, (_, i) => PARTS.reduce((s, p) => s + p[2][i], 0) / 1000), TOP = 2.1;

let strip = null;
function detector() { // what the camera records: each column has its real colour and the brightness of the galaxy there
  if (strip) return strip; strip = document.createElement("canvas"); strip.width = n; strip.height = 1; const c = strip.getContext("2d"), I = c.createImageData(n, 1);
  for (let i = 0; i < n; i++) { const k = lineRGB(400 + 300 * i / (n - 1)), v = Math.min(1.25, (TOTAL[i] / 2.2) ** 0.8 + 0.05); for (let j = 0; j < 3; j++) I.data[4 * i + j] = Math.min(255, k[j] * v + 255 * Math.max(0, v - 0.95) * 0.7); I.data[4 * i + 3] = 255; } c.putImageData(I, 0, 0); return strip;
}

/** Light at each wavelength, filled with its real colour. The outline is the light before the dust. */
function curve(c, b, T, av, alpha, small) {
  const l0 = 350, l1 = 1000, X = nm => b.x + (nm - l0) / (l1 - l0) * b.w; let peak = 0; for (let l = l0; l < l1; l += 5) peak = Math.max(peak, planck(l, T)); const y = (l, a) => b.y + b.h * (1 - 0.94 * planck(l, T) / peak * dim(l, a)), path = a => { const p = new Path2D(); for (let l = l0; l <= l1; l += 5) p.lineTo(X(l), y(l, a)); return p; };
  c.save(); c.globalAlpha = alpha; const f = path(av); f.lineTo(X(l1), b.y + b.h); f.lineTo(X(l0), b.y + b.h); f.closePath(); paintLight(c, f, X(l0), X(l1), b.y, b.y + b.h * 1.25, l0, l1, 0.95);
  if (av > 0.02) { c.strokeStyle = "rgba(255,255,255,.55)"; c.setLineDash([4, 5]); c.lineWidth = 1.3; c.stroke(path(0)); c.setLineDash([]); } c.strokeStyle = "#fff"; c.lineWidth = 2; c.stroke(path(av)); c.strokeStyle = "rgba(255,255,255,.25)"; c.lineWidth = 1; c.beginPath(); c.moveTo(b.x, b.y + b.h); c.lineTo(b.x + b.w, b.y + b.h); c.stroke();
  c.font = FONT; c.fillStyle = "#a9b1c1"; c.textAlign = "center"; for (const [l, t] of [[372, small ? "UV" : "Ultraviolet"], [560, small ? "Visible" : "Visible light"], [880, "Infrared"]]) c.fillText(t, X(l), b.y + b.h + 19); c.restore();
}

/** The spectrum, and then its parts sliding out of it. open: 0 together, 1 apart. rise: 0 flat strip, 1 full height. */
function spectrum(c, b, rise, open, alpha, small) {
  const X = i => b.x + i / (n - 1) * b.w, gap = small ? 26 : 34, row = (b.h - gap * 3) / 4, H = mix(b.h * 0.72, row, open), base0 = b.y + mix(b.h * 0.8, row, open), S = H / TOP * rise; c.save(); c.globalAlpha = alpha; c.lineJoin = "round"; c.font = FONT;
  const path = (d, y, s, k) => { const p = new Path2D(); for (let i = 0; i < n; i++) p.lineTo(X(i), y - d[i] * k * s); return p; }, fill = (p, y) => { const q = new Path2D(p); q.lineTo(b.x + b.w, y); q.lineTo(b.x, y); q.closePath(); return q; };
  if (open > 0.001) PARTS.forEach(([name, col, d], j) => {
    const y = mix(base0, b.y + (j + 2) * row + (j + 1) * gap, open), own = row * 0.84 / Math.max(...d) * 1000, s = Math.exp(mix(Math.log(S || 1e-6), Math.log(own), open)), p = path(d, y, s, 0.001), G = c.createLinearGradient(0, y - row, 0, y); G.addColorStop(0, col + "a8"); G.addColorStop(1, col + "10"); c.save(); c.beginPath(); c.rect(b.x, y - Math.max(row, H * (1 - open)) - 4, b.w, Math.max(row, H * (1 - open)) + 6); c.clip(); c.globalAlpha = alpha * cl(open * 3); c.fillStyle = G; c.fill(fill(p, y)); c.strokeStyle = col; c.lineWidth = 1.8; c.stroke(p); c.restore();
    c.globalAlpha = alpha * cl(open * 2 - 1); c.fillStyle = "#e8ebf2"; c.textAlign = "left"; c.fillText(name, b.x + 15, y - row + 1); c.fillStyle = col; c.fillRect(b.x, y - row - 8, 9, 9); c.globalAlpha = alpha;
  });
  if (rise > 0.01) { c.save(); c.beginPath(); c.rect(b.x, base0 - H - 8, b.w, H + 9); c.clip(); const p = path(TOTAL, base0, S, 1); paintLight(c, fill(p, base0), b.x, b.x + b.w, base0 - H - 8, base0, 400, 700, 0.95); c.strokeStyle = "#fff"; c.lineWidth = 1.6; c.stroke(p); c.restore(); }
  c.restore(); return { x: b.x + b.w / 2, y: base0 + (small ? 9 : 12), w: b.w, h: small ? 10 : 14 };
}

/** Draw the story at position s (0 to 8) and time t in seconds. star draws the star on its own canvas, neb is the glowing cloud. Returns how visible that canvas is. */
export function drawStory(c, W, H, s, t, star, neb) {
  c.clearRect(0, 0, W, H); const small = W < 861, area = small ? { x: 22, y: 84, w: W - 44, h: H * 0.5 } : { x: W * 0.42, y: H * 0.13, w: W * 0.51, h: H * 0.75 }, k = Math.min(7, Math.floor(s)), u = cl((s - k) / HOLD), v = cl((s - k - HOLD) / (1 - HOLD)); let sky = 0;
  const cx = small ? W * 0.5 : W * 0.69, cy = small ? area.y + area.h * 0.36 : H * 0.4, w = Math.min(area.w * (small ? 0.96 : 0.78), 560), under = { x: cx - w / 2, y: small ? area.y + area.h * 0.76 : H * 0.72, w, h: small ? area.h * 0.22 : H * 0.15 };
  // the star: out of the galaxy, hotter as you scroll, behind dust, inside its glowing cloud, then far away as a point of light
  if (s > 0.5 && s < 5) {
    const born = k === 0 ? sm((s - 0.52) / 0.48) : 1, clear = k === 2 ? 1 - sm(v * 1.7) : 1, T = k === 0 ? 3200 : k === 1 ? 3200 * (9500 / 3200) ** sm(u) : k === 2 ? 9500 * (41000 / 9500) ** sm(v) : 41000, cover = k === 1 ? sm(v) * 0.6 : k === 2 ? (0.6 + 0.4 * sm(u * 1.15)) * clear : 0, av = k === 2 ? 1.9 * clear : k === 1 && v > 0 ? 1.9 : 0, reach = k === 2 ? 1.9 * sm(u * 1.15) : 0;
    const R0 = Math.min(H * (small ? 0.125 : 0.235), area.w * 0.36), B = place(area), inside = k < 2 ? 0 : k === 2 ? sm(v * 1.5) : 1, leave = k < 3 ? 0 : k === 3 ? sm(v) : 1, go = k === 4 ? sm(v / 0.8) : 0, from = [area.x + (small ? 6 : area.w * 0.02), cy];
    const x = mix(mix(k === 0 ? mix(W / 2, cx, born) : cx, from[0], leave), small ? -20 : B.x - 1.45 * B.s, go), y = mix(k === 0 ? mix(H / 2, cy, born) : cy, B.y, go), r = R0 * born ** 2.2 * mix(1, 0.055, inside) * mix(1, 0.75, leave);
    sky = sm((s - 0.55) / 0.17) * (1 - sm((s - 4.8) / 0.19)); star?.({ W, H, x, y, r: Math.max(0.6, r), T, av, cover, t, alpha: sky, field: k === 0 ? sm((s - 0.56) / 0.16) : 1 });
    const ca = sm((born - 0.75) / 0.25) * (k === 2 ? 1 - sm(v * 3) : k > 2 ? 0 : 1); if (ca > 0.01) { curve(c, under, T, reach, ca, small); head(c, `${(Math.round(T / 100) * 100).toLocaleString("en")} K`, cx, under.y - (small ? 6 : 12), ca * (k < 2 ? 1 - sm(v * 3) : 0), small); }
    if (neb && (k === 2 || k === 3)) { const a = k === 2 ? sm((v - 0.45) / 0.55) : 1 - sm((v - 0.45) / 0.45), grow = k === 2 ? 0.55 * sm((v - 0.3) / 0.7) : mix(0.55, 1, sm(u)); drawNebula(c, neb, x, y, Math.min(H * (small ? 0.17 : 0.31), area.w * 0.46) * grow * mix(1, 0.05, leave), a, r); }
    const la = k === 3 ? sm(u / 0.35) : k === 4 ? 1 - sm(v * 2.6) : 0, f = k === 4 ? cl(u * 1.04) : 0; if (neb && la > 0.01) { drawLines(c, under, neb.lines, 1 + (STRETCH - 1) * f, la, small); if (k === 4) { drawWave(c, from[0] + 10, area.x + area.w, cy, small ? 26 : H * 0.075, f, la, t); head(c, `Stretched ${(1 + (STRETCH - 1) * f).toFixed(2)} ×`, cx, under.y - (small ? 24 : 36), la * sm(u * 4), small); } }
  }
  // the telescope and spectrograph
  if (s > 4.72 && s < 6) {
    const B = place(area), alpha = k === 4 ? sm((s - 4.76) / 0.2) : 1 - sm(v / 0.45), go = k === 4 ? 0 : cl(u * 1.12), { hit } = drawBench(c, B, go, alpha, !small, t); if (hit > 0 && k === 5) ribbon(c, area, B, sm((v - 0.05) / 0.6), hit, small);
  }
  if (s >= 5 + HOLD && s < 7) { const f = k === 5 ? sm((v - 0.62) / 0.38) : 1, a = k === 6 ? 1 - sm(v * 2) : 1; if (f > 0 && a > 0.01) spectrum(c, area, f, k === 6 ? sm(u * 1.02) : 0, a, small); if (k === 6 && a > 0.01) { const e = spectrum(c, area, 0, sm(u * 1.02), 0, small); c.save(); c.globalAlpha = a; c.drawImage(detector(), e.x - e.w / 2, e.y - e.h / 2, e.w, e.h); c.restore(); } }
  return sky;
}
/** The black hole at the end: how visible it is, and how close. */
export const holeAt = s => ({ alpha: sm((s - 6.72) / 0.26), near: 0.62 + 0.38 * sm((s - 6.72) / (0.28 + HOLD)) });
function head(c, text, x, y, alpha, small) { if (alpha < 0.01) return; c.save(); c.globalAlpha = alpha; c.textAlign = "center"; c.fillStyle = "#fff"; c.font = `600 ${small ? 18 : 22}px "Geist", system-ui, sans-serif`; c.fillText(text, x, y); c.restore(); }
const place = a => { const s = Math.min(a.w / (BOX.x1 - BOX.x0), a.h / (BOX.y1 - BOX.y0)); return { s, x: a.x + a.w / 2 - (BOX.x0 + BOX.x1) / 2 * s, y: a.y + a.h / 2 - (BOX.y0 + BOX.y1) / 2 * s }; };
/** The strip on the detector, turning and growing until it lies under the spectrum. */
function ribbon(c, a, B, m, on, small) {
  const e = spectrum(c, a, 0, 0, 0, small), D = DETECTOR, mid = (D.half - D.low) / 2, w = (D.half + D.low) * B.s, x = B.x + (D.x + Math.cos(D.angle) * mid) * B.s, y = B.y + (D.y + Math.sin(D.angle) * mid) * B.s; c.save(); c.globalAlpha = on; c.translate(mix(x, e.x, m), mix(y, e.y, m)); c.rotate(mix(D.angle, 0, m)); const ww = mix(w, e.w, m), hh = mix(0.03 * B.s, e.h, m); c.shadowColor = "rgba(255,255,255,.35)"; c.shadowBlur = 14 * (1 - m); c.drawImage(detector(), -ww / 2, -hh / 2, ww, hh); c.restore();
}
