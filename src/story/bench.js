// A telescope and spectrograph from the side. Every ray is traced: parabolic and hyperbolic mirrors (a Cassegrain telescope),
// thin lenses, and the grating equation, sin a + sin b = G x wavelength.
import { lineRGB, css } from "../physics/colour.js";

const G = 1200e-6, A = Math.asin(G * 550 / 2); // 1200 lines per mm, at the angle that sends 550 nm straight down the camera
const beta = nm => Math.asin(G * nm - Math.sin(A)), X1 = -0.66, F1 = 0.42, X2 = -0.98, SLIT = -0.54, COLL = -0.2, GRAT = -0.02, R1 = 0.155, D2 = 0.36, F2 = 0.42;
const PF = [X1 - F1, 0], K2 = (SLIT - X2) - (X2 - PF[0]), add = (p, a, l) => [p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l], AX = A + beta(550), lens = add([GRAT, 0], AX, D2), focus = add(lens, AX, F2), across = (p, y) => [p[0] - Math.sin(AX) * y, p[1] + Math.cos(AX) * y];
export const DETECTOR = { x: focus[0], y: focus[1], angle: AX + Math.PI / 2, half: F2 * Math.tan(beta(700) - beta(550)), low: F2 * Math.tan(beta(550) - beta(400)) };
export const BOX = { x0: -1.24, x1: focus[0] + 0.12, y0: -0.27, y1: focus[1] + 0.13 };

/** A ray arriving at height y: primary mirror, secondary mirror, slit, collimator, grating. */
export function gather(y) {
  const p = [X1 - y * y / (4 * F1), y], v = [PF[0] - p[0], PF[1] - p[1]], L = Math.hypot(...v), u = [v[0] / L, v[1] / L]; let lo = 0, hi = L; // the secondary keeps |P-slit| - |P-focus| constant
  for (let i = 0; i < 40; i++) { const m = (lo + hi) / 2, q = [p[0] + u[0] * m, p[1] + u[1] * m]; if (Math.hypot(q[0] - SLIT, q[1]) - Math.hypot(q[0] - PF[0], q[1]) < K2) lo = m; else hi = m; }
  const s = [p[0] + u[0] * lo, p[1] + u[1] * lo], h = -s[1] / (SLIT - s[0]) * (COLL - SLIT); return [[-1.9, y], p, s, [SLIT, 0], [COLL, h], [GRAT - h * Math.tan(A), h]];
}
/** Where light of one wavelength at height y meets the grating, the camera lens and the detector. */
export function trace(nm, y) {
  const a = A + beta(nm), p = [GRAT - y * Math.tan(A), y], d = [Math.cos(a), Math.sin(a)], ax = [Math.cos(AX), Math.sin(AX)], t = -((p[0] - lens[0]) * ax[0] + (p[1] - lens[1]) * ax[1]) / (d[0] * ax[0] + d[1] * ax[1]);
  return [p, [p[0] + d[0] * t, p[1] + d[1] * t], across(focus, F2 * Math.tan(a - AX))];
}
const HEIGHTS = [0.062, 0.08, 0.098, 0.116, 0.134, 0.149].flatMap(y => [y, -y]), IN = HEIGHTS.map(gather), RB = Math.max(...IN.map(p => Math.abs(p[4][1])));
const FAN = Array.from({ length: 101 }, (_, i) => 400 + 3 * i).map(nm => ({ c: lineRGB(nm), top: trace(nm, -RB), bot: trace(nm, RB) }));
const seg = (go, a, b) => Math.min(1, Math.max(0, (go - a) / (b - a))), mix = (p, q, t) => [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];

/** M: {x, y, s} places it on screen. go: how far the light has travelled, 0 to 1. time: seconds, for the light running along the rays. */
export function drawBench(c, M, go, alpha, label, time) {
  const X = p => [M.x + p[0] * M.s, M.y + p[1] * M.s], k = M.s / 400; c.save(); c.globalAlpha = alpha; c.lineCap = "round"; c.lineJoin = "round";
  // mirrors, tube and lenses
  const metal = (a, b, y0, y1) => { const q = c.createLinearGradient(...X([a, y0]), ...X([b, y1])); q.addColorStop(0, "#5d6880"); q.addColorStop(0.45, "#f3f7ff"); q.addColorStop(1, "#76829c"); return q; }, arc = (f, y0, y1) => { c.beginPath(); for (let i = 0; i <= 24; i++) c.lineTo(...X(f(y0 + (y1 - y0) * i / 24))); };
  { const [x0, y0] = X([-1.17, -0.187]), [x1, y1] = X([X1 + 0.045, 0.187]), q = c.createLinearGradient(0, y0, 0, y1); for (const [o, a] of [[0, 0.2], [0.09, 0.05], [0.5, 0.015], [0.91, 0.05], [1, 0.2]]) q.addColorStop(o, `rgba(168,188,230,${a})`); c.fillStyle = q; c.beginPath(); c.roundRect(x0, y0, x1 - x0, y1 - y0, 6 * k); c.fill(); }
  c.strokeStyle = "rgba(170,186,220,.3)"; c.lineWidth = 1.2 * k; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(...X([-1.16, s * 0.185])); c.lineTo(...X([X1 + 0.03, s * 0.185])); c.stroke(); c.beginPath(); c.moveTo(...X([X2 - 0.012, s * 0.045])); c.lineTo(...X([X2 - 0.012, s * 0.185])); c.stroke(); }
  c.lineWidth = 6 * k; c.strokeStyle = metal(X1, X1, -R1, R1); for (const s of [-1, 1]) { arc(y => [X1 + 0.008 - y * y / (4 * F1), y], s * 0.026, s * 0.168); c.stroke(); }
  c.lineWidth = 5 * k; c.strokeStyle = metal(X2, X2, -0.045, 0.045); arc(y => [X2 - 0.006 - y * y * 1.9, y], -0.045, 0.045); c.stroke();
  const glass = (p, ang, h, w) => { const [x, y] = X(p); c.save(); c.translate(x, y); c.rotate(ang); h *= M.s; w *= M.s; const L = c.createLinearGradient(-w, -h, w, h); L.addColorStop(0, "rgba(200,222,255,.42)"); L.addColorStop(0.5, "rgba(160,195,255,.06)"); L.addColorStop(1, "rgba(200,222,255,.3)"); c.beginPath(); c.moveTo(0, -h); c.quadraticCurveTo(w * 2, 0, 0, h); c.quadraticCurveTo(-w * 2, 0, 0, -h); c.fillStyle = L; c.fill(); c.strokeStyle = "rgba(226,236,255,.8)"; c.lineWidth = 1.2 * k; c.stroke(); c.restore(); };
  // the light itself: two sheets, above and below the secondary mirror, with a slow swell running along them
  c.globalCompositeOperation = "lighter"; const ends = [0, 0.2, 0.33, 0.47, 0.58, 0.64], from = -1.42;
  const sheet = (a, b, d0, d1, o, tip) => { const m0 = X([(a[0][0] + b[0][0]) / 2, (a[0][1] + b[0][1]) / 2]), m1 = X([(a[1][0] + b[1][0]) / 2, (a[1][1] + b[1][1]) / 2]), q = c.createLinearGradient(...m0, ...m1); for (let i = 0; i <= 12; i++) { const d = d0 + (d1 - d0) * i / 12; q.addColorStop(i / 12, `rgba(138,186,255,${((tip ? Math.min(1, (12 - i) / 4) : 1) * o * Math.min(1, d / 0.5) * (0.78 + 0.22 * Math.sin(6.283 * (d / 0.62 - time * 0.32)))).toFixed(3)})`); } c.fillStyle = q; c.beginPath(); for (const p of [a[0], a[1], b[1], b[0]]) c.lineTo(...X(p)); c.closePath(); c.fill(); };
  if (go > 0) for (const half of [0, 1]) { const S = IN.filter((_, i) => i % 2 === half); let d = 0; for (let i = 1; i < 6; i++) { const t = seg(go, ends[i - 1], ends[i]); if (t <= 0) break; const at = r => { const p = i === 1 ? [from, r[0][1]] : r[i - 1]; return [p, mix(p, r[i], t)]; }, A = S.map(at), len = Math.abs(A[0][1][0] - A[0][0][0]), thick = Math.abs(A[0][0][1] - A.at(-1)[0][1]) + Math.abs(A[0][1][1] - A.at(-1)[1][1]), o = Math.min(0.85, 0.09 / Math.max(0.06, thick)) * 0.95; for (let j = 1; j < A.length; j++) sheet(A[j - 1], A[j], d, d + len, 1.25 * o * (j === 1 || j === A.length - 1 ? 0.8 : 1), t < 1); d += len; } }
  const t1 = seg(go, 0.64, 0.79), t2 = seg(go, 0.79, 0.97), quad = (a, b, d, e) => { c.beginPath(); for (const q of [a, b, d, e]) c.lineTo(...X(q)); c.closePath(); c.fill(); }; if (t1 > 0) { c.globalAlpha = alpha * 0.02; for (const r of FAN) { c.fillStyle = css(r.c); quad(r.top[0], mix(r.top[0], r.top[1], t1), mix(r.bot[0], r.bot[1], t1), r.bot[0]); if (t2 > 0) quad(r.top[1], mix(r.top[1], r.top[2], t2), mix(r.bot[1], r.bot[2], t2), r.bot[1]); } }
  { const o = seg(go, 0.45, 0.5); if (o > 0) { const [x, y] = X([SLIT, 0]), q = c.createRadialGradient(x, y, 0, x, y, 22 * k); q.addColorStop(0, "rgba(245,249,255,.98)"); q.addColorStop(0.2, "rgba(190,214,255,.4)"); q.addColorStop(1, "rgba(190,214,255,0)"); c.globalAlpha = alpha * o; c.fillStyle = q; c.fillRect(x - 24 * k, y - 24 * k, 48 * k, 48 * k); } }
  c.globalCompositeOperation = "source-over"; c.globalAlpha = alpha; glass([COLL, 0], 0, 0.07, 0.013); glass(lens, AX, 0.135, 0.021);
  { const [x, y] = X([SLIT, 0]); c.fillStyle = "#c6d0e4"; for (const s of [-1, 1]) { c.beginPath(); c.roundRect(x - 2 * k, y + (s < 0 ? -34 * k : 4 * k), 4 * k, 30 * k, 2 * k); c.fill(); } }
  { const [x, y] = X([GRAT, 0]); c.save(); c.translate(x, y); c.rotate(A); c.fillStyle = "rgba(180,205,255,.22)"; c.strokeStyle = "rgba(226,236,255,.8)"; c.lineWidth = 1.1 * k; c.beginPath(); c.roundRect(-4 * k, -29 * k, 8 * k, 58 * k, 2 * k); c.fill(); c.stroke(); c.strokeStyle = "rgba(226,236,255,.4)"; c.lineWidth = 0.7; c.beginPath(); for (let i = -26; i <= 26; i += 3.2) { c.moveTo(-3 * k, i * k); c.lineTo(3 * k, i * k); } c.stroke(); c.restore(); }
  if (label) { c.font = '500 13px "Geist", system-ui, sans-serif'; const T = (t, p, dx, dy, on, al = "center") => { const [x, y] = X(p); c.textAlign = al; c.globalAlpha = alpha * (0.35 + 0.65 * on); c.fillStyle = "#e9edf6"; c.fillText(t, x + dx, y + dy); }; T("Telescope", [-0.91, -0.185], 0, -12, seg(go, 0.05, 0.15)); T("Slit", [SLIT, -0.085], 0, -10, seg(go, 0.42, 0.48)); T("Grating", [GRAT, -0.085], 0, -10, seg(go, 0.6, 0.66)); T("Detector", across(focus, -DETECTOR.low - 0.03), 2, -4, seg(go, 0.92, 0.98), "center"); }
  c.restore(); return { hit: seg(go, 0.94, 1) };
}
