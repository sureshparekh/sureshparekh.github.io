// The gas cloud in numbers: what cools it, how far each element is ionised, its brightest lines, and the whole range from ultraviolet to far infrared.
import { axes, box, line, tag, SOFT, INK } from "./frame.js";
import { LINES } from "../physics/photo.js";
import { lineRGB, css } from "../physics/colour.js";

const EL = { h: ["H", "#cfd8ea"], he: ["He", "#f4a259"], c: ["C", "#b7a6ff"], n: ["N", "#8fd06f"], o: ["O", "#5fd0c0"], ne: ["Ne", "#ff8fa3"], s: ["S", "#ffd166"] }, SUP = ["", "⁺", "²⁺", "³⁺", "⁴⁺", "⁵⁺", "⁶⁺"], ROM = { i: "I", ii: "II", iii: "III", iv: "IV", v: "V", vi: "VI" };
export const ionName = k => { const [e, r] = k.split("_"); return r ? `${EL[e][0]} ${ROM[r]}` : k; };
const semi = new Set(["c3"]), allowed = new Set(["c4", "c4b"]);
/** Every line the model follows, with its strength against Hβ. */
export function allLines(R) {
  const L = [["Hα", 6562.8, R.ha, "h"], ["Hβ", 4861.33, 1, "h"], ["Hγ", 4340.47, 0.468, "h"], ["Hδ", 4101.74, 0.259, "h"], ["He II", 4685.7, R.L.he2, "he"], ["He I", 5875.6, R.L.he1, "he"], ["Paα", 18751, 0.336, "h"], ["Paβ", 12818, 0.162, "h"], ["Brγ", 21655, 0.0275, "h"]]; // case B at 10,000 K
  for (const [k, [ion, , , l]] of Object.entries(LINES)) { const n = ionName(ion); L.push([allowed.has(k) ? n : semi.has(k) ? `${n}]` : `[${n}]`, l, R.L[k], ion.split("_")[0]]); } return L.filter(l => l[2] > 1e-6).sort((a, b) => b[2] - a[2]);
}
export const wave = l => (l < 1e4 ? `${l.toFixed(0)} Å` : `${(l / 1e4).toPrecision(3)} µm`);

export function drawCooling(c, w, h, R) {
  const t = Object.values(R.cool).reduce((a, b) => a + b, 0), L = Object.entries(R.cool).map(([k, v]) => [k, v / t]).filter(v => v[1] > 0.002).sort((a, b) => b[1] - a[1]).slice(0, 14), narrow = w < 420, x0 = narrow ? 150 : 178, W = w - x0 - 70, y0 = 58, dy = Math.min(40, (h - y0 - 20) / L.length), top = L[0][1];
  tag(c, "What carries the heat away", 22, 28, INK); L.forEach(([k, v], i) => { const y = y0 + i * dy, bar = Math.min(16, dy * 0.55), e = k.split("_")[0], col = EL[e]?.[1] || "#9aa6c0"; tag(c, ionName(k), x0 - 12, y + bar * 0.8, INK, "right"); c.fillStyle = col; c.beginPath(); c.roundRect(x0, y, Math.max(2, W * v / top), bar, [0, 4, 4, 0]); c.fill(); tag(c, `${(100 * v).toFixed(v < 0.1 ? 1 : 0)}%`, x0 + W * v / top + 9, y + bar * 0.8, SOFT); });
}
export function drawIons(c, w, h, R) {
  const H = R.zones.reduce((s, z) => s + z.h * z.dx, 0) / R.depth, L = [["h", [1 - H, H]], ...Object.entries(R.ions).map(([k, v]) => [k, [...v]])], y0 = 60, dy = Math.min(62, (h - y0 - 14) / L.length), x0 = 52, W = w - x0 - 22;
  tag(c, "How far each element is ionised", 22, 28, INK); L.forEach(([k, v], i) => { const y = y0 + i * dy, H = Math.min(30, dy * 0.62), col = EL[k][1]; tag(c, EL[k][0], x0 - 12, y + H / 2 + 4, INK, "right"); let x = x0; const t = v.reduce((a, b) => a + b, 0); v.forEach((f, q) => { const g = W * f / t; if (g < 0.8) return; c.globalAlpha = 0.28 + 0.72 * (q / Math.max(3, v.length - 1)); c.fillStyle = col; c.beginPath(); c.roundRect(x, y, Math.max(0.5, g - 2), H, 4); c.fill(); c.globalAlpha = 1; if (g > 46) tag(c, `${EL[k][0]}${SUP[q]} ${Math.round(100 * f / t)}%`, x + g / 2, y + H / 2 + 4, "#fff", "center"); x += g; }); });
}
export function drawTable(c, w, h, R) {
  const L = allLines(R), two = w > 440, dy = 23, n = Math.floor((h - 66) / dy), W = two ? (w - 44) / 2 : w - 44; tag(c, "Brightest lines, Hβ = 100", 22, 28, INK);
  L.slice(0, two ? 2 * n : n).forEach(([t, l, s, e], i) => { const x = 22 + (i >= n ? W + 14 : 0), y = 62 + (i % n) * dy, vis = l > 3900 && l < 7300; c.fillStyle = vis ? css(lineRGB(l / 10)) : "#59627a"; c.beginPath(); c.arc(x + 4, y - 4, 4, 0, 7); c.fill(); tag(c, t, x + 16, y, INK); tag(c, wave(l), x + W * 0.62, y, SOFT, "right"); tag(c, s * 100 >= 10 ? (s * 100).toFixed(0) : (s * 100).toPrecision(2), x + W - 18, y, "#fff", "right"); void e; });
}
export function drawWide(c, w, h, R) {
  const b = box(w, h, 40, 42, 18, 44), L = allLines(R), top = L[0][2], { X, Y } = axes(c, b, [0.14, 230], [1e-3, top * 1.6], { xl: "Wavelength (µm)", log: true, logy: true, xt: w > 420 ? [0.2, 0.5, 1, 2, 5, 10, 20, 50, 100, 200] : [0.2, 1, 10, 100], yt: [0.001, 0.01, 0.1, 1, 10].filter(v => v < top * 1.6), fy: v => v }), used = [];
  for (const [t, l, s, e] of L) { if (s < 1e-3) continue; const x = X(l / 1e4), y = Y(s), G = c.createLinearGradient(0, y, 0, b.y + b.h), col = EL[e][1]; G.addColorStop(0, col); G.addColorStop(1, `${col}22`); c.fillStyle = G; c.beginPath(); c.roundRect(x - 1.5, y, 3, b.y + b.h - y, [2, 2, 0, 0]); c.fill(); if (used.length < 9 && !used.some(u => Math.abs(u - x) < 46)) { used.push(x); tag(c, t, Math.max(b.x + 16, Math.min(b.x + b.w - 20, x)), 24, col, "center"); } }
}
const DIV = { n2: ["log [N II] / Hα", [-2.2, 0.8], x => 0.61 / (x - 0.47) + 1.19, 0.42], s2: ["log [S II] / Hα", [-2, 0.8], x => 0.72 / (x - 0.32) + 1.3, 0.28, x => 1.89 * x + 0.76], o1: ["log [O I] / Hα", [-3.4, 0.2], x => 0.73 / (x + 0.59) + 1.33, -0.63, x => 1.18 * x + 1.3] };
/** Line ratios on the three diagrams of Baldwin, Phillips & Terlevich; trail holds earlier points as {n2, s2, o1, y}. */
export function drawBPT(c, w, h, R, trail, kind) {
  const [xl, xr, f, end, seyfert] = DIV[kind], b = box(w, h, 44, 34, 18, 44), { X, Y } = axes(c, b, xr, [-1.4, 1.5], { xl, yl: "log [O III] / Hβ", yt: [-1, 0, 1] }), N = 160, u = i => xr[0] + (end - xr[0]) * i / N; line(c, b, N + 1, i => X(u(i)), i => Y(f(u(i))), "rgba(255,255,255,.7)", 1.5);
  if (kind === "n2") line(c, b, N, i => X(-2.2 + 2.2 * i / N), i => { const x = -2.2 + 2.2 * i / N; return Y(0.61 / (x - 0.05) + 1.3); }, "rgba(255,255,255,.5)", 1.4, [5, 5]);
  if (seyfert) { let s = xr[0]; while (s < end && seyfert(s) < f(s)) s += 0.01; line(c, b, 2, i => X(i ? xr[1] : s), i => Y(seyfert(i ? xr[1] : s)), "rgba(255,255,255,.5)", 1.4, [5, 5]); tag(c, "LINER", X(xr[1]) - 8, Y(-0.35), "#d5b4ff", "right"); }
  tag(c, "Star-forming", b.x + 14, Y(-0.8), "#8fb4ff"); tag(c, seyfert ? "Seyfert" : "Active nucleus", b.x + b.w - 8, Y(1.28), "#f4a259", "right");
  for (let i = 1; i < trail.length; i++) { c.strokeStyle = `rgba(244,162,89,${0.5 * i / trail.length})`; c.lineWidth = 2; c.beginPath(); c.moveTo(X(trail[i - 1][kind]), Y(trail[i - 1].y)); c.lineTo(X(trail[i][kind]), Y(trail[i].y)); c.stroke(); }
  const x = Math.min(b.x + b.w, Math.max(b.x, X(R[kind]))), y = Math.min(b.y + b.h, Math.max(b.y, Y(R.y))); c.beginPath(); c.arc(x, y, 7, 0, 7); c.fillStyle = "#fff"; c.fill(); c.strokeStyle = "#f4a259"; c.lineWidth = 3; c.stroke();
}
